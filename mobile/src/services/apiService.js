import AsyncStorage from '@react-native-async-storage/async-storage';
import appConfig from '../config/appConfig';

const BASE_URL = appConfig.apiUrl;

// Función helper para obtener el token
const getAuthToken = async () => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    return token;
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
};

// Función helper para realizar peticiones
const apiRequest = async (endpoint, options = {}) => {
  try {
    const token = await getAuthToken();
    const url = `${BASE_URL}${endpoint}`;
    
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` })
      }
    };

    const response = await fetch(url, { 
      ...defaultOptions, 
      ...options,
      headers: { ...defaultOptions.headers, ...options.headers }
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API Request Error [${endpoint}]:`, error);
    throw error;
  }
};

// Servicio de autenticación
export const authService = {
  login: async (credentials) => {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
    
    if (response.token) {
      await AsyncStorage.setItem('authToken', response.token);
    }
    
    return response;
  },

  register: async (userData) => {
    const response = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
    
    if (response.token) {
      await AsyncStorage.setItem('authToken', response.token);
    }
    
    return response;
  },

  logout: async () => {
    await AsyncStorage.removeItem('authToken');
    return { success: true };
  },

  getCurrentUser: async () => {
    return await apiRequest('/auth/me');
  },

  updateProfile: async (profileData) => {
    return await apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData)
    });
  }
};

// Servicio de jugadores
export const playersService = {
  getPlayers: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value.toString());
      }
    });

    const queryString = queryParams.toString();
    const endpoint = `/players${queryString ? `?${queryString}` : ''}`;
    
    return await apiRequest(endpoint);
  },

  getPlayerById: async (playerId) => {
    return await apiRequest(`/players/${playerId}`);
  },

  getPlayerStats: async (playerId) => {
    return await apiRequest(`/players/${playerId}/stats`);
  },

  searchPlayers: async (searchTerm) => {
    return await apiRequest(`/players/search?q=${encodeURIComponent(searchTerm)}`);
  }
};

// Servicio de equipos fantasy
export const fantasyService = {
  getTeams: async () => {
    return await apiRequest('/fantasy/teams');
  },

  getTeamById: async (teamId) => {
    return await apiRequest(`/fantasy/teams/${teamId}`);
  },

  createTeam: async (teamData) => {
    return await apiRequest('/fantasy/teams', {
      method: 'POST',
      body: JSON.stringify(teamData)
    });
  },

  updateTeam: async (teamId, teamData) => {
    return await apiRequest(`/fantasy/teams/${teamId}`, {
      method: 'PUT',
      body: JSON.stringify(teamData)
    });
  },

  addPlayerToTeam: async (teamId, playerId, position) => {
    return await apiRequest(`/fantasy/teams/${teamId}/players`, {
      method: 'POST',
      body: JSON.stringify({ playerId, position })
    });
  },

  removePlayerFromTeam: async (teamId, playerId) => {
    return await apiRequest(`/fantasy/teams/${teamId}/players/${playerId}`, {
      method: 'DELETE'
    });
  },

  updateLineup: async (teamId, lineup) => {
    return await apiRequest(`/fantasy/teams/${teamId}/lineup`, {
      method: 'PUT',
      body: JSON.stringify({ lineup })
    });
  },

  getTeamStats: async (teamId) => {
    return await apiRequest(`/fantasy/teams/${teamId}/stats`);
  },

  transferPlayer: async (teamId, transferData) => {
    return await apiRequest(`/fantasy/teams/${teamId}/transfers`, {
      method: 'POST',
      body: JSON.stringify(transferData)
    });
  }
};

// Servicio de ligas
export const leaguesService = {
  getLeagues: async () => {
    return await apiRequest('/leagues');
  },

  getLeagueById: async (leagueId) => {
    return await apiRequest(`/leagues/${leagueId}`);
  },

  joinLeague: async (leagueId, joinCode) => {
    return await apiRequest(`/leagues/${leagueId}/join`, {
      method: 'POST',
      body: JSON.stringify({ joinCode })
    });
  },

  createLeague: async (leagueData) => {
    return await apiRequest('/leagues', {
      method: 'POST',
      body: JSON.stringify(leagueData)
    });
  },

  getLeagueStandings: async (leagueId) => {
    return await apiRequest(`/leagues/${leagueId}/standings`);
  },

  getUserLeagues: async () => {
    return await apiRequest('/leagues/my-leagues');
  }
};

// Servicio de administración
export const adminService = {
  // Configuración de la aplicación
  getAppSettings: async () => {
    return await apiRequest('/admin/settings');
  },

  updateAppSettings: async (settings) => {
    return await apiRequest('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings)
    });
  },

  updateTheme: async (themeData) => {
    return await apiRequest('/admin/theme', {
      method: 'PUT',
      body: JSON.stringify(themeData)
    });
  },

  // Logos de equipos
  getTeamLogos: async () => {
    return await apiRequest('/admin/team-logos');
  },

  uploadTeamLogo: async (teamId, logoFile) => {
    const formData = new FormData();
    formData.append('logo', {
      uri: logoFile.uri,
      type: logoFile.type,
      name: logoFile.name
    });

    return await apiRequest('/admin/team-logos', {
      method: 'POST',
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      body: formData
    });
  },

  deleteTeamLogo: async (logoId) => {
    return await apiRequest(`/admin/team-logos/${logoId}`, {
      method: 'DELETE'
    });
  },

  // Herramientas administrativas
  recalculatePoints: async () => {
    return await apiRequest('/admin/tools/recalculate-points', {
      method: 'POST'
    });
  },

  recalculateLeagueStats: async () => {
    return await apiRequest('/admin/tools/recalculate-league-stats', {
      method: 'POST'
    });
  },

  recalculatePlayerPrices: async () => {
    return await apiRequest('/admin/tools/recalculate-player-prices', {
      method: 'POST'
    });
  },

  // Gestión de usuarios
  getUsers: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value.toString());
      }
    });

    const queryString = queryParams.toString();
    const endpoint = `/admin/users${queryString ? `?${queryString}` : ''}`;
    
    return await apiRequest(endpoint);
  },

  updateUserRole: async (userId, role) => {
    return await apiRequest(`/admin/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role })
    });
  },

  banUser: async (userId) => {
    return await apiRequest(`/admin/users/${userId}/ban`, {
      method: 'PUT'
    });
  },

  unbanUser: async (userId) => {
    return await apiRequest(`/admin/users/${userId}/unban`, {
      method: 'PUT'
    });
  },

  // Estadísticas del sistema
  getSystemStats: async () => {
    return await apiRequest('/admin/stats');
  },

  getDashboardData: async () => {
    return await apiRequest('/admin/dashboard');
  }
};

// Servicio de notificaciones
export const notificationsService = {
  getNotifications: async () => {
    return await apiRequest('/notifications');
  },

  markAsRead: async (notificationId) => {
    return await apiRequest(`/notifications/${notificationId}/read`, {
      method: 'PUT'
    });
  },

  markAllAsRead: async () => {
    return await apiRequest('/notifications/mark-all-read', {
      method: 'PUT'
    });
  }
};

export default {
  auth: authService,
  players: playersService,
  fantasy: fantasyService,
  leagues: leaguesService,
  admin: adminService,
  notifications: notificationsService
};