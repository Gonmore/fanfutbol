#!/bin/bash
set -euo pipefail

# --- CONFIGURACION ---
USER_DOCKER="gonmore14"
SERVER_USER="home"
SERVER_IP="192.168.10.57"
SERVER_PATH="~/app-server/proyectos/fanfutbol"
API_PROD="https://fantasybolivia.supernovatel.com/api"
VERSION=$(date +%Y%m%d%H%M)

echo "🏗️  1. Iniciando construccion de version: $VERSION"

# Build & Push Backend
docker build -t $USER_DOCKER/backend-fanfutbol:$VERSION ./backend
docker push $USER_DOCKER/backend-fanfutbol:$VERSION

# Build & Push Frontend
docker build -t $USER_DOCKER/frontend-fanfutbol:$VERSION \
  -f ./web/Dockerfile.prod \
  --build-arg VITE_API_URL=$API_PROD \
  ./web
docker push $USER_DOCKER/frontend-fanfutbol:$VERSION

echo "🚀 2. Actualizando servidor remoto..."

ssh "$SERVER_USER@$SERVER_IP" "SERVER_PATH=$SERVER_PATH VERSION=$VERSION bash -s" << 'EOF'
  set -e
  cd "$SERVER_PATH"

  RUN_ADMIN_ENSURE_ON_DEPLOY=0
  RUN_BOOTSTRAP_ON_DEPLOY=0

  if [ -f .env ]; then
    admin_value=$(grep -E '^RUN_ADMIN_ENSURE_ON_DEPLOY=' .env | tail -n 1 | cut -d= -f2- | tr -d '\r')
    bootstrap_value=$(grep -E '^RUN_BOOTSTRAP_ON_DEPLOY=' .env | tail -n 1 | cut -d= -f2- | tr -d '\r')

    if [ -n "${admin_value:-}" ]; then
      RUN_ADMIN_ENSURE_ON_DEPLOY="$admin_value"
    fi

    if [ -n "${bootstrap_value:-}" ]; then
      RUN_BOOTSTRAP_ON_DEPLOY="$bootstrap_value"
    fi
  fi

  echo "APP_VERSION=$VERSION" > .env.version

  echo "📥 Descargando nuevas imagenes ($VERSION)..."
  docker compose --env-file .env --env-file .env.version pull

  echo "🧬 Aplicando migraciones Prisma..."
  docker compose --env-file .env --env-file .env.version --profile tools run --rm backend-migrate </dev/null

  if [ "$RUN_ADMIN_ENSURE_ON_DEPLOY" = "1" ] || [ "$RUN_ADMIN_ENSURE_ON_DEPLOY" = "true" ] || [ "$RUN_ADMIN_ENSURE_ON_DEPLOY" = "TRUE" ]; then
    echo "👤 Asegurando cuenta admin..."
    docker compose --env-file .env --env-file .env.version --profile tools run --rm backend-admin-ensure </dev/null
  else
    echo "👤 Admin ensure omitido (set RUN_ADMIN_ENSURE_ON_DEPLOY=1 para ejecutarlo)"
  fi

  echo "🔄 Reiniciando contenedores..."
  docker compose --env-file .env --env-file .env.version up -d

  if [ "$RUN_BOOTSTRAP_ON_DEPLOY" = "1" ] || [ "$RUN_BOOTSTRAP_ON_DEPLOY" = "true" ] || [ "$RUN_BOOTSTRAP_ON_DEPLOY" = "TRUE" ]; then
    echo "🏆 Ejecutando bootstrap inicial de liga..."
    docker compose --env-file .env --env-file .env.version --profile tools run --rm backend-bootstrap </dev/null
  else
    echo "🏆 Bootstrap omitido (set RUN_BOOTSTRAP_ON_DEPLOY=1 para ejecutarlo manualmente)"
  fi

  echo "🧹 Limpiando imagenes antiguas..."
  docker image prune -f
EOF

echo "✅ 3. Despliegue preparado para la version $VERSION"