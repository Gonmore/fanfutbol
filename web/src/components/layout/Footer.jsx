function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-12">
      <div className="container-xl">
        <div className="py-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Logo y descripción */}
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center space-x-3 mb-4">
                <div className="h-8 w-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
                  <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-gray-900">
                  Fan<span className="text-primary-600">Fut</span>Bol
                </h3>
              </div>
              <p className="text-gray-600 mb-4">
                La plataforma de fantasy fútbol más emocionante.
                Crea tu equipo ideal y compite con otros fanáticos del fútbol.
              </p>
              <p className="text-sm text-gray-500">
                {import.meta.env.VITE_LEAGUE_NAME} {import.meta.env.VITE_CURRENT_SEASON}
              </p>
            </div>

            {/* Enlaces rápidos */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Enlaces Rápidos</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="/players" className="text-gray-600 hover:text-primary-600">Jugadores</a></li>
                <li><a href="/fixtures" className="text-gray-600 hover:text-primary-600">Fixtures</a></li>
                <li><a href="/leaderboard" className="text-gray-600 hover:text-primary-600">Clasificación</a></li>
                <li><a href="/leagues" className="text-gray-600 hover:text-primary-600">Ligas</a></li>
              </ul>
            </div>

            {/* Información */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Soporte</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="text-gray-600 hover:text-primary-600">Ayuda</a></li>
                <li><a href="#" className="text-gray-600 hover:text-primary-600">Reglas del Juego</a></li>
                <li><a href="#" className="text-gray-600 hover:text-primary-600">Contacto</a></li>
                <li><a href="#" className="text-gray-600 hover:text-primary-600">Términos y Condiciones</a></li>
              </ul>
            </div>
          </div>

          {/* Copyright */}
          <div className="border-t border-gray-200 mt-8 pt-6">
            <div className="flex flex-col md:flex-row justify-between items-center">
              <p className="text-sm text-gray-500">
                &copy; 2024 FanFutBol. Todos los derechos reservados.
              </p>
              <div className="flex items-center space-x-4 mt-4 md:mt-0">
                <p className="text-xs text-gray-400">
                  Powered by API-FOOTBALL
                </p>
                <div className="flex items-center space-x-2">
                  <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                  <span className="text-xs text-gray-500">Sistema activo</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer