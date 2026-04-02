import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuthStore } from '@store/authStore'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'

function Login() {
  const navigate = useNavigate()
  const { login, isLoading } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    setError
  } = useForm()

  const onSubmit = async (data) => {
    try {
      const result = await login({
        login: data.login,
        password: data.password
      })
      
      if (result.success) {
        navigate('/dashboard')
      } else {
        setError('login', { 
          type: 'server', 
          message: result.error || 'Error al iniciar sesión' 
        })
      }
    } catch (error) {
      setError('login', { 
        type: 'server', 
        message: 'Error inesperado. Intenta nuevamente.' 
      })
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900">
          Iniciar Sesión
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          ¿No tienes cuenta?{' '}
          <Link to="/register" className="font-medium text-primary-600 hover:text-primary-500">
            Regístrate aquí
          </Link>
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        {/* Email/Username */}
        <div>
          <label className="form-label">
            Email o Usuario
          </label>
          <input
            type="text"
            className={`form-input ${errors.login ? 'border-red-300' : ''}`}
            placeholder="Ingresa tu email o nombre de usuario"
            {...register('login', {
              required: 'Email o usuario es requerido',
              minLength: {
                value: 3,
                message: 'Debe tener al menos 3 caracteres'
              }
            })}
          />
          {errors.login && (
            <p className="form-error">{errors.login.message}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <label className="form-label">
            Contraseña
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              className={`form-input pr-10 ${errors.password ? 'border-red-300' : ''}`}
              placeholder="Ingresa tu contraseña"
              {...register('password', {
                required: 'La contraseña es requerida',
                minLength: {
                  value: 6,
                  message: 'La contraseña debe tener al menos 6 caracteres'
                }
              })}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeSlashIcon className="h-5 w-5 text-gray-400" />
              ) : (
                <EyeIcon className="h-5 w-5 text-gray-400" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="form-error">{errors.password.message}</p>
          )}
        </div>

        {/* Remember me & Forgot password */}
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
              Recordarme
            </label>
          </div>

          <div className="text-sm">
            <a href="#" className="font-medium text-primary-600 hover:text-primary-500">
              ¿Olvidaste tu contraseña?
            </a>
          </div>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary w-full flex items-center justify-center"
        >
          {isLoading ? (
            <>
              <div className="loading-spinner h-4 w-4 mr-2"></div>
              Iniciando sesión...
            </>
          ) : (
            'Iniciar Sesión'
          )}
        </button>
      </form>

      {/* Demo credentials */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="text-sm font-medium text-gray-900 mb-2">
          Credenciales de Demo:
        </h4>
        <div className="text-sm text-gray-600 space-y-1">
          <p><strong>Usuario:</strong> demo@fanfutbol.com</p>
          <p><strong>Contraseña:</strong> demo123</p>
        </div>
      </div>
    </div>
  )
}

export default Login