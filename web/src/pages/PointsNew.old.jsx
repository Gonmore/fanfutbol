import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fantasyApi } from '../services/api';
import { toast } from 'react-hot-toast';
import ProfessionalFootballField from '../components/ProfessionalFootballField';
import { 
  ChartBarIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';

const PointsNew = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  
  // Selectores
  const [rounds, setRounds] = useState([]);
  const [selectedRound, setSelectedRound] = useState(null);
  const [selectedTeam, setSelectedTeam] = useState(null);
  
  // Datos de la ronda seleccionada
  const [roundData, setRoundData] = useState(null);
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (selectedTeam) {
      loadRoundData();
    }
  }, [selectedTeam, selectedRound]);

  const loadInitialData = async () => {
    try {
      setLoading(true);

      // Cargar mi equipo
      const teamResponse = await fantasyApi.getMyTeam();
      const myTeamData = teamResponse.data?.data || teamResponse.data;
      
      if (!myTeamData || !myTeamData.id) {
        toast.error('No tienes un equipo creado');
        setLoading(false);
        return;
      }

      setSelectedTeam(myTeamData);
      console.log('My team loaded:', myTeamData);

      // Cargar rondas disponibles
      const roundsResponse = await fantasyApi.getRounds();
      const roundsData = roundsResponse.data?.rounds || roundsResponse.data?.data || [];
      
      // Ordenar rondas por número para navegación correcta
      const sortedRounds = roundsData.sort((a, b) => {
        // Intentar ordenar por número si existe
        if (a.number !== undefined && b.number !== undefined) {
          return a.number - b.number;
        }
        // Si no, ordenar por nombre (con validación)
        const nameA = a.name || '';
        const nameB = b.name || '';
        return nameA.localeCompare(nameB);
      });
      
      setRounds(sortedRounds);

      // NO seleccionar ninguna ronda por defecto - mostrar totales
      setSelectedRound(null);

    } catch (error) {
      console.error('Error loading initial data:', error);
      toast.error('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const loadRoundData = async () => {
    if (!selectedTeam) return;

    try {
      setLoading(true);

      // Si no hay ronda seleccionada, mostrar datos totales del equipo
      if (!selectedRound || !selectedRound.name) {
        setRoundData({
          team: selectedTeam,
          round: 'Total',
          weekPoints: selectedTeam.totalPoints || 0,
          totalPoints: selectedTeam.totalPoints || 0,
          lineup: selectedTeam.players || [],
          bench: [],
          formation: selectedTeam.formation || '4-3-3',
          summary: {
            lineupPoints: selectedTeam.totalPoints || 0,
            benchPoints: 0,
            captainPoints: 0,
            playersPlayed: selectedTeam.playerCount || 0
          }
        });
        setLoading(false);
        return;
      }

      // Validar que la ronda tenga un nombre válido antes de llamar al endpoint
      if (!selectedRound.name || selectedRound.name === 'undefined') {
        console.warn('Invalid round name:', selectedRound);
        setLoading(false);
        return;
      }

      // Llamar al endpoint de ronda específica
      const response = await fantasyApi.getTeamRoundData(selectedTeam.id, selectedRound.name);
      setRoundData(response.data?.data || response.data);

    } catch (error) {
      console.error('Error loading round data:', error);
      
      // Si no hay datos, mostrar estructura vacía
      setRoundData({
        team: selectedTeam,
        round: selectedRound?.name,
        weekPoints: 0,
        lineup: [],
        bench: [],
        summary: {
          lineupPoints: 0,
          benchPoints: 0,
          captainPoints: 0,
          playersPlayed: 0
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const navigateRound = (direction) => {
    if (!rounds || rounds.length === 0) return;

    // Si no hay ronda seleccionada, ir a la primera o última según dirección
    if (!selectedRound) {
      if (direction === 'next' && rounds.length > 0) {
        setSelectedRound(rounds[0]); // Primera ronda
      }
      return;
    }

    const currentIndex = rounds.findIndex(r => r.id === selectedRound.id);
    let newIndex = currentIndex;

    if (direction === 'prev' && currentIndex > 0) {
      newIndex = currentIndex - 1;
    } else if (direction === 'next' && currentIndex < rounds.length - 1) {
      newIndex = currentIndex + 1;
    }

    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < rounds.length) {
      setSelectedRound(rounds[newIndex]);
    }
  };

  const handlePlayerClick = (player) => {
    if (!roundData || !roundData.lineup) return;
    
    // Buscar el jugador en lineup o bench para obtener sus stats
    const playerData = roundData.lineup.find(p => p.playerId === player.id || p.player?.id === player.id) ||
                      roundData.bench?.find(p => p.playerId === player.id || p.player?.id === player.id);
    
    setSelectedPlayer(playerData || player);
  };

  const handleClosePlayerModal = () => {
    setSelectedPlayer(null);
  };

  // Preparar jugadores para la cancha
  const getPlayersForField = () => {
    if (!roundData || !roundData.lineup) {
      console.log('No round data or lineup:', { roundData });
      return [];
    }
    
    console.log('Round data lineup:', roundData.lineup);
    
    const playersForField = roundData.lineup.map(playerData => {
      // Si playerData tiene un objeto 'player' anidado (datos de ronda histórica)
      if (playerData.player) {
        return {
          ...playerData.player,
          points: playerData.points,
          finalPoints: playerData.finalPoints,
          isCaptain: playerData.isCaptain,
          isViceCaptain: playerData.isViceCaptain,
          multiplier: playerData.multiplier,
          stats: playerData.stats
        };
      }
      
      // Si playerData ya tiene los datos del jugador directamente (vista total)
      return {
        ...playerData,
        points: playerData.totalPoints || 0,
        finalPoints: playerData.totalPoints || 0
      };
    });
    
    console.log('Players prepared for field:', playersForField);
    return playersForField;
  };

  if (loading && !roundData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  const playersWithData = getPlayersForField();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center space-x-3">
            <ChartBarIcon className="h-8 w-8 text-blue-600" />
            <span>Mis Puntos</span>
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            {selectedTeam?.teamName || selectedTeam?.name} - Revisa tu rendimiento en cada jornada
          </p>
        </div>

        {/* Selector de Ronda */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <label className="block text-sm font-medium text-gray-700">
                <ClockIcon className="inline-block h-5 w-5 mr-2" />
                Seleccionar Jornada
              </label>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigateRound('prev')}
                disabled={!selectedRound || rounds.findIndex(r => r.id === selectedRound.id) === 0}
                className="p-2 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                <ArrowLeftIcon className="h-5 w-5 text-gray-700" />
              </button>

              <div className="text-center px-6 py-3 bg-blue-50 border border-blue-200 rounded-lg min-w-[200px]">
                <div className="font-bold text-lg text-blue-900">
                  {selectedRound ? `Jornada ${selectedRound.name}` : 'Puntos Totales'}
                </div>
                <div className="text-xs text-blue-600">
                  {selectedRound?.isCurrent ? 'En curso' : selectedRound ? 'Finalizada' : 'Acumulado'}
                </div>
              </div>

              <button
                onClick={() => navigateRound('next')}
                disabled={selectedRound && rounds.findIndex(r => r.id === selectedRound.id) === rounds.length - 1}
                className="p-2 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                <ArrowRightIcon className="h-5 w-5 text-gray-700" />
              </button>

              {selectedRound && (
                <button
                  onClick={() => setSelectedRound(null)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                >
                  Ver Total
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Estadísticas de la ronda */}
        {roundData && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow p-6 text-white">
              <div className="text-4xl font-bold mb-2">
                {roundData.weekPoints || 0}
              </div>
              <div className="text-sm opacity-90">
                {selectedRound ? 'Puntos de la Jornada' : 'Puntos Totales'}
              </div>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow p-6 text-white">
              <div className="text-4xl font-bold mb-2">
                {roundData.summary?.captainPoints || 0}
              </div>
              <div className="text-sm opacity-90">Puntos del Capitán</div>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow p-6 text-white">
              <div className="text-4xl font-bold mb-2">
                {roundData.summary?.playersPlayed || selectedTeam?.playerCount || 0}
              </div>
              <div className="text-sm opacity-90">
                {selectedRound ? 'Jugadores que Jugaron' : 'Jugadores en Plantilla'}
              </div>
            </div>

            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow p-6 text-white">
              <div className="text-4xl font-bold mb-2">
                {selectedTeam?.totalPoints || roundData.totalPoints || 0}
              </div>
              <div className="text-sm opacity-90">Puntos Acumulados</div>
            </div>
          </div>
        )}

        {/* Formación táctica con puntos de la ronda */}
        {roundData && playersWithData.length > 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Titulares - {selectedRound ? `Jornada ${selectedRound.name}` : 'Puntos Totales'}
            </h2>
            
            <ProfessionalFootballField
              selectedPlayers={playersWithData}
              onPlayerClick={handlePlayerClick}
              showLivePoints={true}
              editable={false}
            />

            {/* Formación */}
            {roundData.formation && (
              <div className="mt-6 text-center">
                <span className="inline-block px-4 py-2 bg-gray-100 rounded-lg text-sm font-semibold text-gray-700">
                  Formación: {roundData.formation}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <ChartBarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No hay datos disponibles
            </h2>
            <p className="text-gray-600">
              No hay información para esta combinación de equipo y jornada
            </p>
          </div>
        )}

        {/* Banco de suplentes */}
        {roundData?.bench && roundData.bench.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center space-x-2">
              <UserGroupIcon className="h-6 w-6 text-gray-600" />
              <span>Banco de Suplentes</span>
              <span className="text-sm text-gray-500 font-normal">({roundData.bench.length})</span>
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {roundData.bench.map((playerData, index) => {
                const player = playerData.player || playerData;
                return (
                  <div
                    key={playerData.playerId || player.id || index}
                    onClick={() => handlePlayerClick(player)}
                    className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 cursor-pointer hover:shadow-md transition-all border border-gray-200"
                  >
                    <div className="flex items-center space-x-3">
                      {player?.photo && (
                        <img
                          src={player.photo}
                          alt={player.name}
                          className="w-12 h-12 rounded-full object-cover border-2 border-white shadow"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-sm truncate">
                          {player?.name || 'Jugador'}
                        </p>
                        <p className="text-xs text-gray-500">{player?.position}</p>
                        {player?.team && (
                          <p className="text-xs text-gray-400 truncate">{player.team.name}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="mt-3 flex items-center justify-between">
                      <div className="text-center flex-1">
                        <p className="text-lg font-bold text-blue-600">
                          {playerData.finalPoints !== undefined ? playerData.finalPoints : 
                           playerData.points !== undefined ? playerData.points :
                           player?.totalPoints || 0}
                        </p>
                        <p className="text-xs text-gray-500">Puntos</p>
                      </div>
                      <div className="text-center flex-1">
                        <p className="text-sm font-semibold text-gray-700">${player?.price || 0}M</p>
                        <p className="text-xs text-gray-500">Valor</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Modal de detalles del jugador */}
      {selectedPlayer && (
        <PlayerStatsModal
          player={selectedPlayer}
          onClose={handleClosePlayerModal}
        />
      )}
    </div>
  );
};

// Modal para mostrar estadísticas detalladas del jugador
const PlayerStatsModal = ({ player, onClose }) => {
  const stats = player.stats;
  const playerInfo = player.player || player;
  
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="fixed inset-0 bg-black opacity-50" onClick={onClose}></div>
        
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full p-6">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl"
          >
            ✕
          </button>

          {/* Header del jugador */}
          <div className="flex items-center space-x-4 mb-6">
            {playerInfo.photo && (
              <img
                src={playerInfo.photo}
                alt={playerInfo.name}
                className="w-20 h-20 rounded-full object-cover border-2 border-gray-200"
              />
            )}
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {playerInfo.name}
              </h2>
              <p className="text-gray-600">
                {playerInfo.team?.name || playerInfo.team} • {playerInfo.position}
              </p>
              {player.isCaptain && (
                <span className="inline-block mt-1 px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-semibold">
                  👑 Capitán
                </span>
              )}
              {player.isViceCaptain && (
                <span className="inline-block mt-1 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-semibold">
                  ⭐ Vicecapitán
                </span>
              )}
            </div>
          </div>

          {/* Puntos */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-blue-600">
                {player.points || 0}
              </div>
              <div className="text-sm text-gray-600 mt-1">Puntos base</div>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-purple-600">
                x{player.multiplier || 1}
              </div>
              <div className="text-sm text-gray-600 mt-1">Multiplicador</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-green-600">
                {player.finalPoints || player.points || 0}
              </div>
              <div className="text-sm text-gray-600 mt-1">Puntos totales</div>
            </div>
          </div>

          {/* Estadísticas del partido */}
          {stats ? (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Estadísticas de la Jornada
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                <StatItem label="Minutos jugados" value={stats.minutesPlayed || 0} />
                <StatItem label="Goles" value={stats.goals || 0} emoji="⚽" />
                <StatItem label="Asistencias" value={stats.assists || 0} emoji="🎯" />
                <StatItem label="Tarjetas amarillas" value={stats.yellowCards || 0} emoji="🟨" />
                <StatItem label="Tarjetas rojas" value={stats.redCards || 0} emoji="🟥" />
                <StatItem 
                  label="Valla invicta" 
                  value={stats.cleanSheet ? 'Sí' : 'No'} 
                  emoji={stats.cleanSheet ? '🛡️' : ''} 
                />
                {stats.saves !== undefined && (
                  <StatItem label="Atajadas" value={stats.saves || 0} emoji="🧤" />
                )}
                {stats.penaltiesSaved !== undefined && (
                  <StatItem label="Penales atajados" value={stats.penaltiesSaved || 0} emoji="🥅" />
                )}
                {stats.ownGoals !== undefined && stats.ownGoals > 0 && (
                  <StatItem label="Autogoles" value={stats.ownGoals} emoji="😢" />
                )}
              </div>

              {/* Partido */}
              {stats.fixture && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Partido</h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-center">
                      <div className="font-semibold text-gray-900">
                        {stats.fixture.homeTeam} {stats.fixture.homeScore} - {stats.fixture.awayScore} {stats.fixture.awayTeam}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {stats.fixture.status}
                      </div>
                      {stats.fixture.date && (
                        <div className="text-xs text-gray-500 mt-1">
                          {new Date(stats.fixture.date).toLocaleDateString('es-ES', {
                            day: 'numeric',
                            month: 'long'
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <ClockIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">
                No hay estadísticas disponibles para este jugador en esta jornada
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Componente para mostrar un stat individual
const StatItem = ({ label, value, emoji }) => (
  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
    <span className="text-sm text-gray-600">{label}</span>
    <span className="text-lg font-semibold text-gray-900">
      {emoji && <span className="mr-2">{emoji}</span>}
      {value}
    </span>
  </div>
);

export default PointsNew;
