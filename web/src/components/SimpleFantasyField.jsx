import React from 'react';

// Componente de campo simplificado con jugadores dinámicos
const SimpleFantasyField = ({ selectedPlayers = [], onPlayerClick }) => {
  // Organizar jugadores por posición
  const playersByPosition = {
    goalkeepers: selectedPlayers.filter(p => p.position === 'Goalkeeper'),
    defenders: selectedPlayers.filter(p => p.position === 'Defender'),
    midfielders: selectedPlayers.filter(p => p.position === 'Midfielder'),
    attackers: selectedPlayers.filter(p => p.position === 'Attacker')
  };

  // Posiciones fijas para cada tipo de jugador
  const positions = {
    goalkeepers: [
      { left: '45%', top: '85%' },
      { left: '55%', top: '85%' }
    ],
    defenders: [
      { left: '15%', top: '65%' },
      { left: '30%', top: '65%' },
      { left: '50%', top: '65%' },
      { left: '70%', top: '65%' },
      { left: '85%', top: '65%' }
    ],
    midfielders: [
      { left: '15%', top: '45%' },
      { left: '30%', top: '45%' },
      { left: '50%', top: '45%' },
      { left: '70%', top: '45%' },
      { left: '85%', top: '45%' }
    ],
    attackers: [
      { left: '25%', top: '20%' },
      { left: '50%', top: '20%' },
      { left: '75%', top: '20%' }
    ]
  };

  const renderPlayer = (player, position, positionType, index) => {
    const colors = {
      goalkeepers: 'bg-yellow-600',
      defenders: 'bg-blue-600', 
      midfielders: 'bg-green-600',
      attackers: 'bg-red-600'
    };

    const labels = {
      goalkeepers: 'POR',
      defenders: 'DEF',
      midfielders: 'MED', 
      attackers: 'DEL'
    };

    const isOccupied = !!player;
    const bgColor = isOccupied ? colors[positionType] : 'bg-gray-800';
    const borderColor = isOccupied ? 'border-white' : 'border-gray-600';
    
    return (
      <div 
        key={`${positionType}-${index}`}
        className={`absolute w-8 h-10 ${bgColor} border-2 ${borderColor} rounded-sm cursor-pointer transition-all duration-200 hover:scale-110`}
        style={{ 
          left: position.left, 
          top: position.top, 
          transform: 'translate(-50%, -50%)',
          opacity: isOccupied ? 1 : 0.6
        }}
        onClick={() => {
          if (isOccupied && onPlayerClick) {
            onPlayerClick(player.id);
          }
        }}
        title={isOccupied ? `${player.name} - $${player.price}M (Clic para quitar)` : `Posición libre - ${labels[positionType]}`}
      >
        <div className="text-white text-xs text-center leading-3 pt-1">
          {isOccupied ? (
            <>
              <div className="font-bold text-[8px]">{labels[positionType]}</div>
              <div className="text-[7px] truncate px-0.5">{player.name.split(' ')[0]}</div>
            </>
          ) : (
            <div className="font-bold text-[8px] mt-1">{labels[positionType]}</div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-80 bg-green-500 rounded-lg border-4 border-white shadow-lg relative overflow-hidden">
      <div className="absolute top-2 left-2 bg-black bg-opacity-70 text-white px-3 py-1 rounded text-sm font-bold z-10">
        CAMPO DE FÚTBOL - 15 JUGADORES (2-5-5-3)
      </div>
      
      {/* Línea central */}
      <div className="absolute w-full h-0.5 bg-white opacity-50" style={{ top: '50%' }}></div>
      
      {/* Círculo central */}
      <div 
        className="absolute w-16 h-16 border-2 border-white opacity-50 rounded-full" 
        style={{ 
          left: '50%', 
          top: '50%', 
          transform: 'translate(-50%, -50%)' 
        }}
      ></div>

      {/* Áreas */}
      <div className="absolute w-20 h-12 border-2 border-white opacity-30" style={{ left: '50%', top: '8%', transform: 'translateX(-50%)' }}></div>
      <div className="absolute w-20 h-12 border-2 border-white opacity-30" style={{ left: '50%', top: '92%', transform: 'translateX(-50%)' }}></div>

      {/* Renderizar porteros */}
      {positions.goalkeepers.map((pos, i) => 
        renderPlayer(playersByPosition.goalkeepers[i], pos, 'goalkeepers', i)
      )}

      {/* Renderizar defensores */}
      {positions.defenders.map((pos, i) => 
        renderPlayer(playersByPosition.defenders[i], pos, 'defenders', i)
      )}

      {/* Renderizar mediocampistas */}
      {positions.midfielders.map((pos, i) => 
        renderPlayer(playersByPosition.midfielders[i], pos, 'midfielders', i)
      )}

      {/* Renderizar delanteros */}
      {positions.attackers.map((pos, i) => 
        renderPlayer(playersByPosition.attackers[i], pos, 'attackers', i)
      )}

      <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white px-3 py-1 rounded text-sm z-10">
        {selectedPlayers.length}/15 jugadores
      </div>
    </div>
  );
};

export default SimpleFantasyField;