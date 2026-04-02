import { create } from 'zustand'
import * as SecureStore from 'expo-secure-store'
import appConfig from '../config/appConfig'

// Servicios de API (simplificados para móvil)
const API_BASE_URL = appConfig.apiUrl
const TOKEN_KEY = appConfig.tokenKey

const authService = {
  async login(credentials) {
    // Simulación - reemplazar con llamada real a API
    return new Promise((resolve) => {
      setTimeout(() => {
        if (credentials.login === 'demo@fanfutbol.com' && credentials.password === 'demo123') {
          resolve({
            success: true,
            data: {
              user: {
                id: '1',
                email: 'demo@fanfutbol.com',
                username: 'demo',
                firstName: 'Usuario',
                lastName: 'Demo',
                isAdmin: false,
              },
              token: 'demo-jwt-token'
            }
          })
        } else {
          resolve({
            success: false,
            error: 'Credenciales inválidas'
          })
        }
      }, 1000)
    })
  },

  async logout() {
    await SecureStore.deleteItemAsync(TOKEN_KEY)
    return Promise.resolve()
  }
}

const useAuthStore = create((set, get) => ({
  // State
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  // Actions
  login: async (credentials) => {
    set({ isLoading: true, error: null })
    
    try {
      const response = await authService.login(credentials)
      
      if (response.success) {
        const { user, token } = response.data
        
        // Guardar token en SecureStore
        await SecureStore.setItemAsync(TOKEN_KEY, token)
        
        set({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
          error: null
        })
        
        return { success: true }
      } else {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: response.error
        })
        
        return { success: false, error: response.error }
      }
    } catch (error) {
      const errorMessage = 'Error de conexión'
      
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: errorMessage
      })
      
      return { success: false, error: errorMessage }
    }
  },

  logout: async () => {
    set({ isLoading: true })
    
    try {
      await authService.logout()
      
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: null
      })
    } catch (error) {
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: null
      })
    }
  },

  initialize: async () => {
    set({ isLoading: true })
    
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY)
      
      if (token) {
        // En una implementación real, verificar token con el servidor
        set({
          token,
          isAuthenticated: false, // Mantener false hasta verificar
          isLoading: false
        })
      } else {
        set({ isLoading: false })
      }
    } catch (error) {
      set({ isLoading: false })
    }
  },

  clearError: () => {
    set({ error: null })
  }
}))

export { useAuthStore }