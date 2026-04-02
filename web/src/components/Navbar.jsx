import React, { useState, useEffect, Fragment } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Menu, Transition } from '@headlessui/react';
import { Bars3Icon, XMarkIcon, BellIcon } from '@heroicons/react/24/outline';
import { notificationsService } from '../services/api';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Cargar notificaciones no leídas
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      loadUnreadCount();
      
      // Actualizar cada 30 segundos
      const interval = setInterval(loadUnreadCount, 30000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, user]);

  const loadUnreadCount = async () => {
    try {
      const summary = await notificationsService.getSummary(user.id);
      setUnreadCount(summary?.unreadCount || 0);
    } catch (error) {
      console.error('Error loading notification count:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <nav className="bg-gray-50 shadow-lg border-b border-gray-200 sticky top-0 z-50">
      <div className="container-lg">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3">
            <div className="text-2xl">⚽</div>
            <div className="text-xl font-bold text-gray-900">
              FanFútbol
            </div>
          </Link>

          {/* Desktop Navigation */}
          {!isMobile && isAuthenticated ? (
            <div className="flex items-center space-x-6">
              <Link
                to="/my-team"
                className={`nav-link ${
                  isActive('/my-team') ? 'nav-link-active' : ''
                }`}
              >
                Mi Equipo
              </Link>

              <Link
                to="/transfers"
                className={`nav-link ${
                  isActive('/transfers') ? 'nav-link-active' : ''
                }`}
              >
                Transferencias
              </Link>

              <Link
                to="/live"
                className={`nav-link ${
                  isActive('/live') ? 'nav-link-active' : ''
                }`}
              >
                🔴 En Vivo
              </Link>

              <Link
                to="/points"
                className={`nav-link ${isActive('/points') ? 'nav-link-active' : ''}`}
              >
                Puntos
              </Link>

              <Link
                to="/leagues"
                className={`nav-link ${
                  isActive('/leagues') ? 'nav-link-active' : ''
                }`}
              >
                Ligas
              </Link>

              {user?.isAdmin && (
                <Link
                  to="/admin"
                  className={`nav-link text-orange-600 ${
                    isActive('/admin') ? 'nav-link-active text-orange-700' : 'hover:text-orange-700'
                  }`}
                >
                  🛠️ Admin
                </Link>
              )}

              <div className="flex items-center space-x-3">
                {/* Notificaciones */}
                <Link
                  to="/notifications"
                  className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <BellIcon className="h-6 w-6" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-600 rounded-full">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                <div className="text-sm text-gray-600">
                  Hola, {user?.firstName || user?.email}
                  {user?.isAdmin && <span className="ml-1 text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">Admin</span>}
                </div>
                <button
                  onClick={handleLogout}
                  className="btn btn-outline text-sm"
                >
                  Salir
                </button>
              </div>
            </div>
          ) : !isMobile && !isAuthenticated ? (
            <div className="flex items-center space-x-4">
              <Link
                to="/login"
                className="text-gray-600 hover:text-gray-900 transition-colors"
              >
                Iniciar Sesión
              </Link>
              <Link
                to="/register"
                className="btn btn-primary"
              >
                Registrarse
              </Link>
            </div>
          ) : null}

          {/* Mobile Menu */}
          {isMobile && (
            <Menu as="div" className="relative">
              <Menu.Button className="p-2 text-gray-600 hover:text-gray-900">
                <Bars3Icon className="h-6 w-6" />
              </Menu.Button>

              <Transition
                as={Fragment}
                enter="transition ease-out duration-100"
                enterFrom="transform opacity-0 scale-95"
                enterTo="transform opacity-100 scale-100"
                leave="transition ease-in duration-75"
                leaveFrom="transform opacity-100 scale-100"
                leaveTo="transform opacity-0 scale-95"
              >
                <Menu.Items className="absolute right-0 mt-2 w-56 origin-top-right bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                  <div className="py-1">
                    {isAuthenticated ? (
                      <>
                        <div className="px-4 py-2 text-sm text-gray-700 border-b">
                          Hola, {user?.firstName || user?.email}
                          {user?.isAdmin && <span className="ml-1 text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">Admin</span>}
                        </div>
                        
                        <Menu.Item>
                          {({ active }) => (
                            <Link
                              to="/my-team"
                              className={`${active ? 'bg-gray-100' : ''} block px-4 py-2 text-sm text-gray-700`}
                            >
                              Mi Equipo
                            </Link>
                          )}
                        </Menu.Item>

                        <Menu.Item>
                          {({ active }) => (
                            <Link
                              to="/transfers"
                              className={`${active ? 'bg-gray-100' : ''} block px-4 py-2 text-sm text-gray-700`}
                            >
                              Transferencias
                            </Link>
                          )}
                        </Menu.Item>

                        <Menu.Item>
                          {({ active }) => (
                            <Link
                              to="/live"
                              className={`${active ? 'bg-gray-100' : ''} block px-4 py-2 text-sm text-gray-700`}
                            >
                              🔴 En Vivo
                            </Link>
                          )}
                        </Menu.Item>

                        <Menu.Item>
                          {({ active }) => (
                            <Link
                              to="/points"
                              className={`${active ? 'bg-gray-100' : ''} block px-4 py-2 text-sm text-gray-700`}
                            >
                              Puntos
                            </Link>
                          )}
                        </Menu.Item>

                        <Menu.Item>
                          {({ active }) => (
                            <Link
                              to="/leagues"
                              className={`${active ? 'bg-gray-100' : ''} block px-4 py-2 text-sm text-gray-700`}
                            >
                              Ligas
                            </Link>
                          )}
                        </Menu.Item>

                        <Menu.Item>
                          {({ active }) => (
                            <Link
                              to="/notifications"
                              className={`${active ? 'bg-gray-100' : ''} flex items-center justify-between px-4 py-2 text-sm text-gray-700`}
                            >
                              <span>Notificaciones</span>
                              {unreadCount > 0 && (
                                <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-600 rounded-full">
                                  {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                              )}
                            </Link>
                          )}
                        </Menu.Item>

                        {user?.isAdmin && (
                          <Menu.Item>
                            {({ active }) => (
                              <Link
                                to="/admin"
                                className={`${active ? 'bg-gray-100' : ''} block px-4 py-2 text-sm text-orange-600`}
                              >
                                🛠️ Admin
                              </Link>
                            )}
                          </Menu.Item>
                        )}

                        <div className="border-t border-gray-200 my-1"></div>

                        <Menu.Item>
                          {({ active }) => (
                            <button
                              onClick={handleLogout}
                              className={`${active ? 'bg-gray-100' : ''} block w-full text-left px-4 py-2 text-sm text-gray-700`}
                            >
                              Salir
                            </button>
                          )}
                        </Menu.Item>
                      </>
                    ) : (
                      <>
                        <Menu.Item>
                          {({ active }) => (
                            <Link
                              to="/login"
                              className={`${active ? 'bg-gray-100' : ''} block px-4 py-2 text-sm text-gray-700`}
                            >
                              Iniciar Sesión
                            </Link>
                          )}
                        </Menu.Item>
                        <Menu.Item>
                          {({ active }) => (
                            <Link
                              to="/register"
                              className={`${active ? 'bg-gray-100' : ''} block px-4 py-2 text-sm text-gray-700`}
                            >
                              Registrarse
                            </Link>
                          )}
                        </Menu.Item>
                      </>
                    )}
                  </div>
                </Menu.Items>
              </Transition>
            </Menu>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;