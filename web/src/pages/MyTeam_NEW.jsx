import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fantasyApi, transfersService } from '../services/api';
import { toast } from 'react-hot-toast';
import ProfessionalFootballField from '../components/ProfessionalFootballField';
import PlayerModal from '../components/PlayerModal';

const MyTeam = () => {
  const { teamId } = useParams();
  const { user } = useAuth();
  const [team, setTeam] = useState(null);
  const [squad, setSquad] = useState(null);
  const [selections, setSelections] = useState([]);
  const [starters, setStarters] = useState([]);
  const [bench, setBench] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);
  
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
        
        // Separar titulares y suplentes
        const startersList = playersWithDetails.filter(p => p.isStarting);
        const benchList = playersWithDetails.filter(p => !p.isStarting);
        
        setStarters(startersList);
        setBench(benchList);
      }
    } catch (error) {
      console.error('Error loading team:', error);
      toast.error('Error al cargar el equipo');
    } finally {
      setLoading(false);
    }
  };

  const handlePlayerClick = (playerId) => {
    setSelectedPlayerId(playerId);
    setIsPlayerModalOpen(true);
  };

  const handleToggleStarter = async (playerId, currentIsStarting) => {
    try {
      const newIsStarting = !currentIsStarting;
      await transfersService.toggleStarter(team.id, playerId, newIsStarting);
      toast.success(newIsStarting ? 'Jugador agregado a titulares' : 'Jugador enviado al banco');
      await loadTeamData();
      setIsPlayerModalOpen(false);
    } catch (error) {
      console.error('Error toggling starter:', error);
      toast.error(error.response?.data?.error || 'Error al cambiar estado del jugador');
    }
  };

  const handleSetCaptain = async (playerId) => {
    try {
      await transfersService.setCaptain(team.id, playerId);
      toast.success('Capitán establecido');
      await loadTeamData();
      setIsPlayerModalOpen(false);
    } catch (error) {
      console.error('Error setting captain:', error);
      toast.error('Error al establecer capitán');
    }
  };

  const handleSetViceCaptain = async (playerId) => {
    try {
      await transfersService.setViceCaptain(team.id, playerId);
      toast.success('Vice capitán establecido');
      await loadTeamData();
      setIsPlayerModalOpen(false);
    } catch (error) {
      console.error('Error setting vice captain:', error);
      toast.error('Error al establecer vice capitán');
    }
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
            <span>Titulares: {starters.length}/11</span>
          </div>
          
          {/* Validación de formación titulares */}
          {starters.length > 0 && (
            <div className="mt-3 flex justify-center items-center space-x-2">
              {(() => {
                const startersByPos = {
                  GOALKEEPER: starters.filter(p => p.position === 'GOALKEEPER').length,
                  DEFENDER: starters.filter(p => p.position === 'DEFENDER').length,
                  MIDFIELDER: starters.filter(p => p.position === 'MIDFIELDER').length,
                  FORWARD: starters.filter(p => p.position === 'FORWARD').length
                };
                const isValid = startersByPos.GOALKEEPER === 1 && 
                               startersByPos.DEFENDER === 4 && 
                               startersByPos.MIDFIELDER === 4 && 
                               startersByPos.FORWARD === 2 &&
                               starters.length === 11;
                
                return (
                  <>
                    <span className="text-sm font-medium text-gray-700">
                      Formación: {startersByPos.GOALKEEPER}-{startersByPos.DEFENDER}-{startersByPos.MIDFIELDER}-{startersByPos.FORWARD}
                    </span>
                    {isValid ? (
                      <span className="text-green-600 text-sm">✓ Válido (1-4-4-2)</span>
                    ) : (
                      <span className="text-orange-600 text-sm">⚠ Requiere 1-4-4-2</span>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>

        {/* Mostrar jugadores en el campo si hay titulares */}
        {selections.length > 0 && (
          <>
            {/* Campo de fútbol profesional - SOLO TITULARES */}
            <div className="mb-6">
              <ProfessionalFootballField 
                selectedPlayers={selections.map(sel => ({
                  playerId: sel.playerId,
                  id: sel.playerId,
                  name: sel.name,
                  position: sel.position,
                  team: sel.team,
                  price: sel.price,
                  totalPoints: sel.totalPoints,
                  isCaptain: sel.isCaptain,
                  isViceCaptain: sel.isViceCaptain,
                  isStarting: sel.isStarting,
                  nextFixture: sel.nextFixture
                }))}
                onPlayerClick={handlePlayerClick}
                teamName={team?.name}
                isMobile={isMobile}
              />
            </div>

            {/* BANQUILLO DE SUPLENTES */}
            {bench.length > 0 && (
              <div className="bg-white rounded-lg shadow p-4 md:p-6 mb-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center">
                  <span className="mr-2">🪑</span>
                  Banquillo de Suplentes ({bench.length}/4)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {bench.map(player => (
                    <div 
                      key={player.playerId} 
                      onClick={() => handlePlayerClick(player.playerId)}
                      className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors border-2 border-gray-200"
                    >
                      <div className="flex-shrink-0 w-12 h-12 mr-3">
                        {player.team?.logo ? (
                          <img
                            src={player.team.logo}
                            alt={player.team.name}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="w-full h-full bg-gray-300 rounded-full"></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold truncate">{player.name}</div>
                        <div className="text-xs text-gray-500">
                          {typeof player.team === 'string' ? player.team : player.team?.name}
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="text-xs text-blue-600 font-semibold">{player.totalPoints} pts</span>
                          <span className="text-xs text-gray-500">${player.price}M</span>
                        </div>
                        {/* Fixture info */}
                        {player.nextFixture && (
                          <div className="mt-1 flex items-center space-x-1 text-xs text-gray-600">
                            <span>vs {player.nextFixture.opponent?.code || player.nextFixture.opponent?.name?.substring(0, 3)}</span>
                            <span className="font-bold">({player.nextFixture.isHome ? 'L' : 'V'})</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {bench.length < 4 && (
                  <div className="mt-3 text-sm text-gray-500 text-center">
                    Puedes tener hasta 4 suplentes
                  </div>
                )}
              </div>
            )}

            {/* Lista completa de jugadores agrupados por posición */}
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
                          <div 
                            key={player.playerId} 
                            onClick={() => handlePlayerClick(player.playerId)}
                            className="flex items-center justify-between p-2 bg-gray-50 rounded hover:bg-gray-100 cursor-pointer"
                          >
                            <div className="flex items-center space-x-2 flex-1">
                              <span className="text-lg">
                                {player.isCaptain && '⭐'}
                                {player.isViceCaptain && '🅥'}
                                {player.isStarting && !player.isCaptain && !player.isViceCaptain && '▶️'}
                              </span>
                              <div className="flex-1">
                                <div className="text-sm font-medium">{player.name}</div>
                                <div className="text-xs text-gray-500">
                                  {typeof player.team === 'string' ? player.team : player.team?.name}
                                  {player.nextFixture && (
                                    <span className="ml-2">
                                      vs {player.nextFixture.opponent?.code} ({player.nextFixture.isHome ? 'L' : 'V'})
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-semibold text-blue-600">{player.totalPoints} pts</div>
                              <div className="text-xs text-gray-500">${player.price}M</div>
                              <div className="text-xs text-gray-400">
                                {player.isStarting ? 'Titular' : 'Suplente'}
                              </div>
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
        )}

        {selections.length === 0 && (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="text-6xl mb-4">⚽</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No tienes jugadores en tu equipo
            </h2>
            <p className="text-gray-600 mb-6">
              Ve a la sección de Transferencias para agregar jugadores
            </p>
          </div>
        )}
      </div>

      {/* Player Modal - Context aware actions */}
      {isPlayerModalOpen && selectedPlayerId && (
        <PlayerModalWithActions
          playerId={selectedPlayerId}
          isOpen={isPlayerModalOpen}
          onClose={() => setIsPlayerModalOpen(false)}
          player={selections.find(p => p.playerId === selectedPlayerId)}
          onToggleStarter={handleToggleStarter}
          onSetCaptain={handleSetCaptain}
          onSetViceCaptain={handleSetViceCaptain}
        />
      )}
    </div>
  );
};

// Wrapper para PlayerModal con acciones contextuales
const PlayerModalWithActions = ({ 
  playerId, 
  isOpen, 
  onClose, 
  player,
  onToggleStarter,
  onSetCaptain,
  onSetViceCaptain 
}) => {
  if (!player) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden my-8">
        {/* Header with close button */}
        <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
          >
            ✕
          </button>
          <h2 className="text-2xl font-bold">{player.name}</h2>
          <div className="text-sm opacity-90 mt-1">
            {typeof player.team === 'string' ? player.team : player.team?.name}
          </div>
        </div>

        {/* Action buttons */}
        <div className="p-6 bg-gray-50 border-b">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Acciones Rápidas</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <button
              onClick={() => onToggleStarter(player.playerId, player.isStarting)}
              className={`px-4 py-3 rounded-lg font-medium transition-colors ${
                player.isStarting 
                  ? 'bg-orange-600 text-white hover:bg-orange-700' 
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
            >
              {player.isStarting ? '📤 Sale' : '📥 Ingresa'}
            </button>
            
            {!player.isCaptain && (
              <button
                onClick={() => onSetCaptain(player.playerId)}
                className="px-4 py-3 bg-yellow-500 text-white rounded-lg font-medium hover:bg-yellow-600 transition-colors"
              >
                ⭐ Capitán
              </button>
            )}
            
            {!player.isViceCaptain && (
              <button
                onClick={() => onSetViceCaptain(player.playerId)}
                className="px-4 py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
              >
                🅥 Vice Capitán
              </button>
            )}

            <button
              onClick={onClose}
              className="px-4 py-3 bg-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-400 transition-colors"
            >
              Cerrar
            </button>
          </div>
        </div>

        {/* Player stats - Embed the original PlayerModal content */}
        <div className="p-6 overflow-y-auto max-h-[50vh]">
          <PlayerModal
            playerId={playerId}
            isOpen={true}
            onClose={() => {}}
          />
        </div>
      </div>
    </div>
  );
};

export default MyTeam;
