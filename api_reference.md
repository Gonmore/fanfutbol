# API Reference

## Proyecto

- Nombre: FanFutBol
- Backend local: http://localhost:3001
- Web local: http://localhost:3000
- Liga por defecto: Liga Profesional de Futbol Boliviano
- League ID por defecto: 344
- Temporada operativa actual: 2026

## Docker local

- Compose: `docker-compose.local.yml`
- Backend health: `GET /health`
- El stack local usa la red Docker externa configurada en `.env.docker.local`.
- La base de datos se reutiliza desde `postgres-local`.

## Variables criticas de backend

- `DATABASE_URL`
- `API_FOOTBALL_KEY`
- `API_FOOTBALL_HOST`
- `API_FOOTBALL_BASE_URL`
- `LEAGUE_ID`
- `SEASON`
- `ENABLE_ORCHESTRATOR`
- `SYNC_LOOKAHEAD_DAYS`
- `LINEUP_SYNC_WINDOW_MINUTES`

## Scripts operativos

### Bootstrap de campeonato

```bash
cd backend
npm run league:bootstrap
```

Hace lo siguiente:

- sincroniza metadata de la liga
- sincroniza clubes
- guarda stadiums en cache
- sincroniza fixtures de la temporada
- reconstruye jornadas
- sincroniza jugadores de todos los clubes

Consumo esperado de API:

- alrededor de 19 a 21 llamadas si la API devuelve plantel completo por equipo en una sola respuesta
- el runner espera al menos 6.5 segundos entre llamadas para mantenerse por debajo de 10 llamadas por minuto
- con el plan free de 100 llamadas diarias, bootstrap es viable una vez por dia sin margen para repetir muchas pruebas

### Operacion diaria

```bash
cd backend
npm run league:daily
```

Hace lo siguiente:

- refresca metadata de liga
- refresca clubes y stadiums
- refresca fixtures
- reconstruye jornadas
- completa jugadores faltantes por club
- procesa partidos del dia
- sincroniza lineups cercanos al kickoff
- sincroniza eventos de partidos en vivo o finalizados del dia
- recalcula puntos de la jornada afectada
- si la jornada termino, genera ideal XI y actualiza precios
- si no hay partidos hoy, ejecuta mantenimiento de puntos y fixtures faltantes

Consumo esperado de API:

- base de 3 llamadas por corrida: liga, equipos, fixtures
- luego suma llamadas por equipos sin jugadores cargados y por partidos del dia para lineups y eventos
- conviene correrlo 1 vez temprano y luego solo una corrida adicional cerca del primer partido o al cierre de jornada

### Estado rapido

```bash
cd backend
npm run league:status
```

Devuelve resumen de:

- equipos
- jugadores
- fixtures
- jornadas
- fixtures de hoy
- fixtures futuros
- stadiums cacheados
- llamadas API usadas por la corrida

### Asegurar admin

```bash
cd backend
npm run admin:ensure
```

Por defecto crea o promueve este usuario a admin:

- email: `admin@fanfutbol.com`
- username: `admin`
- password inicial: `admin123`

Se puede parametrizar con `ADMIN_EMAIL`, `ADMIN_USERNAME` y `ADMIN_PASSWORD`.

## Endpoints utiles

### Salud

- `GET /health`

### Equipos

- `GET /api/teams`
  - incluye `stadium` si el cache fue generado por `league:bootstrap` o `league:daily`

### Fixtures

- `GET /api/fixtures`
- `GET /api/fixtures?teamId=<id>`
- `GET /api/fixtures?status=NS`

### Jugadores

- `GET /api/players`
- `GET /api/players/:id`
- `GET /api/players/:id/stats`
- `GET /api/players/:id/profile`

### Competicion

- `GET /api/competitions/config`
- `GET /api/competitions/type`
- `GET /api/competitions/rounds`
- `GET /api/competitions/current-round`
- `GET /api/competitions/next-round`

### Jornadas e ideal XI

- `GET /api/rounds/latest/ideal-eleven`
- `GET /api/rounds/:round/ideal-eleven`

### Transferencias

- `GET /api/transfers/status`
- `GET /api/transfers/my-team/:teamId`
- `POST /api/transfers/add-player`
- `POST /api/transfers/remove-player`
- `POST /api/transfers/swap-players`

## Recomendacion operativa para nuevo campeonato

### Dia 0 o preapertura

1. Ajustar `SEASON` y verificar `LEAGUE_ID`.
2. Ejecutar `npm run admin:ensure`.
3. Ejecutar `npm run league:bootstrap`.
4. Validar equipos, stadiums, jugadores y primeras jornadas en BD.

### Todos los dias

1. Ejecutar `npm run league:daily` una vez temprano.
2. Ejecutarlo nuevamente cerca del primer partido si quieres asegurar lineups.
3. En dia de juego, volver a correrlo al cierre de la jornada para consolidar puntos e ideal XI.

## Criterio de ejecucion segura

- listo para ejecutar si `API_FOOTBALL_KEY` esta cargada y el backend apunta a la base correcta
- no conviene lanzar `bootstrap` varias veces el mismo dia; el control por minuto esta resuelto en el runner, pero el control diario sigue siendo operativo, no persistente entre procesos
- `league:status` no consume API y sirve para verificar el estado antes y despues de una corrida

## Notas tecnicas

- Los stadiums no viven en una tabla dedicada; se guardan en `api_cache` y se exponen por `GET /api/teams`.
- Los fixtures guardan `venue` directamente.
- El runner nuevo evita scripts viejos que dependian de servicios ya eliminados del repo.