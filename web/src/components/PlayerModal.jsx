import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { X, Trophy, TrendingUp, Target, Clock, Award, AlertCircle, Shield, DollarSign, TrendingDown, ArrowUp, ArrowDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

/**
 * PlayerModal - Modal de perfil completo del jugador
 * 
 * @param {string} playerId - ID del jugador
 * @param {boolean} isOpen - Estado de apertura del modal
 * @param {function} onClose - Callback para cerrar el modal
 * @param {object} player - Objeto completo del jugador (opcional, para acciones)
 * @param {function} onToggleStarter - Callback para cambiar titular/suplente
 * @param {function} onSetCaptain - Callback para nombrar capitán
 * @param {function} onSetViceCaptain - Callback para nombrar vice capitán
 * @param {boolean} readOnly - Si es true, oculta las acciones de edición
 * @param {string} round - Ronda específica para mostrar datos (opcional)
 */
const PlayerModal = ({ 
  playerId, 
  isOpen, 
  onClose, 
  player = null,
  onToggleStarter = null,
  onSetCaptain = null,
  onSetViceCaptain = null,
  readOnly = false,
  round = null
}) => {
  const [playerData, setPlayerData] = useState(null);
  const [priceHistory, setPriceHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'history' | 'price'

  useEffect(() => {
    if (isOpen && playerId) {
      fetchPlayerProfile();
    }
  }, [isOpen, playerId]);

  // Cargar historial de precios cuando se abre la pestaña
  useEffect(() => {
    if (activeTab === 'price' && playerId && !priceHistory) {
      fetchPriceHistory();
    }
  }, [activeTab, playerId]);

  const fetchPlayerProfile = async () => {
    try {
      setLoading(true);
      setError(null);

      let resp;
      if (round) {
        resp = await api.get(`/players/${playerId}/round/${round}`);
      } else {
        resp = await api.get(`/players/${playerId}/profile`);
      }
      const data = resp.data;
      if (data.success) {
        setPlayerData(data.data);
      } else {
        setError(data.message || 'Error al cargar los datos del jugador');
      }
    } catch (err) {
      console.error('Error fetching player profile:', err);
      setError('Error de conexión al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const fetchPriceHistory = async () => {
    try {
      setLoadingPrice(true);

      const resp = await api.get(`/players/${playerId}/price-history`);
      const data = resp.data;
      if (data.success) {
        setPriceHistory(data.data);
      } else {
        console.error('Error loading price history:', data.message);
      }
    } catch (err) {
      console.error('Error fetching price history:', err);
    } finally {
      setLoadingPrice(false);
    }
  };

  const getPositionLabel = (position) => {
    const labels = {
      GOALKEEPER: 'Portero',
      DEFENDER: 'Defensa',
      MIDFIELDER: 'Mediocampista',
      FORWARD: 'Delantero'
    };
    return labels[position] || position;
  };

  const getPositionColor = (position) => {
    const colors = {
      GOALKEEPER: 'bg-yellow-100 text-yellow-800',
      DEFENDER: 'bg-blue-100 text-blue-800',
      MIDFIELDER: 'bg-green-100 text-green-800',
      FORWARD: 'bg-red-100 text-red-800'
    };
    return colors[position] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  // Custom tooltip para el gráfico de puntos
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border-2 border-blue-500 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900">{payload[0].payload.round}</p>
          <p className="text-blue-600 font-bold">{payload[0].value} puntos</p>
          <p className="text-xs text-gray-500">{formatDate(payload[0].payload.date)}</p>
        </div>
      );
    }
    return null;
  };

  // Custom tooltip para el gráfico de precios
  const PriceTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border-2 border-green-500 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900">{data.round}</p>
          <p className="text-green-600 font-bold">${data.price.toFixed(1)}M</p>
          {data.change !== undefined && data.change !== 0 && (
            <p className={`text-xs font-semibold ${data.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {data.change > 0 ? '+' : ''}{data.change.toFixed(1)}M
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  if (!isOpen) return null;

  // If no playerId but player prop is provided, use it directly
  const displayPlayer = playerId ? playerData?.player : player;
  const displayStats = playerId ? playerData?.stats : null;
  const displayRoundData = playerId ? playerData?.roundData : null;
  const displayHistory = playerId ? playerData?.history : null;
  const displayChartData = playerId ? playerData?.chartData : null;

  // If using player prop directly, show basic info only
  const isBasicMode = !playerId && player;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden my-8">
        {loading ? (
          // Loading State
          <div className="p-12 flex flex-col items-center justify-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="text-gray-600">Cargando perfil del jugador...</p>
          </div>
        ) : error ? (
          // Error State
          <div className="p-12 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Error</h3>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={onClose}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Cerrar
            </button>
          </div>
        ) : displayPlayer ? (
          <>
            {/* Header */}
            <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 pr-16">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="flex items-start space-x-6">
                {/* Player Photo */}
                <div className="relative flex-shrink-0">
                  <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-white shadow-xl">
                    <img
                      src={displayPlayer?.photo || '/placeholder-player.png'}
                      alt={displayPlayer?.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.src = '/placeholder-player.png';
                      }}
                    />
                  </div>
                  {/* Team Logo Badge */}
                  <div className="absolute -bottom-2 -right-2 w-12 h-12 rounded-full bg-white border-2 border-white overflow-hidden shadow-lg">
                    <img
                      src={displayPlayer?.team?.logo || '/placeholder-team.png'}
                      alt={displayPlayer?.team?.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.src = '/placeholder-team.png';
                      }}
                    />
                  </div>
                </div>

                {/* Player Info */}
                <div className="flex-1 min-w-0">
                  <h2 className="text-3xl font-bold mb-2 truncate">
                    {displayPlayer?.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getPositionColor(displayPlayer?.position)}`}>
                      {getPositionLabel(displayPlayer?.position)}
                    </span>
                    <span className="px-3 py-1 bg-white/20 rounded-full text-sm">
                      {displayPlayer?.team?.name}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-blue-100">
                    {displayPlayer?.age && (
                      <span>{displayPlayer.age} años</span>
                    )}
                    {displayPlayer?.nationality && (
                      <span>{displayPlayer.nationality}</span>
                    )}
                    {displayPlayer?.height && (
                      <span>{displayPlayer.height} cm</span>
                    )}
                    {displayPlayer?.weight && (
                      <span>{displayPlayer.weight} kg</span>
                    )}
                  </div>
                </div>

                {/* Price */}
                <div className="flex-shrink-0 text-right">
                  <div className="text-sm text-blue-100 mb-1">Precio</div>
                  <div className="text-2xl font-bold">${displayPlayer?.price}M</div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
              <div className="flex">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`flex-1 px-6 py-3 font-semibold transition-colors ${
                    activeTab === 'overview'
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {round ? `Jornada ${round}` : 'Resumen'}
                </button>
                {!round && !isBasicMode && (
                  <>
                    <button
                      onClick={() => setActiveTab('history')}
                      className={`flex-1 px-6 py-3 font-semibold transition-colors ${
                        activeTab === 'history'
                          ? 'text-blue-600 border-b-2 border-blue-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Historial
                    </button>
                    <button
                      onClick={() => setActiveTab('price')}
                      className={`flex-1 px-6 py-3 font-semibold transition-colors ${
                        activeTab === 'price'
                          ? 'text-blue-600 border-b-2 border-blue-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Precio
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[40vh]">
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {isBasicMode ? (
                    // Basic mode - show simple player info
                    <div className="text-center py-8">
                      <div className="text-gray-600 mb-4">
                        Información básica del jugador
                      </div>
                      <div className="text-sm text-gray-500">
                        Para ver estadísticas detalladas, selecciona un jugador de tu equipo.
                      </div>
                    </div>
                  ) : displayRoundData ? (
                    // Round-specific stats
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 border border-blue-200">
                      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                        <Trophy className="w-5 h-5 mr-2 text-blue-600" />
                        Estadísticas - Jornada {displayRoundData.round}
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{displayRoundData.points}</div>
                          <div className="text-sm text-gray-600">Puntos</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{displayRoundData.minutesPlayed}'</div>
                          <div className="text-sm text-gray-600">Minutos</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-600">{displayRoundData.goals}</div>
                          <div className="text-sm text-gray-600">Goles</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-yellow-600">{displayRoundData.assists}</div>
                          <div className="text-sm text-gray-600">Asistencias</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                          <div className="text-sm text-gray-600">Resultado</div>
                          <div className="text-lg font-bold text-gray-900">{displayRoundData.result}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-sm text-gray-600">Rival</div>
                          <div className="text-lg font-bold text-gray-900">{displayRoundData.opponent}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-sm text-gray-600">Localía</div>
                          <div className="text-lg font-bold text-gray-900">{displayRoundData.isHome ? 'Local' : 'Visitante'}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-sm text-gray-600">Fecha</div>
                          <div className="text-lg font-bold text-gray-900">{formatDate(displayRoundData.date)}</div>
                        </div>
                      </div>
                      {(displayRoundData.yellowCards > 0 || displayRoundData.redCards > 0 || displayRoundData.cleanSheet || displayRoundData.saves > 0) && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {displayRoundData.yellowCards > 0 && (
                              <div className="text-center">
                                <div className="text-sm text-gray-600">Tarjetas Amarillas</div>
                                <div className="text-lg font-bold text-yellow-600">{displayRoundData.yellowCards}</div>
                              </div>
                            )}
                            {displayRoundData.redCards > 0 && (
                              <div className="text-center">
                                <div className="text-sm text-gray-600">Tarjetas Rojas</div>
                                <div className="text-lg font-bold text-red-600">{displayRoundData.redCards}</div>
                              </div>
                            )}
                            {displayRoundData.cleanSheet && (
                              <div className="text-center">
                                <div className="text-sm text-gray-600">Valla Invicta</div>
                                <div className="text-lg font-bold text-green-600">✓</div>
                              </div>
                            )}
                            {displayRoundData.saves > 0 && (
                              <div className="text-center">
                                <div className="text-sm text-gray-600">Atajadas</div>
                                <div className="text-lg font-bold text-blue-600">{displayRoundData.saves}</div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    // General stats
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 text-center">
                        <div className="flex justify-center mb-2">
                          <Trophy className="w-6 h-6 text-blue-600" />
                        </div>
                        <div className="text-2xl font-bold text-gray-900">{displayStats?.totalPoints}</div>
                        <div className="text-sm text-gray-600">Puntos Totales</div>
                      </div>

                      <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 text-center">
                        <div className="flex justify-center mb-2">
                          <TrendingUp className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="text-2xl font-bold text-gray-900">{displayStats?.form}</div>
                        <div className="text-sm text-gray-600">Forma</div>
                      </div>

                      <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 text-center">
                        <div className="flex justify-center mb-2">
                          <Target className="w-6 h-6 text-purple-600" />
                        </div>
                        <div className="text-2xl font-bold text-gray-900">{displayStats?.totalGoals}</div>
                        <div className="text-sm text-gray-600">Goles</div>
                      </div>

                      <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-4 text-center">
                        <div className="flex justify-center mb-2">
                          <Award className="w-6 h-6 text-yellow-600" />
                        </div>
                        <div className="text-2xl font-bold text-gray-900">{displayStats?.totalAssists}</div>
                        <div className="text-sm text-gray-600">Asistencias</div>
                      </div>
                    </div>
                  )}

                  {/* Additional Stats - only for general and not basic mode */}
                  {!displayRoundData && !isBasicMode && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">Partidos</span>
                        </div>
                        <div className="text-xl font-bold text-gray-900">{displayStats?.totalGames}</div>
                      </div>

                      <div className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">Minutos</span>
                        </div>
                        <div className="text-xl font-bold text-gray-900">{displayStats?.totalMinutes}'</div>
                      </div>

                      <div className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <TrendingUp className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">Prom. Puntos</span>
                        </div>
                        <div className="text-xl font-bold text-gray-900">{displayStats?.avgPoints}</div>
                      </div>

                      {displayPlayer?.position === 'GOALKEEPER' || displayPlayer?.position === 'DEFENDER' ? (
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center space-x-2 mb-2">
                            <Shield className="w-4 h-4 text-gray-500" />
                            <span className="text-sm text-gray-600">Vallas</span>
                          </div>
                          <div className="text-xl font-bold text-gray-900">{displayStats?.totalCleanSheets}</div>
                        </div>
                      ) : null}

                      {displayStats?.totalYellowCards > 0 && (
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center space-x-2 mb-2">
                            <div className="w-3 h-4 bg-yellow-400 rounded-sm"></div>
                            <span className="text-sm text-gray-600">T. Amarillas</span>
                          </div>
                          <div className="text-xl font-bold text-gray-900">{displayStats?.totalYellowCards}</div>
                        </div>
                      )}

                      {displayStats?.totalRedCards > 0 && (
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center space-x-2 mb-2">
                            <div className="w-3 h-4 bg-red-600 rounded-sm"></div>
                            <span className="text-sm text-gray-600">T. Rojas</span>
                          </div>
                          <div className="text-xl font-bold text-gray-900">{displayStats?.totalRedCards}</div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Points Chart - only for general and not basic mode */}
                  {!displayRoundData && !isBasicMode && displayChartData && displayChartData.length > 0 && (
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                        <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
                        Evolución de Puntos
                      </h3>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={displayChartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="round" 
                            tick={{ fontSize: 12 }}
                            angle={-45}
                            textAnchor="end"
                            height={80}
                          />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip content={<CustomTooltip />} />
                          <Line 
                            type="monotone" 
                            dataKey="points" 
                            stroke="#2563eb" 
                            strokeWidth={3}
                            dot={{ fill: '#2563eb', r: 6 }}
                            activeDot={{ r: 8 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              )}
              {activeTab === 'history' && !isBasicMode && (
                // History Tab
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Historial de Partidos</h3>
                  
                  {displayHistory && displayHistory.length > 0 ? (
                    <div className="space-y-3">
                      {displayHistory.map((match, index) => (
                        <div
                          key={index}
                          className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition-all"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-1">
                                <span className="font-semibold text-gray-900">{match.round}</span>
                                <span className="text-xs px-2 py-1 bg-gray-100 rounded-full text-gray-600">
                                  {match.isHome ? 'Local' : 'Visitante'}
                                </span>
                              </div>
                              <div className="flex items-center space-x-2 text-sm text-gray-600">
                                <span>vs {match.opponent}</span>
                                <span className="text-gray-400">•</span>
                                <span>{formatDate(match.date)}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-gray-900 mb-1">{match.result}</div>
                              <div className={`text-sm font-semibold ${
                                match.points >= 5 ? 'text-green-600' : 
                                match.points > 0 ? 'text-blue-600' : 
                                'text-gray-600'
                              }`}>
                                {match.points} pts
                              </div>
                            </div>
                          </div>
                          
                          {/* Match Stats */}
                          <div className="grid grid-cols-3 md:grid-cols-6 gap-2 pt-3 border-t border-gray-100">
                            <div className="text-center">
                              <div className="text-xs text-gray-500">Min</div>
                              <div className="text-sm font-semibold text-gray-900">{match.minutesPlayed}'</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-gray-500">Goles</div>
                              <div className="text-sm font-semibold text-gray-900">{match.goals}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-gray-500">Asist</div>
                              <div className="text-sm font-semibold text-gray-900">{match.assists}</div>
                            </div>
                            {match.yellowCards > 0 && (
                              <div className="text-center">
                                <div className="text-xs text-gray-500">TA</div>
                                <div className="text-sm font-semibold text-yellow-600">{match.yellowCards}</div>
                              </div>
                            )}
                            {match.redCards > 0 && (
                              <div className="text-center">
                                <div className="text-xs text-gray-500">TR</div>
                                <div className="text-sm font-semibold text-red-600">{match.redCards}</div>
                              </div>
                            )}
                            {match.cleanSheet && (
                              <div className="text-center">
                                <div className="text-xs text-gray-500">Valla</div>
                                <div className="text-sm font-semibold text-green-600">✓</div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No hay historial de partidos disponible
                    </div>
                  )}
                </div>
              )}
              {activeTab === 'price' && !isBasicMode && (
                // Price Tab
                <div>
                  {loadingPrice ? (
                    <div className="flex justify-center items-center py-12">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  ) : priceHistory ? (
                    <div className="space-y-6">
                      {/* Price Stats */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4">
                          <div className="flex items-center justify-center mb-2">
                            <DollarSign className="w-5 h-5 text-green-600" />
                          </div>
                          <div className="text-2xl font-bold text-gray-900 text-center">
                            ${priceHistory.stats.currentPrice.toFixed(1)}M
                          </div>
                          <div className="text-xs text-gray-600 text-center">Precio Actual</div>
                        </div>

                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4">
                          <div className="flex items-center justify-center mb-2">
                            <DollarSign className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="text-2xl font-bold text-gray-900 text-center">
                            ${priceHistory.stats.initialPrice.toFixed(1)}M
                          </div>
                          <div className="text-xs text-gray-600 text-center">Precio Inicial</div>
                        </div>

                        <div className={`bg-gradient-to-br rounded-xl p-4 ${
                          priceHistory.stats.totalChange >= 0 
                            ? 'from-emerald-50 to-emerald-100' 
                            : 'from-red-50 to-red-100'
                        }`}>
                          <div className="flex items-center justify-center mb-2">
                            {priceHistory.stats.totalChange >= 0 ? (
                              <ArrowUp className="w-5 h-5 text-emerald-600" />
                            ) : (
                              <ArrowDown className="w-5 h-5 text-red-600" />
                            )}
                          </div>
                          <div className={`text-2xl font-bold text-center ${
                            priceHistory.stats.totalChange >= 0 ? 'text-emerald-600' : 'text-red-600'
                          }`}>
                            {priceHistory.stats.totalChange >= 0 ? '+' : ''}
                            ${priceHistory.stats.totalChange.toFixed(1)}M
                          </div>
                          <div className="text-xs text-gray-600 text-center">Cambio Total</div>
                        </div>

                        <div className={`bg-gradient-to-br rounded-xl p-4 ${
                          priceHistory.stats.changePercentage >= 0 
                            ? 'from-teal-50 to-teal-100' 
                            : 'from-orange-50 to-orange-100'
                        }`}>
                          <div className="flex items-center justify-center mb-2">
                            <TrendingUp className={`w-5 h-5 ${
                              priceHistory.stats.changePercentage >= 0 ? 'text-teal-600' : 'text-orange-600'
                            }`} />
                          </div>
                          <div className={`text-2xl font-bold text-center ${
                            priceHistory.stats.changePercentage >= 0 ? 'text-teal-600' : 'text-orange-600'
                          }`}>
                            {priceHistory.stats.changePercentage >= 0 ? '+' : ''}
                            {priceHistory.stats.changePercentage}%
                          </div>
                          <div className="text-xs text-gray-600 text-center">Cambio %</div>
                        </div>
                      </div>

                      {/* Additional Price Info */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="text-sm text-gray-600 mb-1">Precio Máximo</div>
                          <div className="text-lg font-bold text-gray-900">
                            ${priceHistory.stats.maxPrice.toFixed(1)}M
                          </div>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="text-sm text-gray-600 mb-1">Precio Mínimo</div>
                          <div className="text-lg font-bold text-gray-900">
                            ${priceHistory.stats.minPrice.toFixed(1)}M
                          </div>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="text-sm text-gray-600 mb-1">Incrementos</div>
                          <div className="text-lg font-bold text-green-600">
                            {priceHistory.stats.increases}
                          </div>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="text-sm text-gray-600 mb-1">Decrementos</div>
                          <div className="text-lg font-bold text-red-600">
                            {priceHistory.stats.decreases}
                          </div>
                        </div>
                      </div>

                      {/* Price Chart */}
                      {priceHistory.chartData && priceHistory.chartData.length > 0 && (
                        <div className="bg-gray-50 rounded-xl p-6">
                          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                            <DollarSign className="w-5 h-5 mr-2 text-green-600" />
                            Evolución del Precio
                          </h3>
                          <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={priceHistory.chartData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                              <XAxis 
                                dataKey="round" 
                                tick={{ fontSize: 12 }}
                                angle={-45}
                                textAnchor="end"
                                height={80}
                              />
                              <YAxis 
                                tick={{ fontSize: 12 }}
                                domain={[
                                  Math.floor(priceHistory.stats.minPrice) - 0.5,
                                  Math.ceil(priceHistory.stats.maxPrice) + 0.5
                                ]}
                              />
                              <Tooltip content={<PriceTooltip />} />
                              <Line 
                                type="monotone" 
                                dataKey="price" 
                                stroke="#10b981" 
                                strokeWidth={3}
                                dot={{ fill: '#10b981', r: 6 }}
                                activeDot={{ r: 8 }}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      )}

                      {/* Price History Table */}
                      {priceHistory.history && priceHistory.history.length > 0 && (
                        <div>
                          <h3 className="text-lg font-bold text-gray-900 mb-4">Historial de Cambios</h3>
                          <div className="space-y-2">
                            {priceHistory.history.map((change, index) => (
                              <div
                                key={index}
                                className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-all"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <div className="font-semibold text-gray-900 mb-1">
                                      {change.round}
                                    </div>
                                    <div className="flex items-center space-x-3">
                                      <span className="text-sm text-gray-600">
                                        ${change.oldPrice.toFixed(1)}M
                                      </span>
                                      <span className="text-gray-400">→</span>
                                      <span className="text-sm font-semibold text-gray-900">
                                        ${change.newPrice.toFixed(1)}M
                                      </span>
                                    </div>
                                  </div>
                                  <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg ${
                                    change.change > 0 
                                      ? 'bg-green-50 text-green-700' 
                                      : change.change < 0 
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-gray-50 text-gray-700'
                                  }`}>
                                    {change.change > 0 ? (
                                      <ArrowUp className="w-4 h-4" />
                                    ) : change.change < 0 ? (
                                      <ArrowDown className="w-4 h-4" />
                                    ) : null}
                                    <span className="font-bold">
                                      {change.change > 0 ? '+' : ''}
                                      ${change.change.toFixed(1)}M
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {priceHistory.history.length === 0 && (
                        <div className="text-center py-8 text-gray-500">
                          <DollarSign className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                          <p>No hay cambios de precio registrados aún</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <DollarSign className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                      <p>No hay información de precios disponible</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer with actions */}
            {player && (onToggleStarter || onSetCaptain || onSetViceCaptain) && !readOnly && (
              <div className="border-t border-gray-200 bg-gray-50 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Acciones</h3>
                <div className="flex flex-wrap gap-3">
                  {onToggleStarter && (
                    <button
                      onClick={() => onToggleStarter(player.playerId, player.isStarting)}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        player.isStarting 
                          ? 'bg-orange-600 text-white hover:bg-orange-700' 
                          : 'bg-green-600 text-white hover:bg-green-700'
                      }`}
                    >
                      {player.isStarting ? '📤 Sale' : '📥 Entra'}
                    </button>
                  )}
                  
                  {onSetCaptain && !player.isCaptain && player.isStarting && (
                    <button
                      onClick={() => onSetCaptain(player.playerId)}
                      className="px-4 py-2 bg-yellow-500 text-white rounded-lg font-medium hover:bg-yellow-600 transition-colors"
                    >
                      ⭐ Nombrar Capitán
                    </button>
                  )}
                  
                  {onSetViceCaptain && !player.isViceCaptain && player.isStarting && (
                    <button
                      onClick={() => onSetViceCaptain(player.playerId)}
                      className="px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
                    >
                      🅥 Nombrar Vice Capitán
                    </button>
                  )}

                  <button
                    onClick={onClose}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-400 transition-colors"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
};

export default PlayerModal;
