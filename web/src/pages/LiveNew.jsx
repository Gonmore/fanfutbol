import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { liveService, fantasyApi } from '../services/api';
import { toast } from 'react-hot-toast';
import ProfessionalFootballField from '../components/ProfessionalFootballField';
import { 
  FireIcon,
  ChartBarIcon,
  ClockIcon,
  ArrowPathIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';

const LiveNew = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  
  // Estado para puntos en vivo del equipo
  const [myTeam, setMyTeam] = useState(null);
  const [livePoints, setLivePoints] = useState(null);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  
  // Estado para partidos en vivo
  const [currentMatches, setCurrentMatches] = useState({
    live: [],
    upcoming: [],
    finished: []
  });

  useEffect(() => {
    loadLiveData();
  }, []);

  // Auto-refresh cada 15 segundos
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      loadLiveData(true); // silent refresh
    }, 15000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const loadLiveData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      // Cargar mi equipo
      const teamResponse = await fantasyApi.getMyTeam();
      const team = teamResponse.data?.data || teamResponse.data;
      
      console.log('Team loaded:', team);
      
      if (team && team.id) {
        setMyTeam(team);
        
        // Intentar cargar puntos en vivo del equipo
        let pointsData = null;
        let hasActiveGameDay = false;
        
        try {
          const pointsResponse = await liveService.getMyPoints(team.id);
          pointsData = pointsResponse.data || pointsResponse;
          console.log('Live points loaded:', pointsData);
          
          // Verificar si hay gameDay activo
          if (pointsData?.gameDay && pointsData.gameDay.status !== 'COMPLETED') {
            hasActiveGameDay = true;
            setLivePoints(pointsData);
          }
        } catch (error) {
          console.log('No live points available:', error);
        }

        // Siempre cargar partidos del día, independientemente de si hay jornada activa
        try {
          const matchesResponse = await liveService.getCurrentMatches();
          const matches = matchesResponse.data || matchesResponse;
          
          setCurrentMatches({
            live: matches.live || [],
            upcoming: matches.upcoming || [],
            finished: matches.finished || []
          });

          // Solo redirigir si no hay partidos disponibles Y no hay jornada activa
          const hasMatches = (matches.live?.length || 0) + (matches.upcoming?.length || 0) + (matches.finished?.length || 0) > 0;
          
          if (!hasMatches && !hasActiveGameDay) {
            console.log('No matches and no active gameday, redirecting to points page...');
            if (!silent) {
              toast('No hay partidos ni jornada activa en este momento', {
                icon: 'ℹ️',
                duration: 3000
              });
              navigate('/points');
            }
            return;
          }
        } catch (error) {
          console.log('No matches available:', error);
          // Si no hay partidos disponibles y no hay jornada activa, redirigir
          if (!hasActiveGameDay) {
            console.log('No matches and no active gameday, redirecting to points page...');
            if (!silent) {
              toast('No hay partidos ni jornada activa en este momento', {
                icon: 'ℹ️',
                duration: 3000
              });
              navigate('/points');
            }
            return;
          }
        }
      } else {
        console.log('No team found');
      }

    } catch (error) {
      console.error('Error loading live data:', error);
      if (!silent) {
        toast.error('Error al cargar datos en vivo');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handlePlayerClick = (player) => {
    if (!livePoints || !livePoints.players) return;
    
    // Buscar stats del jugador en livePoints
    const playerWithStats = livePoints.players.find(p => p.player.id === player.id);
    setSelectedPlayer(playerWithStats || player);
  };

  const handleClosePlayerModal = () => {
    setSelectedPlayer(null);
  };

  // Preparar jugadores con puntos para la cancha
  const getPlayersForField = () => {
    if (!myTeam || !myTeam.players) {
      console.log('No team or players:', { myTeam });
      return [];
    }
    
    console.log('My team players:', myTeam.players);
    console.log('Live points data:', livePoints);
    
    const playersForField = myTeam.players.map(player => {
      // Buscar puntos en vivo del jugador
      const liveData = livePoints?.players?.find(p => p.player.id === player.id);
      
      return {
        ...player,
        livePoints: liveData?.livePoints || 0,
        finalPoints: liveData?.finalPoints || 0,
        isCaptain: liveData?.isCaptain || false,
        isViceCaptain: liveData?.isViceCaptain || false,
        multiplier: liveData?.multiplier || 1,
        stats: liveData?.stats || null,
        match: liveData?.match || null
      };
    });
    
    console.log('Players prepared for field:', playersForField);
    return playersForField;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!myTeam) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FireIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            No tienes un equipo creado
          </h2>
          <p className="text-gray-600">
            Crea tu equipo para ver los puntos en vivo
          </p>
        </div>
      </div>
    );
  }

  const playersWithLiveData = getPlayersForField();
  const totalLivePoints = livePoints?.livePoints || 0;
  const gameDay = livePoints?.gameDay;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header con Jornada Actual */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center space-x-3">
                <FireIcon className="h-8 w-8 text-red-500" />
                <span>En Vivo</span>
              </h1>
              {gameDay && (
                <div className={`mt-3 inline-flex items-center px-4 py-2 rounded-lg shadow-lg ${
                  gameDay.status === 'COMPLETED' 
                    ? 'bg-gradient-to-r from-gray-600 to-gray-700' 
                    : 'bg-gradient-to-r from-red-500 to-orange-500'
                } text-white`}>
                  {gameDay.status !== 'COMPLETED' && (
                    <span className="relative flex h-3 w-3 mr-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
                    </span>
                  )}
                  <span className="font-bold text-lg">
                    {gameDay.status === 'COMPLETED' ? 'Última Jornada - ' : 'Ronda - '}
                    {gameDay.round}
                  </span>
                  <span className="ml-2 text-sm opacity-90">
                    ({gameDay.status === 'COMPLETED' ? 'Finalizada' : gameDay.status})
                  </span>
                </div>
              )}
            </div>
            
            {/* Controls */}
            <div className="flex items-center space-x-3">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Auto-actualizar</span>
              </label>
              
              <button
                onClick={() => loadLiveData()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <ArrowPathIcon className="h-4 w-4" />
                <span>Actualizar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Información de la Jornada Actual */}
        {gameDay ? (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6 border-l-4 border-blue-600">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-3">
                  <ClockIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="text-2xl font-bold text-gray-900">
                    Jornada {gameDay.round}
                  </h2>
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    gameDay.status === 'IN_PROGRESS' ? 'bg-green-100 text-green-800' :
                    gameDay.status === 'COMPLETED' ? 'bg-gray-100 text-gray-800' :
                    gameDay.status === 'CALCULATING' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {gameDay.status === 'IN_PROGRESS' ? '⚡ En Progreso' :
                     gameDay.status === 'COMPLETED' ? '✓ Finalizada' :
                     gameDay.status === 'CALCULATING' ? '📊 Calculando' :
                     gameDay.status === 'TRANSFERS_CLOSED' ? '🔒 Transferencias Cerradas' :
                     gameDay.status}
                  </span>
                </div>
                
                <div className="grid grid-cols-3 gap-4 mt-4">
                  <div className={`rounded-lg p-3 ${
                    currentMatches.live.length > 0 ? 'bg-red-50' : 'bg-gray-50'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">En Vivo</span>
                      {currentMatches.live.length > 0 && (
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                        </span>
                      )}
                    </div>
                    <div className={`text-2xl font-bold mt-1 ${
                      currentMatches.live.length > 0 ? 'text-red-600' : 'text-gray-400'
                    }`}>
                      {currentMatches.live.length}
                    </div>
                  </div>
                  
                  <div className={`rounded-lg p-3 ${
                    currentMatches.upcoming.length > 0 ? 'bg-blue-50' : 'bg-gray-50'
                  }`}>
                    <div className="text-sm text-gray-600">Programados</div>
                    <div className={`text-2xl font-bold mt-1 ${
                      currentMatches.upcoming.length > 0 ? 'text-blue-600' : 'text-gray-400'
                    }`}>
                      {currentMatches.upcoming.length}
                    </div>
                  </div>
                  
                  <div className={`rounded-lg p-3 ${
                    currentMatches.finished.length > 0 ? 'bg-green-50' : 'bg-gray-50'
                  }`}>
                    <div className="text-sm text-gray-600">Finalizados</div>
                    <div className={`text-2xl font-bold mt-1 ${
                      currentMatches.finished.length > 0 ? 'text-green-600' : 'text-gray-400'
                    }`}>
                      {currentMatches.finished.length}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 rounded-lg">
            <div className="flex">
              <ClockIcon className="h-5 w-5 text-yellow-400 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-yellow-800">Cargando información...</h3>
                <p className="text-sm text-yellow-700 mt-1">
                  Obteniendo datos de la jornada más reciente.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Puntos totales en vivo */}
        <div className="bg-gradient-to-br from-blue-600 to-purple-700 rounded-lg shadow-lg p-6 text-white mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold mb-2">{myTeam.teamName || myTeam.name}</h2>
              {gameDay && (
                <div className="text-sm opacity-90 mb-2">Jornada {gameDay.round}</div>
              )}
              <div className="text-5xl font-bold">{totalLivePoints}</div>
              <div className="text-sm opacity-90 mt-2">
                Puntos en vivo
              </div>
            </div>
            
            <ChartBarIcon className="h-16 w-16 opacity-50" />
          </div>

          {livePoints?.summary && (
            <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/20">
              <div>
                <div className="text-2xl font-bold">
                  {livePoints.summary.playersPlaying || 0}
                </div>
                <div className="text-xs opacity-75">Jugadores jugando</div>
              </div>
              <div>
                <div className="text-2xl font-bold">
                  {livePoints.summary.captainPoints || 0}
                </div>
                <div className="text-xs opacity-75">Puntos del capitán</div>
              </div>
              <div>
                <div className="text-2xl font-bold">
                  {livePoints.summary.benchPoints || 0}
                </div>
                <div className="text-xs opacity-75">Puntos del banco</div>
              </div>
            </div>
          )}
        </div>

        {/* Formación táctica con puntos en vivo */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            Titulares - Puntos en Vivo
          </h2>
          
          <ProfessionalFootballField
            selectedPlayers={playersWithLiveData}
            onPlayerClick={handlePlayerClick}
            showLivePoints={true}
            editable={false}
          />
        </div>

        {/* Suplentes */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <UserGroupIcon className="h-6 w-6 text-gray-600" />
            <span>Banco de Suplentes</span>
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {playersWithLiveData.filter(p => !p.isStarting).map(player => (
              <div
                key={player.id}
                onClick={() => handlePlayerClick(player)}
                className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 cursor-pointer hover:shadow-md transition-all border border-gray-200"
              >
                <div className="flex items-center space-x-3">
                  {player.photo && (
                    <img
                      src={player.photo}
                      alt={player.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-white shadow"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">
                      {player.name}
                    </p>
                    <p className="text-xs text-gray-500">{player.position}</p>
                    {player.team && (
                      <p className="text-xs text-gray-400 truncate">{player.team.name}</p>
                    )}
                  </div>
                </div>
                
                <div className="mt-3 flex items-center justify-between">
                  <div className="text-center flex-1">
                    <p className="text-lg font-bold text-blue-600">
                      {player.finalPoints !== undefined ? player.finalPoints : 
                       player.livePoints !== undefined ? player.livePoints :
                       player.totalPoints || 0}
                    </p>
                    <p className="text-xs text-gray-500">Puntos</p>
                  </div>
                  <div className="text-center flex-1">
                    <p className="text-sm font-semibold text-gray-700">${player.price}M</p>
                    <p className="text-xs text-gray-500">Valor</p>
                  </div>
                </div>
              </div>
            ))}
            
            {playersWithLiveData.filter(p => !p.isStarting).length === 0 && (
              <div className="col-span-full text-center py-8 text-gray-400">
                No hay jugadores en el banco
              </div>
            )}
          </div>
        </div>

        {/* Partidos de la Jornada */}
        {gameDay && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center space-x-2">
              <ClockIcon className="h-6 w-6 text-blue-600" />
              <span>Partidos de la Jornada {gameDay.round}</span>
            </h2>

            <div className="space-y-4">
              {/* Partidos en vivo */}
              {currentMatches.live.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3 flex items-center space-x-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                    </span>
                    <span>En Vivo ({currentMatches.live.length})</span>
                  </h3>
                  
                  <div className="space-y-2">
                    {currentMatches.live.map((match) => (
                      <MatchCard key={match.id} match={match} status="live" />
                    ))}
                  </div>
                </div>
              )}

              {/* Próximos partidos */}
              {currentMatches.upcoming.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
                    Por Jugar ({currentMatches.upcoming.length})
                  </h3>
                  
                  <div className="space-y-2">
                    {currentMatches.upcoming.map((match) => (
                      <MatchCard key={match.id} match={match} status="upcoming" />
                    ))}
                  </div>
                </div>
              )}

              {/* Partidos finalizados */}
              {currentMatches.finished.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
                    Finalizados ({currentMatches.finished.length})
                  </h3>
                  
                  <div className="space-y-2">
                    {currentMatches.finished.map((match) => (
                      <MatchCard key={match.id} match={match} status="finished" />
                    ))}
                  </div>
                </div>
              )}

              {/* Sin partidos */}
              {currentMatches.live.length === 0 && 
               currentMatches.upcoming.length === 0 && 
               currentMatches.finished.length === 0 && (
                <div className="text-center py-8">
                  <ClockIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No hay partidos disponibles</p>
                </div>
              )}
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

// Componente para mostrar cada partido
const MatchCard = ({ match, status }) => {
  // Estilos según el estado del partido
  const getCardStyle = () => {
    if (status === 'live') {
      return 'bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-300';
    }
    if (status === 'finished') {
      return 'bg-gray-50 border border-gray-200';
    }
    return 'bg-blue-50 border border-blue-200';
  };

  const getStatusBadge = () => {
    if (status === 'live') {
      return (
        <div className="flex items-center space-x-2">
          <span className="flex items-center space-x-1 px-3 py-1.5 bg-red-500 text-white rounded-full text-xs font-bold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
            <span>🔴 EN VIVO</span>
          </span>
        </div>
      );
    }
    
    if (status === 'finished') {
      return (
        <div className="flex items-center space-x-2">
          <span className="px-3 py-1.5 bg-gray-600 text-white rounded-full text-xs font-bold">
            ✓ FINALIZADO
          </span>
        </div>
      );
    }
    
    return (
      <div className="flex items-center space-x-2">
        <span className="px-3 py-1.5 bg-blue-600 text-white rounded-full text-xs font-bold">
          📅 {new Date(match.date).toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </span>
        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-semibold">
          PROGRAMADO
        </span>
      </div>
    );
  };

  const formatDate = () => {
    if (!match.date) return '';
    const date = new Date(match.date);
    return date.toLocaleDateString('es-ES', { 
      weekday: 'short', 
      day: 'numeric', 
      month: 'short' 
    });
  };

  return (
    <div className={`${getCardStyle()} rounded-lg p-4 transition-all hover:shadow-md`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <div className="text-xs text-gray-600 font-medium">
            {match.venue || 'Estadio por confirmar'}
          </div>
          <span className="text-xs text-gray-400">•</span>
          <div className="text-xs text-gray-500">
            {formatDate()}
          </div>
        </div>
        {getStatusBadge()}
      </div>

      <div className="flex items-center justify-between">
        {/* Equipo local */}
        <div className="flex-1 text-right pr-4">
          <p className="font-semibold text-gray-900 text-sm">{match.homeTeam}</p>
        </div>

        {/* Marcador */}
        <div className="flex flex-col items-center px-4 py-2 bg-white rounded-lg shadow-sm min-w-[80px]">
          <div className="text-2xl font-bold text-gray-900">
            {match.homeScore !== null && match.homeScore !== undefined ? (
              <>
                {match.homeScore} - {match.awayScore}
              </>
            ) : (
              <span className="text-gray-400 text-lg">vs</span>
            )}
          </div>
        </div>

        {/* Equipo visitante */}
        <div className="flex-1 text-left pl-4">
          <p className="font-semibold text-gray-900 text-sm">{match.awayTeam}</p>
        </div>
      </div>
      
      {/* Estado adicional del partido */}
      {match.status && status === 'live' && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex items-center justify-center space-x-2 text-xs text-gray-600">
            <span className="font-semibold">{match.status}</span>
            {match.minute && (
              <>
                <span>•</span>
                <span>{match.minute}'</span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Modal para mostrar estadísticas detalladas del jugador
const PlayerStatsModal = ({ player, onClose }) => {
  const stats = player.stats;
  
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
            {player.photo && (
              <img
                src={player.photo}
                alt={player.name}
                className="w-20 h-20 rounded-full object-cover border-2 border-gray-200"
              />
            )}
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {player.player?.name || player.name}
              </h2>
              <p className="text-gray-600">
                {player.player?.team || player.team} • {player.player?.position || player.position}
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
                {player.livePoints || 0}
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
                {player.finalPoints || 0}
              </div>
              <div className="text-sm text-gray-600 mt-1">Puntos totales</div>
            </div>
          </div>

          {/* Estadísticas del partido */}
          {stats ? (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Estadísticas del Partido
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                <StatItem label="Minutos jugados" value={stats.minutes || 0} />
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
              </div>

              {/* Partido */}
              {player.match && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Partido</h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-center">
                      <div className="font-semibold text-gray-900">
                        {player.match.homeTeam} {player.match.homeScore} - {player.match.awayScore} {player.match.awayTeam}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {player.match.status}
                        {player.match.minute && ` - ${player.match.minute}'`}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <ClockIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">
                No hay estadísticas disponibles para este jugador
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

export default LiveNew;
