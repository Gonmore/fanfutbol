import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fantasyApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const Teams = () => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      setLoading(true);
      console.log('Loading teams...');
      const response = await fantasyApi.getMyTeam();
      console.log('Teams response:', response);
      
      // Asegurarse de que sea un array
      const teamsData = response.data ? [response.data] : [];
      console.log('Teams data:', teamsData);
      
      setTeams(Array.isArray(teamsData) ? teamsData : []);
    } catch (error) {
      console.error('Error loading teams:', error);
      setError(error.message);
      setTeams([]); // Asegurar que teams sea un array
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    
    if (!teamName.trim()) {
      alert('Por favor ingresa un nombre para tu equipo');
      return;
    }

    try {
      console.log('Creating team:', teamName);
      const response = await fantasyApi.createTeam({ name: teamName.trim() });
      console.log('Team created:', response);
      setTeamName('');
      setShowCreateForm(false);
      await loadTeams(); // Recargar equipos
    } catch (error) {
      console.error('Error creating team:', error);
      alert(error.response?.data?.error || error.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-lg py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-red-800 mb-2">Error</h3>
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container-lg py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Mis Equipos</h1>
            <p className="text-gray-600 mt-2">
              Gestiona tus equipos de fantasy football
            </p>
          </div>

          <button
            onClick={() => setShowCreateForm(true)}
            className="btn btn-primary"
          >
            Crear Equipo
          </button>
        </div>

        {/* Modal crear equipo */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Crear Nuevo Equipo
              </h3>
              
              <form onSubmit={handleCreateTeam}>
                <div className="mb-4">
                  <label className="form-label">
                    Nombre del equipo
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Ej: Los Tigres FC"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    maxLength={50}
                    autoFocus
                  />
                </div>
                
                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false);
                      setTeamName('');
                    }}
                    className="btn btn-outline flex-1"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary flex-1"
                  >
                    Crear
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Lista de equipos */}
        {teams.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">⚽</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No tienes equipos
            </h3>
            <p className="text-gray-600 mb-6">
              Crea tu primer equipo de fantasy football y comienza a competir.
            </p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="btn btn-primary"
            >
              Crear Mi Primer Equipo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teams.map((team) => (
              <Link
                key={team.id}
                to={`/my-team/${team.id}`}
                className="card card-hover p-6 block"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {team.name}
                  </h3>
                  <div className="text-sm text-gray-500">
                    #{team.id.slice(-6)}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Jugadores:</span>
                    <span className="font-medium">
                      {team.selections?.length || 0}/15
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Valor:</span>
                    <span className="font-medium">
                      ${(team.totalValue || 0).toFixed(1)}M
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Puntos:</span>
                    <span className="font-medium">
                      {team.totalPoints || 0}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Formación:</span>
                    <span className="font-medium">
                      {team.formation?.replace('FORMATION_', '').replace(/_/g, '-') || '4-4-2'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex space-x-2">
                      {team.selections?.length >= 15 ? (
                        <span className="badge badge-success">Completo</span>
                      ) : team.selections?.length >= 11 ? (
                        <span className="badge badge-warning">En progreso</span>
                      ) : (
                        <span className="badge badge-gray">Incompleto</span>
                      )}
                    </div>
                    
                    <div className="text-sm text-blue-600 font-medium">
                      Gestionar →
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Teams;