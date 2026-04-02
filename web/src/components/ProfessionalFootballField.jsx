import React, { useState, useEffect } from 'react';
import { sponsorService } from '../services/sponsorService';

// Componente de campo profesional vertical para móviles
const ProfessionalFootballField = ({ selectedPlayers = [], onPlayerClick, onPositionClick, teamName = 'Mi Equipo', currentRound = null, isMobile = false, showPointsMode = false, roundPoints = 0 }) => {
  const [sponsors, setSponsors] = useState([]);
  const [sponsorModalOpen, setSponsorModalOpen] = useState(false);
  const [selectedSponsor, setSelectedSponsor] = useState(null);

  // Cargar patrocinadores al montar el componente
  useEffect(() => {
    const loadSponsors = async () => {
      try {
        const sponsorsData = await sponsorService.getSponsors();
        setSponsors(sponsorsData);
      } catch (error) {
        console.error('Error loading sponsors:', error);
      }
    };
    
    loadSponsors();
  }, []);

  // Organizar jugadores por posición - SOLO TITULARES (formación flexible)
  const playersByPosition = {
    goalkeepers: selectedPlayers.filter(p => (p.position === 'GOALKEEPER' || p.position === 'Goalkeeper') && p.isStarting).slice(0, 2),
    defenders: selectedPlayers.filter(p => (p.position === 'DEFENDER' || p.position === 'Defender') && p.isStarting).slice(0, 5),
    midfielders: selectedPlayers.filter(p => (p.position === 'MIDFIELDER' || p.position === 'Midfielder') && p.isStarting).slice(0, 5),
    attackers: selectedPlayers.filter(p => (p.position === 'FORWARD' || p.position === 'Attacker' || p.position === 'Forward') && p.isStarting).slice(0, 3)
  };

  // Función para calcular posiciones dinámicas en el grid
  const getGridColumns = (count, maxCols = 5) => {
    if (count === 1) return [3]; // Centro
    if (count === 2) return [2, 4]; // Izquierda y derecha
    if (count === 3) return [2, 3, 4]; // Tres centrados
    if (count === 4) return [1, 2, 4, 5]; // Extremos y adyacentes
    if (count === 5) return [1, 2, 3, 4, 5]; // Todos
    return [];
  };

  const renderPlayer = (player, position, positionType, index) => {
    const isOccupied = !!player;
    
    // Mapear posición para el modal
    const positionMap = {
      'goalkeepers': 'Goalkeeper',
      'defenders': 'Defender',
      'midfielders': 'Midfielder',
      'attackers': 'Attacker'
    };
    
    return (
      <div 
        key={`${positionType}-${index}`}
        className="w-full h-full relative cursor-pointer group flex items-center justify-center"
        onClick={() => {
          if (isOccupied && onPlayerClick) {
            onPlayerClick(player.playerId || player.id);
          } else if (!isOccupied && onPositionClick) {
            onPositionClick(positionMap[positionType]);
          }
        }}
        title={isOccupied ? `${player.name} - ${player.totalPoints} pts (Clic para opciones)` : `Clic para agregar ${positionMap[positionType]}`}
      >
        {isOccupied ? (
          // Jugador seleccionado - Logo del equipo con información
          <div className="relative w-full h-full flex flex-col items-center">
            {/* Indicadores de capitán/vice en esquina superior */}
            {(player.isCaptain || player.isViceCaptain) && (
              <div className="absolute top-0.5 right-0.5 z-10">
                {player.isCaptain && (
                  <div className="bg-yellow-500 text-black text-xs font-bold px-1 py-0.5 rounded shadow-lg">
                    ⭐ C
                  </div>
                )}
                {player.isViceCaptain && !player.isCaptain && (
                  <div className="bg-blue-500 text-white text-xs font-bold px-1 py-0.5 rounded shadow-lg">
                    🅥 V
                  </div>
                )}
              </div>
            )}
            
            {/* Espacio superior - 5% */}
            <div style={{ height: '5%' }}></div>
            
              {/* Logo del equipo - tamaño fijo según dispositivo */}
              {(() => {
                // Ajuste de tamaños: móvil 40px, escritorio 45px (reducidos)
                const logoSize = isMobile ? 40 : 45; // px: móvil 40, desktop 45
                return (
                  <div className="w-full flex items-center justify-center" style={{ height: `${logoSize}px` }}>
                    {player.team?.logo ? (
                      <img
                        src={player.team.logo}
                        alt={player.team.name}
                        className="object-contain drop-shadow-xl"
                        style={{ width: logoSize, height: logoSize }}
                      />
                    ) : (
                      // Fallback: Silueta con color del equipo si no hay logo
                      <img
                        src="/silueta.png"
                        alt="silueta"
                        className="object-contain drop-shadow-lg"
                        style={{
                          width: logoSize,
                          height: logoSize,
                          filter: `hue-rotate(${getHueRotation(player.team?.primaryColor || '#1f2937')}deg) saturate(1.5) brightness(1.1)`
                        }}
                      />
                    )}
                  </div>
                );
              })()}

            {/* Espacio entre logo y datos - 2% */}
            <div style={{ height: '2%' }}></div>

            {/* Información del jugador - 20% */}
            <div className="w-full flex items-center justify-center" style={{ height: '20%' }}>
              <div className="bg-white border border-gray-300 rounded px-1.5 py-0.5 shadow-md max-w-full">
                  <div className="text-center whitespace-nowrap">
                    <div className="font-bold text-[10px] text-gray-900 leading-tight truncate">
                      {player.name.split(' ').slice(-1)[0].substring(0, 10)}
                    </div>
                    <div className="text-blue-600 font-bold text-[9px] leading-tight">
                      {player.finalPoints !== undefined && player.finalPoints > 0 ? `${player.finalPoints} pts` : 
                       player.livePoints !== undefined && player.livePoints > 0 ? `${player.livePoints} pts` :
                       player.points !== undefined && player.points > 0 ? `${player.points} pts` :
                       player.totalPoints && player.totalPoints > 0 ? `${player.totalPoints} pts` :
                       '0 pts'}
                    </div>
                  </div>
              </div>
            </div>

            {/* Espacio entre datos y fixture - 2% */}
            <div style={{ height: '2%' }}></div>

            {/* Fixture info - 15% */}
            {player.nextFixture && (
              <div className="w-full flex items-center justify-center" style={{ height: '15%' }}>
                <div className="bg-blue-600 text-white rounded px-1 py-0.5 shadow-sm flex items-center gap-1 max-w-full">
                  {player.nextFixture.opponent?.logo && (
                    <img
                      src={player.nextFixture.opponent.logo}
                      alt={player.nextFixture.opponent.name}
                      className="w-3 h-3 object-contain"
                    />
                  )}
                  <span className="text-[8px] font-bold truncate">
                    {player.nextFixture.opponent?.code || player.nextFixture.opponent?.name?.substring(0, 3)}
                  </span>
                  <span className="text-[8px] font-bold">
                    ({player.nextFixture.isHome ? 'L' : 'V'})
                  </span>
                </div>
              </div>
            )}

            {/* Espacio inferior restante */}
            <div className="flex-1"></div>
          </div>
        ) : (
          // Posición vacía - Silueta gris con indicador de acción
          <div className="relative w-full h-full flex items-center justify-center group-hover:scale-110 transition-transform">
            <img
              src="/silueta.png"
              alt="posición libre"
              className="w-full h-full object-contain opacity-60 grayscale group-hover:opacity-80"
              style={{
                maxWidth: '90%',
                maxHeight: '90%'
              }}
            />
            
            {/* Etiqueta de posición con indicador + */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <span className="text-white text-2xl font-bold drop-shadow-lg">+</span>
                <span className="block text-white text-xs font-bold drop-shadow-lg mt-1">
                  {positionType === 'goalkeepers' ? 'POR' : 
                   positionType === 'defenders' ? 'DEF' :
                   positionType === 'midfielders' ? 'MED' : 'DEL'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Función para convertir color hex a rotación de hue
  const getHueRotation = (color) => {
    if (!color) return 0;
    
    // Valores aproximados para algunos colores comunes
    const colorMap = {
      '#ff0000': 0,    // Rojo
      '#ff4444': 0,    // Rojo claro
      '#00ff00': 120,  // Verde
      '#44ff44': 120,  // Verde claro
      '#0000ff': 240,  // Azul
      '#4444ff': 240,  // Azul claro
      '#ffff00': 60,   // Amarillo
      '#ff00ff': 300,  // Magenta
      '#00ffff': 180,  // Cian
      '#ffffff': 0,    // Blanco
      '#000000': 0,    // Negro
    };
    
    return colorMap[color.toLowerCase()] || 0;
  };

  const defaultSponsors = [
    { name: 'Disponible', logo: '', url: '#', position: 1 },
    { name: 'Disponible', logo: '', url: '#', position: 2 },
    { name: 'Disponible', logo: '', url: '#', position: 3 },
    { name: 'Disponible', logo: '', url: '#', position: 4 }
  ];

  const displaySponsors = sponsors.length > 0 ? sponsors : defaultSponsors;
  
  // Ordenar patrocinadores por posición y asegurar que haya 4
  const sortedSponsors = [...displaySponsors]
    .sort((a, b) => a.position - b.position)
    .slice(0, 4);
  
  // Rellenar posiciones faltantes
  while (sortedSponsors.length < 4) {
    sortedSponsors.push({
      name: 'Disponible',
      logo: '',
      url: '#',
      position: sortedSponsors.length + 1
    });
  }

  return (
    <div className="w-full max-w-md mx-auto relative">
      {/* Mensaje flotante para móviles */}
      {isMobile && selectedPlayers.length === 0 && (
        <div className="absolute left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-6 py-4 rounded-lg shadow-xl z-50 text-center animate-pulse" style={{ top: '52%', translate: '-50%, -50%' }}>
          <p className="font-bold text-lg">👆 Selecciona tus jugadores</p>
          <p className="text-sm mt-1">Toca en cada posición del campo</p>
        </div>
      )}

      {/* Patrocinadores superiores */}
      <div className="flex justify-between mb-2 px-2">
        {sortedSponsors.slice(0, 2).map((sponsor, index) => (
          <div
            key={`sponsor-top-${index}`}
            className="bg-white bg-opacity-95 backdrop-blur-sm px-3 py-2 rounded-lg shadow-md cursor-pointer hover:bg-opacity-100 hover:shadow-lg transition-all duration-300 border border-gray-200"
            onClick={() => {
              if (sponsor.url && sponsor.url !== '#') {
                window.open(sponsor.url, '_blank');
              } else {
                setSelectedSponsor(sponsor);
                setSponsorModalOpen(true);
              }
            }}
          >
            {sponsor.logo && sponsor.logo !== '' ? (
              <img
                src={sponsor.logo}
                alt={sponsor.name}
                className="h-6 w-auto max-w-16 object-contain"
              />
            ) : (
              <div className="flex items-center justify-center h-6 min-w-12">
                <span className="text-xs font-medium text-gray-500 italic">
                  {sponsor.name}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Campo de fútbol con grid */}
      <div
        className="w-full relative rounded-lg shadow-2xl"
        style={{
          aspectRatio: '3/4',
          backgroundImage: 'url(/cancha.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          minHeight: '500px',
          display: 'grid',
          gridTemplateRows: 'repeat(6, 1fr)', // 6 filas iguales
          gridTemplateColumns: 'repeat(5, 1fr)', // 5 columnas para distribución horizontal
          overflow: 'visible'
        }}
      >
        {/* Overlay para mejorar contraste */}
        <div className="absolute inset-0 bg-black bg-opacity-10"></div>

        {/* Portero - Fila 1 (desde abajo = gridRow 6) - CENTRADO */}
        <div className="relative" style={{ gridRow: 6, gridColumn: 3 }}>
          {renderPlayer(playersByPosition.goalkeepers[0], { left: '50%', top: '50%' }, 'goalkeepers', 0)}
        </div>

        {/* Defensores - Fila 2 (desde abajo = gridRow 5) - POSICIONES DINÁMICAS */}
        {getGridColumns(playersByPosition.defenders.length).map((col, i) => (
          <div key={`def-${i}`} className="relative" style={{ gridRow: 5, gridColumn: col }}>
            {renderPlayer(playersByPosition.defenders[i], { left: '50%', top: '50%' }, 'defenders', i)}
          </div>
        ))}

        {/* Mediocampistas - Fila 3 (desde abajo = gridRow 4) - POSICIONES DINÁMICAS */}
        {getGridColumns(playersByPosition.midfielders.length).map((col, i) => (
          <div key={`mid-${i}`} className="relative" style={{ gridRow: 4, gridColumn: col }}>
            {renderPlayer(playersByPosition.midfielders[i], { left: '50%', top: '50%' }, 'midfielders', i)}
          </div>
        ))}

        {/* Delanteros - Fila 4 (desde abajo = gridRow 3) - POSICIONES DINÁMICAS */}
        {getGridColumns(playersByPosition.attackers.length).map((col, i) => (
          <div key={`att-${i}`} className="relative" style={{ gridRow: 3, gridColumn: col }}>
            {renderPlayer(playersByPosition.attackers[i], { left: '50%', top: '50%' }, 'attackers', i)}
          </div>
        ))}

        {/* Filas 1-2 (desde arriba) quedan libres */}

        {/* Información superior */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-20 gap-2">
          {/* Nombre del equipo */}
          <div className="bg-black bg-opacity-75 text-white px-3 py-2 rounded-lg flex-shrink-0">
            <div className="text-xs font-bold truncate max-w-[120px]">{teamName}</div>
          </div>

          {/* Jornada actual */}
          {currentRound && (
            <div className="bg-blue-600 bg-opacity-90 text-white px-3 py-2 rounded-lg flex-shrink-0">
              <div className="text-[10px] opacity-90">{showPointsMode ? 'Puntos' : 'Equipo para la'}</div>
              <div className="text-xs font-bold">{currentRound.name}</div>
            </div>
          )}

          {/* Contador de jugadores titulares o puntos según el modo */}
          <div className="bg-black bg-opacity-75 text-white px-3 py-2 rounded-lg flex-shrink-0">
            <div className="text-center">
              {showPointsMode ? (
                <>
                  <div className="text-xs font-bold">
                    {currentRound?.isCurrent ? 'En vivo' : roundPoints}
                  </div>
                  <div className="text-[10px] opacity-75">Puntos</div>
                </>
              ) : (
                <>
                  <div className="text-xs font-bold">{selectedPlayers.filter(p => p.isStarting).length}/11</div>
                  <div className="text-[10px] opacity-75">Titulares</div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Patrocinadores inferiores */}
      <div className="flex justify-between mt-2 px-2">
        {sortedSponsors.slice(2, 4).map((sponsor, index) => (
          <div
            key={`sponsor-bottom-${index}`}
            className="bg-white bg-opacity-95 backdrop-blur-sm px-3 py-2 rounded-lg shadow-md cursor-pointer hover:bg-opacity-100 hover:shadow-lg transition-all duration-300 border border-gray-200"
            onClick={() => {
              if (sponsor.url && sponsor.url !== '#') {
                window.open(sponsor.url, '_blank');
              } else {
                setSelectedSponsor(sponsor);
                setSponsorModalOpen(true);
              }
            }}
          >
            {sponsor.logo && sponsor.logo !== '' ? (
              <img
                src={sponsor.logo}
                alt={sponsor.name}
                className="h-6 w-auto max-w-16 object-contain"
              />
            ) : (
              <div className="flex items-center justify-center h-6 min-w-12">
                <span className="text-xs font-medium text-gray-500 italic">
                  {sponsor.name}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal para ser auspiciador */}
      {sponsorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black opacity-40" onClick={() => setSponsorModalOpen(false)} aria-hidden="true"></div>
          <div role="dialog" aria-modal="true" aria-labelledby="sponsor-modal-title" className="relative bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-2xl max-w-2xl w-full mx-auto overflow-hidden z-60">
            <div className="flex items-center gap-4 p-5 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 text-white">
              <div className="flex-shrink-0 bg-white bg-opacity-20 rounded-full p-3">
                {/* Icono de megáfono */}
                <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M3 10v4a1 1 0 0 0 1 1h2l4 3V6L6 9H4a1 1 0 0 0-1 1z" fill="currentColor" />
                  <path d="M16 7a4 4 0 0 1 0 8v2a6 6 0 0 0 0-12v2z" fill="currentColor" />
                </svg>
              </div>
              <div>
                <h2 id="sponsor-modal-title" className="text-lg font-bold">¿Querés ser auspiciador?</h2>
                <p className="text-sm opacity-90">Aparecé en la app y premiá a los mejores por jornada o al campeón del torneo.</p>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div className="p-4 rounded-lg border border-gray-100 shadow-sm bg-gradient-to-br from-yellow-50 to-white">
                  <div className="font-semibold text-yellow-800 mb-1">Premios por jornada</div>
                  <div className="text-sm text-gray-700">Premia a los mejores de cada fecha: efectivo, vouchers o productos. Excelente visibilidad por fecha.</div>
                </div>
                <div className="p-4 rounded-lg border border-gray-100 shadow-sm bg-gradient-to-br from-green-50 to-white">
                  <div className="font-semibold text-green-800 mb-1">Premios especiales</div>
                  <div className="text-sm text-gray-700">Patrociná premios especiales: giftcards, productos exclusivos o experiencias únicas.</div>
                </div>
              </div>

              <div className="mb-4">
                <div className="text-sm text-gray-600 mb-2">Contacto</div>
                <a href={`mailto:gonzalo.m@supernovatel.com?subject=${encodeURIComponent('Consulta auspicio FanFutBol')}&body=${encodeURIComponent('Hola Gonzalo,%0D%0A%0D%0AMe interesa ser auspiciador de FanFutBol. Quisiera recibir más info sobre opciones de premios por jornada o premios especiales.%0D%0A%0D%0AQuedo atento(a).%0D%0A')}`} className="inline-block text-indigo-700 font-medium">gonzalo.m@supernovatel.com</a>
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-end gap-3">
                <button type="button" className="w-full sm:w-auto px-5 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-md shadow hover:scale-[1.02] transform transition">Contactar por email</button>
                <button type="button" className="w-full sm:w-auto px-5 py-2 bg-white border border-gray-200 rounded-md shadow-sm hover:bg-gray-50" onClick={() => setSponsorModalOpen(false)}>Cerrar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfessionalFootballField;