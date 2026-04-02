import { Outlet } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore } from '@store/authStore'

import Header from './Header'
import Footer from './Footer'
import Sidebar from './Sidebar'

function Layout() {
  const { initialize, isAuthenticated } = useAuthStore()

  useEffect(() => {
    // Inicializar store de auth al cargar la aplicación
    initialize()
  }, [initialize])

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="flex">
        {isAuthenticated && (
          <div className="hidden lg:block">
            <Sidebar />
          </div>
        )}
        
        <main className="flex-1">
          <div className="container-xl py-6">
            <Outlet />
          </div>
        </main>
      </div>
      
      <Footer />
    </div>
  )
}

export default Layout