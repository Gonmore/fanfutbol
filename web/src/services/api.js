import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

// Crear instancia de axios
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Interceptor de request para agregar token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(
      import.meta.env.VITE_TOKEN_STORAGE_KEY || 'fanfutbol_token'
    )
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Interceptor de response para manejar errores globales
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    const message = error.response?.data?.error || error.message || 'Error desconocido'
    
    // Manejar errores de autenticación
    if (error.response?.status === 401) {
      // Limpiar token y redirigir al login
      localStorage.removeItem(
        import.meta.env.VITE_TOKEN_STORAGE_KEY || 'fanfutbol_token'
      )
      
      // Solo mostrar mensaje si no estamos ya en login
      if (!window.location.pathname.includes('/login')) {
        console.error('Sesión expirada. Por favor, inicia sesión nuevamente.');
        window.location.href = '/login'
      }
      
      return Promise.reject(error)
    }
    
    // Manejar otros errores
    if (error.response?.status >= 500) {
      console.error('Error del servidor. Por favor, intenta más tarde.')
    } else if (error.response?.status === 403) {
      console.error('No tienes permisos para realizar esta acción')
    } else if (error.response?.status === 404) {
      console.error('Recurso no encontrado')
    } else if (error.code === 'ECONNABORTED') {
      console.error('Tiempo de espera agotado. Verifica tu conexión.')
    } else if (error.code === 'ERR_NETWORK') {
      console.error('Error de conexión. Verifica tu conexión a internet.')
    }
    
    return Promise.reject(error)
  }
)

// Servicios de autenticación
export const authService = {
  async login(credentials) {
    const response = await api.post('/auth/login', credentials)
    return response.data
  },

  async register(userData) {
    const response = await api.post('/auth/register', userData)
    return response.data
  },

  async getProfile() {
    const response = await api.get('/auth/me')
    return response.data
  },

  async logout() {
    // Limpiar token del localStorage
    localStorage.removeItem(
      import.meta.env.VITE_TOKEN_STORAGE_KEY || 'fanfutbol_token'
    )
    return Promise.resolve()
  }
}

// Servicios de jugadores
export const playersService = {
  async getPlayers(params = {}) {
    const response = await api.get('/players', { params })
    return response.data
  },

  async getPlayer(id) {
    const response = await api.get(`/players/${id}`)
    return response.data
  },

  async getPlayerProfile(id) {
    const response = await api.get(`/players/${id}/profile`)
    return response.data
  },

  async getPlayerStats(id, params = {}) {
    const response = await api.get(`/players/${id}/stats`, { params })
    return response.data
  },

  async getPopularPlayers(params = {}) {
    const response = await api.get('/players/popular', { params })
    return response.data
  }
}

// Servicios de equipos
export const teamsService = {
  async getTeams(params = {}) {
    const response = await api.get('/teams', { params })
    return response.data
  },

  async getTeam(id) {
    const response = await api.get(`/teams/${id}`)
    return response.data
  }
}

// Servicios de fantasy
export const fantasyService = {
  async getMyTeams() {
    const response = await api.get('/fantasy/my-teams')
    return response.data
  },

  async createTeam(teamData) {
    const response = await api.post('/fantasy/teams', teamData)
    return response.data
  },

  async updateTeam(id, teamData) {
    const response = await api.put(`/fantasy/teams/${id}`, teamData)
    return response.data
  },

  async deleteTeam(id) {
    const response = await api.delete(`/fantasy/teams/${id}`)
    return response.data
  },

  async makeTransfer(teamId, transferData) {
    const response = await api.post(`/fantasy/teams/${teamId}/transfers`, transferData)
    return response.data
  },

  async getTeamHistory(teamId, params = {}) {
    const response = await api.get(`/fantasy/teams/${teamId}/history`, { params })
    return response.data
  }
}

// Servicios de ligas
export const leaguesService = {
  async getLeagues(params = {}) {
    const response = await api.get('/leagues', { params })
    return response.data
  },

  async getLeague(id) {
    const response = await api.get(`/leagues/${id}`)
    return response.data
  },

  async createLeague(leagueData) {
    const response = await api.post('/leagues', leagueData)
    return response.data
  },

  async joinLeague(leagueId, password = null) {
    const response = await api.post(`/leagues/${leagueId}/join`, { password })
    return response.data
  },

  async leaveLeague(leagueId) {
    const response = await api.post(`/leagues/${leagueId}/leave`)
    return response.data
  },
}

// Servicios de fixtures
export const fixturesService = {
  async getFixtures(params = {}) {
    const response = await api.get('/fixtures', { params })
    return response.data
  },

  async getFixture(id) {
    const response = await api.get(`/fixtures/${id}`)
    return response.data
  },

  async getLiveFixtures(params = {}) {
    const response = await api.get('/fixtures/live', { params })
    return response.data
  }
}

// Servicios de competiciones
export const competitionsService = {
  async getCompetitions(params = {}) {
    const response = await api.get('/competitions', { params })
    return response.data
  },

  async getCompetition(id) {
    const response = await api.get(`/competitions/${id}`)
    return response.data
  },

  async getStandings(competitionId, params = {}) {
    const response = await api.get(`/competitions/${competitionId}/standings`, { params })
    return response.data
  }
}

// Servicios de administración
export const adminService = {
  async getDashboardStats() {
    const response = await api.get('/admin/dashboard')
    return response.data
  },

  async getUsers(params = {}) {
    const response = await api.get('/admin/users', { params })
    return response.data
  },

  async updateUser(id, userData) {
    const response = await api.put(`/admin/users/${id}`, userData)
    return response.data
  },

  async deleteUser(id) {
    const response = await api.delete(`/admin/users/${id}`)
    return response.data
  },

  async syncData() {
    const response = await api.post('/admin/sync-data')
    return response.data
  },

  async getApiStatus() {
    const response = await api.get('/admin/api-status')
    return response.data
  }
}

// Fantasy API endpoints
export const fantasyApi = {
  // Equipos
  getTeams: () => api.get('/fantasy/teams'),
  createTeam: (data) => api.post('/fantasy/teams', data),
  getTeam: (id) => api.get(`/fantasy/teams/${id}`),
  getTeamStats: (id) => api.get(`/fantasy/teams/${id}/stats`),
  getMyTeam: () => api.get('/fantasy/my-team'),
  
  // Rondas y puntos históricos
  getRounds: () => api.get('/rounds'),
  getTeamHistory: (teamId, params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return api.get(`/fantasy/teams/${teamId}/history${queryString ? `?${queryString}` : ''}`);
  },
  getTeamRoundData: (teamId, round) => api.get(`/fantasy/teams/${teamId}/round/${round}`),
  
  // Jugadores
  getAvailablePlayers: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });
    return api.get(`/fantasy/players?${params.toString()}`);
  },
  
  // Gestión de plantilla - Usar endpoints de transferencias
  addPlayerToTeam: (teamId, playerId) => 
    api.post('/transfers/add-player', { teamId, playerId }),
  removePlayerFromTeam: (teamId, playerId) => 
    api.post('/transfers/remove-player', { teamId, playerId }),
  
  // Alineaciones y formaciones
  setAutoLineup: (teamId, formation = 'FORMATION_4_4_2') => 
    api.put(`/fantasy/teams/${teamId}/lineup`, { formation }),
  changeFormation: (teamId, formation) => 
    api.put(`/fantasy/teams/${teamId}/formation`, { formation }),
  
  // Formaciones disponibles
  getFormations: () => api.get('/fantasy/formations'),

  // Ligas
  getLeagues: () => api.get('/leagues'),
  getUserLeagues: () => api.get('/leagues/user'),
  autoEnrollInLeague: () => api.post('/leagues/auto-enroll'),
  getGeneralLeague: (country) => api.get(`/leagues/general/${country}`),
  getUserTeam: (userId) => api.get(`/leagues/user/${userId}/team`),
  generateInvite: (leagueId) => api.get(`/leagues/${leagueId}/invite`),
  createLeague: (leagueData) => api.post('/leagues', leagueData),
  joinLeague: (leagueId, joinData) => api.post(`/leagues/${leagueId}/join`, joinData),
  joinLeagueByCode: (leagueId, inviteCode) => api.post(`/leagues/join/${leagueId}/${inviteCode}`),
};

// Servicios de autenticación
export const authApi = {
  // Iniciar sesión
  login: (credentials) => api.post('/auth/login', credentials),
  
  // Registrarse
  register: (userData) => api.post('/auth/register', userData),
  
  // Obtener perfil del usuario
  getProfile: () => api.get('/auth/profile'),
  
  // Refrescar token
  refreshToken: () => api.post('/auth/refresh'),
  
  // Cerrar sesión
  logout: () => api.post('/auth/logout'),
};

// ============================================
// NUEVOS SERVICIOS - Integración Backend API
// ============================================

// Servicios de Transferencias
export const transfersService = {
  // Obtener estado de transferencias (abiertas/cerradas)
  async getStatus() {
    const response = await api.get('/transfers/status')
    return response.data
  },

  // Obtener equipo completo del usuario
  async getMyTeam(teamId) {
    const response = await api.get(`/transfers/my-team/${teamId}`)
    return response.data
  },

  // Agregar jugador al equipo
  async addPlayer(teamId, playerId) {
    const response = await api.post('/transfers/add-player', { teamId, playerId })
    return response.data
  },

  // Remover jugador del equipo
  async removePlayer(teamId, playerId) {
    const response = await api.post('/transfers/remove-player', { teamId, playerId })
    return response.data
  },

  // Intercambiar jugadores (operación atómica)
  async swapPlayers(teamId, removePlayerId, addPlayerId) {
    const response = await api.post('/transfers/swap-players', {
      teamId,
      removePlayerId,
      addPlayerId
    })
    return response.data
  },

  // Establecer capitán (multiplicador 2x)
  async setCaptain(teamId, playerId) {
    const response = await api.post('/transfers/set-captain', { teamId, playerId })
    return response.data
  },

  // Establecer vicecapitán
  async setViceCaptain(teamId, playerId) {
    const response = await api.post('/transfers/set-vice-captain', { teamId, playerId })
    return response.data
  },

  // Cambiar jugador entre titular y suplente
  async toggleStarter(teamId, playerId, isStarting) {
    const response = await api.post('/transfers/toggle-starter', { teamId, playerId, isStarting })
    return response.data
  },

  // Validar formación
  async validateFormation(teamId) {
    const response = await api.post('/transfers/validate-formation', { teamId })
    return response.data
  },

  // Resetear equipo (eliminar todos los jugadores)
  async resetTeam(teamId) {
    const response = await api.post('/transfers/reset-team', { teamId })
    return response.data
  }
}

// Servicios de Seguimiento en Vivo
export const liveService = {
  // Obtener partidos actuales (en vivo, próximos, finalizados)
  async getCurrentMatches() {
    const response = await api.get('/live/current-matches')
    return response.data
  },

  // Obtener detalles completos de un partido
  async getMatch(fixtureId) {
    const response = await api.get(`/live/match/${fixtureId}`)
    return response.data
  },

  // Obtener puntos en vivo del equipo fantasy
  async getMyPoints(teamId) {
    const response = await api.get(`/live/my-points/${teamId}`)
    return response.data
  },

  // Obtener mejores jugadores de la jornada
  async getTopScorers(limit = 10) {
    const response = await api.get('/live/top-scorers', { params: { limit } })
    return response.data
  }
}

// Servicios de Notificaciones
export const notificationsService = {
  // Obtener notificaciones del usuario
  async getNotifications(userId, unreadOnly = false, limit = 20, type = null) {
    const params = { unreadOnly, limit }
    if (type) params.type = type
    
    const response = await api.get(`/notifications/${userId}`, { params })
    return response.data
  },

  // Obtener resumen de notificaciones
  async getSummary(userId) {
    const response = await api.get(`/notifications/${userId}/summary`)
    return response.data
  },

  // Marcar notificación como leída
  async markAsRead(notificationId) {
    const response = await api.patch(`/notifications/${notificationId}/read`)
    return response.data
  },

  // Marcar todas las notificaciones como leídas
  async markAllAsRead(userId) {
    const response = await api.post(`/notifications/${userId}/mark-all-read`)
    return response.data
  },

  // Eliminar notificación
  async deleteNotification(notificationId) {
    const response = await api.delete(`/notifications/${notificationId}`)
    return response.data
  },

  // Eliminar todas las notificaciones leídas
  async clearAll(userId) {
    const response = await api.delete(`/notifications/${userId}/clear-all`)
    return response.data
  }
}

export default api