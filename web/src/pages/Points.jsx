import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fantasyApi } from '../services/api';
import { toast } from 'react-hot-toast';
import PlayerModal from '../components/PlayerModal';

const Points = () => {
  console.log('🎯 Points component START - URL:', window.location.pathname, 'Time:', new Date().toISOString());

  const { user } = useAuth();
  const [team, setTeam] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [selectedRound, setSelectedRound] = useState(null);
  const [roundStats, setRoundStats] = useState(null);
  const [totalStats, setTotalStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);

  // Agregar useEffect para confirmar montaje
  useEffect(() => {
    console.log('🎯 Points component MOUNTED');
    return () => {
      console.log('🎯 Points component UNMOUNTED');
    };
  }, []);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    console.log('🔄 Points useEffect - loadData');
    loadData();
  }, []);

  useEffect(() => {
    if (selectedRound && team) {
      console.log('🔄 Points useEffect - selectedRound changed, loading round stats:', selectedRound);
      loadRoundStats();
    }
  }, [selectedRound, team]);

  const loadData = async () => {
    try {
      console.log('📊 Loading points data...');
      setLoading(true);

      // Obtener equipos del usuario
      const teamsResponse = await fantasyApi.getMyTeam();
      const currentTeam = teamsResponse.data;

      if (currentTeam && currentTeam.id) {
        setTeam(currentTeam);
        console.log('📊 Using team:', currentTeam);

        // Obtener rondas disponibles
        const roundsResponse = await fantasyApi.getRounds();
        const roundsData = roundsResponse.data?.rounds || roundsResponse.data?.data || [];
        console.log('📊 Rounds:', roundsData);
        setRounds(roundsData);

        // Seleccionar la ronda actual o la última
        const currentRound = roundsData.find(r => r.isCurrent) || roundsData[roundsData.length - 1];
        if (currentRound) {
          setSelectedRound(currentRound);
        }

        // Obtener estadísticas totales del equipo
        await loadTotalStats(currentTeam.id);
      } else {
        console.log('📊 No teams found');
        toast.error('No tienes un equipo creado');
      }
    } catch (error) {
      console.error('❌ Error loading points data:', error);
      toast.error('Error al cargar los datos de puntos');
    } finally {
      setLoading(false);
    }
  };

  const loadTotalStats = async (teamId) => {
    try {
      console.log('📈 Loading total stats for team:', teamId);
      const statsResponse = await fantasyApi.getTeamStats(teamId);
      console.log('📈 Total stats response:', statsResponse);
      setTotalStats(statsResponse.data?.data || statsResponse.data);
    } catch (error) {
      console.error('❌ Error loading total stats:', error);
      // Usar datos por defecto si falla
      setTotalStats({
        totalPoints: 0,
        averagePoints: 0,
        bestRound: null,
        roundsPlayed: 0
      });
    }
  };

  const loadRoundStats = async () => {
    if (!selectedRound || !team) {
      console.log('⚠️ loadRoundStats skipped - missing data');
      return;
    }

    try {
      console.log('📊 Loading round stats for round:', selectedRound.name, 'team:', team.id);
      const roundStatsResponse = await fantasyApi.getTeamHistory(team.id, { round: selectedRound.name });
      console.log('📊 Round stats response:', roundStatsResponse);

      if (roundStatsResponse.data?.data) {
        setRoundStats(roundStatsResponse.data.data);
      } else {
        // Si no hay datos históricos, crear estructura vacía
        setRoundStats({
          weekPoints: 0,
          lineup: [],
          bench: [],
          captainPoints: 0,
          viceCaptainPoints: 0
        });
      }
    } catch (error) {
      console.error('❌ Error loading round stats:', error);
      setRoundStats({
        weekPoints: 0,
        lineup: [],
        bench: [],
        captainPoints: 0,
        viceCaptainPoints: 0
      });
    }
  };

  const navigateRound = (direction) => {
    const currentIndex = rounds.findIndex(r => r.id === selectedRound.id);
    let newIndex = currentIndex;

    if (direction === 'prev' && currentIndex > 0) {
      newIndex = currentIndex - 1;
    } else if (direction === 'next' && currentIndex < rounds.length - 1) {
      newIndex = currentIndex + 1;
    }

    if (newIndex !== currentIndex) {
      setSelectedRound(rounds[newIndex]);
    }
  };

  const handlePlayerClick = (playerId) => {
    setSelectedPlayerId(playerId);
    setIsPlayerModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando estadísticas de puntos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 px-2 md:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            📊 Estadísticas de {team?.name || 'Tu Equipo'}
          </h1>
          <p className="text-gray-600">Historial de puntos y rendimiento por ronda</p>
        </div>

        {/* Estadísticas Generales */}
        {totalStats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-lg shadow p-6 text-center">
              <div className="text-2xl font-bold text-blue-600">{totalStats.totalPoints || 0}</div>
              <div className="text-sm text-gray-600">Puntos Totales</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6 text-center">
              <div className="text-2xl font-bold text-green-600">{totalStats.averagePoints?.toFixed(1) || '0.0'}</div>
              <div className="text-sm text-gray-600">Promedio por Ronda</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6 text-center">
              <div className="text-2xl font-bold text-purple-600">{totalStats.roundsPlayed || 0}</div>
              <div className="text-sm text-gray-600">Rondas Jugadas</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6 text-center">
              <div className="text-2xl font-bold text-orange-600">{totalStats.bestRound || '-'}</div>
              <div className="text-sm text-gray-600">Mejor Ronda</div>
            </div>
          </div>
        )}

        {/* Navegación de Rondas */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-center items-center space-x-4 mb-6">
            <button
              onClick={() => navigateRound('prev')}
              disabled={!selectedRound || rounds.findIndex(r => r.id === selectedRound.id) === 0}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed rounded-lg text-sm font-medium"
            >
              ← Ronda Anterior
            </button>

            <div className="text-center">
              <h2 className="text-xl font-bold text-gray-900">
                Jornada {selectedRound?.name || 'N/A'}
              </h2>
              <p className="text-sm text-gray-600">
                {selectedRound?.isCurrent ? 'En curso' : 'Finalizada'}
              </p>
            </div>

            <button
              onClick={() => navigateRound('next')}
              disabled={!selectedRound || rounds.findIndex(r => r.id === selectedRound.id) === rounds.length - 1}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed rounded-lg text-sm font-medium"
            >
              Siguiente Ronda →
            </button>
          </div>

          {/* Estadísticas de la Ronda Seleccionada */}
          {roundStats && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">{roundStats.weekPoints || 0}</div>
                <div className="text-sm text-gray-600">Puntos de la Ronda</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">{roundStats.captainPoints || 0}</div>
                <div className="text-sm text-gray-600">Puntos del Capitán</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-600">{roundStats.viceCaptainPoints || 0}</div>
                <div className="text-sm text-gray-600">Puntos del Vice</div>
              </div>
            </div>
          )}
        </div>

        {/* Detalle de Jugadores por Ronda */}
        {roundStats && (roundStats.lineup || roundStats.bench) && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Detalle de Jugadores - Jornada {selectedRound?.name}</h3>

            {/* Titulares */}
            {roundStats.lineup && roundStats.lineup.length > 0 && (
              <div className="mb-6">
                <h4 className="text-md font-medium text-gray-900 mb-3">🏟️ Titulares ({roundStats.lineup.length})</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {roundStats.lineup.map((player, index) => (
                    <div key={player.playerId || index} onClick={() => handlePlayerClick(player.playerId)} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg cursor-pointer hover:bg-green-100 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className="text-lg">
                          {player.isCaptain ? '👑' : player.isViceCaptain ? '⭐' : '⚽'}
                        </div>
                        <div>
                          <div className="font-medium text-sm">{player.name}</div>
                          <div className="text-xs text-gray-600">{player.team}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-green-600">{player.points || 0} pts</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Suplentes */}
            {roundStats.bench && roundStats.bench.length > 0 && (
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-3">🪑 Suplentes ({roundStats.bench.length})</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {roundStats.bench.map((player, index) => (
                    <div key={player.playerId || index} onClick={() => handlePlayerClick(player.playerId)} className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className="text-lg">⚽</div>
                        <div>
                          <div className="font-medium text-sm">{player.name}</div>
                          <div className="text-xs text-gray-600">{player.team}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-gray-600">{player.points || 0} pts</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mensaje cuando no hay datos */}
        {(!roundStats || (!roundStats.lineup && !roundStats.bench)) && (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="text-6xl mb-4">📊</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No hay datos disponibles
            </h2>
            <p className="text-gray-600">
              Los datos de esta ronda aún no están disponibles o no participaste en ella.
            </p>
          </div>
        )}
      </div>

      {/* Player Modal */}
      {isPlayerModalOpen && selectedPlayerId && (
        <PlayerModal
          playerId={selectedPlayerId}
          isOpen={isPlayerModalOpen}
          onClose={() => setIsPlayerModalOpen(false)}
          round={selectedRound?.name}
          readOnly={true}
        />
      )}
    </div>
  );
};

export default Points;