import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, TrendingUp, Users, Target, ChevronRight, Award, Star } from 'lucide-react';
import IdealEleven from '../components/IdealEleven';
import PlayerModal from '../components/PlayerModal';

function Dashboard() {
  const [user, setUser] = useState(null);
  const [myTeam, setMyTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      if (!token) {
        console.error('No token found');
        return;
      }

      // Cargar datos del usuario
      const userResponse = await fetch('http://localhost:5000/api/users/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!userResponse.ok) {
        throw new Error('Error al cargar datos del usuario');
      }

      const userData = await userResponse.json();
      setUser(userData.data);

      // Cargar equipo fantasy del usuario
      const teamResponse = await fetch('http://localhost:5000/api/fantasy/my-team', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!teamResponse.ok) {
        throw new Error('Error al cargar equipo fantasy');
      }

      const teamData = await teamResponse.json();
      setMyTeam(teamData.data); // Será null si no tiene equipo

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlayerClick = (player) => {
    setSelectedPlayerId(player.playerId);
    setShowPlayerModal(true);
  };

  const handleCloseModal = () => {
    setShowPlayerModal(false);
    setSelectedPlayerId(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            ¡Bienvenido, {user?.name}! 👋
          </h1>
          <p className="text-gray-600">
            Administra tu equipo fantasy y sigue el rendimiento de tus jugadores
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Mi Equipo */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Trophy className="w-8 h-8" />
                    <div>
                      <h2 className="text-2xl font-bold">Mi Equipo Fantasy</h2>
                      {myTeam && <p className="text-blue-100">{myTeam.teamName}</p>}
                    </div>
                  </div>
                  {myTeam && (
                    <div className="text-right">
                      <div className="text-sm text-blue-100">Puntos Totales</div>
                      <div className="text-3xl font-bold">{myTeam.totalPoints}</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6">
                {myTeam ? (
                  // Cuando el usuario tiene equipo
                  <div>
                    {/* Formación */}
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Formación</h3>
                        <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
                          {myTeam.formation || '4-3-3'}
                        </span>
                      </div>
                      
                      {/* Campo de Fútbol - Placeholder */}
                      <div className="bg-gradient-to-b from-green-100 to-green-200 rounded-xl p-8 min-h-[400px] flex items-center justify-center border-2 border-green-300">
                        <div className="text-center text-gray-600">
                          <Target className="w-16 h-16 mx-auto mb-4 text-green-600" />
                          <p className="font-semibold">Visualización del Campo</p>
                          <p className="text-sm mt-2">Próximamente: Vista táctica de tu equipo</p>
                        </div>
                      </div>
                    </div>

                    {/* Botones de Acción */}
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Link
                        to="/onboarding"
                        className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors text-center"
                      >
                        Editar Equipo
                      </Link>
                      <Link
                        to="/players"
                        className="flex-1 px-6 py-3 bg-gray-100 text-gray-900 rounded-lg font-semibold hover:bg-gray-200 transition-colors text-center"
                      >
                        Ver Jugadores
                      </Link>
                    </div>
                  </div>
                ) : (
                  // Cuando el usuario NO tiene equipo
                  <div className="text-center py-12">
                    <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Users className="w-10 h-10 text-blue-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      Aún no tienes un equipo
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Crea tu equipo fantasy y empieza a competir con otros fanáticos
                    </p>
                    <Link
                      to="/onboarding"
                      className="inline-flex items-center px-8 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors"
                    >
                      Crear Mi Equipo
                      <ChevronRight className="ml-2 w-5 h-5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Estadísticas */}
          <div className="space-y-6">
            {/* Stats Card */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
                Mis Estadísticas
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Trophy className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <div className="text-sm text-gray-600">Puntos Totales</div>
                      <div className="text-lg font-bold text-gray-900">
                        {myTeam?.totalPoints || 0}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                      <Star className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <div className="text-sm text-gray-600">Última Jornada</div>
                      <div className="text-lg font-bold text-gray-900">
                        {myTeam?.lastRoundPoints || 0} pts
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Accesos Rápidos</h3>
              
              <div className="space-y-2">
                <Link
                  to="/fixtures"
                  className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors group"
                >
                  <span className="text-gray-700 group-hover:text-blue-600">Ver Fixtures</span>
                  <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600" />
                </Link>

                <Link
                  to="/players"
                  className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors group"
                >
                  <span className="text-gray-700 group-hover:text-blue-600">Buscar Jugadores</span>
                  <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600" />
                </Link>

                <Link
                  to="/leagues"
                  className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors group"
                >
                  <span className="text-gray-700 group-hover:text-blue-600">Mis Ligas</span>
                  <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* 11 Ideal de la Última Jornada */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">11 Ideal de la Última Jornada</h2>
              <p className="text-gray-600">Los jugadores con mejor rendimiento</p>
            </div>
            <Link
              to="/fixtures?tab=ideal-eleven"
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Ver Todas las Jornadas
              <ChevronRight className="ml-1 w-4 h-4" />
            </Link>
          </div>

          <IdealEleven
            onPlayerClick={handlePlayerClick}
            showNavigation={false}
          />
        </div>

        {/* Player Modal */}
        <PlayerModal
          playerId={selectedPlayerId}
          isOpen={showPlayerModal}
          onClose={handleCloseModal}
        />
      </div>
    </div>
  );
}

export default Dashboard