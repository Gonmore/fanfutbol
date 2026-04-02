import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { liveService } from '../services/api';
import { toast } from 'react-hot-toast';
import { 
  TrophyIcon,
  ClockIcon,
  FireIcon,
  ChartBarIcon,
  ArrowUpIcon,
  ArrowDownIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';

const Live = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [liveMatches, setLiveMatches] = useState([]);
  const [myPoints, setMyPoints] = useState(null);
  const [topScorers, setTopScorers] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Cargar datos iniciales
  useEffect(() => {
    loadLiveData();
  }, []);

  // Auto-refresh cada 10 segundos
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      loadLiveData(true); // silent refresh
    }, 10000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const loadLiveData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      // Cargar partidos en vivo
      const matches = await liveService.getCurrentMatches();
      setLiveMatches(matches || []);

      // Cargar mis puntos si tengo equipo
      if (user?.teamId) {
        try {
          const points = await liveService.getMyPoints(user.teamId);
          setMyPoints(points);
        } catch (error) {
          console.log('No points available yet');
        }
      }

      // Cargar top scorers
      const scorers = await liveService.getTopScorers(10);
      setTopScorers(scorers || []);
    } catch (error) {
      console.error('Error loading live data:', error);
      if (!silent) {
        toast.error('Error al cargar datos en vivo');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadMatchDetails = async (fixtureId) => {
    try {
      const match = await liveService.getMatch(fixtureId);
      setSelectedMatch(match);
    } catch (error) {
      console.error('Error loading match details:', error);
      toast.error('Error al cargar detalles del partido');
    }
  };

  const getMatchStatus = (match) => {
    if (match.status === 'LIVE') {
      return (
        <span className="flex items-center space-x-1 px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
          <span>EN VIVO</span>
        </span>
      );
    }
    if (match.status === 'FINISHED') {
      return (
        <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-semibold">
          FINALIZADO
        </span>
      );
    }
    if (match.status === 'SCHEDULED') {
      return (
        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
          {new Date(match.startTime).toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </span>
      );
    }
    return null;
  };

  // Agrupar partidos por estado
  const groupedMatches = {
    live: liveMatches.filter(m => m.status === 'LIVE'),
    upcoming: liveMatches.filter(m => m.status === 'SCHEDULED'),
    finished: liveMatches.filter(m => m.status === 'FINISHED')
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center space-x-3">
                <FireIcon className="h-8 w-8 text-red-500" />
                <span>En Vivo</span>
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                Sigue los partidos en tiempo real y tus puntos
              </p>
            </div>
            
            {/* Toggle auto-refresh */}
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
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Actualizar
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Mis Puntos */}
          {myPoints && (
            <div className="lg:col-span-1">
              <div className="bg-gradient-to-br from-blue-600 to-purple-700 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold">Mis Puntos</h2>
                  <ChartBarIcon className="h-6 w-6" />
                </div>
                
                <div className="text-5xl font-bold mb-2">
                  {myPoints.totalPoints}
                </div>
                
                <div className="text-sm opacity-90 mb-4">
                  Jornada {myPoints.round}
                </div>
                
                {/* Breakdown */}
                <div className="space-y-2 border-t border-white/20 pt-4">
                  {myPoints.breakdown?.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-2">
                        <span>{item.playerName}</span>
                        {item.isCaptain && <span>⭐</span>}
                      </div>
                      <span className="font-semibold">{item.points} pts</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Scorers */}
              <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
                <div className="flex items-center space-x-2 mb-4">
                  <TrophyIcon className="h-5 w-5 text-yellow-500" />
                  <h2 className="text-lg font-semibold text-gray-900">Top Scorers</h2>
                </div>
                
                <div className="space-y-3">
                  {topScorers.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">
                      No hay datos disponibles
                    </p>
                  ) : (
                    topScorers.map((scorer, index) => (
                      <div 
                        key={scorer.playerId || index}
                        className="flex items-center space-x-3"
                      >
                        <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          index === 0 ? 'bg-yellow-400 text-yellow-900' :
                          index === 1 ? 'bg-gray-300 text-gray-700' :
                          index === 2 ? 'bg-orange-400 text-orange-900' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {index + 1}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {scorer.playerName}
                          </p>
                          <p className="text-xs text-gray-500">{scorer.team}</p>
                        </div>
                        
                        <div className="text-sm font-bold text-blue-600">
                          {scorer.points} pts
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Partidos */}
          <div className={myPoints ? 'lg:col-span-2' : 'lg:col-span-3'}>
            {/* Partidos en vivo */}
            {groupedMatches.live.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                  </span>
                  <span>En Vivo ({groupedMatches.live.length})</span>
                </h3>
                
                <div className="space-y-4">
                  {groupedMatches.live.map(match => (
                    <MatchCard
                      key={match.fixtureId}
                      match={match}
                      onSelect={() => loadMatchDetails(match.fixtureId)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Próximos partidos */}
            {groupedMatches.upcoming.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Próximos Partidos ({groupedMatches.upcoming.length})
                </h3>
                
                <div className="space-y-4">
                  {groupedMatches.upcoming.map(match => (
                    <MatchCard
                      key={match.fixtureId}
                      match={match}
                      onSelect={() => loadMatchDetails(match.fixtureId)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Partidos finalizados */}
            {groupedMatches.finished.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Finalizados ({groupedMatches.finished.length})
                </h3>
                
                <div className="space-y-4">
                  {groupedMatches.finished.map(match => (
                    <MatchCard
                      key={match.fixtureId}
                      match={match}
                      onSelect={() => loadMatchDetails(match.fixtureId)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Sin partidos */}
            {liveMatches.length === 0 && (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <ClockIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No hay partidos disponibles en este momento</p>
                <p className="text-sm text-gray-400 mt-2">
                  Los partidos aparecerán aquí cuando comiencen
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Match Details Modal */}
        {selectedMatch && (
          <MatchDetailsModal
            match={selectedMatch}
            onClose={() => setSelectedMatch(null)}
          />
        )}
      </div>
    </div>
  );
};

// Match Card Component
const MatchCard = ({ match, onSelect }) => {
  return (
    <div
      onClick={onSelect}
      className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow cursor-pointer p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-gray-500">
          {new Date(match.startTime).toLocaleDateString('es-ES', {
            day: 'numeric',
            month: 'short'
          })}
        </div>
        {getMatchStatus(match)}
      </div>

      <div className="grid grid-cols-3 gap-4 items-center">
        {/* Home Team */}
        <div className="text-right">
          <p className="font-semibold text-gray-900">{match.homeTeam}</p>
        </div>

        {/* Score */}
        <div className="text-center">
          <div className="text-3xl font-bold text-gray-900">
            {match.homeScore !== null ? (
              <>
                {match.homeScore} - {match.awayScore}
              </>
            ) : (
              <span className="text-gray-400">vs</span>
            )}
          </div>
          {match.minute && (
            <p className="text-xs text-red-600 font-semibold mt-1">
              {match.minute}'
            </p>
          )}
        </div>

        {/* Away Team */}
        <div className="text-left">
          <p className="font-semibold text-gray-900">{match.awayTeam}</p>
        </div>
      </div>

      {/* Events preview */}
      {match.events && match.events.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center space-x-2 text-xs text-gray-600">
            <span>⚽ {match.events.filter(e => e.type === 'GOAL').length} Goles</span>
            <span>•</span>
            <span>🟨 {match.events.filter(e => e.type === 'YELLOW_CARD').length} Amarillas</span>
            <span>•</span>
            <span>🟥 {match.events.filter(e => e.type === 'RED_CARD').length} Rojas</span>
          </div>
        </div>
      )}
    </div>
  );
};

const getMatchStatus = (match) => {
  if (match.status === 'LIVE') {
    return (
      <span className="flex items-center space-x-1 px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
        </span>
        <span>EN VIVO</span>
      </span>
    );
  }
  if (match.status === 'FINISHED') {
    return (
      <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-semibold">
        FT
      </span>
    );
  }
  if (match.status === 'SCHEDULED') {
    return (
      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
        {new Date(match.startTime).toLocaleTimeString('es-ES', { 
          hour: '2-digit', 
          minute: '2-digit' 
        })}
      </span>
    );
  }
  return null;
};

// Match Details Modal Component
const MatchDetailsModal = ({ match, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="fixed inset-0 bg-black opacity-50" onClick={onClose}></div>
        
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full p-6">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>

          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Detalles del Partido
          </h2>

          {/* Match Info */}
          <div className="grid grid-cols-3 gap-4 items-center mb-8">
            <div className="text-center">
              <p className="font-bold text-xl text-gray-900">{match.homeTeam}</p>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-gray-900">
                {match.homeScore} - {match.awayScore}
              </div>
              {match.minute && (
                <p className="text-sm text-red-600 font-semibold mt-2">
                  {match.minute}'
                </p>
              )}
            </div>
            <div className="text-center">
              <p className="font-bold text-xl text-gray-900">{match.awayTeam}</p>
            </div>
          </div>

          {/* Events */}
          {match.events && match.events.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Eventos</h3>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {match.events.map((event, index) => (
                  <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <div className="flex-shrink-0 w-12 text-center text-sm font-semibold text-gray-600">
                      {event.minute}'
                    </div>
                    <div className="flex-shrink-0">
                      {event.type === 'GOAL' && <span className="text-2xl">⚽</span>}
                      {event.type === 'YELLOW_CARD' && <span className="text-2xl">🟨</span>}
                      {event.type === 'RED_CARD' && <span className="text-2xl">🟥</span>}
                      {event.type === 'SUBSTITUTION' && <span className="text-2xl">🔄</span>}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{event.playerName}</p>
                      <p className="text-sm text-gray-500">{event.team}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Live;
