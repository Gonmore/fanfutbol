import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Navbar';

// Páginas públicas
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Fixtures from './pages/Fixtures';

// Páginas protegidas
import Dashboard from './pages/Dashboard';
import Onboarding from './pages/Onboarding';
import Teams from './pages/Teams';
import MyTeam from './pages/MyTeam';
import Leagues from './pages/Leagues';
import LeagueDetail from './pages/LeagueDetail';
import LeagueJoin from './pages/LeagueJoin';
import MyLeagues from './pages/MyLeagues';
import AdminDashboard from './pages/admin/Dashboard';
import Transfers from './pages/Transfers';
import LiveNew from './pages/LiveNew';
import Notifications from './pages/Notifications';
import PointsNew from './pages/PointsNew';

// HOCs de protección
import ProtectedRoute from './components/ProtectedRoute';
import RequireTeam from './components/RequireTeam';

// Crear QueryClient para React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  const location = useLocation();
  
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          
          <Routes>
            {/* Rutas públicas */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/fixtures" element={<Fixtures />} />
            
            {/* Rutas protegidas - Solo requieren autenticación */}
            <Route 
              path="/onboarding" 
              element={
                <ProtectedRoute>
                  <Onboarding />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/teams" 
              element={
                <ProtectedRoute>
                  <Teams />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/my-team" 
              element={
                <ProtectedRoute>
                  <RequireTeam>
                    <MyTeam />
                  </RequireTeam>
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/my-team/:teamId" 
              element={
                <ProtectedRoute>
                  <MyTeam />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/leagues" 
              element={
                <ProtectedRoute>
                  <Leagues />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/leagues/join/:leagueId" 
              element={
                <ProtectedRoute>
                  <LeagueJoin />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/leagues/:leagueId" 
              element={
                <ProtectedRoute>
                  <LeagueDetail />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/my-leagues" 
              element={
                <ProtectedRoute>
                  <MyLeagues />
                </ProtectedRoute>
              } 
            />

            {/* Rutas protegidas - Requieren autenticación Y equipo creado */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <RequireTeam>
                    <Dashboard />
                  </RequireTeam>
                </ProtectedRoute>
              } 
            />

            {/* Nuevas rutas - Funcionalidades principales */}
            <Route 
              path="/points" 
              element={
                <ProtectedRoute>
                  <RequireTeam>
                    <PointsNew />
                  </RequireTeam>
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/transfers" 
              element={
                <ProtectedRoute>
                  <RequireTeam>
                    <Transfers />
                  </RequireTeam>
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/live" 
              element={
                <ProtectedRoute>
                  <RequireTeam>
                    <LiveNew />
                  </RequireTeam>
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/notifications" 
              element={
                <ProtectedRoute>
                  <Notifications />
                </ProtectedRoute>
              } 
            />

            {/* Rutas de administración */}
            <Route 
              path="/admin" 
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              } 
            />
            
            {/* Redirección por defecto */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;