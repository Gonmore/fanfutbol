import React, { useState, useEffect, useRef } from 'react';
import { fantasyApi, teamsService } from '../services/api';
import LoadingSpinner from './LoadingSpinner';
import PlayerModal from './PlayerModal';

const PlayerSearch = ({ teamId, currentPlayers = [], onPlayerAdd, onPlayerSelect, selectedPlayerIds = [], budget = 100, filterPosition = null }) => {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalPlayerId, setModalPlayerId] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 30
  });
  const [filters, setFilters] = useState({
    position: filterPosition || '',
    maxPrice: '',
    minPrice: '',
    search: '',
    teamId: ''
  });

  const [teams, setTeams] = useState([]);
  const [clubQuery, setClubQuery] = useState('');
  const [clubOpen, setClubOpen] = useState(false);
  const clubRef = useRef(null);

  useEffect(() => {
    if (filterPosition) {
      setFilters(prev => ({ ...prev, position: filterPosition }));
    }
  }, [filterPosition]);

  useEffect(() => {
    // initialize teamId from prop if provided
    if (teamId) {
      setFilters(prev => ({ ...prev, teamId: teamId }));
    }
  }, [teamId]);

  useEffect(() => {
    loadPlayers();
  }, [filters.position, filters.maxPrice, filters.minPrice, pagination.currentPage]);

  // click-outside to close club dropdown
  useEffect(() => {
    const onDocClick = (e) => {
      if (clubRef.current && !clubRef.current.contains(e.target)) {
        setClubOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);
  useEffect(() => {
    // Load clubs (teams table) for the club filter
    let mounted = true;
    const loadClubs = async () => {
      try {
        const resp = await teamsService.getTeams();
        // teamsService.getTeams() may return response.data or the full axios response
        // accept multiple shapes: resp?.data?.data || resp?.data || resp
        const data = resp?.data?.data || resp?.data || resp || [];
        if (mounted) setTeams(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error loading clubs for filter', err);
      }
    };

    loadClubs();
    return () => { mounted = false };
  }, []);

  const loadPlayers = async () => {
    try {
      setLoading(true);
      console.log('Loading players with filters:', filters, 'page:', pagination.currentPage);
      
      const params = {
        ...filters,
        page: pagination.currentPage,
        limit: pagination.itemsPerPage
      };
      
      const response = await fantasyApi.getAvailablePlayers(params);
      // backend: { success: true, data: { items, pagination } }
      const payload = response?.data?.data || response?.data || {};
      const items = payload.items || [];
      const paginationData = payload.pagination || {};

      setPlayers(Array.isArray(items) ? items : []);

      // Actualizar información de paginación (usar total/totalPages si vienen)
      setPagination(prev => ({
        ...prev,
        totalPages: paginationData.totalPages || prev.totalPages || 1,
        totalItems: paginationData.total || paginationData.totalItems || prev.totalItems || 0
      }));
    } catch (error) {
      console.error('Error loading players:', error);
      setPlayers([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, currentPage: newPage }));
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    // Resetear a la primera página cuando cambian los filtros
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  const isPlayerInTeam = (playerId) => {
    // Para onboarding, usar selectedPlayerIds
    if (selectedPlayerIds && selectedPlayerIds.length > 0) {
      return selectedPlayerIds.includes(playerId);
    }
    // Para MyTeam, usar currentPlayers
    return currentPlayers.some(selection => selection.player?.id === playerId || selection.id === playerId);
  };

  const filteredPlayers = players.filter(player => {
    if (filters.search) {
      return player.name.toLowerCase().includes(filters.search.toLowerCase());
    }
    return true;
  });

  const positionColors = {
    'GOALKEEPER': 'bg-yellow-100 text-yellow-800',
    'DEFENDER': 'bg-blue-100 text-blue-800',
    'MIDFIELDER': 'bg-green-100 text-green-800',
    'FORWARD': 'bg-red-100 text-red-800'
  };

  const positionLabels = {
    'GOALKEEPER': 'POR',
    'DEFENDER': 'DEF',
    'MIDFIELDER': 'MED',
    'FORWARD': 'DEL'
  };

  return (
    <div className="space-y-6">
      {/* Filtros optimizados para móvil */}
      <div className="card p-4">
        
        {/* Primera fila: Buscar + Club */}
  <div className="grid grid-cols-2 gap-2 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Buscar</label>
            <input
              type="text"
              className="form-input"
              placeholder="Nombre..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>

          {/* Club (searchable with logos) */}
          <div className="relative" ref={clubRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Club</label>
            <div>
              <button
                type="button"
                className="form-input w-full text-left flex items-center justify-between"
                onClick={() => setClubOpen(open => !open)}
              >
                <div className="flex items-center space-x-2 truncate">
                  {filters.teamId ? (
                    (() => {
                      const sel = teams.find(t => String(t.id) === String(filters.teamId));
                      return sel ? (
                        <>
                          {sel.logo ? (
                            <img src={sel.logo} alt={sel.name} className="w-5 h-5 rounded-full object-cover" />
                          ) : (
                            <div className="w-5 h-5 rounded-full bg-gray-200" />
                          )}
                          <span className="truncate">{sel.name}</span>
                        </>
                      ) : <span className="text-gray-500 truncate">Selecciona un club</span>;
                    })()
                  ) : (
                    <span className="text-gray-500">Todos</span>
                  )}
                </div>
                <div className="text-gray-400">▾</div>
              </button>
            </div>

            {clubOpen && (
              <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded shadow-lg">
                <div className="p-2">
                  <input
                    type="text"
                    className="form-input w-full"
                    placeholder="Buscar club..."
                    value={clubQuery}
                    onChange={(e) => setClubQuery(e.target.value)}
                  />
                </div>
                <div className="max-h-56 overflow-auto">
                  <button
                    type="button"
                    className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center space-x-2"
                    onClick={() => {
                      handleFilterChange('teamId', '');
                      setClubOpen(false);
                      setClubQuery('');
                    }}
                  >
                    <span className="text-sm text-gray-700">Todos</span>
                  </button>
                  {teams
                    .filter(t => t.name.toLowerCase().includes(clubQuery.toLowerCase()))
                    .map(t => (
                      <button
                        key={t.id}
                        type="button"
                        className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center space-x-2"
                        onClick={() => {
                          handleFilterChange('teamId', String(t.id));
                          setClubOpen(false);
                          setClubQuery('');
                        }}
                      >
                        {t.logo ? (
                          <img src={t.logo} alt={t.name} className="w-5 h-5 rounded-full object-cover" />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-gray-200" />
                        )}
                        <span className="truncate text-sm text-gray-700">{t.name}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Segunda fila: Pos, Precio Max, Botón Buscar */}
  <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pos</label>
            <select
              className="form-input"
              value={filters.position}
              onChange={(e) => handleFilterChange('position', e.target.value)}
            >
              <option value="">Todas</option>
              <option value="GOALKEEPER">POR</option>
              <option value="DEFENDER">DEF</option>
              <option value="MIDFIELDER">MED</option>
              <option value="FORWARD">DEL</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Precio Max</label>
            <input
              type="number"
              className="form-input"
              placeholder="15.0"
              step="0.1"
              value={filters.maxPrice}
              onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={loadPlayers}
              className="btn btn-primary w-full h-10 flex items-center justify-center"
            >
              <span className="text-white text-lg">🔍</span>
            </button>
          </div>
        </div>
      </div>

      {/* Lista de jugadores con footer de sección */}
      <div>
        <div className="overflow-auto" style={{ maxHeight: '55vh' }}>
          {loading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredPlayers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No se encontraron jugadores con los filtros aplicados
                </div>
              ) : (
                filteredPlayers.map((player) => (
                  <div
                      key={player.id}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          // abrir modal con la ficha del jugador
                          setModalPlayerId(player.id);
                          setModalOpen(true);
                        }
                      }}
                      onClick={() => {
                        // abrir modal con la ficha del jugador
                        setModalPlayerId(player.id);
                        setModalOpen(true);
                      }}
                      className="card p-2 md:p-3 hover:shadow-lg transition-shadow cursor-pointer"
                      style={{ maxWidth: '430px' }}
                    >
                      <div className="flex items-center justify-between space-x-3">
                      <div className="flex items-center space-x-3 min-w-0">
                        {/* Foto del jugador compacto */}
                        <div className="w-9 h-9 md:w-10 md:h-10 bg-gray-200 rounded-full overflow-hidden flex-shrink-0">
                          {player.photo ? (
                            <img
                              src={player.photo}
                              alt={player.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                              👤
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <h4 className="font-semibold text-gray-900 text-sm md:text-base truncate">
                              {player.name}
                            </h4>
                            <span className={`badge text-[11px] ${positionColors[player.position]}`}>
                              {positionLabels[player.position]}
                            </span>
                          </div>

                            <div className="flex items-center gap-2 text-[12px] text-gray-600 truncate">
                              {player.team?.logo ? (
                                <img src={player.team.logo} alt={player.team?.name} className="w-4 h-4 rounded-full object-cover" />
                              ) : null}
                              <span className="truncate">{player.team?.name}</span>
                              <span className="font-semibold text-sm text-gray-900">{player.totalPoints} pts</span>
                            </div>
                        </div>

                        <div className="flex-shrink-0 text-right ml-2">
                          <div className="text-lg md:text-xl font-extrabold text-gray-900">
                            ${player.price}M
                          </div>
                          <div className="text-sm text-gray-600">Forma: {player.form.toFixed(1)}</div>
                        </div>

                        <div className="flex-shrink-0 ml-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onPlayerSelect) {
                                onPlayerSelect(player);
                              } else if (onPlayerAdd) {
                                onPlayerAdd(player.id);
                              }
                            }}
                            disabled={isPlayerInTeam(player.id) || (budget !== undefined && player.price > budget)}
                            className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                              isPlayerInTeam(player.id)
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : (budget !== undefined && player.price > budget)
                                ? 'bg-red-100 text-red-400 cursor-not-allowed'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            {isPlayerInTeam(player.id) ? 'Sel' : (budget !== undefined && player.price > budget) ? 'Sin $' : 'Sel'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Estadísticas detalladas - más compactas en móvil */}
                      <div className="mt-2 md:mt-3 pt-2 md:pt-3 border-t border-gray-100">
                        <div className="grid grid-cols-4 gap-1 md:gap-4 text-xs md:text-sm">
                          <div className="text-center">
                            <div className="font-medium text-gray-900">{player.appearances}</div>
                            <div className="text-gray-500 text-xs">PJ</div>
                          </div>
                          <div className="text-center">
                            <div className="font-medium text-gray-900">{player.goals}</div>
                            <div className="text-gray-500 text-xs"><span className="md:hidden">G</span><span className="hidden md:inline">Goles</span></div>
                          </div>
                          <div className="text-center">
                            <div className="font-medium text-gray-900">{player.assists}</div>
                            <div className="text-gray-500 text-xs"><span className="md:hidden">A</span><span className="hidden md:inline">Asist</span></div>
                          </div>
                        </div>
                      </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Player Modal */}
        {modalOpen && modalPlayerId && (
          <PlayerModal
            playerId={modalPlayerId}
            isOpen={modalOpen}
            onClose={() => { setModalOpen(false); setModalPlayerId(null); }}
          />
        )}

        {/* Pagination rendered in normal flow so it appears between list and sticky buttons */}
        {!loading && (pagination.totalPages || 1) > 1 && (
          <div className="mt-4 bg-white border-t border-gray-200">
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-center">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handlePageChange(1)}
                  disabled={(pagination.currentPage || 1) === 1}
                  className="px-3 py-2 rounded border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  aria-label="Primera página"
                >
                  «
                </button>

                <button
                  onClick={() => handlePageChange((pagination.currentPage || 1) - 1)}
                  disabled={(pagination.currentPage || 1) === 1}
                  className="px-3 py-2 rounded border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  aria-label="Página anterior"
                >
                  ‹
                </button>

                {(() => {
                  const current = pagination.currentPage || 1;
                  const total = pagination.totalPages || 1;
                  let pages = [];
                  if (total <= 3) {
                    for (let i = 1; i <= total; i++) pages.push(i);
                  } else if (current === 1) {
                    pages = [1, 2, 3];
                  } else if (current === total) {
                    pages = [total - 2, total - 1, total];
                  } else {
                    pages = [current - 1, current, current + 1];
                  }

                  return pages.map(p => (
                    <button
                      key={p}
                      onClick={() => handlePageChange(p)}
                      className={`px-4 py-2 rounded text-sm ${p === current ? 'bg-blue-600 text-white font-medium' : 'border border-gray-300 hover:bg-gray-50'}`}
                    >
                      {p}
                    </button>
                  ));
                })()}

                <button
                  onClick={() => handlePageChange((pagination.currentPage || 1) + 1)}
                  disabled={(pagination.currentPage || 1) === (pagination.totalPages || 1)}
                  className="px-3 py-2 rounded border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  aria-label="Página siguiente"
                >
                  ›
                </button>

                <button
                  onClick={() => handlePageChange(pagination.totalPages || 1)}
                  disabled={(pagination.currentPage || 1) === (pagination.totalPages || 1)}
                  className="px-3 py-2 rounded border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  aria-label="Última página"
                >
                  »
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlayerSearch;