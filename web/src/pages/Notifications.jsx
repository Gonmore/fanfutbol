import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { notificationsService } from '../services/api';
import { toast } from 'react-hot-toast';
import { 
  BellIcon,
  CheckCircleIcon,
  TrashIcon,
  FunnelIcon,
  EnvelopeOpenIcon,
  InformationCircleIcon,
  ExclamationCircleIcon,
  TrophyIcon,
  ClockIcon,
  UserGroupIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';

const Notifications = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filter, setFilter] = useState({
    unreadOnly: false,
    type: ''
  });

  // Cargar datos iniciales
  useEffect(() => {
    loadNotifications();
  }, [filter]);

  const loadNotifications = async () => {
    try {
      setLoading(true);

      // Cargar notificaciones
      const notifs = await notificationsService.getNotifications(
        user.id,
        filter.unreadOnly,
        100, // límite
        filter.type || undefined
      );
      setNotifications(notifs || []);

      // Cargar resumen
      const summaryData = await notificationsService.getSummary(user.id);
      setSummary(summaryData);
    } catch (error) {
      console.error('Error loading notifications:', error);
      toast.error('Error al cargar notificaciones');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await notificationsService.markAsRead(notificationId);
      
      // Actualizar estado local
      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, read: true } : n
        )
      );

      // Actualizar resumen
      if (summary) {
        setSummary({
          ...summary,
          unreadCount: Math.max(0, summary.unreadCount - 1)
        });
      }
    } catch (error) {
      console.error('Error marking as read:', error);
      toast.error('Error al marcar como leída');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsService.markAllAsRead(user.id);
      
      // Actualizar estado local
      setNotifications(prev =>
        prev.map(n => ({ ...n, read: true }))
      );

      // Actualizar resumen
      setSummary({
        ...summary,
        unreadCount: 0
      });

      toast.success('Todas las notificaciones marcadas como leídas');
    } catch (error) {
      console.error('Error marking all as read:', error);
      toast.error('Error al marcar todas como leídas');
    }
  };

  const handleDelete = async (notificationId) => {
    try {
      await notificationsService.deleteNotification(notificationId);
      
      // Eliminar de estado local
      setNotifications(prev =>
        prev.filter(n => n.id !== notificationId)
      );

      toast.success('Notificación eliminada');
    } catch (error) {
      console.error('Error deleting notification:', error);
      toast.error('Error al eliminar notificación');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar todas las notificaciones?')) {
      return;
    }

    try {
      await notificationsService.clearAll(user.id);
      
      // Limpiar estado local
      setNotifications([]);
      setSummary({
        ...summary,
        unreadCount: 0,
        totalCount: 0
      });

      toast.success('Todas las notificaciones eliminadas');
    } catch (error) {
      console.error('Error clearing notifications:', error);
      toast.error('Error al eliminar notificaciones');
    }
  };

  const getNotificationIcon = (type) => {
    const iconClasses = "h-6 w-6";
    
    switch (type) {
      case 'TRANSFER_DEADLINE':
        return <ClockIcon className={`${iconClasses} text-orange-500`} />;
      case 'MATCH_STARTED':
        return <InformationCircleIcon className={`${iconClasses} text-blue-500`} />;
      case 'MATCH_FINISHED':
        return <CheckCircleIcon className={`${iconClasses} text-green-500`} />;
      case 'POINTS_UPDATE':
        return <ChartBarIcon className={`${iconClasses} text-purple-500`} />;
      case 'LEAGUE_INVITE':
        return <UserGroupIcon className={`${iconClasses} text-indigo-500`} />;
      case 'ACHIEVEMENT':
        return <TrophyIcon className={`${iconClasses} text-yellow-500`} />;
      case 'SYSTEM':
        return <ExclamationCircleIcon className={`${iconClasses} text-red-500`} />;
      default:
        return <BellIcon className={`${iconClasses} text-gray-500`} />;
    }
  };

  const getNotificationTypeLabel = (type) => {
    const labels = {
      'TRANSFER_DEADLINE': 'Transferencias',
      'MATCH_STARTED': 'Partido Iniciado',
      'MATCH_FINISHED': 'Partido Finalizado',
      'POINTS_UPDATE': 'Actualización de Puntos',
      'LEAGUE_INVITE': 'Invitación a Liga',
      'ACHIEVEMENT': 'Logro',
      'SYSTEM': 'Sistema'
    };
    return labels[type] || type;
  };

  const formatTimeAgo = (date) => {
    const now = new Date();
    const notifDate = new Date(date);
    const diffMs = now - notifDate;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Ahora';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours} h`;
    if (diffDays < 7) return `Hace ${diffDays} días`;
    
    return notifDate.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center space-x-3">
                <BellIcon className="h-8 w-8 text-blue-600" />
                <span>Notificaciones</span>
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                Mantente al día con todas las novedades
              </p>
            </div>

            {/* Bulk Actions */}
            {notifications.length > 0 && (
              <div className="flex items-center space-x-2">
                {summary?.unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                  >
                    <EnvelopeOpenIcon className="h-4 w-4" />
                    <span>Marcar todas leídas</span>
                  </button>
                )}
                
                <button
                  onClick={handleClearAll}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center space-x-2"
                >
                  <TrashIcon className="h-4 w-4" />
                  <span>Limpiar todo</span>
                </button>
              </div>
            )}
          </div>

          {/* Summary Cards */}
          {summary && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-600">Sin Leer</div>
                    <div className="text-2xl font-bold text-blue-600">
                      {summary.unreadCount}
                    </div>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <BellIcon className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-600">Total</div>
                    <div className="text-2xl font-bold text-gray-900">
                      {summary.totalCount}
                    </div>
                  </div>
                  <div className="p-3 bg-gray-100 rounded-full">
                    <InformationCircleIcon className="h-6 w-6 text-gray-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-600">Esta Semana</div>
                    <div className="text-2xl font-bold text-green-600">
                      {summary.recentCount || 0}
                    </div>
                  </div>
                  <div className="p-3 bg-green-100 rounded-full">
                    <CheckCircleIcon className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="mt-6 bg-white rounded-lg shadow p-4">
            <div className="flex items-center space-x-2 mb-4">
              <FunnelIcon className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-semibold text-gray-900">Filtros</h3>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {/* Unread Only Toggle */}
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filter.unreadOnly}
                  onChange={(e) => setFilter({ ...filter, unreadOnly: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">Solo no leídas</span>
              </label>

              {/* Type Filter */}
              <select
                value={filter.type}
                onChange={(e) => setFilter({ ...filter, type: e.target.value })}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Todos los tipos</option>
                <option value="TRANSFER_DEADLINE">Transferencias</option>
                <option value="MATCH_STARTED">Partido Iniciado</option>
                <option value="MATCH_FINISHED">Partido Finalizado</option>
                <option value="POINTS_UPDATE">Actualización de Puntos</option>
                <option value="LEAGUE_INVITE">Invitación a Liga</option>
                <option value="ACHIEVEMENT">Logros</option>
                <option value="SYSTEM">Sistema</option>
              </select>
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="bg-white rounded-lg shadow p-12 text-center">
              <BellIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No tienes notificaciones</p>
              <p className="text-sm text-gray-400 mt-2">
                Las notificaciones aparecerán aquí cuando haya novedades
              </p>
            </div>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                className={`bg-white rounded-lg shadow hover:shadow-md transition-shadow p-4 ${
                  !notification.read ? 'border-l-4 border-blue-600' : ''
                }`}
              >
                <div className="flex items-start space-x-4">
                  {/* Icon */}
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            notification.priority === 'HIGH' 
                              ? 'bg-red-100 text-red-800'
                              : notification.priority === 'MEDIUM'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}>
                            {getNotificationTypeLabel(notification.type)}
                          </span>
                          
                          {!notification.read && (
                            <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                          )}
                        </div>

                        <h3 className={`text-sm font-semibold mb-1 ${
                          !notification.read ? 'text-gray-900' : 'text-gray-700'
                        }`}>
                          {notification.title}
                        </h3>

                        <p className="text-sm text-gray-600 mb-2">
                          {notification.message}
                        </p>

                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <span>{formatTimeAgo(notification.createdAt)}</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center space-x-2 ml-4">
                        {!notification.read && (
                          <button
                            onClick={() => handleMarkAsRead(notification.id)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Marcar como leída"
                          >
                            <CheckCircleIcon className="h-5 w-5" />
                          </button>
                        )}
                        
                        <button
                          onClick={() => handleDelete(notification.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </div>

                    {/* Link/Action (si existe) */}
                    {notification.link && (
                      <a
                        href={notification.link}
                        className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-2"
                      >
                        Ver más →
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Notifications;
