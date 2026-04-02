import React, { useState } from 'react';
import { Trophy, TrendingUp, Clock, Target } from 'lucide-react';

/**
 * Componente IdealEleven - Muestra los 11 mejores jugadores de una jornada
 * 
 * @param {string} round - Número de jornada (opcional, usa última jornada si no se especifica)
 * @param {boolean} showNavigation - Mostrar navegación entre jornadas
 * @param {function} onPlayerClick - Callback al hacer click en un jugador
 */
const IdealEleven = ({ round = null, showNavigation = false, onPlayerClick }) => {
  const [selectedRound, setSelectedRound] = useState(round);
  const [idealEleven, setIdealEleven] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [availableRounds, setAvailableRounds] = useState([]);

  React.useEffect(() => {
    fetchIdealEleven();
    if (showNavigation) {
      fetchAvailableRounds();
    }
  }, [selectedRound]);

  const fetchIdealEleven = async () => {
    try {
      setLoading(true);
      setError(null);

      const endpoint = selectedRound 
        ? `/rounds/${encodeURIComponent(selectedRound)}/ideal-eleven`
        : '/rounds/latest/ideal-eleven';

      const response = await fetch(`${import.meta.env.VITE_API_URL}${endpoint}`, {
        credentials: 'include'
      });

      const data = await response.json();

      if (data.success) {
        console.log('=== FRONTEND RECEIVED ===');
        console.log('Total players received:', data.data.idealEleven.length);
        console.log('Players:', data.data.idealEleven.map(p => ({ name: p.playerName, position: p.playerPosition })));
        setIdealEleven(data.data.idealEleven);
        if (!selectedRound) {
          setSelectedRound(data.data.round);
        }
      } else {
        setError(data.message || 'Error al cargar el 11 ideal');
      }
    } catch (err) {
      console.error('Error fetching ideal eleven:', err);
      setError('Error de conexión al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableRounds = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/rounds`, {
        credentials: 'include'
      });

      const data = await response.json();
      if (data.success) {
        setAvailableRounds(data.data.map(r => r.round));
      }
    } catch (err) {
      console.error('Error fetching rounds:', err);
    }
  };

  const handlePlayerClick = (player) => {
    if (onPlayerClick) {
      onPlayerClick(player);
    }
  };

  const handleRoundChange = (direction) => {
    const currentIndex = availableRounds.indexOf(selectedRound);
    if (direction === 'prev' && currentIndex > 0) {
      setSelectedRound(availableRounds[currentIndex - 1]);
    } else if (direction === 'next' && currentIndex < availableRounds.length - 1) {
      setSelectedRound(availableRounds[currentIndex + 1]);
    }
  };

  const getPointsColor = (points) => {
    if (points >= 10) return 'text-green-600 bg-green-50';
    if (points >= 5) return 'text-yellow-600 bg-yellow-50';
    if (points > 0) return 'text-blue-600 bg-blue-50';
    return 'text-gray-600 bg-gray-50';
  };

  const getPositionBadgeColor = (position) => {
    switch(position) {
      case 'GOALKEEPER': return 'bg-yellow-100 text-yellow-800';
      case 'DEFENDER': return 'bg-blue-100 text-blue-800';
      case 'MIDFIELDER': return 'bg-green-100 text-green-800';
      case 'FORWARD': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPositionLabel = (position) => {
    switch(position) {
      case 'GOALKEEPER': return 'POR';
      case 'DEFENDER': return 'DEF';
      case 'MIDFIELDER': return 'MED';
      case 'FORWARD': return 'DEL';
      default: return position;
    }
  };

  // Organizar jugadores por posición para la formación táctica
  const organizeByFormation = () => {
    if (idealEleven.length === 0) return { goalkeepers: [], defenders: [], midfielders: [], forwards: [] };

    // Debug: ver las posiciones que llegan
    console.log('IdealEleven players:', idealEleven.map(p => ({ name: p.playerName, position: p.playerPosition })));

    const positions = {
      goalkeepers: idealEleven.filter(p => 
        p.playerPosition === 'GOALKEEPER' || 
        p.playerPosition === 'Goalkeeper' || 
        p.playerPosition === 'GK' ||
        p.playerPosition === 'POR'
      ),
      defenders: idealEleven.filter(p => 
        p.playerPosition === 'DEFENDER' || 
        p.playerPosition === 'Defender' ||
        p.playerPosition === 'DEF'
      ),
      midfielders: idealEleven.filter(p => 
        p.playerPosition === 'MIDFIELDER' || 
        p.playerPosition === 'Midfielder' ||
        p.playerPosition === 'MED' ||
        p.playerPosition === 'MID'
      ),
      forwards: idealEleven.filter(p => 
        p.playerPosition === 'FORWARD' || 
        p.playerPosition === 'Forward' ||
        p.playerPosition === 'Attacker' ||
        p.playerPosition === 'DEL' ||
        p.playerPosition === 'FW'
      )
    };

    console.log('Organized positions:', {
      goalkeepers: positions.goalkeepers.length,
      defenders: positions.defenders.length,
      midfielders: positions.midfielders.length,
      forwards: positions.forwards.length
    });

    return positions;
  };

  const positions = organizeByFormation();

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="flex items-center justify-center space-x-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="text-gray-600">Cargando 11 ideal...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="text-center text-red-600">
          <p className="font-semibold">Error</p>
          <p className="text-sm mt-2">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Trophy className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">11 Ideal de la Jornada</h2>
              <p className="text-blue-100 text-sm">{selectedRound}</p>
            </div>
          </div>
          
          {showNavigation && availableRounds.length > 0 && (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleRoundChange('prev')}
                disabled={availableRounds.indexOf(selectedRound) === 0}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                ← Anterior
              </button>
              <button
                onClick={() => handleRoundChange('next')}
                disabled={availableRounds.indexOf(selectedRound) === availableRounds.length - 1}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                Siguiente →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Campo de Fútbol con Formación Táctica */}
      <div className="p-6">
        {idealEleven.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            No hay datos disponibles para esta jornada
          </div>
        ) : (
          <div className="relative w-full mx-auto" style={{ maxWidth: '600px' }}>
            {/* Campo de fútbol con imagen de fondo */}
            <div 
              className="relative rounded-xl overflow-hidden shadow-2xl"
              style={{
                backgroundImage: 'url(/campo.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                height: '450px', // Altura reducida a 450px para mejor proporción
                width: '100%'
              }}
            >
              {/* Overlay oscuro sutil para mejorar contraste */}
              <div className="absolute inset-0 bg-black bg-opacity-10"></div>

              {/* Jugadores organizados en 5 líneas - posicionados correctamente */}
              <div className="absolute inset-0 flex flex-col" style={{ paddingTop: '5%', paddingBottom: '5%' }}>
                {/* Línea superior - espacio pequeño */}
                <div style={{ flex: '0.5', minHeight: '60px' }}></div>

                {/* Línea 4 - DELANTEROS */}
                <div style={{ flex: '1.5' }} className="flex items-center justify-center px-2">
                  <div className="flex gap-1 justify-center items-center w-full">
                    {positions.forwards.map((player) => (
                      <PlayerCard key={player.playerId} player={player} onClick={() => handlePlayerClick(player)} />
                    ))}
                  </div>
                </div>

                {/* Línea 3 - MEDIOCAMPISTAS */}
                <div style={{ flex: '1.5' }} className="flex items-center justify-center px-2">
                  <div className="flex gap-1 justify-center items-center w-full">
                    {positions.midfielders.map((player) => (
                      <PlayerCard key={player.playerId} player={player} onClick={() => handlePlayerClick(player)} />
                    ))}
                  </div>
                </div>

                {/* Línea 2 - DEFENSORES */}
                <div style={{ flex: '1.5' }} className="flex items-center justify-center px-2">
                  <div className="flex gap-1 justify-center items-center w-full">
                    {positions.defenders.map((player) => (
                      <PlayerCard key={player.playerId} player={player} onClick={() => handlePlayerClick(player)} />
                    ))}
                  </div>
                </div>

                {/* Línea 1 - PORTERO */}
                <div style={{ flex: '1.5' }} className="flex items-center justify-center px-2">
                  <div className="flex gap-1 justify-center items-center w-full">
                    {positions.goalkeepers.map((player) => (
                      <PlayerCard key={player.playerId} player={player} onClick={() => handlePlayerClick(player)} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Componente para cada tarjeta de jugador en el campo
const PlayerCard = ({ player, onClick }) => {
  const getPointsColor = (points) => {
    if (points >= 10) return 'bg-green-500';
    if (points >= 5) return 'bg-yellow-500';
    if (points > 0) return 'bg-blue-500';
    return 'bg-gray-500';
  };

  return (
    <div
      onClick={onClick}
      className="relative cursor-pointer transform transition-all duration-300 hover:scale-110 hover:z-10 group flex-shrink-0"
      style={{ 
        width: 'clamp(40px, 14vw, 60px)', // Reducido de 50px-75px a 40px-60px
        minWidth: '40px'
      }}
    >
      {/* Foto del jugador circular con logo del equipo */}
      <div className="relative mx-auto" style={{ width: 'clamp(36px, 12vw, 52px)', height: 'clamp(36px, 12vw, 52px)' }}>
        {/* Foto circular del jugador */}
        <img
          src={player.playerPhoto || '/placeholder-player.png'}
          alt={player.playerName}
          className="w-full h-full object-cover rounded-full"
          style={{ 
            boxShadow: '0 0 0 clamp(2px, 0.8vw, 3px) rgba(255, 255, 255, 0.95), 0 8px 16px rgba(0, 0, 0, 0.3)'
          }}
          onError={(e) => {
            e.target.src = '/placeholder-player.png';
          }}
        />
        {/* Logo del equipo en esquina - responsive */}
        <div className="absolute -top-1 -right-1 rounded-full overflow-hidden"
             style={{ 
               width: 'clamp(16px, 5vw, 24px)', // Reducido de 20px-28px a 16px-24px
               height: 'clamp(16px, 5vw, 24px)',
               backgroundColor: 'rgba(255, 255, 255, 0.6)',
               boxShadow: '0 0 0 2px rgba(255, 255, 255, 0.95), 0 2px 8px rgba(0, 0, 0, 0.3)'
             }}>
          <img
            src={player.teamLogo || '/placeholder-team.png'}
            alt={player.teamName}
            className="w-full h-full object-contain p-0.5"
            onError={(e) => {
              e.target.src = '/placeholder-team.png';
            }}
          />
        </div>
        {/* Badge de puntos - responsive */}
        <div className={`absolute -bottom-1 left-1/2 ${getPointsColor(player.points)} text-white font-bold rounded-full shadow-lg flex items-center space-x-0.5 sm:space-x-1`}
             style={{ 
               fontSize: 'clamp(0.65rem, 2.5vw, 0.75rem)',
               padding: 'clamp(1px, 0.5vw, 2px) clamp(4px, 1.5vw, 8px)',
               transform: 'translateX(-50%)'
             }}>
          <TrendingUp style={{ width: 'clamp(10px, 3vw, 12px)', height: 'clamp(10px, 3vw, 12px)' }} />
          <span>{player.points}</span>
        </div>
      </div>
      
      {/* Nombre del jugador - responsive */}
      <div className="mt-1 text-center">
        <p className="text-white font-bold drop-shadow-lg truncate px-1" 
           style={{ 
             textShadow: '1px 1px 3px rgba(0,0,0,0.8)',
             fontSize: 'clamp(0.6rem, 2.2vw, 0.75rem)'
           }}>
          {player.playerName.split(' ').pop()}
        </p>
      </div>

      {/* Tooltip en hover */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
        <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 shadow-xl whitespace-nowrap">
          <p className="font-bold">{player.playerName}</p>
          <p className="text-gray-300">{player.teamName}</p>
          <div className="flex items-center justify-between gap-4 mt-1 text-gray-400">
            <span>⚽ {player.stats.goals}</span>
            <span>🎯 {player.stats.assists}</span>
            <span>⏱️ {player.stats.minutesPlayed}'</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IdealEleven;
