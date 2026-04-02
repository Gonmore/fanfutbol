import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fantasyApi, teamsService } from '../services/api';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import PlayerSearch from '../components/PlayerSearch';
import ProfessionalFootballField from '../components/ProfessionalFootballField';

const Onboarding = () => {
  console.log('🎓 Onboarding component rendered');

  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [hasTeam, setHasTeam] = useState(false);
  const [teamData, setTeamData] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [favoriteTeamId, setFavoriteTeamId] = useState('');
  const [availableTeams, setAvailableTeams] = useState([]);
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [error, setError] = useState('');
  const [isMobile, setIsMobile] = useState(false);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [filterPosition, setFilterPosition] = useState(null);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  useEffect(() => {
    console.log('🎓 Onboarding useEffect - checking user team');
    checkUserTeam();
    loadAvailableTeams();
  }, []);

  const loadAvailableTeams = async () => {
    try {
      const response = await teamsService.getTeams();
      setAvailableTeams(response.data?.data || []);
    } catch (error) {
      console.error('Error loading teams:', error);
    }
  };

  const checkUserTeam = async () => {
    try {
      setLoading(true);
      console.log('Checking user team...');
      console.log('Current URL:', window.location.pathname);
      
      const response = await fantasyApi.getMyTeam();
      console.log('Teams response:', response);
      
      const teams = response.data?.data ? [response.data.data] : [];
      
      if (Array.isArray(teams) && teams.length > 0) {
        const team = teams[0];
        
        // Verificar si el equipo tiene jugadores
        try {
          const teamDetailResponse = await fantasyApi.getTeam(team.id);
          const teamDetail = teamDetailResponse.data?.data || teamDetailResponse.data;
          const selections = teamDetail.selections || [];
          
          console.log('Team selections:', selections);
          
          if (selections.length === 15) {
            // Equipo completo, redirigir al equipo
            setHasTeam(true);
            setTeamData(team);
            console.log('User has complete team, redirecting to team:', team.id);
            console.log('Current location before redirect:', window.location.pathname);
            console.log('Should redirect to:', `/my-team/${team.id}`);
            // SOLO REDIRIGIR SI ESTAMOS EN ONBOARDING
            if (window.location.pathname === '/onboarding') {
              console.log('On onboarding page, redirecting...');
              navigate(`/my-team/${team.id}`, { replace: true });
            } else {
              console.log('Not on onboarding page, staying here');
            }
          } else {
            // Equipo incompleto, continuar onboarding desde paso 2
            setHasTeam(false);
            setTeamData(team);
            setTeamName(team.name);
            setCurrentStep(2);
            console.log('User has incomplete team, continuing onboarding with selections:', selections.length);
          }
        } catch (error) {
          console.error('Error getting team details:', error);
          // Si no se pueden obtener los detalles, continuar desde paso 2
          setTeamData(team);
          setTeamName(team.name);
          setCurrentStep(2);
          console.log('Onboarding: error getting team details, continuing from step 2');
        }
      } else {
        // Usuario no tiene equipo, mostrar formulario de creación
        setHasTeam(false);
        console.log('Onboarding: user has no team, showing creation form');
      }
    } catch (error) {
      console.error('Error checking user team:', error);
      setError('Error al verificar tu equipo. Por favor, intenta nuevamente.');
      console.log('Onboarding: error checking user team');
    } finally {
      setLoading(false);
      console.log('Onboarding: finished checking user team');
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    
    if (!teamName.trim()) {
      setError('Por favor ingresa un nombre para tu equipo');
      return;
    }

    if (!avatar.trim()) {
      setError('Por favor selecciona un avatar para tu perfil');
      return;
    }

    if (!favoriteTeamId) {
      setError('Por favor selecciona tu club favorito');
      return;
    }

    setCreatingTeam(true);
    setError('');

    try {
      console.log('Creating team:', { teamName, avatar, favoriteTeamId });
      const response = await fantasyApi.createTeam({ 
        name: teamName.trim(),
        avatar: avatar.trim(),
        favoriteTeamId
      });
      console.log('Team created:', response);
      
      const newTeam = response.data?.data || response.data;
      
      if (newTeam && newTeam.id) {
        // Equipo creado exitosamente, pasar al siguiente paso
        setTeamData(newTeam);
        setCurrentStep(2);
        setError('');
      } else {
        setError('Error al crear el equipo. Por favor, intenta nuevamente.');
      }
    } catch (error) {
      console.error('Error creating team:', error);
      setError(error.response?.data?.error || 'Error al crear el equipo. Por favor, intenta nuevamente.');
    } finally {
      setCreatingTeam(false);
    }
  };

  const handlePlayerSelection = (player) => {
    console.log('Player selected:', player);
    const playerCounts = getPlayerCounts();
    
    // Normalizar posición para comparación
    const normalizePosition = (pos) => {
      const posMap = {
        'GOALKEEPER': 'Goalkeeper',
        'DEFENDER': 'Defender', 
        'MIDFIELDER': 'Midfielder',
        'FORWARD': 'Attacker',
        'Attacker': 'Attacker',
        'Forward': 'Attacker'
      };
      return posMap[pos] || pos;
    };
    
    const position = normalizePosition(player.position);
    
    // Verificar límites por posición
    if (position === 'Goalkeeper' && playerCounts.gk >= 2) {
      setError('Ya tienes 2 porteros seleccionados');
      return;
    }
    if (position === 'Defender' && playerCounts.def >= 5) {
      setError('Ya tienes 5 defensores seleccionados');
      return;
    }
    if (position === 'Midfielder' && playerCounts.mid >= 5) {
      setError('Ya tienes 5 mediocampistas seleccionados');
      return;
    }
    if (position === 'Attacker' && playerCounts.att >= 3) {
      setError('Ya tienes 3 delanteros seleccionados');
      return;
    }

    // Verificar límite total
    if (selectedPlayers.length >= 15) {
      setError('Ya tienes 15 jugadores seleccionados');
      return;
    }

    // Verificar presupuesto
    const totalValue = selectedPlayers.reduce((sum, p) => sum + p.price, 0) + player.price;
    if (totalValue > 100) {
      setError(`Presupuesto excedido. Total sería $${totalValue.toFixed(1)}M (máximo $100M)`);
      return;
    }

    setSelectedPlayers([...selectedPlayers, player]);
    setError('');
    setShowPlayerModal(false);
  };

  const handlePositionClick = (position) => {
    setFilterPosition(position);
    setShowPlayerModal(true);
  };

  const handleRemovePlayer = (playerId) => {
    setSelectedPlayers(selectedPlayers.filter(p => p.id !== playerId));
    setError('');
  };

  const getPlayerCounts = () => {
    return selectedPlayers.reduce((counts, player) => {
      const position = player.position;
      // Manejar ambos formatos de posición
      if (position === 'Goalkeeper' || position === 'GOALKEEPER') counts.gk++;
      else if (position === 'Defender' || position === 'DEFENDER') counts.def++;
      else if (position === 'Midfielder' || position === 'MIDFIELDER') counts.mid++;
      else if (position === 'Attacker' || position === 'Forward' || position === 'FORWARD') counts.att++;
      return counts;
    }, { gk: 0, def: 0, mid: 0, att: 0 });
  };

  const canFinishTeam = () => {
    const counts = getPlayerCounts();
    return counts.gk === 2 && counts.def === 5 && counts.mid === 5 && counts.att === 3;
  };

  const handleFinishTeam = async () => {
    if (!canFinishTeam()) {
      setError('Debes seleccionar exactamente 2 porteros, 5 defensores, 5 mediocampistas y 3 delanteros');
      return;
    }

    setCreatingTeam(true);
    setError('');

    try {
      console.log('Adding players to team:', teamData.id);
      
      // Agregar todos los jugadores al equipo
      for (const player of selectedPlayers) {
        console.log('Adding player:', player.id);
        await fantasyApi.addPlayerToTeam(teamData.id, player.id);
      }

      console.log('All players added successfully');

      // Inscribir automáticamente en la liga general del país del usuario
      try {
        await fantasyApi.autoEnrollInLeague();
        console.log('Usuario inscrito automáticamente en liga general');
      } catch (leagueError) {
        console.warn('Error al inscribir en liga general:', leagueError);
        // No bloqueamos el onboarding si falla la inscripción en la liga
      }

      // Mostrar mensaje de éxito
      toast.success('¡Equipo creado exitosamente! 🎉');

      // Redirigir al equipo después de un pequeño delay para que se vea el toast
      console.log('Onboarding: team created, redirecting to team after delay');
      setTimeout(() => {
        navigate(`/my-team/${teamData.id}`, { replace: true });
      }, 1000);
    } catch (error) {
      console.error('Error finishing team:', error);
      const errorMsg = error.response?.data?.error || error.response?.data?.message || 'Error al finalizar el equipo. Por favor, intenta nuevamente.';
      setError(errorMsg);
    } finally {
      setCreatingTeam(false);
    }
  };

  if (loading) {
    console.log('Onboarding: showing loading spinner');
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-gray-600">Verificando tu perfil...</p>
        </div>
      </div>
    );
  }

  // Si ya tiene equipo pero por alguna razón no se redirigió
  if (hasTeam && teamData) {
    console.log('Onboarding: hasTeam and teamData, showing redirect message');
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-gray-600">Redirigiendo a tu equipo...</p>
        </div>
      </div>
    );
  }

  // Usuario no tiene equipo, mostrar onboarding
  console.log('Onboarding: showing onboarding form');
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container-lg">
        {/* Progress Bar */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className={`flex items-center ${currentStep >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                1
              </div>
              <span className="ml-2 text-sm font-medium">Nombre del equipo</span>
            </div>
            <div className={`flex items-center ${currentStep >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                2
              </div>
              <span className="ml-2 text-sm font-medium">Seleccionar jugadores</span>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / 2) * 100}%` }}
            ></div>
          </div>
        </div>
        {currentStep === 1 && (
          <div className="max-w-md mx-auto">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">⚽</div>
              <h2 className="text-3xl font-bold text-gray-900">
                ¡Bienvenido a FanFútbol!
              </h2>
              <p className="mt-2 text-gray-600">
                Hola {user?.firstName}, es hora de crear tu equipo de fantasy
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold text-blue-900 mb-3">
                Tu Equipo Fantasy
              </h3>
              <ul className="text-sm text-blue-800 space-y-2">
                <li>• 15 jugadores en total</li>
                <li>• 2 porteros, 5 defensores, 5 mediocampistas, 3 delanteros</li>
                <li>• Presupuesto inicial: $100M</li>
                <li>• Elige formación táctica</li>
                <li>• Compite en ligas con otros usuarios</li>
              </ul>
            </div>

            <form onSubmit={handleCreateTeam} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}

              <div>
                <label htmlFor="teamName" className="form-label">
                  Nombre de tu equipo
                </label>
                <input
                  id="teamName"
                  name="teamName"
                  type="text"
                  required
                  className="form-input"
                  placeholder="Ej: Los Tigres FC, Águilas Doradas..."
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  maxLength={50}
                  disabled={creatingTeam}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Puedes cambiarlo después si quieres
                </p>
              </div>

              <div>
                <label htmlFor="avatar" className="form-label">
                  URL de tu avatar
                </label>
                <input
                  id="avatar"
                  name="avatar"
                  type="url"
                  required
                  className="form-input"
                  placeholder="https://ejemplo.com/tu-avatar.jpg"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  disabled={creatingTeam}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Ingresa la URL de una imagen para tu avatar de perfil
                </p>
              </div>

              <div>
                <label htmlFor="favoriteTeam" className="form-label">
                  Tu club favorito
                </label>
                <select
                  id="favoriteTeam"
                  name="favoriteTeam"
                  required
                  className="form-input"
                  value={favoriteTeamId}
                  onChange={(e) => setFavoriteTeamId(e.target.value)}
                  disabled={creatingTeam}
                >
                  <option value="">Selecciona tu club favorito</option>
                  {availableTeams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  El logo de tu club aparecerá en tu avatar
                </p>
              </div>

              <button
                type="submit"
                disabled={creatingTeam || !teamName.trim() || !avatar.trim() || !favoriteTeamId}
                className="btn btn-primary w-full py-3"
              >
                {creatingTeam ? (
                  <>
                    <LoadingSpinner size="small" />
                    Creando tu equipo...
                  </>
                ) : (
                  'Continuar'
                )}
              </button>
            </form>

            <div className="text-center mt-6">
              <p className="text-xs text-gray-500">
                Al crear tu equipo aceptas participar en la liga general de FanFútbol
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Player Selection */}
        {currentStep === 2 && (
          <div className="max-w-7xl mx-auto">

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            {/* Layout Responsivo */}
            <div className={`${isMobile ? 'block' : 'grid grid-cols-2 gap-8'}`}>
              {/* Campo de fútbol */}
              <div className={`${isMobile ? 'mb-4' : ''}`}>
                <ProfessionalFootballField
                  selectedPlayers={selectedPlayers}
                  onPlayerClick={handleRemovePlayer}
                  onPositionClick={handlePositionClick}
                  teamName={teamData?.name}
                  isMobile={isMobile}
                />
              </div>

              {/* Lista de jugadores - Desktop */}
              {!isMobile && (
                <div className="space-y-6 pr-2">
                  {/* PlayerSearch renders filters, list and pagination in order */}
                  <PlayerSearch 
                    onPlayerSelect={handlePlayerSelection}
                    selectedPlayerIds={selectedPlayers.map(p => p.id)}
                    budget={100 - selectedPlayers.reduce((sum, p) => sum + p.price, 0)}
                  />

                  {/* Botón finalizar sticky at bottom */}
                  <div className="sticky bottom-0 bg-gray-50 pt-4 z-20">
                    <button
                      onClick={handleFinishTeam}
                      disabled={!canFinishTeam() || creatingTeam}
                      className="btn btn-primary w-full py-3"
                    >
                      {creatingTeam ? (
                        <>
                          <LoadingSpinner size="small" />
                          Finalizando equipo...
                        </>
                      ) : (
                        'Finalizar Equipo'
                      )}
                    </button>

                    {!canFinishTeam() && (
                      <p className="text-xs text-gray-500 text-center mt-2">
                        Necesitas completar los 15 jugadores para finalizar
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Botón finalizar - Móvil */}
              {isMobile && canFinishTeam() && (
                <div className="fixed bottom-4 left-4 right-4 z-50">
                  <button
                    onClick={handleFinishTeam}
                    disabled={creatingTeam}
                    className="btn btn-primary w-full py-3 shadow-lg"
                  >
                    {creatingTeam ? (
                      <>
                        <LoadingSpinner size="small" />
                        Finalizando equipo...
                      </>
                    ) : (
                      'Finalizar Equipo'
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Modal de selección de jugadores - Móvil */}
            {isMobile && showPlayerModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end">
                <div className="bg-white rounded-t-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
                  <div className="p-4 border-b flex justify-between items-center">
                    <h3 className="text-lg font-bold">
                      Seleccionar {filterPosition === 'Goalkeeper' ? 'Portero' : 
                                 filterPosition === 'Defender' ? 'Defensor' :
                                 filterPosition === 'Midfielder' ? 'Mediocampista' : 'Delantero'}
                    </h3>
                    <button
                      onClick={() => setShowPlayerModal(false)}
                      className="text-gray-500 hover:text-gray-700 text-2xl"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4">
                    <PlayerSearch 
                      onPlayerSelect={handlePlayerSelection}
                      selectedPlayerIds={selectedPlayers.map(p => p.id)}
                      budget={100 - selectedPlayers.reduce((sum, p) => sum + p.price, 0)}
                      filterPosition={filterPosition}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Onboarding;