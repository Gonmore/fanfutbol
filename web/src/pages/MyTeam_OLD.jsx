import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fantasyApi, playersService, transfersService } from '../services/api';
import { toast } from 'react-hot-toast';
import ProfessionalFootballField from '../components/ProfessionalFootballField';

// Componente del campo de fútbol con siluetas de jugadores
const FantasyField = ({ selections = [], onPositionClick, isMobile }) => {
  const formation = [
    { pos: 'GOALKEEPER', count: 2, x: [45, 55], y: 85 },
    { pos: 'DEFENDER', count: 5, x: [15, 25, 50, 75, 85], y: 65 },
    { pos: 'MIDFIELDER', count: 5, x: [15, 30, 50, 70, 85], y: 45 },
    { pos: 'FORWARD', count: 3, x: [25, 50, 75], y: 20 }
  ];

  const PlayerSlot = ({ position, index, x, y }) => {
    return (
      <div
        className="absolute w-6 h-8 md:w-10 md:h-12 cursor-pointer transform -translate-x-1/2 -translate-y-1/2 transition-all duration-200 hover:scale-110"
        style={{ left: `${x}%`, top: `${y}%` }}
        onClick={() => onPositionClick && onPositionClick(position)}
      >
        <div className="w-full h-full bg-gray-800 rounded-sm flex items-center justify-center border-2 border-white shadow-lg hover:bg-gray-700">
          <div className="text-white text-xs font-bold">
            👤
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full h-64 md:h-80 bg-green-500 rounded-lg shadow-lg border-4 border-white">
      {/* Líneas del campo */}
      <div className="absolute inset-0">
        <div className="absolute w-full h-0.5 bg-white opacity-50" style={{ top: '50%' }}></div>
        <div className="absolute w-16 h-16 border-2 border-white opacity-50 rounded-full" style={{ 
          left: '50%', 
          top: '50%', 
          transform: 'translate(-50%, -50%)' 
        }}></div>
      </div>
      
      {/* Título */}
      <div className="absolute top-2 left-2 text-white text-xs font-bold bg-black bg-opacity-70 px-2 py-1 rounded">
        CAMPO DE FÚTBOL (15 JUGADORES)
      </div>

      {/* Renderizar posiciones */}
      {formation.map((pos, posIndex) => 
        pos.x.map((x, index) => (
          <PlayerSlot
            key={`${pos.pos}-${index}`}
            position={pos.pos}
            index={index}
            x={x}
            y={pos.y}
          />
        ))
      )}
    </div>
  );
};

// Componente de filtros optimizado para móvil
const PlayerFilters = ({ filters, onFilterChange, isMobile = false }) => {
  return (
    <div className="bg-white rounded-lg shadow p-3 mb-4">
      {/* Título */}
      <h3 className="text-sm font-semibold text-gray-800 mb-3">Filtros de Búsqueda</h3>
      
      {/* Primera fila - siempre móvil optimizada */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Posición</label>
          <select
            value={filters.position || ''}
            onChange={(e) => onFilterChange({ ...filters, position: e.target.value })}
            className="w-full px-2 py-2 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Todas</option>
            <option value="GOALKEEPER">POR</option>
            <option value="DEFENDER">DEF</option>
            <option value="MIDFIELDER">MED</option>
            <option value="FORWARD">DEL</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Puntos mín.</label>
          <input
            type="number"
            placeholder="0"
            value={filters.minPoints || ''}
            onChange={(e) => onFilterChange({ ...filters, minPoints: e.target.value })}
            className="w-full px-2 py-2 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            min="0"
          />
        </div>

        <div className="col-span-2 sm:col-span-1">
          <label className="block text-xs font-medium text-gray-600 mb-1">Precio máx.</label>
          <input
            type="number"
            placeholder="15.0"
            value={filters.maxPrice || ''}
            onChange={(e) => onFilterChange({ ...filters, maxPrice: e.target.value })}
            className="w-full px-2 py-2 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            min="0"
            step="0.5"
          />
        </div>
      </div>

      {/* Segunda fila - Búsqueda */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Buscar jugador</label>
        <input
          type="text"
          placeholder="Nombre del jugador..."
          value={filters.search || ''}
          onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
          className="w-full px-2 py-2 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* Indicadores de filtros activos */}
      {(filters.position || filters.minPoints || filters.maxPrice || filters.search) && (
        <div className="mt-3 pt-2 border-t border-gray-200">
          <div className="flex flex-wrap gap-1">
            {filters.position && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                {filters.position === 'GOALKEEPER' ? 'Porteros' : 
                 filters.position === 'DEFENDER' ? 'Defensas' :
                 filters.position === 'MIDFIELDER' ? 'Medios' : 'Delanteros'}
                <button 
                  onClick={() => onFilterChange({ ...filters, position: '' })}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >×</button>
              </span>
            )}
            {filters.minPoints && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                ≥{filters.minPoints} pts
                <button 
                  onClick={() => onFilterChange({ ...filters, minPoints: '' })}
                  className="ml-1 text-green-600 hover:text-green-800"
                >×</button>
              </span>
            )}
            {filters.maxPrice && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-orange-100 text-orange-800">
                ≤${filters.maxPrice}M
                <button 
                  onClick={() => onFilterChange({ ...filters, maxPrice: '' })}
                  className="ml-1 text-orange-600 hover:text-orange-800"
                >×</button>
              </span>
            )}
            {filters.search && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800">
                "{filters.search}"
                <button 
                  onClick={() => onFilterChange({ ...filters, search: '' })}
                  className="ml-1 text-purple-600 hover:text-purple-800"
                >×</button>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Componente de lista de jugadores
const PlayerList = ({ players, onSelectPlayer, selectedPosition, isMobile }) => {
  const getPositionColor = (position) => {
    const colors = {
      GOALKEEPER: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      DEFENDER: 'bg-blue-100 text-blue-800 border-blue-200',
      MIDFIELDER: 'bg-green-100 text-green-800 border-green-200',
      FORWARD: 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[position] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  if (isMobile) {
    return (
      <div className="space-y-2">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-sm font-medium">
            {selectedPosition ? `${selectedPosition}S` : 'JUGADORES'}
          </h3>
          <span className="text-xs text-gray-500">{players.length} disponibles</span>
        </div>
        
        {players.map((player) => (
          <div
            key={player.id}
            onClick={() => onSelectPlayer(player)}
            className="flex items-center justify-between p-2 bg-white rounded border hover:bg-gray-50 cursor-pointer"
          >
            <div className="flex items-center space-x-2 flex-1 min-w-0">
              <img 
                src={player.team?.logo || '/default-team-logo.png'} 
                alt={player.team?.name}
                className="w-6 h-6 object-cover rounded"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 truncate">{player.name}</p>
                <p className="text-xs text-gray-500 truncate">{player.team?.name}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="text-right">
                <div className="text-sm font-semibold text-gray-900">{player.totalPoints || 0}</div>
                <div className="text-xs text-gray-500">pts</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-green-600">${player.price}M</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">
          Jugadores Disponibles
          <span className="ml-2 text-sm text-gray-500">({players.length})</span>
        </h3>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jugador</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pos</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Equipo</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Puntos</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Precio</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acción</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {players.map((player) => (
              <tr key={player.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center">
                    <img 
                      src={player.team?.logo || '/default-team-logo.png'} 
                      alt={player.team?.name}
                      className="w-8 h-8 object-cover rounded mr-3"
                    />
                    <div>
                      <div className="text-sm font-medium text-gray-900">{player.name}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${getPositionColor(player.position)}`}>
                    {player.position === 'GOALKEEPER' ? 'POR' : 
                     player.position === 'DEFENDER' ? 'DEF' :
                     player.position === 'MIDFIELDER' ? 'MED' : 'DEL'}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                  {player.team?.name}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="text-sm font-semibold text-gray-900">{player.totalPoints || 0}</div>
                  <div className="text-xs text-gray-500">puntos</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="text-sm font-semibold text-green-600">${player.price}M</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <button
                    onClick={() => onSelectPlayer(player)}
                    className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors"
                  >
                    Seleccionar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Componente principal
const MyTeam = () => {
  const { teamId } = useParams();
  const { user } = useAuth();
  const [team, setTeam] = useState(null);
  const [squad, setSquad] = useState(null);
  const [selections, setSelections] = useState([]);
  const [availablePlayers, setAvailablePlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPlayerList, setShowPlayerList] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState('');
  const [filters, setFilters] = useState({
    position: '',
    maxPrice: '',
    minPoints: '',
    search: ''
  });
  
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    loadTeamData();
  }, []);

  useEffect(() => {
    if (showPlayerList) {
      loadAvailablePlayers();
    }
  }, [filters, showPlayerList]);

  const loadTeamData = async () => {
    try {
      setLoading(true);
      
      // Si tenemos teamId en la URL, usarlo; sino obtener el primero
      let currentTeamId = teamId;
      
      if (!currentTeamId) {
        const teamsResponse = await fantasyApi.getMyTeam();
        const teams = teamsResponse.data ? [teamsResponse.data] : [];
        if (teams.length > 0) {
          currentTeamId = teams[0].id;
        } else {
          toast.error('No tienes un equipo creado');
          setLoading(false);
          return;
        }
      }

      // Usar el endpoint correcto de transferencias
      const response = await transfersService.getMyTeam(currentTeamId);
      console.log('Team data loaded:', response);
      
      if (response.team) {
        setTeam(response.team);
        setSquad(response.squad);
        
        // Mapear los jugadores con la info completa
        const playersWithDetails = response.squad?.players || [];
        setSelections(playersWithDetails);
      }
    } catch (error) {
      console.error('Error loading team:', error);
      toast.error('Error al cargar el equipo');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailablePlayers = async () => {
    try {
      const queryFilters = {
        ...filters,
        sortBy: 'totalPoints',
        sortOrder: 'desc',
        page: 1,
        limit: 50
      };

      const response = await fantasyApi.getAvailablePlayers(queryFilters);
      const payload = response?.data?.data || response?.data || {};
      const items = payload.items || [];

      setAvailablePlayers(items);
    } catch (error) {
      console.error('Error loading players:', error);
      toast.error('Error al cargar jugadores');
    }
  };

  const handlePositionClick = (position) => {
    setSelectedPosition(position);
    setFilters(prev => ({ 
      ...prev, 
      position: position === 'BENCH' ? '' : position 
    }));
    setShowPlayerList(true);
  };

  const handleSelectPlayer = async (player) => {
    try {
      toast.success(`${player.name} agregado al equipo`);
      setShowPlayerList(false);
      loadTeamData();
    } catch (error) {
      console.error('Error selecting player:', error);
      toast.error('Error al seleccionar jugador');
    }
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando tu equipo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 px-2 md:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 text-center">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
            {team?.name || 'Mi Equipo'}
          </h1>
          <div className="flex justify-center space-x-4 text-sm text-gray-600">
            <span>Presupuesto: ${team?.budget?.toFixed(1) || '100.0'}M</span>
            <span>Puntos: {team?.totalPoints || 0}</span>
            <span>Jugadores: {selections.length}/15</span>
          </div>
          
          {/* Validación de formación */}
          {squad?.distribution && (
            <div className="mt-3 flex justify-center items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">
                Formación: {squad.distribution.GOALKEEPER}-{squad.distribution.DEFENDER}-{squad.distribution.MIDFIELDER}-{squad.distribution.FORWARD}
              </span>
              {selections.length === 15 && squad.distribution.GOALKEEPER === 2 && 
               squad.distribution.DEFENDER === 5 && squad.distribution.MIDFIELDER === 5 && 
               squad.distribution.FORWARD === 3 ? (
                <span className="text-green-600 text-sm">✓ Válido</span>
              ) : (
                <span className="text-orange-600 text-sm">⚠ Requiere 2-5-5-3</span>
              )}
            </div>
          )}
        </div>

        {/* Mostrar jugadores en el campo si hay selecciones */}
        {selections.length > 0 ? (
          <>
            {/* Campo de fútbol profesional */}
            <div className="mb-6">
              <ProfessionalFootballField 
                selectedPlayers={selections.map(sel => ({
                  id: sel.playerId,
                  name: sel.name,
                  position: sel.position,
                  team: sel.team,
                  price: sel.price,
                  totalPoints: sel.totalPoints,
                  isCaptain: sel.isCaptain,
                  isViceCaptain: sel.isViceCaptain
                }))}
                onPlayerClick={(playerId) => {
                  // Encontrar la selección y abrir el modal para cambiar jugador
                  const selection = selections.find(s => s.playerId === playerId);
                  if (selection) {
                    handlePositionClick(selection.position);
                  }
                }}
                teamName={team?.name}
              />
            </div>

            {/* Lista de jugadores con detalles */}
            <div className="bg-white rounded-lg shadow p-4 md:p-6 mb-6">
              <h2 className="text-lg font-semibold mb-4">Plantilla Completa</h2>
              <div className="space-y-2">
                {['GOALKEEPER', 'DEFENDER', 'MIDFIELDER', 'FORWARD'].map(position => {
                  const posPlayers = selections.filter(p => p.position === position);
                  if (posPlayers.length === 0) return null;
                  
                  return (
                    <div key={position} className="border-b pb-2">
                      <h3 className="text-sm font-semibold text-gray-700 mb-2">
                        {position === 'GOALKEEPER' && '🧤 Porteros'}
                        {position === 'DEFENDER' && '🛡️ Defensas'}
                        {position === 'MIDFIELDER' && '⚙️ Mediocampistas'}
                        {position === 'FORWARD' && '⚽ Delanteros'}
                        <span className="ml-2 text-gray-500">({posPlayers.length})</span>
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {posPlayers.map(player => (
                          <div key={player.playerId} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex items-center space-x-2 flex-1">
                              <span className="text-lg">
                                {player.isCaptain && '⭐'}
                                {player.isViceCaptain && '🅥'}
                              </span>
                              <div className="flex-1">
                                <div className="text-sm font-medium">{player.name}</div>
                                <div className="text-xs text-gray-500">
                                  {typeof player.team === 'string' ? player.team : player.team?.name}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-semibold text-blue-600">{player.totalPoints} pts</div>
                              <div className="text-xs text-gray-500">${player.price}M</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="text-6xl mb-4">⚽</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No tienes jugadores en tu equipo
            </h2>
            <p className="text-gray-600 mb-6">
              Comienza agregando jugadores a tu equipo
            </p>
            <button
              onClick={() => setShowPlayerList(true)}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Agregar Jugadores
            </button>
          </div>
        )}

        {showPlayerList && (
          <div className="bg-white rounded-lg shadow p-4 md:p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">
                {selectedPosition ? `Seleccionar ${selectedPosition}` : 'Seleccionar Jugador'}
              </h2>
              <button
                onClick={() => setShowPlayerList(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <PlayerFilters 
              filters={filters}
              onFilterChange={handleFilterChange}
              isMobile={isMobile}
            />

            <PlayerList
              players={availablePlayers}
              onSelectPlayer={handleSelectPlayer}
              selectedPosition={selectedPosition}
              isMobile={isMobile}
            />
          </div>
        )}

        {/* Botón flotante para agregar jugadores */}
        <button
          onClick={() => setShowPlayerList(true)}
          className="fixed bottom-6 right-6 bg-blue-600 text-white px-4 py-3 md:px-6 md:py-4 rounded-full shadow-lg hover:bg-blue-700 transition-colors z-50 flex items-center space-x-2"
        >
          <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span className="text-sm md:text-base font-medium hidden sm:inline">
            {showPlayerList ? 'Cerrar' : 'Agregar Jugadores'}
          </span>
        </button>
      </div>
    </div>
  );
};

export default MyTeam;