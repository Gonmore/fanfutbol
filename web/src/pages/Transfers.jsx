import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { transfersService, playersService, fixturesService, fantasyApi } from '../services/api';
import { toast } from 'react-hot-toast';
import { 
  MagnifyingGlassIcon, 
  FunnelIcon, 
  ArrowsRightLeftIcon,
  PlusIcon,
  MinusIcon,
  CheckIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import PlayerModal from '../components/PlayerModal';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatPrice } from '../utils/formatters';

const Transfers = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [transfersStatus, setTransfersStatus] = useState(null);
  const [myTeam, setMyTeam] = useState(null);
  const [availablePlayers, setAvailablePlayers] = useState([]);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [transferMode, setTransferMode] = useState('add'); // 'add' | 'swap'
  const [playerToSwap, setPlayerToSwap] = useState(null);

  // Estado para el modal del jugador
  const [selectedPlayerForModal, setSelectedPlayerForModal] = useState(null);
  const [showPlayerDetailModal, setShowPlayerDetailModal] = useState(false);
  const [playerStats, setPlayerStats] = useState(null);
  const [upcomingFixtures, setUpcomingFixtures] = useState([]);

  // Estado para cambios pendientes (sistema local antes de guardar)
  const [pendingChanges, setPendingChanges] = useState({
    playersToAdd: [],     // IDs de jugadores a agregar
    playersToRemove: [],  // IDs de jugadores a remover
    localSquad: null      // Copia local del equipo con cambios aplicados
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [freeTransfersUsed, setFreeTransfersUsed] = useState(0); // Transferencias gratuitas usadas esta semana
  const MAX_FREE_TRANSFERS = 2; // Máximo de transferencias gratuitas por semana
  const TRANSFER_COST_POINTS = 10; // Puntos que cuesta cada transferencia extra

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPlayers, setTotalPlayers] = useState(0);

  // Filtros
  const [filters, setFilters] = useState({
    search: '',
    position: '',
    minPrice: '',
    maxPrice: '',
    sortBy: 'points',
    order: 'desc'
  });

  // Función helper para obtener el teamId del usuario
  const getUserTeamId = () => {
    return myTeam?.team?.id;
  };

  // Obtener el equipo actual (con cambios pendientes aplicados)
  const getCurrentSquad = () => {
    return pendingChanges.localSquad || myTeam?.squad;
  };

  // Inicializar squad local cuando cambia myTeam
  useEffect(() => {
    if (myTeam?.squad && !pendingChanges.localSquad) {
      setPendingChanges(prev => ({
        ...prev,
        localSquad: JSON.parse(JSON.stringify(myTeam.squad)) // Deep copy del squad
      }));
    }
  }, [myTeam]);

  // Cargar datos iniciales
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      
      // Obtener estado de transferencias
      const status = await transfersService.getStatus();
      setTransfersStatus(status);

      // Obtener equipos del usuario
      const teamsResponse = await fantasyApi.getMyTeam();
      const userTeam = teamsResponse.data?.data;

      if (userTeam && userTeam.id) {
        // Usuario tiene equipo, obtener datos detallados
        const team = await transfersService.getMyTeam(userTeam.id);
        setMyTeam(team);
        
        // Cargar transferencias usadas esta semana desde el backend
        setFreeTransfersUsed(team.squad?.transfersUsedThisWeek || 0);
      } else {
        // Usuario no tiene equipo, mostrar mensaje
        console.log('Usuario no tiene equipos fantasy creados');
        setMyTeam(null);
      }

      // Cargar jugadores disponibles
      await loadPlayers();
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  const loadPlayers = async () => {
    try {
      const params = {
        page: currentPage,
        limit: 50,
        ...(filters.position && { position: filters.position }),
        ...(filters.search && { search: filters.search }),
        ...(filters.minPrice && { minPrice: parseFloat(filters.minPrice) }),
        ...(filters.maxPrice && { maxPrice: parseFloat(filters.maxPrice) }),
        sortBy: filters.sortBy,
        order: filters.order
      };

      const response = await playersService.getPlayers(params);
      const players = Array.isArray(response) ? response : response.data?.items || [];
      console.log('Loaded players count:', players.length);
      console.log('Response data:', response.data);
      if (players.length > 0) {
        console.log('First player example:', players[0]);
      }
      setAvailablePlayers(players);
      
      // Actualizar paginación
      if (response.data?.pagination) {
        setTotalPages(response.data.pagination.totalPages || 1);
        setTotalPlayers(response.data.pagination.total || players.length);
      } else if (response.data) {
        setTotalPages(response.data.totalPages || 1);
        setTotalPlayers(response.data.total || players.length);
      } else {
        // Si no hay metadata de paginación, asumir que hay más páginas
        setTotalPages(players.length === 50 ? 2 : 1);
        setTotalPlayers(players.length);
      }
    } catch (error) {
      console.error('Error loading players:', error);
      toast.error('Error al cargar jugadores');
    }
  };

  // Recargar jugadores cuando cambian los filtros
  useEffect(() => {
    const debounce = setTimeout(() => {
      setCurrentPage(1); // Reset a página 1 al cambiar filtros
      loadPlayers();
    }, 500);

    return () => clearTimeout(debounce);
  }, [filters]);

  // Recargar jugadores cuando cambia la página
  useEffect(() => {
    loadPlayers();
  }, [currentPage]);

  // Agregar jugador al equipo (LOCAL - no guarda en backend)
  const handleAddPlayer = async (playerId) => {
    const teamId = getUserTeamId();
    if (!teamId) {
      toast.error('No tienes un equipo creado');
      return;
    }

    if (!transfersStatus?.transfersOpen) {
      toast.error('Las transferencias están cerradas');
      return;
    }

    try {
      // Buscar el jugador en la lista de disponibles
      const player = availablePlayers.find(p => p.id === playerId);
      if (!player) {
        toast.error('Jugador no encontrado');
        return;
      }

      // Verificar límite de jugadores
      const currentSquad = getCurrentSquad();
      if (currentSquad.players.length >= 15) {
        toast.error('El equipo ya tiene 15 jugadores');
        return;
      }

      // Verificar presupuesto
      const playerPrice = player.currentPrice || player.price || 5.0;
      const currentBudget = parseFloat(currentSquad.availableBudget || 0);
      if (currentBudget < playerPrice) {
        toast.error('Presupuesto insuficiente');
        return;
      }

      // Crear nueva copia del squad con el jugador agregado
      const newLocalSquad = JSON.parse(JSON.stringify(currentSquad));
      
      // Agregar jugador al squad
      newLocalSquad.players.push({
        id: `temp-${Date.now()}`,
        playerId: player.id,
        position: player.position,
        player: player,
        isCaptain: false,
        isViceCaptain: false,
        isStarting: false
      });

      // Actualizar presupuesto y valor del equipo (todo en millones)
      const currentTeamValue = parseFloat(newLocalSquad.teamValue || 0);
      const newTeamValue = currentTeamValue + playerPrice;
      const newBudget = currentBudget - playerPrice;
      
      newLocalSquad.teamValue = newTeamValue.toFixed(1);
      newLocalSquad.availableBudget = newBudget.toFixed(1);
      newLocalSquad.teamValue = newTeamValue.toFixed(1);
      newLocalSquad.totalPlayers = newLocalSquad.players.length;

      // Actualizar estado local
      setPendingChanges(prev => ({
        playersToAdd: [...prev.playersToAdd, playerId],
        playersToRemove: prev.playersToRemove.filter(id => id !== playerId),
        localSquad: newLocalSquad
      }));

      setHasUnsavedChanges(true);
      toast.success(`${player.name} agregado (pendiente de guardar)`);
      
    } catch (error) {
      console.error('Error adding player locally:', error);
      toast.error('Error al agregar jugador');
    }
  };

  // Remover jugador del equipo (LOCAL - no guarda en backend)
  const handleRemovePlayer = async (playerId) => {
    const teamId = getUserTeamId();
    if (!teamId) {
      toast.error('No tienes un equipo creado');
      return;
    }

    if (!transfersStatus?.transfersOpen) {
      toast.error('Las transferencias están cerradas');
      return;
    }

    try {
      const currentSquad = getCurrentSquad();
      
      // Buscar el jugador en el squad
      const playerInSquad = currentSquad.players.find(p => 
        (p.playerId || p.player?.id || p.id) === playerId
      );
      
      if (!playerInSquad) {
        toast.error('Jugador no encontrado en el equipo');
        return;
      }

      const player = playerInSquad.player;
      const playerPrice = player.currentPrice || player.price || 5.0;

      // Crear nueva copia del squad sin el jugador
      const newLocalSquad = JSON.parse(JSON.stringify(currentSquad));
      
      // Remover jugador del squad
      newLocalSquad.players = newLocalSquad.players.filter(p => 
        (p.playerId || p.player?.id || p.id) !== playerId
      );

      // Actualizar presupuesto y valor del equipo (todo en millones)
      const currentTeamValue = parseFloat(newLocalSquad.teamValue || 0);
      const currentBudget = parseFloat(newLocalSquad.availableBudget || 0);
      const newTeamValue = currentTeamValue - playerPrice;
      const newBudget = currentBudget + playerPrice;
      
      newLocalSquad.teamValue = newTeamValue.toFixed(1);
      newLocalSquad.availableBudget = newBudget.toFixed(1);
      newLocalSquad.totalPlayers = newLocalSquad.players.length;

      // Actualizar estado local
      setPendingChanges(prev => ({
        playersToAdd: prev.playersToAdd.filter(id => id !== playerId),
        playersToRemove: [...prev.playersToRemove, playerId],
        localSquad: newLocalSquad
      }));

      setHasUnsavedChanges(true);
      toast.success(`${player.name} removido (+${formatPrice(playerPrice)}M) - pendiente de guardar`);
      
    } catch (error) {
      console.error('Error removing player locally:', error);
      toast.error('Error al remover jugador');
    }
  };

  // Guardar todos los cambios pendientes en el backend
  const handleSaveChanges = async () => {
    const teamId = getUserTeamId();
    if (!teamId) {
      toast.error('No tienes un equipo creado');
      return;
    }

    if (!hasUnsavedChanges) {
      toast.success('No hay cambios pendientes para guardar');
      return;
    }

    // Validar que el equipo tenga exactamente 15 jugadores
    const currentSquad = getCurrentSquad();
    const totalPlayers = currentSquad?.players?.length || 0;
    
    if (totalPlayers !== 15) {
      toast.error(`El equipo debe tener exactamente 15 jugadores. Actualmente tienes ${totalPlayers}.`);
      return;
    }

    // Calcular número total de transferencias
    const totalTransfers = pendingChanges.playersToAdd.length + pendingChanges.playersToRemove.length;
    const transfersThisSession = totalTransfers;
    const totalWithPrevious = freeTransfersUsed + transfersThisSession;
    const extraTransfers = Math.max(0, totalWithPrevious - MAX_FREE_TRANSFERS);
    const pointsPenalty = extraTransfers * TRANSFER_COST_POINTS;

    // Mostrar advertencia si hay penalización
    if (pointsPenalty > 0) {
      const confirmSave = window.confirm(
        `Vas a hacer ${totalTransfers} transferencia(s).\n` +
        `Ya has usado ${freeTransfersUsed} transferencia(s) gratuita(s).\n` +
        `Total: ${totalWithPrevious} transferencias.\n\n` +
        `Esto te costará ${pointsPenalty} puntos (${extraTransfers} transferencias extras × ${TRANSFER_COST_POINTS} pts).\n\n` +
        `¿Deseas continuar?`
      );
      if (!confirmSave) {
        return;
      }
    }

    try {
      setLoading(true);
      toast.loading('Guardando cambios...');

      // Primero remover jugadores
      for (const playerId of pendingChanges.playersToRemove) {
        await transfersService.removePlayer(teamId, playerId);
      }

      // Luego agregar nuevos jugadores
      for (const playerId of pendingChanges.playersToAdd) {
        await transfersService.addPlayer(teamId, playerId);
      }

      // Recargar equipo actualizado desde el servidor
      const updatedTeam = await transfersService.getMyTeam(teamId);
      setMyTeam(updatedTeam);
      
      // Actualizar contador de transferencias usadas
      setFreeTransfersUsed(updatedTeam.squad?.transfersUsedThisWeek || totalWithPrevious);

      // Resetear cambios pendientes
      setPendingChanges({
        playersToAdd: [],
        playersToRemove: [],
        localSquad: null
      });
      setHasUnsavedChanges(false);

      toast.dismiss();
      if (pointsPenalty > 0) {
        toast.success(`¡Cambios guardados! Penalización: -${pointsPenalty} pts`);
      } else {
        toast.success('¡Cambios guardados exitosamente!');
      }

      // Recargar jugadores disponibles
      await loadPlayers();
      
    } catch (error) {
      console.error('Error saving changes:', error);
      const errorMsg = error.response?.data?.error || 'Error al guardar cambios';
      toast.dismiss();
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Descartar todos los cambios pendientes
  const handleDiscardChanges = () => {
    setPendingChanges({
      playersToAdd: [],
      playersToRemove: [],
      localSquad: myTeam?.squad ? JSON.parse(JSON.stringify(myTeam.squad)) : null
    });
    setHasUnsavedChanges(false);
    toast.success('Cambios descartados');
  };

  // Intercambiar jugadores
  const handleSwapPlayers = async (removePlayerId, addPlayerId) => {
    const teamId = getUserTeamId();
    if (!teamId) {
      toast.error('No tienes un equipo creado');
      return;
    }

    if (!transfersStatus?.transfersOpen) {
      toast.error('Las transferencias están cerradas');
      return;
    }

    try {
      const result = await transfersService.swapPlayers(
        getUserTeamId(),
        removePlayerId,
        addPlayerId
      );
      toast.success(`Intercambio exitoso: ${result.swap.removed.name} → ${result.swap.added.name}`);
      
      // Recargar equipo
      const updatedTeam = await transfersService.getMyTeam(getUserTeamId());
      setMyTeam(updatedTeam);
      
      // Reset swap mode
      setTransferMode('add');
      setPlayerToSwap(null);
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Error al intercambiar jugadores';
      toast.error(errorMsg);
    }
  };

  // Iniciar modo swap
  const startSwapMode = (player) => {
    setTransferMode('swap');
    setPlayerToSwap(player);
    toast('Selecciona un jugador de la misma posición para intercambiar', {
      icon: '🔄',
      duration: 3000
    });
  };

  // Cancelar modo swap
  const cancelSwapMode = () => {
    setTransferMode('add');
    setPlayerToSwap(null);
  };

  // Abrir modal del jugador con detalles
  const openPlayerModal = async (player) => {
    console.log('Opening modal for player:', player);
    
    // Los jugadores del campo tienen estructura diferente (FantasySelection)
    // player.player contiene los datos del jugador real
    const playerData = player.player || player;
    const playerId = playerData.id || playerData.apiId || player.playerId;
    
    console.log('Player data:', playerData);
    console.log('Using Player ID:', playerId, 'for player:', playerData.name);
    
    if (!playerId) {
      toast.error('No se pudo obtener el ID del jugador');
      console.error('Could not extract player ID from:', player);
      return;
    }
    
    try {
      // Asegurar que el playerData tenga el ID correcto
      const playerWithId = {
        ...playerData,
        id: playerId
      };
      setSelectedPlayerForModal(playerWithId);

      // Cargar estadísticas del jugador
      const statsResponse = await playersService.getPlayerStats(playerId);
      setPlayerStats(statsResponse.data);

      // Cargar próximos partidos del equipo del jugador
      if (playerData.team?.name) {
        try {
          const fixturesResponse = await fixturesService.getFixtures({
            teamName: playerData.team.name,
            limit: 10,
            sortBy: 'date',
            order: 'asc'
          });
          // Los fixtures ya vienen filtrados por el backend
          const teamFixtures = fixturesResponse.data?.items || [];
          setUpcomingFixtures(teamFixtures);
        } catch (error) {
          console.error('Error loading fixtures:', error);
          setUpcomingFixtures([]);
        }
      } else {
        setUpcomingFixtures([]);
      }

      setShowPlayerDetailModal(true);
    } catch (error) {
      console.error('Error loading player details:', error);
      toast.error('Error al cargar detalles del jugador');
    }
  };

  // Cerrar modal del jugador
  const closePlayerModal = () => {
    setShowPlayerDetailModal(false);
    setSelectedPlayerForModal(null);
    setPlayerStats(null);
    setUpcomingFixtures([]);
  };

  // Vender jugador (usa sistema local, no llama al backend hasta guardar)
  const sellPlayer = async (player) => {
    const teamId = getUserTeamId();
    if (!teamId) {
      toast.error('No tienes un equipo creado');
      return;
    }

    if (!transfersStatus?.transfersOpen) {
      toast.error('Las transferencias están cerradas');
      return;
    }

    // Extraer el ID correcto del jugador
    const playerId = player.id || player.playerId || player.player?.id;
    
    // Usar handleRemovePlayer que actualiza el estado local
    await handleRemovePlayer(playerId);
    
    // Cerrar modal
    closePlayerModal();
  };

  // Verificar si un jugador está en mi equipo (usa squad local con cambios pendientes)
  const isPlayerInTeam = (playerId) => {
    const currentSquad = getCurrentSquad();
    if (!currentSquad?.players) {
      return false;
    }
    return currentSquad.players.some(p => {
      const pId = p.playerId || p.player?.id || p.id;
      return pId === playerId;
    });
  };

  // Simplificar posiciones
  const simplifyPosition = (position) => {
    const positionMap = {
      'GOALKEEPER': 'POR',
      'Goalkeeper': 'POR',
      'DEFENDER': 'DEF',
      'Defender': 'DEF',
      'MIDFIELDER': 'MED',
      'Midfielder': 'MED',
      'FORWARD': 'DEL',
      'Forward': 'DEL',
      'ATTACKER': 'DEL',
      'Attacker': 'DEL'
    };
    return positionMap[position] || position;
  };

  // Función helper para renderizar un jugador en el campo
  const renderPlayerOnField = (player, size = 'large', position = null) => {
    const circleSize = size === 'large' ? 'w-12 h-16' : size === 'medium' ? 'w-10 h-14' : 'w-8 h-12';
    const textSize = size === 'large' ? 'text-xs' : 'text-xs';
    const logoSize = size === 'large' ? 'w-8 h-8' : 'w-6 h-6';

    if (!player) {
      return (
        <div 
          className="flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
          onClick={() => {
            if (position) {
              setFilters({ ...filters, position });
              toast.success(`Mostrando jugadores: ${simplifyPosition(position)}`);
              // Scroll al listado de jugadores disponibles
              setTimeout(() => {
                const marketplace = document.getElementById('players-marketplace');
                if (marketplace) {
                  marketplace.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }, 100);
            }
          }}
          title={position ? `Click para ver ${simplifyPosition(position)}s` : 'Posición vacía'}
        >
          <div className={`${circleSize} bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center text-white/50 font-bold text-xs border-2 border-white/30 border-dashed hover:border-white/60 hover:bg-white/30 transition-all`}>
            <PlusIcon className="h-6 w-6" />
          </div>
          <span className={`${textSize} text-white/50 font-semibold mt-1 text-center`}>
            {position ? simplifyPosition(position) : 'Vacío'}
          </span>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center relative">
        <div
          className={`${circleSize} rounded-lg border-2 border-white shadow-lg cursor-pointer hover:scale-110 transition-transform relative`}
          onClick={() => openPlayerModal(player)}
          title={`${player.name || player.player?.name || 'Jugador'} - Click para ver detalles`}
        >
          {/* Foto del jugador */}
          {player.photo || player.player?.photo ? (
            <img
              src={player.photo || player.player?.photo}
              alt={player.name || player.player?.name || 'Jugador'}
              className="w-full h-full object-cover rounded-lg"
              onError={(e) => {
                e.target.src = '/default-avatar.png';
              }}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold rounded-lg">
              {(player.name || player.player?.name || '?').charAt(0).toUpperCase()}
            </div>
          )}

          {/* Indicadores de capitán/vice */}
          {player.isCaptain && <span className="absolute -top-1 -right-1 text-xs z-10">⭐</span>}
          {player.isViceCaptain && <span className="absolute -top-1 -right-1 text-xs z-10">🅥</span>}
        </div>

        {/* Logo del equipo - capa superior que sobresale */}
        {(player.team?.logo || player.player?.team?.logo) && (
          <div className={`absolute top-0 left-0 ${logoSize} bg-white rounded-full p-0.5 shadow-sm -translate-x-1 -translate-y-1 z-20`}>
            <img
              src={player.team?.logo || player.player?.team?.logo}
              alt={player.team?.name || player.player?.team?.name || 'Team'}
              className="w-full h-full object-contain rounded-full"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
        )}

        {/* Nombre del jugador */}
        <span className={`${textSize} text-white font-semibold mt-1 text-center max-w-16 truncate drop-shadow-lg`}>
          {player.name || player.player?.name || 'Jugador'}
        </span>

        {/* Precio del jugador */}
        <span className="text-[10px] text-yellow-300 font-bold mt-0.5 text-center drop-shadow-lg">
          {formatPrice(player.price || player.player?.price || 5)}M
        </span>
      </div>
    );
  };  if (loading) {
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
              <h1 className="text-3xl font-bold text-gray-900">Transferencias</h1>
              <p className="mt-2 text-sm text-gray-600">
                Gestiona tu plantilla: agregar, remover o intercambiar jugadores
              </p>
            </div>
            
            {/* Estado de transferencias */}
            <div className={`px-4 py-2 rounded-lg ${
              transfersStatus?.transfersOpen 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              <div className="flex items-center space-x-2">
                {transfersStatus?.transfersOpen ? (
                  <>
                    <CheckIcon className="h-5 w-5" />
                    <span className="font-semibold">Transferencias Abiertas</span>
                  </>
                ) : (
                  <>
                    <XMarkIcon className="h-5 w-5" />
                    <span className="font-semibold">Transferencias Cerradas</span>
                  </>
                )}
              </div>
              {transfersStatus?.nextDeadline && (
                <p className="text-xs mt-1">
                  Próximo cierre: {new Date(transfersStatus.nextDeadline).toLocaleString()}
                </p>
              )}
            </div>
          </div>

          {/* Botones Guardar/Cancelar Cambios - En la parte superior */}
          {hasUnsavedChanges && (
            <div className="mt-6 p-4 bg-gradient-to-r from-orange-50 to-yellow-50 border-2 border-orange-300 rounded-xl shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 bg-orange-500 rounded-full">
                    <ExclamationTriangleIcon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-orange-900">Cambios Pendientes</p>
                    <p className="text-xs text-orange-700">
                      {pendingChanges.playersToAdd.length} por agregar • {pendingChanges.playersToRemove.length} por remover
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleDiscardChanges}
                    className="px-4 py-2 bg-white text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-medium border border-gray-300"
                  >
                    Descartar
                  </button>
                  <button
                    onClick={handleSaveChanges}
                    className="px-6 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all font-bold flex items-center gap-2 shadow-md hover:shadow-lg"
                  >
                    <CheckIcon className="h-5 w-5" />
                    Guardar en Base de Datos
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Información del equipo */}
          {myTeam && (
            <div className="mt-6 grid grid-cols-3 gap-4">
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-sm text-gray-600">Presupuesto Disponible</div>
                <div className="text-2xl font-bold text-green-600">
                  {formatPrice(getCurrentSquad()?.availableBudget || myTeam.team.budget)}
                </div>
              </div>
              
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-sm text-gray-600">Valor del Equipo</div>
                <div className="text-2xl font-bold text-purple-600">
                  {getCurrentSquad()?.teamValue || myTeam.squad.teamValue}M
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-sm text-gray-600">Transferencias Gratuitas</div>
                <div className={`text-2xl font-bold ${
                  (pendingChanges.playersToAdd.length + pendingChanges.playersToRemove.length + freeTransfersUsed) <= MAX_FREE_TRANSFERS 
                    ? 'text-blue-600' 
                    : 'text-red-600'
                }`}>
                  {MAX_FREE_TRANSFERS - freeTransfersUsed - (pendingChanges.playersToAdd.length + pendingChanges.playersToRemove.length)}/{MAX_FREE_TRANSFERS}
                </div>
                {(pendingChanges.playersToAdd.length + pendingChanges.playersToRemove.length + freeTransfersUsed) > MAX_FREE_TRANSFERS && (
                  <div className="text-xs text-red-600 mt-1">
                    -{((pendingChanges.playersToAdd.length + pendingChanges.playersToRemove.length + freeTransfersUsed) - MAX_FREE_TRANSFERS) * TRANSFER_COST_POINTS} pts
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Modo swap activo */}
          {transferMode === 'swap' && playerToSwap && (
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <ArrowsRightLeftIcon className="h-6 w-6 text-blue-600" />
                  <div>
                    <p className="font-semibold text-blue-900">Modo Intercambio Activo</p>
                    <p className="text-sm text-blue-700">
                      Intercambiando: {playerToSwap.name} ({playerToSwap.position})
                    </p>
                  </div>
                </div>
                <button
                  onClick={cancelSwapMode}
                  className="px-4 py-2 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar - Mi Equipo Actual */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-lg p-6 sticky top-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Mi Equipo</h2>
                {hasUnsavedChanges && (
                  <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full">
                    {pendingChanges.playersToAdd.length + pendingChanges.playersToRemove.length} cambios
                  </span>
                )}
              </div>
              
              {!myTeam ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No tienes un equipo creado</p>
                  <p className="text-sm mt-2">Ve a "Mi Equipo" para crear uno</p>
                </div>
              ) : getCurrentSquad()?.players?.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No tienes jugadores aún</p>
                  <p className="text-sm mt-2">Comienza agregando jugadores</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Campo de fútbol */}
                  <div className="relative bg-green-100 rounded-lg p-4 border-2 border-green-300 overflow-hidden"
                       style={{
                         backgroundImage: 'url(/campo.png)',
                         backgroundSize: 'auto 500px',
                         backgroundPosition: 'center',
                         backgroundRepeat: 'no-repeat',
                         minHeight: '500px',
                         minWidth: '370px'
                       }}>
                    {/* Overlay para mejor legibilidad */}
                    <div className="absolute inset-0 bg-black bg-opacity-20"></div>

                    {/* Porteros (2) */}
                    <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-8">
                      {(() => {
                        const goalkeepers = getCurrentSquad()?.players?.filter(p => p.position === 'GOALKEEPER') || [];
                        return [0, 1].map(index =>
                          <div key={`gk-${index}`}>
                            {renderPlayerOnField(goalkeepers[index], 'medium', 'GOALKEEPER')}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Defensas (5) */}
                    <div className="absolute bottom-32 left-1/2 transform -translate-x-1/2 flex space-x-3">
                      {(() => {
                        const defenders = getCurrentSquad()?.players?.filter(p => p.position === 'DEFENDER') || [];
                        return [0, 1, 2, 3, 4].map(index =>
                          <div key={`def-${index}`}>
                            {renderPlayerOnField(defenders[index], 'medium', 'DEFENDER')}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Mediocampistas (5) */}
                    <div className="absolute top-1/3 left-1/2 transform -translate-x-1/2 flex space-x-3">
                      {(() => {
                        const midfielders = getCurrentSquad()?.players?.filter(p => p.position === 'MIDFIELDER') || [];
                        return [0, 1, 2, 3, 4].map(index =>
                          <div key={`mid-${index}`}>
                            {renderPlayerOnField(midfielders[index], 'medium', 'MIDFIELDER')}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Delanteros (3) */}
                    <div className="absolute top-16 left-1/2 transform -translate-x-1/2 flex space-x-6">
                      {(() => {
                        const forwards = getCurrentSquad()?.players?.filter(p => p.position === 'FORWARD') || [];
                        return [0, 1, 2].map(index =>
                          <div key={`fwd-${index}`}>
                            {renderPlayerOnField(forwards[index], 'medium', 'FORWARD')}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Main Content - Marketplace */}
          <div className="lg:col-span-2">
            {/* Filtros */}
            <div className="bg-white rounded-lg shadow p-4 mb-6">
              <div className="flex items-center space-x-2 mb-4">
                <FunnelIcon className="h-5 w-5 text-gray-500" />
                <h3 className="text-lg font-semibold text-gray-900">Filtros</h3>
              </div>
              
              <div className="space-y-3">
                {/* Línea 1: Búsqueda + Posición */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Búsqueda */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Buscar
                    </label>
                    <div className="relative">
                      <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Buscar..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="w-full pl-9 pr-2 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  
                  {/* Posición */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Posición
                    </label>
                    <select
                      value={filters.position}
                      onChange={(e) => setFilters({ ...filters, position: e.target.value })}
                      className="w-full px-2 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Todas</option>
                      <option value="GOALKEEPER">Porteros</option>
                      <option value="DEFENDER">Defensas</option>
                      <option value="MIDFIELDER">Medios</option>
                      <option value="FORWARD">Delanteros</option>
                    </select>
                  </div>
                </div>
                
                {/* Línea 2: Precio Min + Precio Max */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Precio mínimo */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Precio Mín (M)
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={filters.minPrice}
                      onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                      className="w-full px-2 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      step="0.5"
                    />
                  </div>
                  
                  {/* Precio máximo */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Precio Máx (M)
                    </label>
                    <input
                      type="number"
                      placeholder="20"
                      value={filters.maxPrice}
                      onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                      className="w-full px-2 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      step="0.5"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Lista de jugadores disponibles */}
            <div id="players-marketplace" className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  Jugadores Disponibles ({availablePlayers.length})
                </h3>
              </div>
              
              <div className="divide-y divide-gray-200">
                {availablePlayers.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <p>No se encontraron jugadores</p>
                    <p className="text-sm mt-2">Intenta ajustar los filtros</p>
                  </div>
                ) : (
                  availablePlayers.map((player, index) => {
                    const playerId = player.id;
                    const inTeam = isPlayerInTeam(playerId);
                    const isSwapCompatible = transferMode === 'swap' && 
                      playerToSwap?.position === player.position &&
                      !inTeam;
                    
                    return (
                      <div
                        key={playerId || `player-${index}`}
                        className={`p-4 hover:bg-gray-50 transition-colors ${
                          isSwapCompatible ? 'bg-blue-50' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <div className="flex-shrink-0 relative">
                                <div className="w-12 h-12 rounded-full border-2 border-white shadow-lg">
                                  {player.photo ? (
                                    <img
                                      src={player.photo}
                                      alt={player.name}
                                      className="w-full h-full object-cover rounded-full"
                                      onError={(e) => {
                                        e.target.src = '/default-avatar.png';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                                      {player.name?.charAt(0)}
                                    </div>
                                  )}
                                </div>
                                
                                {/* Team logo overlay */}
                                {player.team?.logo && (
                                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-white rounded-full p-0.5 shadow-sm">
                                    <img
                                      src={player.team.logo}
                                      alt={player.team.name}
                                      className="w-full h-full object-contain rounded-full"
                                      onError={(e) => {
                                        e.target.style.display = 'none';
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                              
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center space-x-2">
                                  <p className="text-sm font-semibold text-gray-900">
                                    {player.name || `${player.firstname} ${player.lastname}`}
                                  </p>
                                  {inTeam && (
                                    <span className="px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">
                                      En equipo
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center space-x-3 mt-1">
                                  <span className="text-xs text-gray-500">
                                    {player.team?.name || 'N/A'}
                                  </span>
                                  <span className="text-xs font-medium text-blue-600">
                                    {simplifyPosition(player.position)}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {player.totalPoints || 0} pts
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-4 ml-4">
                            <div className="text-right">
                              <div className="text-sm font-bold text-gray-900">
                                {formatPrice(player.currentPrice || player.price || 5000000)}
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              {/* Botón Ver/Detalle */}
                              <button
                                onClick={() => openPlayerModal(player)}
                                className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-1"
                              >
                                <MagnifyingGlassIcon className="h-4 w-4" />
                                <span>Ver</span>
                              </button>

                              {transfersStatus?.transfersOpen && (
                                <>
                                  {transferMode === 'swap' ? (
                                    isSwapCompatible ? (
                                      <button
                                        onClick={() => handleSwapPlayers(playerToSwap.id || playerToSwap.playerId, playerId)}
                                        className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-1"
                                      >
                                        <ArrowsRightLeftIcon className="h-4 w-4" />
                                        <span>Intercambiar</span>
                                      </button>
                                    ) : (
                                      <button
                                        disabled
                                        className="px-3 py-2 bg-gray-200 text-gray-400 rounded-lg cursor-not-allowed"
                                      >
                                        No compatible
                                      </button>
                                    )
                                  ) : (
                                    <>
                                      {inTeam ? (
                                        <button
                                          disabled
                                          className="px-3 py-2 bg-gray-200 text-gray-400 rounded-lg cursor-not-allowed flex items-center space-x-1"
                                        >
                                          <CheckIcon className="h-4 w-4" />
                                          <span>En equipo</span>
                                        </button>
                                      ) : (
                                        <button
                                          onClick={() => handleAddPlayer(playerId)}
                                          className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-1"
                                          disabled={myTeam?.squad?.totalPlayers >= 15}
                                        >
                                          <PlusIcon className="h-4 w-4" />
                                          <span>Agregar</span>
                                        </button>
                                      )}
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Paginación - Diseño mejorado y compacto */}
              <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="text-xs text-gray-500">
                    Mostrando {Math.min(availablePlayers.length, 50)} jugadores
                    {totalPlayers > 0 && ` • ${totalPlayers} totales`}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className={`p-2 rounded-md text-sm font-medium transition-colors ${
                        currentPage === 1
                          ? 'text-gray-300 cursor-not-allowed'
                          : 'text-blue-600 hover:bg-blue-50'
                      }`}
                      title="Página anterior"
                    >
                      ←
                    </button>
                    
                    <span className="text-xs text-gray-600 px-3 py-1 bg-white border border-gray-300 rounded-md font-medium">
                      {currentPage}
                      {totalPages > 1 && ` / ${totalPages}`}
                    </span>
                    
                    <button
                      onClick={() => setCurrentPage(prev => prev + 1)}
                      disabled={availablePlayers.length < 50}
                      className={`p-2 rounded-md text-sm font-medium transition-colors ${
                        availablePlayers.length < 50
                          ? 'text-gray-300 cursor-not-allowed'
                          : 'text-blue-600 hover:bg-blue-50'
                      }`}
                      title="Página siguiente"
                    >
                      →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Player Modal */}
      {showPlayerModal && selectedPlayer && (
        <PlayerModal
          player={selectedPlayer}
          onClose={() => {
            setShowPlayerModal(false);
            setSelectedPlayer(null);
          }}
        />
      )}

      {/* Player Detail Modal */}
      {showPlayerDetailModal && selectedPlayerForModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-black opacity-50" onClick={closePlayerModal}></div>

            <div className="relative bg-gradient-to-br from-blue-50 via-white to-purple-50 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-gray-200">
              {/* Header fijo */}
              <div className="flex-shrink-0 p-6 pb-4">
                <button
                  onClick={closePlayerModal}
                  className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl z-10"
                >
                  ✕
                </button>

                {/* Header del jugador */}
                <div className="flex items-center space-x-4 p-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-xl text-white shadow-lg">
                  {selectedPlayerForModal.photo && (
                    <div className="relative">
                      <img
                        src={selectedPlayerForModal.photo}
                        alt={selectedPlayerForModal.name}
                        className="w-16 h-16 rounded-full object-cover border-3 border-white shadow-lg"
                      />
                      {selectedPlayerForModal.team?.logo && (
                        <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full p-0.5 shadow-md">
                          <img
                            src={selectedPlayerForModal.team.logo}
                            alt={selectedPlayerForModal.team.name}
                            className="w-full h-full object-contain rounded-full"
                          />
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-1">
                      {selectedPlayerForModal.name}
                    </h2>
                    <p className="text-indigo-100 text-base mb-1">
                      {selectedPlayerForModal.team?.name || 'N/A'} • {simplifyPosition(selectedPlayerForModal.position)}
                    </p>
                    <div className="flex items-center space-x-3">
                      <p className="text-xl font-bold text-yellow-300">
                        {formatPrice(selectedPlayerForModal.currentPrice || selectedPlayerForModal.price)}M
                      </p>
                      <div className="flex space-x-1">
                        {selectedPlayerForModal.isCaptain && (
                          <span className="px-2 py-0.5 bg-yellow-400 text-yellow-900 rounded-full text-xs font-bold shadow-md">
                            👑
                          </span>
                        )}
                        {selectedPlayerForModal.isViceCaptain && (
                          <span className="px-2 py-0.5 bg-blue-400 text-blue-900 rounded-full text-xs font-bold shadow-md">
                            ⭐
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Body scrollable */}
              <div className="flex-1 overflow-y-auto px-6">

                {/* Estadísticas recientes - Vista compacta */}
                {playerStats?.recentStats && playerStats.recentStats.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                      <div className="w-2 h-6 bg-gradient-to-b from-blue-500 to-purple-500 rounded-full mr-2"></div>
                      Últimos 2 partidos
                    </h3>
                    <div className="space-y-3">
                      {playerStats.recentStats.slice(0, 2).map((stat, index) => (
                        <div key={index} className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-100 shadow-sm">
                          <div className="flex items-center justify-between">
                            {/* Logo del equipo rival */}
                            <div className="flex items-center space-x-3">
                              <span className="text-sm font-medium text-gray-700">vs</span>
                              <div className="w-8 h-8 bg-white rounded-full p-1 shadow-sm">
                                <img
                                  src={stat.fixture?.homeTeam?.name === selectedPlayerForModal.team?.name
                                    ? (stat.fixture?.awayTeam?.logo || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiNFNUU3RUIiLz4KPHN2ZyB4PSI4IiB5PSI4IiB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSI+CjxwYXRoIGQ9Ik0xMiAxMkMxMy4xIDEyIDE0IDExLjEgMTQgMTBDMTQgOC45IDEzLjEgOCA4IDhDNi45IDggNiA4LjkgNiAxMEM2IDExLjEgNi45IDEyIDEyIDEyWk0xMiAxNUMxMy4xIDE1IDE0IDE0LjEgMTQgMTMuQzE0IDEyLjkgMTMuMSAxMiAxMiAxMkgxMiAxNUMxMC45IDE1IDEwIDE0LjEgMTAgMTMuQzEwIDEyLjkgMTAuOSAxMiAxMiAxMloiIGZpbGw9IiM5Q0E0QUYiLz4KPHN2Zz4KPHN2Zz4=')
                                    : (stat.fixture?.homeTeam?.logo || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiNFNUU3RUIiLz4KPHN2ZyB4PSI4IiB5PSI4IiB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSI+CjxwYXRoIGQ9Ik0xMiAxMkMxMy4xIDEyIDE0IDExLjEgMTQgMTBDMTQgOC45IDEzLjEgOCA4IDhDNi45IDggNiA4LjkgNiAxMEM2IDExLjEgNi45IDEyIDEyIDEyWk0xMiAxNUMxMy4xIDE1IDE0IDE0LjEgMTQgMTMuQzE0IDEyLjkgMTMuMSAxMiAxMiAxMkgxMiAxNUMxMC45IDE1IDEwIDE0LjEgMTAgMTMuQzEwIDEyLjkgMTAuOSAxMiAxMiAxMloiIGZpbGw9IiM5Q0E0QUYiLz4KPHN2Zz4KPHN2Zz4=')}
                                  alt="Opponent"
                                  className="w-full h-full object-contain rounded-full"
                                  onError={(e) => {
                                    e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiNFNUU3RUIiLz4KPHN2ZyB4PSI4IiB5PSI4IiB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSI+CjxwYXRoIGQ9Ik0xMiAxMkMxMy4xIDEyIDE0IDExLjEgMTQgMTBDMTQgOC45IDEzLjEgOCA4IDhDNi45IDggNiA4LjkgNiAxMEM2IDExLjEgNi45IDEyIDEyIDEyWk0xMiAxNUMxMy4xIDE1IDE0IDE0LjEgMTQgMTMuQzE0IDEyLjkgMTMuMSAxMiAxMiAxMkgxMiAxNUMxMC45IDE1IDEwIDE0LjEgMTAgMTMuQzEwIDEyLjkgMTAuOSAxMiAxMiAxMloiIGZpbGw9IiM5Q0E0QUYiLz4KPHN2Zz4KPHN2Zz4=';
                                  }}
                                />
                              </div>
                            </div>

                            {/* Datos destacados en la misma fila */}
                            <div className="flex items-center space-x-4">
                              {/* Goles */}
                              {stat.goals > 0 && (
                                <div className="text-center">
                                  <div className="text-lg font-bold text-green-600">{stat.goals}</div>
                                  <div className="text-xs text-gray-600">⚽</div>
                                </div>
                              )}

                              {/* Asistencias */}
                              {stat.assists > 0 && (
                                <div className="text-center">
                                  <div className="text-lg font-bold text-yellow-600">{stat.assists}</div>
                                  <div className="text-xs text-gray-600">🎯</div>
                                </div>
                              )}

                              {/* Portería imbatida (clean sheet) - asumiendo que existe esta propiedad */}
                              {stat.cleanSheet && (
                                <div className="text-center">
                                  <div className="text-lg font-bold text-blue-600">CS</div>
                                  <div className="text-xs text-gray-600">🛡️</div>
                                </div>
                              )}

                              {/* Tarjetas */}
                              {stat.yellowCards > 0 && (
                                <div className="text-center">
                                  <div className="text-lg font-bold text-yellow-500">{stat.yellowCards}</div>
                                  <div className="text-xs text-gray-600">🟨</div>
                                </div>
                              )}

                              {stat.redCards > 0 && (
                                <div className="text-center">
                                  <div className="text-lg font-bold text-red-500">{stat.redCards}</div>
                                  <div className="text-xs text-gray-600">🟥</div>
                                </div>
                              )}

                              {/* Minutos jugados */}
                              <div className="text-center">
                                <div className="text-sm font-bold text-gray-700">{stat.minutesPlayed || 0}'</div>
                                <div className="text-xs text-gray-600">⏱️</div>
                              </div>
                            </div>

                            {/* Total de puntos en azul grande */}
                            <div className="text-right">
                              <div className="text-3xl font-bold text-blue-600">{stat.fantasyPoints || 0}</div>
                              <div className="text-xs text-blue-500 font-medium">puntos</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Próximos partidos del equipo del jugador */}
                {upcomingFixtures.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                      <div className="w-2 h-6 bg-gradient-to-b from-green-500 to-teal-500 rounded-full mr-2"></div>
                      Próximos 2 partidos
                    </h3>
                    <div className="space-y-3">
                      {upcomingFixtures.slice(0, 2).map((fixture, index) => (
                        <div key={index} className="bg-gradient-to-r from-green-50 to-teal-50 rounded-lg p-4 border border-green-100 shadow-sm">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <span className="text-sm font-medium text-gray-700">vs</span>
                              <div className="w-8 h-8 bg-white rounded-full p-1 shadow-sm">
                                <img
                                  src={fixture.homeTeam?.name === selectedPlayerForModal.team?.name
                                    ? (fixture.awayTeam?.logo || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiNFNUU3RUIiLz4KPHN2ZyB4PSI4IiB5PSI4IiB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSI+CjxwYXRoIGQ9Ik0xMiAxMkMxMy4xIDEyIDE0IDExLjEgMTQgMTBDMTQgOC45IDEzLjEgOCA4IDhDNi45IDggNiA4LjkgNiAxMEM2IDExLjEgNi45IDEyIDEyIDEyWk0xMiAxNUMxMy4xIDE1IDE0IDE0LjEgMTQgMTMuQzE0IDEyLjkgMTMuMSAxMiAxMiAxMkgxMiAxNUMxMC45IDE1IDEwIDE0LjEgMTAgMTMuQzEwIDEyLjkgMTAuOSAxMiAxMiAxMloiIGZpbGw9IiM5Q0E0QUYiLz4KPHN2Zz4KPHN2Zz4=')
                                    : (fixture.homeTeam?.logo || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiNFNUU3RUIiLz4KPHN2ZyB4PSI4IiB5PSI4IiB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSI+CjxwYXRoIGQ9Ik0xMiAxMkMxMy4xIDEyIDE0IDExLjEgMTQgMTBDMTQgOC45IDEzLjEgOCA4IDhDNi45IDggNiA4LjkgNiAxMEM2IDExLjEgNi45IDEyIDEyIDEyWk0xMiAxNUMxMy4xIDE1IDE0IDE0LjEgMTQgMTMuQzE0IDEyLjkgMTMuMSAxMiAxMiAxMkgxMiAxNUMxMC45IDE1IDEwIDE0LjEgMTAgMTMuQzEwIDEyLjkgMTAuOSAxMiAxMiAxMloiIGZpbGw9IiM5Q0E0QUYiLz4KPHN2Zz4KPHN2Zz4=')}
                                  alt="Opponent"
                                  className="w-full h-full object-contain rounded-full"
                                  onError={(e) => {
                                    e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiNFNUU3RUIiLz4KPHN2ZyB4PSI4IiB5PSI4IiB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSI+CjxwYXRoIGQ9Ik0xMiAxMkMxMy4xIDEyIDE0IDExLjEgMTQgMTBDMTQgOC45IDEzLjEgOCA4IDhDNi45IDggNiA4LjkgNiAxMEM2IDExLjEgNi45IDEyIDEyIDEyWk0xMiAxNUMxMy4xIDE1IDE0IDE0LjEgMTQgMTMuQzE0IDEyLjkgMTMuMSAxMiAxMiAxMkgxMiAxNUMxMC45IDE1IDEwIDE0LjEgMTAgMTMuQzEwIDEyLjkgMTAuOSAxMiAxMiAxMloiIGZpbGw9IiM5Q0E0QUYiLz4KPHN2Zz4KPHN2Zz4=';
                                  }}
                                />
                              </div>
                              <div className="text-xs text-gray-500">
                                {fixture.date ? new Date(fixture.date).toLocaleDateString('es-ES', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  weekday: 'short'
                                }) : ''}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className={`text-xs font-medium px-2 py-1 rounded-full ${
                                fixture.homeTeam?.name === selectedPlayerForModal.team?.name
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}>
                                {fixture.homeTeam?.name === selectedPlayerForModal.team?.name ? 'Local' : 'Visitante'}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Estadísticas del campeonato */}
                {playerStats?.totals && (
                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                      <div className="w-2 h-6 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full mr-2"></div>
                      Estadísticas del Campeonato
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 text-center border border-blue-200 shadow-sm">
                        <div className="text-xl font-bold text-blue-600 mb-1">{playerStats.totals.games}</div>
                        <div className="text-xs text-blue-700 font-medium">Partidos</div>
                      </div>
                      <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-3 text-center border border-green-200 shadow-sm">
                        <div className="text-xl font-bold text-green-600 mb-1">{playerStats.totals.goals}</div>
                        <div className="text-xs text-green-700 font-medium">Goles</div>
                      </div>
                      <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-3 text-center border border-yellow-200 shadow-sm">
                        <div className="text-xl font-bold text-yellow-600 mb-1">{playerStats.totals.assists}</div>
                        <div className="text-xs text-yellow-700 font-medium">Asistencias</div>
                      </div>
                      <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-3 text-center border border-purple-200 shadow-sm">
                        <div className="text-xl font-bold text-purple-600 mb-1">{playerStats.totals.fantasyPoints}</div>
                        <div className="text-xs text-purple-700 font-medium">Puntos Fantasy</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer fijo */}
              <div className="flex-shrink-0 px-6 py-4 border-t border-gray-300 bg-white bg-opacity-50 rounded-b-2xl">
                <div className="flex justify-end space-x-4">
                  <button
                    onClick={closePlayerModal}
                    className="px-8 py-3 bg-gradient-to-r from-gray-200 to-gray-300 text-gray-800 rounded-xl hover:from-gray-300 hover:to-gray-400 transition-all duration-200 font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                  >
                    Cerrar
                  </button>
                  {transfersStatus?.transfersOpen && isPlayerInTeam(selectedPlayerForModal.id) && (
                    <button
                      onClick={() => sellPlayer(selectedPlayerForModal)}
                      className="px-8 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-200 font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                    >
                      Vender ({formatPrice(selectedPlayerForModal.price)}M)
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transfers;
