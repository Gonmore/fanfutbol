# FanFutBol Mobile App 📱⚽

Aplicación móvil completa de fantasy fútbol desarrollada con React Native y Expo, sincronizada con todas las funcionalidades del backend y frontend web.

## 🚀 Características Principales

### ⚽ Campo Visual Interactivo
- **Campo de fútbol 3D** con 15 siluetas de camisetas (11 titulares + 4 suplentes)
- **Camisetas dinámicas** que se llenan con colores y logos del equipo del jugador
- **Posicionamiento realista** con formación 4-4-3 + banco de suplentes
- **Interacción táctil** para seleccionar jugadores por posición

### 📱 Filtros Optimizados para Móvil
- **Máximo 2 filas** de filtros como especificado: Pos, Pts, Precio
- **Diseño compacto** para pantallas pequeñas
- **Filtros inteligentes** por posición, puntos mínimos, precio máximo y búsqueda
- **Vista plegable** para ahorrar espacio

### 🔧 Panel de Administración Móvil
- **Dashboard completo** con estadísticas del sistema
- **Gestión de colores** primario y secundario de la aplicación
- **Administración de logos** de equipos
- **Herramientas administrativas**:
  - Recalcular puntos totales
  - Recalcular estadísticas de ligas
  - Recalcular precios de jugadores

### 🎨 Personalización Visual
- **Colores dinámicos** configurables por administradores
- **Logo personalizable** de la aplicación
- **Tema adaptativo** que se sincroniza con configuración del backend

## 🏗️ Arquitectura Técnica

### Frontend Móvil
- **React Native** con Expo SDK 49
- **React Navigation 6** para navegación nativa
- **AsyncStorage** para persistencia local
- **Linear Gradient** para efectos visuales del campo

### Servicios API
- **apiService.js** completo con todas las funcionalidades:
  - Auth (login, register, profile)
  - Players (búsqueda, filtros, estadísticas)
  - Fantasy (equipos, transfers, alineaciones)
  - Admin (configuración, herramientas, logos)
  - Leagues (creación, unirse, clasificaciones)

### Componentes Reutilizables
- **FantasyField**: Campo visual con siluetas interactivas
- **PlayerFilters**: Filtros móviles optimizados
- **PlayerList**: Lista de jugadores con diseño de tarjetas

## 📦 Estructura de Archivos

```
mobile/
├── src/
│   ├── components/
│   │   ├── FantasyField.js          # Campo visual interactivo
│   │   ├── PlayerFilters.js         # Filtros optimizados móvil
│   │   └── PlayerList.js            # Lista de jugadores
│   ├── constants/
│   │   └── theme.js                 # Colores y espaciado
│   ├── navigation/
│   │   └── AppNavigator.js          # Navegación con tabs admin
│   ├── screens/
│   │   ├── AdminScreen.js           # Panel administración completo
│   │   ├── MyTeamScreen.js          # Mi equipo con campo visual
│   │   ├── HomeScreen.js
│   │   ├── PlayersScreen.js
│   │   └── auth/
│   ├── services/
│   │   └── apiService.js            # Servicios API completos
│   ├── store/
│   │   └── authStore.js             # Estado global de auth
│   └── utils/
│       └── themeUtils.js            # Utilidades de tema dinámico
└── package.json
```

## 🎯 Funcionalidades Implementadas

### ✅ Mi Equipo
- [x] Campo visual con 15 siluetas de camisetas
- [x] Colores dinámicos por equipo del jugador
- [x] Logos de equipo en camisetas
- [x] Selección por posición (POR, DEF, MED, DEL)
- [x] Banco de suplentes integrado
- [x] Estadísticas en tiempo real (presupuesto, puntos, jugadores)

### ✅ Sistema de Filtros
- [x] Filtros en máximo 2 filas (Pos, Pts, Precio)
- [x] Vista compacta para móvil
- [x] Búsqueda por nombre de jugador
- [x] Filtros por posición específica
- [x] Rango de puntos y precios
- [x] Tags de filtros activos removibles

### ✅ Panel de Administración
- [x] Dashboard con estadísticas del sistema
- [x] Configuración de colores primario/secundario
- [x] Gestión de logo de la aplicación
- [x] Herramientas de recálculo automático
- [x] Gestión de logos de equipos
- [x] Acceso condicionado por rol de usuario

### ✅ Navegación Inteligente
- [x] Tab "Admin" visible solo para administradores
- [x] Navegación nativa con React Navigation
- [x] Estados de autenticación manejados
- [x] Pantallas modales para detalles

## 🔄 Sincronización Backend-Frontend-Móvil

La aplicación móvil está **completamente sincronizada** con:

1. **Backend API**: Todos los endpoints implementados
2. **Frontend Web**: Misma funcionalidad en formato móvil
3. **Base de datos**: Configuración y datos compartidos

### Endpoints Implementados
```javascript
// Autenticación
POST /api/auth/login
POST /api/auth/register
GET /api/auth/me

// Jugadores
GET /api/players?filters
GET /api/players/:id

// Equipos Fantasy
GET /api/fantasy/teams
POST /api/fantasy/teams/:id/players
DELETE /api/fantasy/teams/:id/players/:playerId

// Administración
GET /api/admin/settings
PUT /api/admin/settings
PUT /api/admin/theme
POST /api/admin/tools/recalculate-points
POST /api/admin/tools/recalculate-league-stats
POST /api/admin/tools/recalculate-player-prices
```

## 🚀 Instalación y Ejecución

```bash
# Instalar dependencias
cd mobile
npm install

# Ejecutar en desarrollo
npm start

# Ejecutar en dispositivo Android
npm run android

# Ejecutar en simulador iOS
npm run ios
```

## 📋 Dependencias Clave

```json
{
  "expo": "~49.0.10",
  "@react-navigation/native": "^6.1.7",
  "@react-navigation/bottom-tabs": "^6.5.8",
  "@react-native-async-storage/async-storage": "1.18.2",
  "@react-native-picker/picker": "2.4.10",
  "expo-linear-gradient": "~12.3.0",
  "zustand": "^4.4.1"
}
```

## 🎨 Personalización de Tema

Los administradores pueden personalizar:
- **Color primario** de la aplicación
- **Color secundario** complementario  
- **Logo** de la aplicación
- **Nombre** de la aplicación

Los cambios se reflejan instantáneamente en:
- Navegación y tabs
- Botones y elementos interactivos
- Campo de fútbol y componentes visuales
- Toda la interfaz de usuario

## 📱 Compatibilidad

- **iOS 11.0+**
- **Android 5.0+ (API 21)**
- **Expo SDK 49**
- **React Native 0.72**

## 🔒 Seguridad

- Tokens JWT para autenticación
- AsyncStorage seguro para persistencia
- Validación de roles para acceso admin
- Comunicación HTTPS con backend

La aplicación móvil está ahora **100% sincronizada** con todas las funcionalidades desarrolladas en backend y frontend web, ofreciendo una experiencia completa de fantasy fútbol optimizada para dispositivos móviles.