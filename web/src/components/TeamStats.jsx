import React from 'react';

const TeamStats = ({ team }) => {
  const calculateStats = () => {
    if (!team.selections) return null;

    const stats = {
      totalPlayers: team.selections.length,
      startingXI: team.starting?.length || 0,
      substitutes: team.substitutes?.length || 0,
      totalValue: team.totalValue || 0,
      remainingBudget: 110 - (team.totalValue || 0),
      totalPoints: team.totalPoints || 0,
      averageAge: 0,
      averagePrice: 0,
      byPosition: {
        GOALKEEPER: 0,
        DEFENDER: 0,
        MIDFIELDER: 0,
        FORWARD: 0
      },
      byTeam: {}
    };

    let totalAge = 0;
    let playersWithAge = 0;

    team.selections.forEach(selection => {
      const player = selection.player;
      
      // Contar por posición
      stats.byPosition[player.position]++;
      
      // Contar por equipo
      const teamName = player.team?.name || 'Sin equipo';
      stats.byTeam[teamName] = (stats.byTeam[teamName] || 0) + 1;
      
      // Edad promedio
      if (player.age) {
        totalAge += player.age;
        playersWithAge++;
      }
    });

    if (playersWithAge > 0) {
      stats.averageAge = (totalAge / playersWithAge).toFixed(1);
    }

    if (stats.totalPlayers > 0) {
      stats.averagePrice = (stats.totalValue / stats.totalPlayers).toFixed(1);
    }

    return stats;
  };

  const stats = calculateStats();

  if (!stats) {
    return (
      <div className="card p-6 text-center">
        <p className="text-gray-500">No hay datos para mostrar</p>
      </div>
    );
  }

  const positionColors = {
    'GOALKEEPER': 'bg-yellow-100 text-yellow-800',
    'DEFENDER': 'bg-blue-100 text-blue-800',
    'MIDFIELDER': 'bg-green-100 text-green-800',
    'FORWARD': 'bg-red-100 text-red-800'
  };

  const positionLabels = {
    'GOALKEEPER': 'Porteros',
    'DEFENDER': 'Defensores',
    'MIDFIELDER': 'Mediocampistas',
    'FORWARD': 'Delanteros'
  };

  return (
    <div className="space-y-6">
      {/* Estadísticas generales */}
      <div className="card p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-6">
          Estadísticas Generales
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 mb-2">
              {stats.totalPlayers}
            </div>
            <div className="text-sm text-gray-600">Jugadores totales</div>
            <div className="text-xs text-gray-500">de 15</div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">
              {stats.startingXI}
            </div>
            <div className="text-sm text-gray-600">XI Inicial</div>
            <div className="text-xs text-gray-500">de 11</div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">
              ${stats.totalValue.toFixed(1)}M
            </div>
            <div className="text-sm text-gray-600">Valor del equipo</div>
            <div className="text-xs text-gray-500">de $110M</div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold text-orange-600 mb-2">
              {stats.totalPoints}
            </div>
            <div className="text-sm text-gray-600">Puntos totales</div>
            <div className="text-xs text-gray-500">temporada</div>
          </div>
        </div>
      </div>

      {/* Distribución por posiciones */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Distribución por Posiciones
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(stats.byPosition).map(([position, count]) => {
            const maxCount = position === 'GOALKEEPER' ? 2 : position === 'FORWARD' ? 3 : 5;
            const percentage = (count / maxCount) * 100;

            return (
              <div key={position} className="text-center">
                <div className={`inline-block px-3 py-1 rounded-full text-sm font-medium mb-2 ${positionColors[position]}`}>
                  {positionLabels[position]}
                </div>
                
                <div className="text-2xl font-bold text-gray-900 mb-1">
                  {count}/{maxCount}
                </div>
                
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      percentage >= 100 ? 'bg-green-500' : 
                      percentage >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Información financiera */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Información Financiera
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600 mb-1">
              ${stats.remainingBudget.toFixed(1)}M
            </div>
            <div className="text-sm text-green-700">Presupuesto restante</div>
          </div>

          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600 mb-1">
              ${stats.averagePrice}M
            </div>
            <div className="text-sm text-blue-700">Precio promedio</div>
          </div>

          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <div className="text-2xl font-bold text-purple-600 mb-1">
              {stats.averageAge} años
            </div>
            <div className="text-sm text-purple-700">Edad promedio</div>
          </div>
        </div>

        {/* Barra de presupuesto */}
        <div className="mt-6">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Presupuesto utilizado</span>
            <span>${stats.totalValue.toFixed(1)}M / $110M</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className={`h-3 rounded-full ${
                stats.totalValue >= 110 ? 'bg-red-500' :
                stats.totalValue >= 100 ? 'bg-yellow-500' : 'bg-green-500'
              }`}
              style={{ width: `${Math.min((stats.totalValue / 110) * 100, 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Distribución por equipos reales */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Distribución por Equipos
        </h3>

        {Object.keys(stats.byTeam).length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            No hay jugadores en el equipo
          </p>
        ) : (
          <div className="space-y-3">
            {Object.entries(stats.byTeam)
              .sort(([,a], [,b]) => b - a)
              .map(([teamName, count]) => (
                <div key={teamName} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-900">
                    {teamName}
                  </span>
                  <div className="flex items-center">
                    <div className="w-24 bg-gray-200 rounded-full h-2 mr-3">
                      <div
                        className="h-2 bg-blue-500 rounded-full"
                        style={{ width: `${(count / stats.totalPlayers) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm text-gray-600 w-8 text-right">
                      {count}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Recomendaciones */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Recomendaciones
        </h3>

        <div className="space-y-3">
          {stats.totalPlayers < 15 && (
            <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
              <p className="text-blue-700">
                <strong>Completa tu plantilla:</strong> Te faltan {15 - stats.totalPlayers} jugadores 
                para completar tu equipo de 15 jugadores.
              </p>
            </div>
          )}

          {stats.startingXI < 11 && stats.totalPlayers >= 11 && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
              <p className="text-yellow-700">
                <strong>Configura tu alineación:</strong> Tienes suficientes jugadores pero 
                necesitas configurar tu XI inicial.
              </p>
            </div>
          )}

          {stats.remainingBudget < 4 && stats.totalPlayers < 15 && (
            <div className="bg-red-50 border-l-4 border-red-400 p-4">
              <p className="text-red-700">
                <strong>Presupuesto ajustado:</strong> Te queda poco presupuesto. 
                Considera jugadores más económicos o vende algún jugador caro.
              </p>
            </div>
          )}

          {stats.totalPlayers === 15 && stats.startingXI === 11 && (
            <div className="bg-green-50 border-l-4 border-green-400 p-4">
              <p className="text-green-700">
                <strong>¡Equipo completo!</strong> Tu equipo está listo para competir. 
                Puedes hacer ajustes tácticos según los partidos.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamStats;