import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import api from '../../services/api';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [config, setConfig] = useState(null);
  const [themeSettings, setThemeSettings] = useState(null);
  const [teams, setTeams] = useState([]);
  const [systemStats, setSystemStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Verificar que el usuario es admin
  useEffect(() => {
    if (!user?.isAdmin) {
      toast.error('Acceso denegado. Solo administradores pueden acceder.');
      logout();
      return;
    }
    loadAdminData();
  }, [user]);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      
      const [configRes, themeRes, statsRes, teamsRes, jobsRes] = await Promise.all([
        api.get('/admin/config'),
        api.get('/admin/config/theme'),
        api.get('/admin/stats/system'),
        api.get('/admin/teams/logos'),
        api.get('/admin/tools/jobs')
      ]);

      const configData = configRes.data;
      const themeData = themeRes.data;
      const statsData = statsRes.data;
      const teamsData = teamsRes.data;
      const jobsData = jobsRes.data;

      if (configData.success) setConfig(configData.config);
      if (themeData.success) setThemeSettings(themeData.theme);
      if (statsData.success) setSystemStats(statsData.stats);
      if (teamsData.success) setTeams(teamsData.teams);
      if (jobsData.success) setJobs(jobsData.jobs);

    } catch (error) {
      console.error('Error loading admin data:', error);
      toast.error('Error al cargar datos de administración');
    } finally {
      setLoading(false);
    }
  };

  const updateThemeColor = async (colorType, value) => {
    try {
      setUpdating(true);
      
      const response = await api.put(`/admin/config/${colorType}`, { value });
      const data = response.data;
      
      if (data.success) {
        setThemeSettings(prev => ({
          ...prev,
          [colorType]: value
        }));
        
        // Aplicar el color inmediatamente al CSS
        document.documentElement.style.setProperty(`--color-${colorType}`, value);
        
        toast.success('Color actualizado exitosamente');
      } else {
        toast.error(data.message || 'Error al actualizar color');
      }
    } catch (error) {
      console.error('Error updating theme color:', error);
      toast.error('Error al actualizar color');
    } finally {
      setUpdating(false);
    }
  };

  const updateAppLogo = async (logoUrl) => {
    try {
      setUpdating(true);
      
      const response = await api.put('/admin/config/app_logo', { value: logoUrl });
      const data = response.data;
      
      if (data.success) {
        setThemeSettings(prev => ({
          ...prev,
          app_logo: logoUrl
        }));
        toast.success('Logo actualizado exitosamente');
      } else {
        toast.error(data.message || 'Error al actualizar logo');
      }
    } catch (error) {
      console.error('Error updating app logo:', error);
      toast.error('Error al actualizar logo');
    } finally {
      setUpdating(false);
    }
  };

  const executeAdminTool = async (tool) => {
    try {
      setUpdating(true);
      
      const response = await api.post(`/admin/tools/${tool}`);
      const data = response.data;
      
      if (data.success) {
        toast.success(data.message);
        // Recargar estadísticas después de recálculos
        if (tool.includes('recalculate')) {
          setTimeout(() => loadAdminData(), 2000);
        }
      } else {
        toast.error(data.message || 'Error en herramienta administrativa');
      }
    } catch (error) {
      console.error('Error executing admin tool:', error);
      toast.error('Error al ejecutar herramienta');
    } finally {
      setUpdating(false);
    }
  };

  const uploadTeamLogo = async (teamId, logoUrl) => {
    try {
      setUpdating(true);
      
      const response = await api.post(`/admin/teams/${teamId}/logo`, { logoUrl });
      const data = response.data;
      
      if (data.success) {
        toast.success('Logo de equipo subido exitosamente');
        // Recargar lista de equipos
        const teamsRes = await api.get('/admin/teams/logos');
        const teamsData = teamsRes.data;
        if (teamsData.success) setTeams(teamsData.teams);
      } else {
        toast.error(data.message || 'Error al subir logo');
      }
    } catch (error) {
      console.error('Error uploading team logo:', error);
      toast.error('Error al subir logo de equipo');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando panel de administración...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-900">Panel de Administración</h1>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">Admin: {user?.name}</span>
              <button
                onClick={logout}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {[
              { id: 'dashboard', name: 'Dashboard', icon: '📊' },
              { id: 'theme', name: 'Personalización', icon: '🎨' },
              { id: 'tools', name: 'Herramientas', icon: '🛠️' },
              { id: 'teams', name: 'Logos Equipos', icon: '⚽' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-semibold mb-4">Estadísticas del Sistema</h2>
              {systemStats && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <span className="text-blue-600 text-xl">👥</span>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">Usuarios</p>
                        <p className="text-2xl font-semibold text-gray-900">{systemStats.totals.users}</p>
                        <p className="text-xs text-green-600">+{systemStats.thisWeek.newUsers} esta semana</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <span className="text-green-600 text-xl">⚽</span>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">Jugadores</p>
                        <p className="text-2xl font-semibold text-gray-900">{systemStats.totals.players}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <span className="text-purple-600 text-xl">🏆</span>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">Ligas</p>
                        <p className="text-2xl font-semibold text-gray-900">{systemStats.totals.leagues}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-lg shadow">
                    <div className="flex items-center">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <span className="text-orange-600 text-xl">📡</span>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-600">API Calls</p>
                        <p className="text-2xl font-semibold text-gray-900">{systemStats.totals.apiCalls}</p>
                        <p className="text-xs text-blue-600">{systemStats.thisWeek.apiCalls} esta semana</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Active Jobs */}
            {jobs.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold mb-4">Trabajos en Progreso</h2>
                <div className="bg-white rounded-lg shadow">
                  {jobs.map((job, index) => (
                    <div key={index} className="p-4 border-b last:border-b-0">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{job.type}</p>
                          <p className="text-sm text-gray-600">
                            Iniciado: {new Date(job.startedAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                        <span className="text-sm font-medium text-blue-600">{job.status}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Theme Tab */}
        {activeTab === 'theme' && themeSettings && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-semibold mb-4">Personalización de Tema</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Colors */}
                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-medium mb-4">Colores</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Color Primario
                      </label>
                      <div className="flex items-center space-x-3">
                        <input
                          type="color"
                          value={themeSettings.primary_color || '#3B82F6'}
                          onChange={(e) => updateThemeColor('primary_color', e.target.value)}
                          disabled={updating}
                          className="h-10 w-20 rounded border border-gray-300"
                        />
                        <input
                          type="text"
                          value={themeSettings.primary_color || '#3B82F6'}
                          onChange={(e) => updateThemeColor('primary_color', e.target.value)}
                          disabled={updating}
                          className="flex-1 border border-gray-300 rounded px-3 py-2"
                          placeholder="#3B82F6"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Color Secundario
                      </label>
                      <div className="flex items-center space-x-3">
                        <input
                          type="color"
                          value={themeSettings.secondary_color || '#10B981'}
                          onChange={(e) => updateThemeColor('secondary_color', e.target.value)}
                          disabled={updating}
                          className="h-10 w-20 rounded border border-gray-300"
                        />
                        <input
                          type="text"
                          value={themeSettings.secondary_color || '#10B981'}
                          onChange={(e) => updateThemeColor('secondary_color', e.target.value)}
                          disabled={updating}
                          className="flex-1 border border-gray-300 rounded px-3 py-2"
                          placeholder="#10B981"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Logo */}
                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-medium mb-4">Logo de la Aplicación</h3>
                  
                  <div className="space-y-4">
                    {themeSettings.app_logo && (
                      <div className="flex justify-center">
                        <img
                          src={themeSettings.app_logo}
                          alt="Logo actual"
                          className="max-h-20 max-w-full object-contain"
                        />
                      </div>
                    )}
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        URL del Logo
                      </label>
                      <div className="flex space-x-2">
                        <input
                          type="url"
                          placeholder="https://ejemplo.com/logo.png"
                          className="flex-1 border border-gray-300 rounded px-3 py-2"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter' && e.target.value.trim()) {
                              updateAppLogo(e.target.value.trim());
                              e.target.value = '';
                            }
                          }}
                          disabled={updating}
                        />
                        <button
                          onClick={(e) => {
                            const input = e.target.previousElementSibling;
                            if (input.value.trim()) {
                              updateAppLogo(input.value.trim());
                              input.value = '';
                            }
                          }}
                          disabled={updating}
                          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors disabled:opacity-50"
                        >
                          Actualizar
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tools Tab */}
        {activeTab === 'tools' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-semibold mb-4">Herramientas Administrativas</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-lg shadow">
                  <div className="flex items-center mb-4">
                    <span className="text-2xl mr-3">🏆</span>
                    <h3 className="text-lg font-medium">Recalcular Puntos</h3>
                  </div>
                  <p className="text-gray-600 mb-4 text-sm">
                    Recalcula los puntos totales de todos los equipos fantasy basado en las estadísticas actuales.
                  </p>
                  <button
                    onClick={() => executeAdminTool('recalculate-points')}
                    disabled={updating}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {updating ? 'Procesando...' : 'Ejecutar'}
                  </button>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                  <div className="flex items-center mb-4">
                    <span className="text-2xl mr-3">📊</span>
                    <h3 className="text-lg font-medium">Recalcular Ligas</h3>
                  </div>
                  <p className="text-gray-600 mb-4 text-sm">
                    Actualiza las estadísticas de todas las ligas fantasy.
                  </p>
                  <button
                    onClick={() => executeAdminTool('recalculate-leagues')}
                    disabled={updating}
                    className="w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    {updating ? 'Procesando...' : 'Ejecutar'}
                  </button>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                  <div className="flex items-center mb-4">
                    <span className="text-2xl mr-3">💰</span>
                    <h3 className="text-lg font-medium">Recalcular Precios</h3>
                  </div>
                  <p className="text-gray-600 mb-4 text-sm">
                    Ajusta los precios de los jugadores basado en su rendimiento y popularidad.
                  </p>
                  <button
                    onClick={() => executeAdminTool('recalculate-prices')}
                    disabled={updating}
                    className="w-full bg-purple-600 text-white py-2 px-4 rounded hover:bg-purple-700 transition-colors disabled:opacity-50"
                  >
                    {updating ? 'Procesando...' : 'Ejecutar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Teams Tab */}
        {activeTab === 'teams' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-semibold mb-4">Gestión de Logos de Equipos</h2>
              
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-medium">Equipos</h3>
                  <p className="text-sm text-gray-600">
                    Gestiona los logos personalizados de los equipos. Los logos personalizados tendrán prioridad sobre los de la API.
                  </p>
                </div>
                
                <div className="divide-y divide-gray-200">
                  {teams.map((team) => (
                    <div key={team.id} className="px-6 py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            <img
                              src={team.customLogo || team.apiLogo || '/default-team-logo.png'}
                              alt={team.name}
                              className="h-10 w-10 rounded-full object-cover"
                              onError={(e) => {
                                e.target.src = '/default-team-logo.png';
                              }}
                            />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{team.name}</p>
                            <p className="text-sm text-gray-500">
                              {team.hasCustomLogo ? '🎨 Logo personalizado' : '🌐 Logo de API'}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <input
                            type="url"
                            placeholder="URL del logo personalizado"
                            className="border border-gray-300 rounded px-3 py-1 text-sm w-64"
                            onKeyPress={(e) => {
                              if (e.key === 'Enter' && e.target.value.trim()) {
                                uploadTeamLogo(team.id, e.target.value.trim());
                                e.target.value = '';
                              }
                            }}
                            disabled={updating}
                          />
                          <button
                            onClick={(e) => {
                              const input = e.target.previousElementSibling;
                              if (input.value.trim()) {
                                uploadTeamLogo(team.id, input.value.trim());
                                input.value = '';
                              }
                            }}
                            disabled={updating}
                            className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors disabled:opacity-50"
                          >
                            Subir
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;