import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

/**
 * HOC para proteger rutas que requieren que el usuario tenga un equipo fantasy.
 * Verifica si el usuario tiene un equipo creado y redirige a /onboarding si no.
 * 
 * IMPORTANTE: Este componente debe estar envuelto en <ProtectedRoute> primero.
 * 
 * @example
 * <ProtectedRoute>
 *   <RequireTeam>
 *     <Dashboard />
 *   </RequireTeam>
 * </ProtectedRoute>
 */
const RequireTeam = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [hasTeam, setHasTeam] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const checkTeam = async () => {
      try {
        const token = localStorage.getItem('fanfutbol_token');
        
        if (!token) {
          setHasTeam(false);
          setLoading(false);
          return;
        }

        const response = await fetch('http://localhost:3001/api/fantasy/my-team', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error('Error al verificar el equipo');
        }

        const result = await response.json();
        
        // Si data es null, el usuario no tiene equipo
        setHasTeam(result.data !== null);
        setLoading(false);
      } catch (err) {
        console.error('Error checking team:', err);
        setError(err.message);
        setLoading(false);
      }
    };

    checkTeam();
  }, []);

  // Mientras se verifica, mostrar un spinner
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Verificando equipo...</p>
        </div>
      </div>
    );
  }

  // Si hubo un error, mostrar mensaje
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md text-center">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  // Si no tiene equipo, redirigir a onboarding
  if (!hasTeam) {
    return <Navigate to="/onboarding" replace />;
  }

  // Si tiene equipo, renderizar el componente hijo
  return children;
};

export default RequireTeam;
