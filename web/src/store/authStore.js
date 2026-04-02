import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authService } from '@services/api'
import toast from 'react-hot-toast'

const useAuthStore = create(
  persist(
    (set, get) => ({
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
            
            // Guardar token en localStorage
            localStorage.setItem(
              import.meta.env.VITE_TOKEN_STORAGE_KEY || 'fanfutbol_token',
              token
            )
            
            set({
              user,
              token,
              isAuthenticated: true,
              isLoading: false,
              error: null
            })
            
            toast.success(`¡Bienvenido, ${user.firstName || user.username}!`)
            return { success: true }
          }
        } catch (error) {
          const errorMessage = error.response?.data?.error || 'Error al iniciar sesión'
          
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: errorMessage
          })
          
          toast.error(errorMessage)
          return { success: false, error: errorMessage }
        }
      },

      register: async (userData) => {
        set({ isLoading: true, error: null })
        
        try {
          const response = await authService.register(userData)
          
          if (response.success) {
            const { user, token } = response.data
            
            // Guardar token en localStorage
            localStorage.setItem(
              import.meta.env.VITE_TOKEN_STORAGE_KEY || 'fanfutbol_token',
              token
            )
            
            set({
              user,
              token,
              isAuthenticated: true,
              isLoading: false,
              error: null
            })
            
            toast.success(`¡Cuenta creada exitosamente! Bienvenido, ${user.firstName || user.username}!`)
            return { success: true }
          }
        } catch (error) {
          const errorMessage = error.response?.data?.error || 'Error al registrarse'
          
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: errorMessage
          })
          
          toast.error(errorMessage)
          return { success: false, error: errorMessage }
        }
      },

      logout: async () => {
        set({ isLoading: true })
        
        try {
          await authService.logout()
          
          // Limpiar estado
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: null
          })
          
          toast.success('Sesión cerrada correctamente')
        } catch (error) {
          // Aunque falle la llamada al backend, limpiar estado local
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: null
          })
          
          toast.error('Error al cerrar sesión')
        }
      },

      refreshProfile: async () => {
        if (!get().isAuthenticated) return
        
        set({ isLoading: true })
        
        try {
          const response = await authService.getProfile()
          
          if (response.success) {
            set({
              user: response.data,
              isLoading: false,
              error: null
            })
          }
        } catch (error) {
          // Si falla el refresh, mantener datos actuales pero marcar error
          set({
            isLoading: false,
            error: 'Error al actualizar perfil'
          })
          
          // Si es error 401, hacer logout
          if (error.response?.status === 401) {
            get().logout()
          }
        }
      },

      updateProfile: (userData) => {
        set((state) => ({
          user: { ...state.user, ...userData }
        }))
      },

      clearError: () => {
        set({ error: null })
      },

      // Inicializar desde localStorage si hay token
      initialize: () => {
        const token = localStorage.getItem(
          import.meta.env.VITE_TOKEN_STORAGE_KEY || 'fanfutbol_token'
        )
        
        if (token) {
          set({ token })
          // Intentar obtener perfil
          get().refreshProfile()
        }
      }
    }),
    {
      name: 'auth-store',
      // Solo persistir datos básicos, no funciones
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      }),
    }
  )
)

export { useAuthStore }