# Bitacora

## 2026-04-02

### Limpieza estructural

- se eliminan archivos de test y check del backend
- se elimina la carpeta `backend/docs`
- se retiran markdowns historicos de la raiz para trabajar solo con este archivo y `api_reference.md`

### Docker local

- backend y web validados en Docker local
- backend operativo sobre `postgres-local`
- frontend web operativo en `localhost:3000`
- backend operativo en `localhost:3001`

### Nueva automatizacion de liga

- se agrega `backend/scripts/leagueOps.js`
- se agrega `backend/scripts/ensureAdmin.js`
- se agregan scripts npm:
  - `admin:ensure`
  - `league:bootstrap`
  - `league:daily`
  - `league:status`
- `init-data` ahora reutiliza el flujo de bootstrap nuevo

### Alcance del runner nuevo

- sincroniza metadata oficial de la liga
- sincroniza clubes
- cachea stadiums por equipo
- sincroniza fixtures de temporada
- reconstruye rounds desde fixtures reales
- sincroniza jugadores por club
- procesa jornada del dia
- recalcula puntos y cierra rounds completos

### Decision tecnica

- no se reutilizan scripts heredados que dependian de `apiSportsService`, `apiFootballService` o `competitionConfigService`, porque esos servicios ya no existen en el arbol activo del backend
- el flujo nuevo trabaja solo con el esquema Prisma vigente y con `dataSyncService`

### Siguiente paso sugerido

- `SEASON` queda fijado en 2026 para el campeonato actual
- ejecutar `npm run admin:ensure`
- ejecutar `npm run league:bootstrap`
- revisar respuesta de `npm run league:status`