import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fantasyApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ProfessionalFootballField from '../components/ProfessionalFootballField';
import { TrophyIcon, UserGroupIcon, PlusIcon, CogIcon, ShareIcon } from '@heroicons/react/24/outline';

const Leagues = () => {
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userTeamModal, setUserTeamModal] = useState(false);
  const [inviteModal, setInviteModal] = useState(false);
  const [inviteData, setInviteData] = useState(null);
  const [generatingInvite, setGeneratingInvite] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [selectedLeague, setSelectedLeague] = useState(null);
  const [joinFormData, setJoinFormData] = useState({
    password: '',
    inviteCode: ''
  });
  const [joiningLeague, setJoiningLeague] = useState(false);
  const [showJoinByCodeForm, setShowJoinByCodeForm] = useState(false);
  const [joinByCodeData, setJoinByCodeData] = useState({
    inviteCode: ''
  });
  const [joiningByCode, setJoiningByCode] = useState(false);
  const [showCreatedLeagueModal, setShowCreatedLeagueModal] = useState(false);
  const [createdLeagueData, setCreatedLeagueData] = useState(null);
  const [createFormData, setCreateFormData] = useState({
    name: '',
    description: '',
    type: 'CUSTOM',
    maxMembers: 10,
    entryFee: 0,
    password: '',
    isPublic: true
  });
  const [creatingLeague, setCreatingLeague] = useState(false);

  useEffect(() => {
    fetchLeagues();
  }, []);

  const fetchLeagues = async () => {
    try {
      setLoading(true);
      const response = await fantasyApi.getLeagues();
      setLeagues(response.data?.data || []);
    } catch (error) {
      console.error('Error fetching leagues:', error);
      setError('Error al cargar las ligas');
    } finally {
      setLoading(false);
    }
  };

  const handleUserClick = async (user) => {
    try {
      const response = await fantasyApi.getUserTeam(user.id);
      setSelectedUser({
        user,
        teamData: response.data?.data
      });
      setUserTeamModal(true);
    } catch (error) {
      console.error('Error fetching user team:', error);
      // Fallback: mostrar solo info básica del usuario
      setSelectedUser({ user, teamData: null });
      setUserTeamModal(true);
    }
  };

  const handleJoinLeague = async (e) => {
    e.preventDefault();
    try {
      setJoiningLeague(true);
      
      // Usar código de invitación si está presente, sino usar contraseña
      const joinData = joinFormData.inviteCode 
        ? { inviteCode: joinFormData.inviteCode }
        : { password: joinFormData.password };
      
      await fantasyApi.joinLeague(selectedLeague.id, joinData);
      
      // Reset form
      setJoinFormData({ password: '', inviteCode: '' });
      setShowJoinForm(false);
      setSelectedLeague(null);
      
      // Refresh leagues list
      fetchLeagues();
    } catch (error) {
      console.error('Error joining league:', error);
      // TODO: Mostrar error al usuario
    } finally {
      setJoiningLeague(false);
    }
  };

  const handleCreateLeague = async (e) => {
    e.preventDefault();
    try {
      setCreatingLeague(true);
      const response = await fantasyApi.createLeague(createFormData);
      
      // Reset form
      setCreateFormData({
        name: '',
        description: '',
        type: 'CUSTOM',
        maxMembers: 10,
        entryFee: 0,
        password: '',
        isPublic: true
      });
      setShowCreateForm(false);
      
      // Mostrar modal con código de invitación si es liga privada
      if (response.data.data.type === 'PRIVATE') {
        setCreatedLeagueData(response.data.data);
        setShowCreatedLeagueModal(true);
      }
      
      // Refresh leagues list
      fetchLeagues();
    } catch (error) {
      console.error('Error creating league:', error);
      // TODO: Mostrar error al usuario
    } finally {
      setCreatingLeague(false);
    }
  };

  const handleGenerateInvite = async (leagueId) => {
    try {
      setGeneratingInvite(true);
      const response = await fantasyApi.generateInvite(leagueId);
      setInviteData({
        leagueId,
        leagueName: response.data.data.leagueName,
        inviteCode: response.data.data.inviteCode,
        inviteLink: response.data.data.inviteLink,
        expiresAt: response.data.data.expiresAt
      });
      setInviteModal(true);
    } catch (error) {
      console.error('Error generating invite:', error);
      // Mostrar error al usuario
      alert(`Error al generar código de invitación: ${error.response?.data?.error || error.message}`);
    } finally {
      setGeneratingInvite(false);
    }
  };

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    try {
      setJoiningByCode(true);
      
      // Extraer leagueId y code del código de invitación
      const parts = joinByCodeData.inviteCode.split('?code=');
      if (parts.length !== 2) {
        throw new Error('Formato de código de invitación inválido');
      }
      
      const leagueId = parts[0];
      const inviteCode = parts[1];
      
      await fantasyApi.joinLeagueByCode(leagueId, inviteCode);
      
      // Reset form
      setJoinByCodeData({ inviteCode: '' });
      setShowJoinByCodeForm(false);
      
      // Refresh leagues list
      fetchLeagues();
    } catch (error) {
      console.error('Error joining league by code:', error);
      // TODO: Mostrar error al usuario
    } finally {
      setJoiningByCode(false);
    }
  };

  const handleJoinClick = (league) => {
    setSelectedLeague(league);
    setShowJoinForm(true);
  };

  const getLeagueTypeLabel = (type) => {
    switch (type) {
      case 'GENERAL':
        return 'General';
      case 'CUSTOM':
        return 'Personalizada';
      case 'PRIVATE':
        return 'Privada';
      case 'TOURNAMENT':
        return 'Torneo';
      default:
        return type;
    }
  };

  const getLeagueTypeColor = (type) => {
    switch (type) {
      case 'GENERAL':
        return 'bg-blue-100 text-blue-800';
      case 'CUSTOM':
        return 'bg-green-100 text-green-800';
      case 'PRIVATE':
        return 'bg-purple-100 text-purple-800';
      case 'TOURNAMENT':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const UserCard = ({ user, position, showPosition = true }) => (
    <div
      onClick={() => handleUserClick(user)}
      className="bg-white rounded-lg p-3 border border-gray-200 cursor-pointer hover:shadow-md transition-all hover:border-blue-300"
    >
      {showPosition && (
        <div className="text-xs text-gray-500 mb-1">#{position}</div>
      )}
      <div className="flex items-center space-x-2 mb-2">
        <img
          src={user.avatar || '/default-avatar.png'}
          alt={user.username}
          className="w-8 h-8 rounded-full object-cover"
        />
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm text-gray-900 truncate">
            {user.firstName && user.lastName
              ? `${user.firstName} ${user.lastName}`
              : user.username
            }
          </div>
          <div className="text-xs text-gray-500 truncate">@{user.username}</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1 text-xs">
        <div className="text-center">
          <div className="font-bold text-blue-600">{user.totalPoints?.toFixed(1) || '0.0'}</div>
          <div className="text-gray-500">Total</div>
        </div>
        <div className="text-center">
          <div className="font-bold text-green-600">{user.lastRoundPoints?.toFixed(1) || '0.0'}</div>
          <div className="text-gray-500">Última</div>
        </div>
        <div className="text-center">
          <div className="font-bold text-purple-600">{user.budget?.toFixed(1) || '0.0'}M</div>
          <div className="text-gray-500">Budget</div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-gray-600">Cargando ligas...</p>
        </div>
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
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Ligas
              </h1>
              <p className="text-gray-600">
                Compite con otros usuarios en ligas de fantasy football
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowJoinByCodeForm(true)}
                className="btn btn-outline flex items-center space-x-2"
              >
                <UserGroupIcon className="h-5 w-5" />
                <span>Unirme a Liga</span>
              </button>
              <button
                onClick={() => setShowCreateForm(true)}
                className="btn btn-primary flex items-center space-x-2"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Crear Liga</span>
              </button>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Leagues Grid */}
        {leagues.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <TrophyIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No hay ligas disponibles
            </h3>
            <p className="text-gray-600 mb-6">
              Sé el primero en crear una liga y comienza a competir
            </p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="btn btn-primary"
            >
              Crear Primera Liga
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {leagues.map((league) => (
              <div key={league.id} className="bg-white rounded-lg shadow-md p-6">
                {/* League Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-semibold text-gray-900 truncate">
                        {league.name}
                      </h3>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getLeagueTypeColor(league.type)}`}>
                        {getLeagueTypeLabel(league.type)}
                      </span>
                    </div>
                    {league.description && (
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {league.description}
                      </p>
                    )}
                  </div>
                  {league.isMember && (
                    <div className="flex items-center space-x-1 ml-2">
                      <UserGroupIcon className="h-4 w-4 text-green-600" />
                      <span className="text-xs text-green-600 font-medium">
                        Miembro
                      </span>
                    </div>
                  )}
                </div>

                {/* League Stats */}
                <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                  <div className="bg-gray-50 rounded p-2">
                    <div className="text-lg font-bold text-gray-900">
                      {league.memberCount}
                    </div>
                    <div className="text-xs text-gray-600">Miembros</div>
                  </div>
                  <div className="bg-gray-50 rounded p-2">
                    <div className="text-lg font-bold text-gray-900">
                      {league.maxMembers}
                    </div>
                    <div className="text-xs text-gray-600">Máximo</div>
                  </div>
                  <div className="bg-gray-50 rounded p-2">
                    <div className="text-lg font-bold text-gray-900">
                      #{league.userPosition || '-'}
                    </div>
                    <div className="text-xs text-gray-600">Tu Pos</div>
                  </div>
                </div>

                {/* Top Users */}
                <div className="space-y-3">
                  {/* Top 1 */}
                  {league.topUser && (
                    <div>
                      <div className="text-xs font-medium text-gray-700 mb-2 flex items-center">
                        <TrophyIcon className="h-3 w-3 mr-1 text-yellow-500" />
                        Líder de la Liga
                      </div>
                      <UserCard user={league.topUser} position={1} showPosition={false} />
                    </div>
                  )}

                  {/* User's Position Context */}
                  {league.isMember && league.userPosition && (
                    <div>
                      <div className="text-xs font-medium text-gray-700 mb-2">
                        Tu Posición
                      </div>
                      <div className="space-y-2">
                        {league.previousUser && (
                          <UserCard user={league.previousUser} position={league.userPosition - 1} />
                        )}

                        {/* Current User */}
                        <div className="bg-blue-50 rounded-lg p-3 border-2 border-blue-200">
                          <div className="text-xs text-blue-600 mb-1">Tu posición</div>
                          <div className="flex items-center space-x-2">
                            <img
                              src="/default-avatar.png"
                              alt="Tú"
                              className="w-8 h-8 rounded-full object-cover"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm text-gray-900">Tú</div>
                              <div className="text-xs text-gray-500">#{league.userPosition}</div>
                            </div>
                            <div className="grid grid-cols-3 gap-1 text-xs">
                              <div className="text-center">
                                <div className="font-bold text-blue-600">
                                  {league.userData?.totalPoints?.toFixed(1) || '0.0'}
                                </div>
                                <div className="text-gray-500">Total</div>
                              </div>
                              <div className="text-center">
                                <div className="font-bold text-green-600">
                                  {league.userData?.lastRoundPoints?.toFixed(1) || '0.0'}
                                </div>
                                <div className="text-gray-500">Última</div>
                              </div>
                              <div className="text-center">
                                <div className="font-bold text-purple-600">
                                  {league.userData?.budget?.toFixed(1) || '0.0'}M
                                </div>
                                <div className="text-gray-500">Budget</div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {league.nextUser && (
                          <UserCard user={league.nextUser} position={league.userPosition + 1} />
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  {league.isMember ? (
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/leagues/${league.id}`}
                        className="btn btn-outline btn-sm flex-1 mr-2"
                      >
                        Ver Liga
                      </Link>
                      <button 
                        onClick={() => handleGenerateInvite(league.id)}
                        disabled={generatingInvite}
                        className="btn btn-ghost btn-sm p-2"
                      >
                        <ShareIcon className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleJoinClick(league)}
                      className="btn btn-primary btn-sm w-full"
                    >
                      Unirse a Liga
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* User Team Modal */}
        {userTeamModal && selectedUser && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Equipo de {selectedUser.user.firstName} {selectedUser.user.lastName}
                  </h3>
                  <button
                    onClick={() => setUserTeamModal(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {selectedUser.teamData ? (
                  <div className="space-y-4">
                    <div className="bg-gray-50 rounded p-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <div className="text-gray-500">Equipo</div>
                          <div className="font-semibold">{selectedUser.teamData.team.name}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">Formación</div>
                          <div className="font-semibold">{selectedUser.teamData.team.formation?.replace('FORMATION_', '').replace(/_/g, '-') || '4-4-2'}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">Presupuesto</div>
                          <div className="font-semibold">{selectedUser.teamData.team.budget}M</div>
                        </div>
                        <div>
                          <div className="text-gray-500">Puntos Totales</div>
                          <div className="font-semibold">{selectedUser.teamData.team.totalPoints}</div>
                        </div>
                      </div>
                    </div>

                    {/* Campo de fútbol */}
                    <div className="bg-green-50 rounded-lg p-4">
                      <ProfessionalFootballField
                        selectedPlayers={selectedUser.teamData.lineup || []}
                        onPlayerClick={(player) => {
                          // Mostrar modal con stats del jugador
                          console.log('Player clicked:', player);
                        }}
                        teamName={selectedUser.teamData.team.name}
                        currentRound={selectedUser.teamData.round}
                        showLivePoints={false}
                        editable={false}
                      />
                    </div>

                    {/* Estadísticas de la ronda */}
                    {selectedUser.teamData.summary && (
                      <div className="bg-blue-50 rounded p-4">
                        <h4 className="font-semibold text-gray-900 mb-3">Estadísticas de la Ronda</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-blue-600">
                              {selectedUser.teamData.summary.lineupPoints || 0}
                            </div>
                            <div className="text-gray-600">Puntos Titulares</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-green-600">
                              {selectedUser.teamData.summary.captainPoints || 0}
                            </div>
                            <div className="text-gray-600">Puntos Capitán</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-purple-600">
                              {selectedUser.teamData.summary.playersPlayed || 0}
                            </div>
                            <div className="text-gray-600">Jugaron</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-orange-600">
                              {selectedUser.teamData.summary.benchPoints || 0}
                            </div>
                            <div className="text-gray-600">Puntos Banco</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No se pudo cargar la información del equipo
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Join League Modal */}
        {showJoinForm && selectedLeague && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Unirse a {selectedLeague.name}
                  </h3>
                  <button
                    onClick={() => {
                      setShowJoinForm(false);
                      setSelectedLeague(null);
                      setJoinFormData({ password: '', inviteCode: '' });
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="mb-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-gray-500">Miembros</div>
                        <div className="font-semibold">{selectedLeague.memberCount}/{selectedLeague.maxMembers}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Tipo</div>
                        <div className="font-semibold">{getLeagueTypeLabel(selectedLeague.type)}</div>
                      </div>
                    </div>
                    {selectedLeague.description && (
                      <div className="mt-3">
                        <div className="text-gray-500 text-sm">Descripción</div>
                        <div className="text-sm">{selectedLeague.description}</div>
                      </div>
                    )}
                  </div>
                </div>

                <form onSubmit={handleJoinLeague} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Código de Invitación
                    </label>
                    <input
                      type="text"
                      value={joinFormData.inviteCode}
                      onChange={(e) => setJoinFormData({...joinFormData, inviteCode: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Ingresa código de invitación (opcional)"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Si tienes un código de invitación, ingrésalo aquí
                    </p>
                  </div>

                  {selectedLeague.type === 'PRIVATE' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contraseña {!joinFormData.inviteCode && '*'}
                      </label>
                      <input
                        type="password"
                        required={!joinFormData.inviteCode}
                        value={joinFormData.password}
                        onChange={(e) => setJoinFormData({...joinFormData, password: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Ingresa la contraseña"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Requerido si no usas código de invitación
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowJoinForm(false);
                        setSelectedLeague(null);
                        setJoinFormData({ password: '', inviteCode: '' });
                      }}
                      className="btn btn-outline"
                      disabled={joiningLeague}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={joiningLeague}
                    >
                      {joiningLeague ? 'Uniéndose...' : 'Unirse a Liga'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Create League Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Crear Nueva Liga
                  </h3>
                  <button
                    onClick={() => setShowCreateForm(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <form onSubmit={handleCreateLeague} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre de la Liga *
                    </label>
                    <input
                      type="text"
                      required
                      value={createFormData.name}
                      onChange={(e) => setCreateFormData({...createFormData, name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Ej: Liga de Amigos 2025"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Descripción
                    </label>
                    <textarea
                      value={createFormData.description}
                      onChange={(e) => setCreateFormData({...createFormData, description: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                      placeholder="Describe tu liga..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Liga
                    </label>
                    <select
                      value={createFormData.type}
                      onChange={(e) => setCreateFormData({...createFormData, type: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="CUSTOM">Personalizada</option>
                      <option value="PRIVATE">Privada</option>
                      <option value="TOURNAMENT">Torneo</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Máximo Miembros
                      </label>
                      <input
                        type="number"
                        min="2"
                        max="100"
                        value={createFormData.maxMembers}
                        onChange={(e) => setCreateFormData({...createFormData, maxMembers: parseInt(e.target.value)})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Cuota de Ingreso
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={createFormData.entryFee}
                        onChange={(e) => setCreateFormData({...createFormData, entryFee: parseFloat(e.target.value)})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {createFormData.type === 'PRIVATE' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contraseña *
                      </label>
                      <input
                        type="password"
                        required
                        value={createFormData.password}
                        onChange={(e) => setCreateFormData({...createFormData, password: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Contraseña para unirse"
                      />
                    </div>
                  )}

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isPublic"
                      checked={createFormData.isPublic}
                      onChange={(e) => setCreateFormData({...createFormData, isPublic: e.target.checked})}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="isPublic" className="ml-2 block text-sm text-gray-700">
                      Liga pública (visible para todos)
                    </label>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="btn btn-outline"
                      disabled={creatingLeague}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={creatingLeague}
                    >
                      {creatingLeague ? 'Creando...' : 'Crear Liga'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Join by Code Modal */}
        {showJoinByCodeForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Unirse a Liga por Código
                  </h3>
                  <button
                    onClick={() => {
                      setShowJoinByCodeForm(false);
                      setJoinByCodeData({ inviteCode: '' });
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <form onSubmit={handleJoinByCode} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Código de Invitación *
                    </label>
                    <input
                      type="text"
                      required
                      value={joinByCodeData.inviteCode}
                      onChange={(e) => setJoinByCodeData({...joinByCodeData, inviteCode: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Ej: abc123def456?code=xyz789"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Ingresa el código completo de invitación que te compartieron
                    </p>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowJoinByCodeForm(false);
                        setJoinByCodeData({ inviteCode: '' });
                      }}
                      className="btn btn-outline"
                      disabled={joiningByCode}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={joiningByCode}
                    >
                      {joiningByCode ? 'Uniéndose...' : 'Unirse a Liga'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Invite Modal */}
        {inviteModal && inviteData && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Invitar a {inviteData.leagueName}
                  </h3>
                  <button
                    onClick={() => {
                      setInviteModal(false);
                      setInviteData(null);
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="text-sm text-blue-700">
                        <p className="font-medium">Comparte este código de invitación</p>
                        <p className="mt-1">Los usuarios pueden unirse a tu liga usando este código.</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Código de Invitación
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={`${inviteData.leagueId}?code=${inviteData.inviteCode}`}
                        readOnly
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50 font-mono text-sm"
                      />
                      <button
                        onClick={() => navigator.clipboard.writeText(`${inviteData.leagueId}?code=${inviteData.inviteCode}`)}
                        className="btn btn-outline btn-sm"
                      >
                        Copiar
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Link de Invitación
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={inviteData.inviteLink}
                        readOnly
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-sm truncate"
                      />
                      <button
                        onClick={() => navigator.clipboard.writeText(inviteData.inviteLink)}
                        className="btn btn-outline btn-sm"
                      >
                        Copiar
                      </button>
                    </div>
                  </div>

                  <div className="bg-yellow-50 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                      </div>
                      <div className="text-sm text-yellow-700">
                        <p className="font-medium">Código expira el {new Date(inviteData.expiresAt).toLocaleDateString()}</p>
                        <p className="mt-1">Asegúrate de compartirlo antes de esa fecha.</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        setInviteModal(false);
                        setInviteData(null);
                      }}
                      className="btn btn-primary"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Created League Modal */}
        {showCreatedLeagueModal && createdLeagueData && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    ¡Liga Creada Exitosamente!
                  </h3>
                  <button
                    onClick={() => {
                      setShowCreatedLeagueModal(false);
                      setCreatedLeagueData(null);
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <div className="text-sm text-green-700">
                        <p className="font-medium">Tu liga "{createdLeagueData.name}" ha sido creada</p>
                        <p className="mt-1">Ya eres miembro automáticamente. Comparte el código de invitación con tus amigos.</p>
                      </div>
                    </div>
                  </div>

                  {createdLeagueData.inviteCode && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Código de Invitación
                      </label>
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={`${createdLeagueData.id}?code=${createdLeagueData.inviteCode}`}
                          readOnly
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50 font-mono text-sm"
                        />
                        <button
                          onClick={() => navigator.clipboard.writeText(`${createdLeagueData.id}?code=${createdLeagueData.inviteCode}`)}
                          className="btn btn-outline btn-sm"
                        >
                          Copiar
                        </button>
                      </div>
                    </div>
                  )}

                  {createdLeagueData.inviteLink && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Link de Invitación
                      </label>
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={createdLeagueData.inviteLink}
                          readOnly
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-sm truncate"
                        />
                        <button
                          onClick={() => navigator.clipboard.writeText(createdLeagueData.inviteLink)}
                          className="btn btn-outline btn-sm"
                        >
                          Copiar
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="text-sm text-blue-700">
                        <p className="font-medium">Comparte este código o link</p>
                        <p className="mt-1">Los usuarios pueden unirse a tu liga usando el código o haciendo click en el link.</p>
                        <p className="mt-1 text-xs">
                          El código expira en 30 días
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        setShowCreatedLeagueModal(false);
                        setCreatedLeagueData(null);
                      }}
                      className="btn btn-primary"
                    >
                      Entendido
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Leagues;