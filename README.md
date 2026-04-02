# FanFutBol - Fantasy Football Application

## Descripción
Aplicación de fantasy fútbol para competencias bolivianas e internacionales. Permite a los usuarios crear equipos virtuales con presupuesto limitado y competir basándose en el rendimiento real de los jugadores.

## Estructura del Proyecto

```
FanFutBol/
├── backend/          # API Node.js + Express + PostgreSQL
├── web/             # Frontend React
├── mobile/          # App React Native
└── README.md        # Este archivo
```

## Tecnologías Utilizadas

- **Backend**: Node.js, Express, PostgreSQL, Prisma ORM
- **Frontend Web**: React, Vite, TailwindCSS
- **Mobile**: React Native, Expo
- **API Externa**: API-FOOTBALL
- **Base de Datos**: PostgreSQL (caché local)

## Configuración Inicial

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Configurar variables de entorno
npm run dev
```

### 2. Frontend Web
```bash
cd web
npm install
cp .env.example .env
npm run dev
```

### 3. Mobile App
```bash
cd mobile
npm install
cp .env.example .env
npx expo start
```

## Funcionalidades Principales

### Sistema de Fantasy
- Selección de jugadores con presupuesto limitado (110M)
- Máximo 3 jugadores por club
- Una transferencia gratuita por jornada
- Sistema de puntuación en tiempo real

### Puntuación
- **Todos**: 1 pt entrada, 1 pt >60min, -1 amarilla, -3 roja, -2 autogol, -2 penal cometido, 3 pts figura
- **Portero**: 5 pts valla imbatida, 4 pts penal atajado, 4 pts asistencia, 6 pts gol, 1 pt cada 3 atajadas
- **Defensor**: 4 pts valla imbatida, 3 pts asistencia, 5 pts gol, 1 pt cada 3 acciones defensivas
- **Mediocampo**: 2 pts valla imbatida, 3 pts asistencia, 4 pts gol, 1 pt cada 3 acciones defensivas
- **Delantero**: 1 pt valla imbatida, 3 pts asistencia, 4 pts gol, 1 pt cada 3 acciones defensivas

### Precios de Jugadores
- **Porteros/Defensas**: 4-6M
- **Mediocampistas**: 5-10M
- **Delanteros**: 6-11M

## Configuración de Ligas

### Liga Profesional Boliviana (Inicial)
- Modalidad: Todos contra todos + fase eliminatoria
- Temporadas: Apertura y Clausura

### Expandible a:
- Copa Libertadores
- Otras ligas sudamericanas
- Copas nacionales

## API-FOOTBALL Integration

### Plan Free (100 calls/day)
- Reservar calls para días de partido
- Actualización cada 10 minutos en vivo
- Caching completo en PostgreSQL

### Plan Pagado
- Actualizaciones sin restricción
- Mayor frecuencia de updates

## Desarrollo

### Base de Datos
```bash
# Migrar esquemas
npm run db:migrate

# Seed inicial
npm run db:seed
```

## Docker Local

El proyecto ya puede integrarse a una estructura Docker local existente usando un contenedor PostgreSQL compartido, por ejemplo `postgres-local`.

### Preparación
```bash
copy .env.docker.local.example .env.docker.local
```

Revisa en `.env.docker.local` la red compartida, el host de PostgreSQL y la base objetivo. El servicio `backend-db-bootstrap` crea la base si no existe antes de aplicar migraciones.

### Levantar backend y web en Docker
```bash
docker compose --env-file .env.docker.local -f docker-compose.local.yml up --build
```

### Cargar datos iniciales manualmente
```bash
docker compose --env-file .env.docker.local -f docker-compose.local.yml --profile tools run --rm backend-init-data
```

### Mobile con Expo
Para Expo no se crea contenedor productivo. Usa `EXPO_PUBLIC_API_URL` apuntando a una IP accesible desde el emulador o dispositivo, no a `localhost` del contenedor.

### Variables de Entorno Principales
- `LEAGUE`: Liga actual (bolivian_professional)
- `API_FOOTBALL_KEY`: Clave API-FOOTBALL
- `API_PLAN`: free/paid
- `INITIAL_SETUP`: true/false para setup inicial
- `DATABASE_URL`: Conexión PostgreSQL

## Licencia
MIT