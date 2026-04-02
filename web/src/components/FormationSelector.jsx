import React, { useState, useEffect } from 'react';
import { fantasyApi } from '../services/api';

const FormationSelector = ({ currentFormation, team, onFormationChange }) => {
  const [formations, setFormations] = useState([]);
  const [selectedFormation, setSelectedFormation] = useState(currentFormation);

  useEffect(() => {
    loadFormations();
  }, []);

  useEffect(() => {
    setSelectedFormation(currentFormation);
  }, [currentFormation]);

  const loadFormations = async () => {
    try {
      const response = await fantasyApi.getFormations();
      setFormations(response.data);
    } catch (error) {
      console.error('Error loading formations:', error);
    }
  };

  const handleFormationSelect = (formation) => {
    setSelectedFormation(formation.id);
    onFormationChange(formation.id);
  };

  const getFormationDescription = (formation) => {
    const descriptions = {
      'FORMATION_3_4_3': 'Formación ofensiva con 3 delanteros',
      'FORMATION_3_5_2': 'Control del mediocampo con 5 mediocampistas',
      'FORMATION_4_3_3': 'Equilibrada y versátil',
      'FORMATION_4_4_2': 'Clásica y equilibrada',
      'FORMATION_4_5_1': 'Defensiva con control del mediocampo',
      'FORMATION_5_3_2': 'Muy defensiva con 5 defensores',
      'FORMATION_5_4_1': 'Ultra defensiva'
    };
    return descriptions[formation] || 'Formación táctica';
  };

  const getPositionCounts = (formation) => {
    const counts = {
      'FORMATION_3_4_3': { def: 3, mid: 4, for: 3 },
      'FORMATION_3_5_2': { def: 3, mid: 5, for: 2 },
      'FORMATION_4_3_3': { def: 4, mid: 3, for: 3 },
      'FORMATION_4_4_2': { def: 4, mid: 4, for: 2 },
      'FORMATION_4_5_1': { def: 4, mid: 5, for: 1 },
      'FORMATION_5_3_2': { def: 5, mid: 3, for: 2 },
      'FORMATION_5_4_1': { def: 5, mid: 4, for: 1 }
    };
    return counts[formation] || { def: 4, mid: 4, for: 2 };
  };

  const canUseFormation = (formation) => {
    if (!team.selections) return false;
    
    const required = getPositionCounts(formation.id);
    const available = team.selections.reduce((acc, sel) => {
      switch (sel.player.position) {
        case 'DEFENDER':
          acc.def++;
          break;
        case 'MIDFIELDER':
          acc.mid++;
          break;
        case 'FORWARD':
          acc.for++;
          break;
      }
      return acc;
    }, { def: 0, mid: 0, for: 0 });

    return available.def >= required.def && 
           available.mid >= required.mid && 
           available.for >= required.for;
  };

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">
          Seleccionar Formación
        </h3>
        <p className="text-gray-600 mb-6">
          Elige la formación que mejor se adapte a tu estrategia. 
          Solo puedes usar formaciones para las que tengas suficientes jugadores.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {formations.map((formation) => {
            const isSelected = selectedFormation === formation.id;
            const canUse = canUseFormation(formation);
            const required = getPositionCounts(formation.id);

            return (
              <div
                key={formation.id}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  !canUse
                    ? 'border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed'
                    : isSelected
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-blue-300 hover:bg-blue-50'
                }`}
                onClick={() => canUse && handleFormationSelect(formation)}
              >
                <div className="text-center">
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">
                    {formation.name}
                  </h4>
                  
                  <div className="text-sm text-gray-600 mb-3">
                    {getFormationDescription(formation.id)}
                  </div>

                  {/* Visualización de la formación */}
                  <div className="bg-green-100 rounded-lg p-4 mb-3">
                    <div className="space-y-2">
                      {/* Delanteros */}
                      <div className="flex justify-center space-x-1">
                        {Array.from({ length: required.for }).map((_, i) => (
                          <div key={i} className="w-3 h-3 bg-red-500 rounded-full"></div>
                        ))}
                      </div>
                      
                      {/* Mediocampistas */}
                      <div className="flex justify-center space-x-1">
                        {Array.from({ length: required.mid }).map((_, i) => (
                          <div key={i} className="w-3 h-3 bg-green-500 rounded-full"></div>
                        ))}
                      </div>
                      
                      {/* Defensores */}
                      <div className="flex justify-center space-x-1">
                        {Array.from({ length: required.def }).map((_, i) => (
                          <div key={i} className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        ))}
                      </div>
                      
                      {/* Portero */}
                      <div className="flex justify-center">
                        <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      </div>
                    </div>
                  </div>

                  {/* Requisitos */}
                  <div className="text-xs text-gray-600">
                    <div className="grid grid-cols-3 gap-1">
                      <div>DEF: {required.def}</div>
                      <div>MED: {required.mid}</div>
                      <div>DEL: {required.for}</div>
                    </div>
                  </div>

                  {!canUse && (
                    <div className="text-xs text-red-600 mt-2 font-medium">
                      Jugadores insuficientes
                    </div>
                  )}

                  {isSelected && (
                    <div className="text-xs text-blue-600 mt-2 font-medium">
                      ✓ Seleccionada
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Información actual del equipo */}
      {team.selections && (
        <div className="card p-6">
          <h4 className="text-lg font-semibold text-gray-900 mb-4">
            Jugadores Disponibles por Posición
          </h4>

          <div className="grid grid-cols-4 gap-4">
            {[
              { position: 'GOALKEEPER', label: 'Porteros', color: 'yellow' },
              { position: 'DEFENDER', label: 'Defensores', color: 'blue' },
              { position: 'MIDFIELDER', label: 'Mediocampistas', color: 'green' },
              { position: 'FORWARD', label: 'Delanteros', color: 'red' }
            ].map(({ position, label, color }) => {
              const count = team.selections.filter(s => s.player.position === position).length;
              const max = position === 'GOALKEEPER' ? 2 : position === 'FORWARD' ? 3 : 5;

              return (
                <div key={position} className="text-center">
                  <div className={`w-16 h-16 mx-auto mb-2 rounded-full bg-${color}-100 flex items-center justify-center`}>
                    <span className={`text-2xl font-bold text-${color}-600`}>
                      {count}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-gray-900">{label}</div>
                  <div className="text-xs text-gray-600">{count}/{max}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default FormationSelector;