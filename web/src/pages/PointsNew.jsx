import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fantasyApi } from '../services/api';
import { toast } from 'react-hot-toast';
import ProfessionalFootballField from '../components/ProfessionalFootballField';
import PlayerModal from '../components/PlayerModal';
import { 
  ChartBarIcon,
  ArrowLeftIcon,
  CalendarIcon,
  TrophyIcon,
  UserGroupIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';

const PointsNew = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  
  // Vista: 'totals' o 'round-detail'
  const [view, setView] = useState('totals');
  
  // Datos
  const [myTeam, setMyTeam] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [roundPoints, setRoundPoints] = useState({}); // Mapa de roundNumber -> points
  const [selectedRound, setSelectedRound] = useState(null);
  const [roundData, setRoundData] = useState(null);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);
  const [selectedPlayerStats, setSelectedPlayerStats] = useState(null);
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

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

      setMyTeam(myTeamData);
      console.log('My team loaded:', myTeamData);

      // Cargar rondas disponibles
      const roundsResponse = await fantasyApi.getRounds();
      console.log('Rounds response:', roundsResponse);
      
      // El backend devuelve { success: true, data: { rounds: [...] } }
      let roundsData = [];
      if (roundsResponse.data?.data?.rounds) {
        roundsData = roundsResponse.data.data.rounds;
      } else if (roundsResponse.data?.rounds) {
        roundsData = roundsResponse.data.rounds;
      } else if (Array.isArray(roundsResponse.data?.data)) {
        roundsData = roundsResponse.data.data;
      } else if (Array.isArray(roundsResponse.data)) {
        roundsData = roundsResponse.data;
      }
      
      console.log('Rounds data extracted:', roundsData);
      
      // Validar que sea un array
      if (!Array.isArray(roundsData)) {
        console.error('Rounds data is not an array:', roundsData);
        toast.error('Error: formato de datos de rondas inválido');
        setLoading(false);
        return;
      }
      
      // Filtrar solo rondas que tengan número y nombre
      const validRounds = roundsData.filter(r => {
        const hasNumber = r.number !== undefined && r.number !== null;
        const hasName = r.name !== undefined && r.name !== null && r.name !== '';
        
        if (!hasNumber || !hasName) {
          console.warn('Skipping invalid round:', r);
        }
        
        return hasNumber && hasName;
      });
      
      // Ordenar rondas de más reciente a más antigua por fecha de inicio
      const sortedRounds = validRounds.sort((a, b) => {
        // Ordenar por fecha de inicio (descendente = más reciente primero)
        const dateA = a.startDate ? new Date(a.startDate).getTime() : 0;
        const dateB = b.startDate ? new Date(b.startDate).getTime() : 0;
        
        // Si no hay fechas, ordenar por número descendente
        if (dateA === 0 && dateB === 0) {
          return b.number - a.number;
        }
        
        return dateB - dateA; // Descendente
      });
      
      console.log('Valid rounds loaded:', sortedRounds.length, sortedRounds);
      setRounds(sortedRounds);

      // Cargar puntos de cada ronda en background (no bloqueante)
      loadRoundPoints(myTeamData.id, sortedRounds);

    } catch (error) {
      console.error('Error loading initial data:', error);
      toast.error('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const loadRoundPoints = async (teamId, roundsList) => {
    // Cargar puntos de forma asíncrona para cada ronda
    const pointsMap = {};
    
    for (const round of roundsList) {
      try {
        const response = await fantasyApi.getTeamRoundData(teamId, round.number);
        const data = response.data?.data || response.data;
        
        if (data && data.weekPoints !== undefined) {
          pointsMap[round.number] = data.weekPoints;
        }
      } catch (error) {
        // Marcar rondas sin datos como null (serán filtradas)
        // 404 es esperado si no hay historial de esa ronda
        pointsMap[round.number] = null;
      }
    }
    
    setRoundPoints(pointsMap);
  };

  const loadRoundDetail = async (round) => {
    if (!myTeam || !round) return;

    // Validar que la ronda tenga número
    if (!round.number && round.number !== 0) {
      console.error('Round does not have a number:', round);
      toast.error('Esta ronda no tiene datos disponibles');
      return;
    }

    try {
      setLoading(true);
      
      console.log('Loading round detail:', { roundName: round.name, roundNumber: round.number });
      const response = await fantasyApi.getTeamRoundData(myTeam.id, round.number);
      const data = response.data?.data || response.data;
      
      setRoundData(data);
      setSelectedRound(round);
      setView('round-detail');

    } catch (error) {
      console.error('Error loading round data:', error);
      toast.error('Error al cargar los datos de la ronda');
    } finally {
      setLoading(false);
    }
  };

  const backToTotals = () => {
    setView('totals');
    setSelectedRound(null);
    setRoundData(null);
  };

  const handlePlayerClick = (player) => {
    // Si el jugador tiene stats de la ronda, mostrar modal pequeño con stats
    if (player.stats) {
      setSelectedPlayerStats({ ...player.stats, playerName: player.name, points: player.finalPoints });
      setIsStatsModalOpen(true);
    } else {
      // Si no tiene stats, mostrar modal completo
      setSelectedPlayer(player);
      setIsPlayerModalOpen(true);
    }
  };

  const getPlayersForField = () => {
    if (!roundData || !roundData.lineup) return [];
    
    return roundData.lineup
      .filter(p => p.player)
      .map(playerData => {
        const player = playerData.player;
        
        return {
          id: player.id,
          name: player.name,
          position: player.position,
          photo: player.photo,
          team: player.team,
          isStarting: true,
          isCaptain: playerData.isCaptain || false,
          isViceCaptain: playerData.isViceCaptain || false,
          points: playerData.points || 0,
          finalPoints: playerData.finalPoints || playerData.points || 0,
          multiplier: playerData.multiplier || 1,
          stats: playerData.stats
        };
      });
  };

  if (loading && !myTeam) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  // VISTA: PUNTOS TOTALES
  if (view === 'totals') {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center space-x-2 sm:space-x-3">
              <TrophyIcon className="h-6 w-6 sm:h-8 sm:w-8 text-yellow-500" />
              <span>Mis Puntos</span>
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-gray-600 truncate">
              {myTeam?.teamName || myTeam?.name}
            </p>
          </div>

          {/* Resumen de Puntos Totales */}
          <div className="bg-gradient-to-br from-blue-600 to-purple-700 rounded-lg shadow-xl p-6 sm:p-8 mb-6 sm:mb-8 text-white">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <h2 className="text-sm sm:text-lg font-semibold mb-2 opacity-90">Puntos Acumulados</h2>
                <div className="text-4xl sm:text-6xl font-bold mb-2">
                  {myTeam?.totalPoints || 0}
                </div>
                <p className="text-xs sm:text-sm opacity-75">
                  Total de puntos en todas las jornadas
                </p>
              </div>
              <ChartBarIcon className="h-16 w-16 sm:h-24 sm:w-24 opacity-30 flex-shrink-0 ml-4" />
            </div>

            {myTeam && (
              <div className="grid grid-cols-3 gap-3 sm:gap-6 mt-6 sm:mt-8 pt-6 sm:pt-8 border-t border-white/20">
                <div>
                  <div className="text-xl sm:text-3xl font-bold">{myTeam.budget || 0}M</div>
                  <div className="text-xs sm:text-sm opacity-75">Presupuesto</div>
                </div>
                <div>
                  <div className="text-xl sm:text-3xl font-bold">{myTeam.teamValue || 0}M</div>
                  <div className="text-xs sm:text-sm opacity-75">Valor Equipo</div>
                </div>
                <div>
                  <div className="text-xl sm:text-3xl font-bold">{myTeam.playerCount || 0}</div>
                  <div className="text-xs sm:text-sm opacity-75">Jugadores</div>
                </div>
              </div>
            )}
          </div>

          {/* Lista de Rondas */}
          <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center space-x-2">
              <CalendarIcon className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
              <span>Historial de Jornadas</span>
            </h2>

            {loading ? (
              <div className="py-12 text-center">
                <LoadingSpinner />
              </div>
            ) : (
              (() => {
                const roundsWithData = rounds.filter(round => 
                  roundPoints[round.number] !== null && roundPoints[round.number] !== undefined
                );
                
                return roundsWithData.length === 0 ? (
                  <div className="py-12 px-6 text-center">
                    <CalendarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">
                      Historial no disponible
                    </h3>
                    <p className="text-gray-500 mb-4">
                      El historial de puntos por jornada aún no está disponible.
                    </p>
                    <p className="text-sm text-gray-400">
                      El sistema guardará automáticamente tu historial a medida que completes jornadas.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {roundsWithData.map((round) => (
                  <div
                    key={round.id}
                    onClick={() => loadRoundDetail(round)}
                    className="flex items-center justify-between p-4 bg-gray-50 hover:bg-blue-50 rounded-lg cursor-pointer transition-all border border-gray-200 hover:border-blue-300 group"
                  >
                    <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                      <div className={`flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-bold text-base sm:text-lg ${
                        round.isCurrent 
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-200 text-gray-600'
                      }`}>
                        {round.number}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 text-sm sm:text-base truncate">
                          {round.name || `Jornada ${round.number}`}
                        </h3>
                        <div className="flex items-center space-x-2 mt-1">
                          {round.isCurrent && (
                            <span className="text-xs sm:text-sm text-green-600 font-medium">● En curso</span>
                          )}
                          {round.status === 'COMPLETED' && (
                            <span className="text-xs sm:text-sm text-gray-600">✓ Finalizada</span>
                          )}
                          {round.status === 'PENDING' && (
                            <span className="text-xs sm:text-sm text-blue-600">Próxima</span>
                          )}
                          {/* Mostrar fecha en mobile inline */}
                          {round.startDate && (
                            <span className="text-xs text-gray-500 sm:hidden">
                              • {new Date(round.startDate).toLocaleDateString('es-ES', {
                                day: '2-digit',
                                month: 'short'
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      {/* Puntos de la jornada */}
                      {roundPoints[round.number] !== undefined && (
                        <div className="text-right">
                          <div className="text-xs text-gray-500">Puntos</div>
                          <div className="text-lg sm:text-xl font-bold text-blue-600">
                            {roundPoints[round.number]}
                          </div>
                        </div>
                      )}
                      
                      {/* Fecha solo en desktop */}
                      <div className="text-right hidden sm:block">
                        <div className="text-xs text-gray-500">Fecha</div>
                        <div className="text-sm font-medium text-gray-700">
                          {round.startDate ? new Date(round.startDate).toLocaleDateString('es-ES', {
                            day: '2-digit',
                            month: 'short'
                          }) : '-'}
                        </div>
                      </div>
                      <ChevronRightIcon className="h-5 w-5 text-gray-400 group-hover:text-blue-600 flex-shrink-0" />
                    </div>
                  </div>
                ))}
              </div>
                );
              })()
            )}
          </div>
        </div>
      </div>
    );
  }

  // VISTA: DETALLE DE RONDA
  if (view === 'round-detail' && selectedRound && roundData) {
    const playersWithData = getPlayersForField();

    return (
      <div className="min-h-screen bg-gray-50 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header con botón de regreso */}
          <div className="mb-6 sm:mb-8">
            <button
              onClick={backToTotals}
              className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 mb-3 sm:mb-4 transition-colors text-sm sm:text-base"
            >
              <ArrowLeftIcon className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="font-medium">Volver a Puntos Totales</span>
            </button>

            <h1 className="text-xl sm:text-3xl font-bold text-gray-900 flex items-center space-x-2 sm:space-x-3">
              <ChartBarIcon className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
              <span className="truncate">{selectedRound.name || `Jornada ${selectedRound.number}`}</span>
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-gray-600 truncate">
              {myTeam?.teamName || myTeam?.name}
            </p>
          </div>

          {/* Estadísticas de la ronda */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow p-4 sm:p-6 text-white">
              <div className="text-2xl sm:text-4xl font-bold mb-1 sm:mb-2">
                {roundData.weekPoints || 0}
              </div>
              <div className="text-xs sm:text-sm opacity-90">Puntos Jornada</div>
            </div>

            <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg shadow p-4 sm:p-6 text-white">
              <div className="text-2xl sm:text-4xl font-bold mb-1 sm:mb-2">
                {roundData.totalPoints || 0}
              </div>
              <div className="text-xs sm:text-sm opacity-90">Acumulados</div>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow p-4 sm:p-6 text-white">
              <div className="text-2xl sm:text-4xl font-bold mb-1 sm:mb-2">
                {roundData.summary?.captainPoints || 0}
              </div>
              <div className="text-xs sm:text-sm opacity-90">Capitán</div>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow p-4 sm:p-6 text-white">
              <div className="text-2xl sm:text-4xl font-bold mb-1 sm:mb-2">
                {roundData.summary?.playersPlayed || 0}
              </div>
              <div className="text-xs sm:text-sm opacity-90">Jugaron</div>
            </div>
          </div>

          {/* Formación táctica */}
          {playersWithData.length > 0 ? (
            <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">
                Titulares - Jornada {selectedRound.name}
              </h2>
              
              <ProfessionalFootballField
                selectedPlayers={playersWithData}
                onPlayerClick={handlePlayerClick}
                showLivePoints={true}
                editable={false}
              />

              {roundData.formation && (
                <div className="mt-6 text-center">
                  <span className="inline-block px-4 py-2 bg-gray-100 rounded-lg text-sm font-semibold text-gray-700">
                    Formación: {roundData.formation}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow p-12 text-center mb-8">
              <ChartBarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                No hay datos de titulares
              </h2>
              <p className="text-gray-600">
                No hay información de la alineación para esta jornada
              </p>
            </div>
          )}

          {/* Banco de suplentes */}
          {roundData.bench && roundData.bench.length > 0 && (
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
                          <div className="text-2xl font-bold text-gray-700">
                            {playerData.points || 0}
                          </div>
                          <div className="text-xs text-gray-500">Puntos</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  {/* Player Modal */}
  {isPlayerModalOpen && selectedPlayer && (
    <PlayerModal
      playerId={selectedPlayer.id}
      isOpen={isPlayerModalOpen}
      onClose={() => setIsPlayerModalOpen(false)}
      round={selectedRound?.name}
      readOnly={true}
    />
  )}

  {/* Stats Modal Pequeño */}
  {isStatsModalOpen && selectedPlayerStats && (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full mx-auto overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">{selectedPlayerStats.playerName}</h3>
            <button
              onClick={() => setIsStatsModalOpen(false)}
              className="p-1 hover:bg-white/20 rounded-full transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="text-center mt-2">
            <div className="text-3xl font-bold">{selectedPlayerStats.points || 0}</div>
            <div className="text-sm opacity-90">Puntos en la jornada</div>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{selectedPlayerStats.minutesPlayed || 0}'</div>
              <div className="text-xs text-gray-600">Minutos</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{selectedPlayerStats.goals || 0}</div>
              <div className="text-xs text-gray-600">Goles</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">{selectedPlayerStats.assists || 0}</div>
              <div className="text-xs text-gray-600">Asistencias</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{selectedPlayerStats.yellowCards || 0}</div>
              <div className="text-xs text-gray-600">T. Amarillas</div>
            </div>
          </div>

          {(selectedPlayerStats.redCards > 0 || selectedPlayerStats.cleanSheet || selectedPlayerStats.saves > 0) && (
            <div className="border-t pt-3">
              <div className="grid grid-cols-3 gap-2">
                {selectedPlayerStats.redCards > 0 && (
                  <div className="text-center p-2 bg-red-50 rounded">
                    <div className="text-lg font-bold text-red-600">{selectedPlayerStats.redCards}</div>
                    <div className="text-xs text-gray-600">T. Rojas</div>
                  </div>
                )}
                {selectedPlayerStats.cleanSheet && (
                  <div className="text-center p-2 bg-green-50 rounded">
                    <div className="text-lg font-bold text-green-600">✓</div>
                    <div className="text-xs text-gray-600">Valla Invicta</div>
                  </div>
                )}
                {selectedPlayerStats.saves > 0 && (
                  <div className="text-center p-2 bg-blue-50 rounded">
                    <div className="text-lg font-bold text-blue-600">{selectedPlayerStats.saves}</div>
                    <div className="text-xs text-gray-600">Atajadas</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {selectedPlayerStats.fixture && (
            <div className="border-t pt-3">
              <div className="text-center text-sm text-gray-600">
                <div className="flex items-center justify-center space-x-2">
                  <span>{selectedPlayerStats.fixture.homeTeam?.name || 'Local'}</span>
                  <span className="font-bold">{selectedPlayerStats.fixture.homeScore ?? 0} - {selectedPlayerStats.fixture.awayScore ?? 0}</span>
                  <span>{selectedPlayerStats.fixture.awayTeam?.name || 'Visitante'}</span>
                </div>
                <div className="mt-1 text-xs">
                  {new Date(selectedPlayerStats.fixture.date).toLocaleDateString('es-ES', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )}

  return null;
};

export default PointsNew;
