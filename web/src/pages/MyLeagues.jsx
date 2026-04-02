import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fantasyApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const MyLeagues = () => {
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUserLeagues();
  }, []);

  const fetchUserLeagues = async () => {
    try {
      setLoading(true);
      const response = await fantasyApi.getUserLeagues();
      setLeagues(response.data?.data || []);
    } catch (error) {
      console.error('Error fetching user leagues:', error);
      setError('Error al cargar tus ligas');
    } finally {
      setLoading(false);
    }
  };

  const getLeagueTypeLabel = (type) => {
    switch (type) {
      case 'GENERAL':
        return 'Liga General';
      case 'CUSTOM':
        return 'Liga Personalizada';
      case 'PRIVATE':
        return 'Liga Privada';
      case 'TOURNAMENT':
        return 'Torneo';
      default:
        return type;
    }
  };

  const getLeagueTypeColor = (type) => {
    switch (type) {
      case 'GENERAL':
        return 'bg-blue-100 text-blue-800';
      case 'CUSTOM':
        return 'bg-green-100 text-green-800';
      case 'PRIVATE':
        return 'bg-purple-100 text-purple-800';
      case 'TOURNAMENT':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-gray-600">Cargando tus ligas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container-lg">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Mis Ligas
            </h1>
            <p className="text-gray-600">
              Aquí puedes ver todas las ligas en las que participas
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {/* Leagues List */}
          {leagues.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <div className="text-6xl mb-4">🏆</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No estás en ninguna liga aún
              </h3>
              <p className="text-gray-600 mb-6">
                Únete a ligas para competir con otros usuarios
              </p>
              <Link
                to="/leagues"
                className="btn btn-primary"
              >
                Explorar Ligas
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {leagues.map(({ membership, league }) => (
                <div key={league.id} className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-semibold text-gray-900">
                          {league.name}
                        </h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getLeagueTypeColor(league.type)}`}>
                          {getLeagueTypeLabel(league.type)}
                        </span>
                        {league.country && (
                          <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                            {league.country}
                          </span>
                        )}
                      </div>

                      {league.description && (
                        <p className="text-gray-600 text-sm mb-4">
                          {league.description}
                        </p>
                      )}

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <div className="text-gray-500">Mi Posición</div>
                          <div className="font-semibold text-lg">
                            {membership.currentRank || '--'}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-500">Mis Puntos</div>
                          <div className="font-semibold text-lg">
                            {membership.totalPoints?.toFixed(1) || '0.0'}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-500">Participantes</div>
                          <div className="font-semibold text-lg">
                            {league.maxMembers || '--'}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-500">Premio</div>
                          <div className="font-semibold text-lg">
                            {league.prizePool > 0 ? `$${league.prizePool}` : 'Gratis'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                        <div className="text-xs text-gray-500">
                          Te uniste el {new Date(membership.joinedAt).toLocaleDateString('es-ES', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          })}
                        </div>
                        <Link
                          to={`/leagues/${league.id}`}
                          className="btn btn-outline btn-sm"
                        >
                          Ver Liga
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          {leagues.length > 0 && (
            <div className="mt-8 text-center">
              <Link
                to="/leagues"
                className="btn btn-outline"
              >
                Explorar Más Ligas
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyLeagues;