import React from 'react';

const TeamSquad = ({ team, onPlayerRemove }) => {
  const { starting = [], substitutes = [], formation } = team;

  const positionColors = {
    'GOALKEEPER': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'DEFENDER': 'bg-blue-100 text-blue-800 border-blue-200',
    'MIDFIELDER': 'bg-green-100 text-green-800 border-green-200',
    'FORWARD': 'bg-red-100 text-red-800 border-red-200'
  };

  const positionLabels = {
    'GOALKEEPER': 'POR',
    'DEFENDER': 'DEF',
    'MIDFIELDER': 'MED',
    'FORWARD': 'DEL'
  };

  const getFormationLayout = (formation) => {
    const layouts = {
      'FORMATION_3_4_3': {
        rows: [
          { positions: ['GOALKEEPER'], count: 1 },
          { positions: ['DEFENDER'], count: 3 },
          { positions: ['MIDFIELDER'], count: 4 },
          { positions: ['FORWARD'], count: 3 }
        ]
      },
      'FORMATION_3_5_2': {
        rows: [
          { positions: ['GOALKEEPER'], count: 1 },
          { positions: ['DEFENDER'], count: 3 },
          { positions: ['MIDFIELDER'], count: 5 },
          { positions: ['FORWARD'], count: 2 }
        ]
      },
      'FORMATION_4_3_3': {
        rows: [
          { positions: ['GOALKEEPER'], count: 1 },
          { positions: ['DEFENDER'], count: 4 },
          { positions: ['MIDFIELDER'], count: 3 },
          { positions: ['FORWARD'], count: 3 }
        ]
      },
      'FORMATION_4_4_2': {
        rows: [
          { positions: ['GOALKEEPER'], count: 1 },
          { positions: ['DEFENDER'], count: 4 },
          { positions: ['MIDFIELDER'], count: 4 },
          { positions: ['FORWARD'], count: 2 }
        ]
      },
      'FORMATION_4_5_1': {
        rows: [
          { positions: ['GOALKEEPER'], count: 1 },
          { positions: ['DEFENDER'], count: 4 },
          { positions: ['MIDFIELDER'], count: 5 },
          { positions: ['FORWARD'], count: 1 }
        ]
      },
      'FORMATION_5_3_2': {
        rows: [
          { positions: ['GOALKEEPER'], count: 1 },
          { positions: ['DEFENDER'], count: 5 },
          { positions: ['MIDFIELDER'], count: 3 },
          { positions: ['FORWARD'], count: 2 }
        ]
      },
      'FORMATION_5_4_1': {
        rows: [
          { positions: ['GOALKEEPER'], count: 1 },
          { positions: ['DEFENDER'], count: 5 },
          { positions: ['MIDFIELDER'], count: 4 },
          { positions: ['FORWARD'], count: 1 }
        ]
      }
    };

    return layouts[formation] || layouts['FORMATION_4_4_2'];
  };

  const PlayerCard = ({ selection, isSubstitute = false, showPosition = false }) => (
    <div className={`relative ${isSubstitute ? 'p-3' : 'p-2'}`}>
      <div className={`card p-3 text-center ${isSubstitute ? '' : 'bg-white shadow-lg'}`}>
        {/* Indicadores de capitán */}
        {selection.isCaptain && (
          <div className="absolute -top-2 -right-2 bg-yellow-400 text-yellow-900 text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
            C
          </div>
        )}
        {selection.isViceCaptain && (
          <div className="absolute -top-2 -right-2 bg-gray-400 text-gray-900 text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
            V
          </div>
        )}

        {/* Foto del jugador */}
        <div className={`mx-auto mb-2 bg-gray-200 rounded-full overflow-hidden ${isSubstitute ? 'w-10 h-10' : 'w-12 h-12'}`}>
          {selection.player.photo ? (
            <img
              src={selection.player.photo}
              alt={selection.player.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              👤
            </div>
          )}
        </div>

        {/* Información del jugador */}
        <div className={`${isSubstitute ? 'text-xs' : 'text-sm'}`}>
          <div className="font-semibold text-gray-900 truncate">
            {selection.player.name}
          </div>
          
          {showPosition && (
            <div className={`inline-block px-2 py-1 rounded text-xs font-medium mt-1 ${positionColors[selection.player.position]}`}>
              {positionLabels[selection.player.position]}
            </div>
          )}

          <div className="text-gray-600 mt-1">
            <div>${selection.player.price}M</div>
            <div>{selection.player.totalPoints} pts</div>
          </div>
        </div>

        {/* Botón remover */}
        <button
          onClick={() => onPlayerRemove(selection.player.id)}
          className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
        >
          ×
        </button>
      </div>
    </div>
  );

  const layout = getFormationLayout(formation);

  return (
    <div className="space-y-8">
      {/* Campo de juego con alineación */}
      {starting.length > 0 ? (
        <div className="fantasy-field p-8 rounded-lg">
          <h3 className="text-center text-white text-lg font-semibold mb-6">
            Alineación ({formation?.replace('FORMATION_', '').replace(/_/g, '-')})
          </h3>
          
          <div className="space-y-8">
            {layout.rows.map((row, rowIndex) => {
              const rowPlayers = starting.filter(s => 
                row.positions.includes(s.player.position)
              ).slice(0, row.count);

              return (
                <div key={rowIndex} className="flex justify-center">
                  <div className={`grid gap-4 ${row.count === 1 ? 'grid-cols-1' : row.count === 2 ? 'grid-cols-2' : row.count === 3 ? 'grid-cols-3' : row.count === 4 ? 'grid-cols-4' : 'grid-cols-5'}`}>
                    {Array.from({ length: row.count }).map((_, index) => (
                      <div key={index} className="group">
                        {rowPlayers[index] ? (
                          <PlayerCard selection={rowPlayers[index]} />
                        ) : (
                          <div className="p-2">
                            <div className="player-slot-empty">
                              <div className="text-xs font-medium">Vacío</div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="fantasy-field p-8 rounded-lg text-center">
          <div className="text-white">
            <h3 className="text-xl font-semibold mb-4">Sin alineación</h3>
            <p className="text-green-200">
              Necesitas al menos 11 jugadores para configurar tu alineación
            </p>
          </div>
        </div>
      )}

      {/* Suplentes */}
      {substitutes.length > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Suplentes ({substitutes.length})
          </h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {substitutes.map((selection) => (
              <div key={selection.id} className="group">
                <PlayerCard selection={selection} isSubstitute={true} showPosition={true} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resumen del equipo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-gray-900">
            {team.selections?.length || 0}
          </div>
          <div className="text-sm text-gray-600">Jugadores</div>
        </div>
        
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-green-600">
            {starting.length}
          </div>
          <div className="text-sm text-gray-600">Alineados</div>
        </div>
        
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-blue-600">
            ${team.totalValue?.toFixed(1) || '0.0'}M
          </div>
          <div className="text-sm text-gray-600">Valor equipo</div>
        </div>
        
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-purple-600">
            {team.totalPoints || 0}
          </div>
          <div className="text-sm text-gray-600">Puntos totales</div>
        </div>
      </div>

      {/* Estado del equipo */}
      {team.selections?.length < 15 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="text-blue-600 mr-3">ℹ️</div>
            <div>
              <h4 className="text-blue-900 font-medium">
                Completa tu plantilla
              </h4>
              <p className="text-blue-700 text-sm">
                Te faltan {15 - (team.selections?.length || 0)} jugadores para completar tu equipo. 
                Ve a la pestaña "Fichajes" para buscar más jugadores.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamSquad;