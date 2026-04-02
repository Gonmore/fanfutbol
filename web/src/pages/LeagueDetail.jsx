import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fantasyApi, leaguesService } from '../services/api';

const LeagueDetail = () => {
  const { leagueId } = useParams();
  const navigate = useNavigate();
  const [league, setLeague] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inviteCode, setInviteCode] = useState(null);
  const [generatingInvite, setGeneratingInvite] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userTeam, setUserTeam] = useState(null);

  useEffect(() => {
    fetchLeagueDetails();
  }, [leagueId]);

  const fetchLeagueDetails = async () => {
    try {
      const response = await leaguesService.getLeague(leagueId);
      setLeague(response.data);
    } catch (error) {
      console.error('Error fetching league details:', error);
      setError('Error al cargar los detalles de la liga');
    }
  };

  const handleGenerateInvite = async () => {
    try {
      setGeneratingInvite(true);
      const response = await fantasyApi.generateInvite(leagueId);
      setInviteCode(response.data?.data?.inviteCode);
    } catch (error) {
      console.error('Error generating invite:', error);
      setError('Error al generar código de invitación');
    } finally {
      setGeneratingInvite(false);
    }
  };

  const handleUserClick = async (userId) => {
    try {
      const response = await fantasyApi.getUserTeam(userId);
      setUserTeam(response.data?.data);
      setSelectedUser(userId);
    } catch (error) {
      console.error('Error fetching user team:', error);
    }
  };

  const closeUserTeamModal = () => {
    setSelectedUser(null);
    setUserTeam(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="text-xl">Cargando liga...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-xl text-red-400 mb-4">{error}</div>
          <button
            onClick={() => navigate('/leagues')}
            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded"
          >
            Volver a Ligas
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/leagues')}
            className="text-blue-400 hover:text-blue-300 mb-4 inline-block"
          >
            ← Volver a Ligas
          </button>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold mb-2">{league?.name}</h1>
              <p className="text-gray-300 mb-4">{league?.description}</p>
              <div className="flex gap-4 text-sm">
                <span className={`px-2 py-1 rounded ${
                  league?.type === 'GENERAL' ? 'bg-green-600' :
                  league?.type === 'AUTO' ? 'bg-blue-600' : 'bg-purple-600'
                }`}>
                  {league?.type === 'GENERAL' ? 'General' :
                   league?.type === 'AUTO' ? 'Auto' : 'Personalizada'}
                </span>
                <span className="text-gray-400">
                  {league?.members?.length || 0} / {league?.maxMembers} miembros
                </span>
                {league?.entryFee > 0 && (
                  <span className="text-yellow-400">
                    Cuota: ${league.entryFee}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={handleGenerateInvite}
              disabled={generatingInvite}
              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 px-4 py-2 rounded"
            >
              {generatingInvite ? 'Generando...' : 'Generar Invitación'}
            </button>
          </div>
        </div>

        {/* Invite Code Modal */}
        {inviteCode && (
          <div className="mb-6 bg-green-800 border border-green-600 rounded-lg p-4">
            <h3 className="font-bold mb-2">Código de Invitación Generado</h3>
            <div className="flex items-center gap-2">
              <code className="bg-black px-3 py-1 rounded text-green-400 font-mono">
                {inviteCode}
              </code>
              <button
                onClick={() => navigator.clipboard.writeText(inviteCode)}
                className="text-sm bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded"
              >
                Copiar
              </button>
            </div>
            <p className="text-sm text-gray-300 mt-2">
              Comparte este código para invitar a otros usuarios a unirse a la liga.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* League Info */}
          <div className="space-y-6">
            {/* Members */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-bold mb-4">Miembros ({league?.members?.length || 0})</h3>
              <div className="space-y-2">
                {league?.members?.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between bg-gray-700 rounded p-2 cursor-pointer hover:bg-gray-600 transition-colors"
                    onClick={() => handleUserClick(member.id)}
                  >
                    <div className="flex items-center gap-3">
                      {/* Avatar con logo del equipo */}
                      <div className="relative">
                        <img
                          src={member.user?.avatar || '/default-avatar.png'}
                          alt={member.user?.username}
                          className="w-8 h-8 rounded-full border border-gray-600"
                          onError={(e) => {
                            e.target.src = '/default-avatar.png';
                          }}
                        />
                        {member.user?.favoriteTeam?.logo && (
                          <img
                            src={member.user.favoriteTeam.logo}
                            alt={member.user.favoriteTeam.name}
                            className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full border border-gray-700 bg-white"
                            title={member.user.favoriteTeam.name}
                          />
                        )}
                      </div>
                      <span>{member.user?.username}</span>
                    </div>
                    {member.isOwner && (
                      <span className="text-xs bg-blue-600 px-2 py-1 rounded">Creador</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* League Stats */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-bold mb-4">Estadísticas</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Tipo:</span>
                  <span>{league?.type}</span>
                </div>
                <div className="flex justify-between">
                  <span>Miembros:</span>
                  <span>{league?.members?.length || 0}/{league?.maxMembers}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cuota:</span>
                  <span>${league?.entryFee || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pública:</span>
                  <span>{league?.isPublic ? 'Sí' : 'No'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* User Team Modal */}
        {selectedUser && userTeam && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold">Equipo de {userTeam.userName}</h3>
                  <button
                    onClick={closeUserTeamModal}
                    className="text-gray-400 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="text-center">
                    <h4 className="font-bold text-lg">{userTeam.teamName}</h4>
                    <p className="text-gray-400">Puntos totales: {userTeam.totalPoints}</p>
                  </div>

                  {/* Starting XI */}
                  {userTeam.players?.filter(p => p.isStarting).length > 0 && (
                    <div>
                      <h5 className="font-semibold mb-2">Titulares</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {userTeam.players
                          .filter(p => p.isStarting)
                          .map((player) => (
                            <div key={player.id} className="bg-gray-700 rounded p-2 flex justify-between items-center">
                              <div>
                                <div className="font-medium">{player.name}</div>
                                <div className="text-sm text-gray-400">{player.position}</div>
                              </div>
                              <div className="text-right">
                                {player.isCaptain && <span className="text-yellow-400 text-xs">C</span>}
                                {player.isViceCaptain && <span className="text-blue-400 text-xs">VC</span>}
                                <div className="text-sm">{player.points || 0} pts</div>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Bench */}
                  {userTeam.players?.filter(p => !p.isStarting).length > 0 && (
                    <div>
                      <h5 className="font-semibold mb-2">Suplentes</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {userTeam.players
                          .filter(p => !p.isStarting)
                          .map((player) => (
                            <div key={player.id} className="bg-gray-700 rounded p-2">
                              <div className="font-medium">{player.name}</div>
                              <div className="text-sm text-gray-400">{player.position}</div>
                              <div className="text-sm">{player.points || 0} pts</div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeagueDetail;