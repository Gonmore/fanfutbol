import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Users, TrendingUp, Target, Award, ChevronRight } from 'lucide-react';
import IdealEleven from '../components/IdealEleven';
import PlayerModal from '../components/PlayerModal';

function Home() {
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);

  const handlePlayerClick = (player) => {
    setSelectedPlayerId(player.playerId);
    setShowPlayerModal(true);
  };

  const handleCloseModal = () => {
    setShowPlayerModal(false);
    setSelectedPlayerId(null);
  };

  const features = [
    {
      icon: <Trophy className="w-8 h-8" />,
      title: "Crea tu Equipo Fantasy",
      description: `Selecciona los mejores jugadores de ${import.meta.env.VITE_LEAGUE_NAME} y compite con tus amigos`
    },
    {
      icon: <TrendingUp className="w-8 h-8" />,
      title: "Gana Puntos Reales",
      description: "Acumula puntos basados en el rendimiento real de tus jugadores en cada jornada"
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: "Ligas Privadas",
      description: "Crea ligas con tus amigos o únete a ligas públicas y demuestra quién es el mejor"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 text-white overflow-hidden h-[180px] flex items-start pt-8">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}></div>
        </div>

        <div className="relative container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-extrabold mb-3">
              Fantasy de {import.meta.env.VITE_LEAGUE_NAME}
            </h1>
          </div>
        </div>

        {/* Wave Divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 0L60 10C120 20 240 40 360 46.7C480 53 600 47 720 43.3C840 40 960 40 1080 46.7C1200 53 1320 67 1380 73.3L1440 80V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0V0Z" fill="white"/>
          </svg>
        </div>
      </div>

      {/* Ideal Eleven Section - Layout Desktop 2 Columnas */}
      <div className="container mx-auto px-4 pt-4 pb-16">
        
        {/* Desktop: 2 columnas | Mobile: 1 columna */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto items-start">
          {/* Columna Izquierda: 11 Ideal */}
          <div className="flex justify-center">
            <IdealEleven 
              onPlayerClick={handlePlayerClick}
              showNavigation={false}
            />
          </div>

          {/* Columna Derecha: Cards de Cómo Funciona (2x2) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow duration-300"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-100 text-blue-600 rounded-full mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 text-sm">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center mt-12">
          <p className="text-gray-600 mb-4">
            ¿Quieres ver el 11 ideal de todas las jornadas y crear tu propio equipo?
          </p>
          <Link
            to="/register"
            className="inline-flex items-center px-8 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors"
          >
            Regístrate Gratis
            <ChevronRight className="ml-2 w-5 h-5" />
          </Link>
        </div>
      </div>

      {/* Stats Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-5xl font-bold mb-2">16</div>
              <div className="text-blue-100 text-lg">Equipos Disponibles</div>
            </div>
            <div>
              <div className="text-5xl font-bold mb-2">314</div>
              <div className="text-blue-100 text-lg">Jugadores Activos</div>
            </div>
            <div>
              <div className="text-5xl font-bold mb-2">23</div>
              <div className="text-blue-100 text-lg">Jornadas Completadas</div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-12 text-center border-2 border-blue-200">
          <Target className="w-16 h-16 text-blue-600 mx-auto mb-6" />
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            ¿Listo para Empezar?
          </h2>
          <p className="text-lg text-gray-600 mb-8">
            Únete a miles de fanáticos del fútbol y demuestra tus conocimientos
          </p>
          <Link
            to="/register"
            className="inline-flex items-center px-8 py-4 bg-blue-600 text-white rounded-lg font-bold text-lg hover:bg-blue-700 transition-all duration-300 transform hover:scale-105 shadow-lg"
          >
            Crear mi Cuenta Gratis
            <ChevronRight className="ml-2 w-6 h-6" />
          </Link>
        </div>
      </div>

      {/* Player Modal */}
      <PlayerModal
        playerId={selectedPlayerId}
        isOpen={showPlayerModal}
        onClose={handleCloseModal}
      />
    </div>
  );
}

export default Home