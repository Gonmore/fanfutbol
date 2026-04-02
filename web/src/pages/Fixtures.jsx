import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import IdealEleven from '../components/IdealEleven';
import PlayerModal from '../components/PlayerModal';

// Importaremos el servicio de API después
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Componente de Badge de Estado
const FixtureStatusBadge = ({ status }) => {
  const statusConfig = {
    'FT': { label: 'Finalizado', color: 'bg-green-100 text-green-800 border-green-200' },
    'LIVE': { label: 'En Vivo', color: 'bg-red-100 text-red-800 border-red-200 animate-pulse' },
    'NS': { label: 'Por Jugar', color: 'bg-blue-100 text-blue-800 border-blue-200' },
    '1H': { label: '1er Tiempo', color: 'bg-orange-100 text-orange-800 border-orange-200' },
    '2H': { label: '2do Tiempo', color: 'bg-orange-100 text-orange-800 border-orange-200' },
    'HT': { label: 'Descanso', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    'PST': { label: 'Pospuesto', color: 'bg-gray-100 text-gray-800 border-gray-200' },
  };

  const config = statusConfig[status] || statusConfig['NS'];

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
      {config.label}
    </span>
  );
};

// Componente de Card de Fixture
const FixtureCard = ({ fixture, isMobile = false }) => {
  const isFinished = fixture.status === 'FT';
  const isLive = ['LIVE', '1H', '2H', 'HT'].includes(fixture.status);
  const isUpcoming = fixture.status === 'NS';

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('es-BO', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  if (isMobile) {
    return (
      <div className="bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-center mb-3">
          <span className="text-xs text-gray-500">{formatDate(fixture.date)}</span>
          <FixtureStatusBadge status={fixture.status} />
        </div>

        <div className="space-y-3">
          {/* Equipo Local */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 flex-1">
              <img 
                src={fixture.homeTeam?.logo || '/default-team-logo.png'} 
                alt={fixture.homeTeam?.name}
                className="w-8 h-8 object-contain"
              />
              <span className="text-sm font-medium text-gray-900 truncate">
                {fixture.homeTeam?.name}
              </span>
            </div>
            {isFinished && (
              <span className={`text-xl font-bold ${fixture.homeScore > fixture.awayScore ? 'text-green-600' : 'text-gray-600'}`}>
                {fixture.homeScore}
              </span>
            )}
          </div>

          {/* Separador */}
          <div className="border-t border-gray-200"></div>

          {/* Equipo Visitante */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 flex-1">
              <img 
                src={fixture.awayTeam?.logo || '/default-team-logo.png'} 
                alt={fixture.awayTeam?.name}
                className="w-8 h-8 object-contain"
              />
              <span className="text-sm font-medium text-gray-900 truncate">
                {fixture.awayTeam?.name}
              </span>
            </div>
            {isFinished && (
              <span className={`text-xl font-bold ${fixture.awayScore > fixture.homeScore ? 'text-green-600' : 'text-gray-600'}`}>
                {fixture.awayScore}
              </span>
            )}
          </div>
        </div>

        {fixture.venue && (
          <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500 flex items-center">
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {fixture.venue}
          </div>
        )}
      </div>
    );
  }

  // Vista Desktop
  return (
    <div className="bg-white rounded-lg shadow hover:shadow-lg transition-all p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-gray-500">{formatDate(fixture.date)}</div>
        <FixtureStatusBadge status={fixture.status} />
      </div>

      <div className="flex items-center justify-between">
        {/* Equipo Local */}
        <div className="flex items-center space-x-4 flex-1">
          <img 
            src={fixture.homeTeam?.logo || '/default-team-logo.png'} 
            alt={fixture.homeTeam?.name}
            className="w-12 h-12 object-contain"
          />
          <div className="text-right">
            <div className="font-semibold text-gray-900 text-lg">{fixture.homeTeam?.name}</div>
          </div>
        </div>

        {/* Marcador */}
        <div className="flex items-center justify-center px-8">
          {isFinished ? (
            <div className="flex items-center space-x-4">
              <span className={`text-3xl font-bold ${fixture.homeScore > fixture.awayScore ? 'text-green-600' : 'text-gray-600'}`}>
                {fixture.homeScore}
              </span>
              <span className="text-2xl text-gray-400">-</span>
              <span className={`text-3xl font-bold ${fixture.awayScore > fixture.homeScore ? 'text-green-600' : 'text-gray-600'}`}>
                {fixture.awayScore}
              </span>
            </div>
          ) : isLive ? (
            <div className="text-center">
              <div className="flex items-center space-x-4">
                <span className="text-3xl font-bold text-gray-900">{fixture.homeScore || 0}</span>
                <span className="text-2xl text-gray-400">-</span>
                <span className="text-3xl font-bold text-gray-900">{fixture.awayScore || 0}</span>
              </div>
              <div className="text-xs text-red-600 font-medium mt-1">EN VIVO</div>
            </div>
          ) : (
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-400">vs</div>
              <div className="text-xs text-gray-500 mt-1">
                {new Date(fixture.date).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          )}
        </div>

        {/* Equipo Visitante */}
        <div className="flex items-center space-x-4 flex-1 flex-row-reverse">
          <img 
            src={fixture.awayTeam?.logo || '/default-team-logo.png'} 
            alt={fixture.awayTeam?.name}
            className="w-12 h-12 object-contain"
          />
          <div className="text-left">
            <div className="font-semibold text-gray-900 text-lg">{fixture.awayTeam?.name}</div>
          </div>
        </div>
      </div>

      {/* Información adicional */}
      {fixture.venue && (
        <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-center text-sm text-gray-500">
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {fixture.venue}
        </div>
      )}
    </div>
  );
};

// Componente de Selector de Jornada
const RoundSelector = ({ rounds, currentRound, onRoundChange, competitionType }) => {
  const [selectedPhase, setSelectedPhase] = useState('Apertura');
  
  // Filtrar jornadas por fase si es Apertura-Clausura
  const filteredRounds = competitionType === 'apertura-clausura'
    ? rounds.filter(r => r.name.toLowerCase().includes(selectedPhase.toLowerCase()))
    : rounds;

  const currentRoundData = rounds.find(r => r.name === currentRound);
  const currentIndex = filteredRounds.findIndex(r => r.name === currentRound);

  const goToPrevious = () => {
    if (currentIndex > 0) {
      onRoundChange(filteredRounds[currentIndex - 1].name);
    }
  };

  const goToNext = () => {
    if (currentIndex < filteredRounds.length - 1) {
      onRoundChange(filteredRounds[currentIndex + 1].name);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-4 mb-6">
      {/* Selector de Fase (Apertura/Clausura) */}
      {competitionType === 'apertura-clausura' && (
        <div className="flex justify-center space-x-2 mb-4">
          <button
            onClick={() => {
              setSelectedPhase('Apertura');
              const firstApertura = rounds.find(r => r.name.toLowerCase().includes('apertura'));
              if (firstApertura) onRoundChange(firstApertura.name);
            }}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedPhase === 'Apertura'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Apertura
          </button>
          <button
            onClick={() => {
              setSelectedPhase('Clausura');
              const firstClausura = rounds.find(r => r.name.toLowerCase().includes('clausura'));
              if (firstClausura) onRoundChange(firstClausura.name);
            }}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedPhase === 'Clausura'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Clausura
          </button>
        </div>
      )}

      {/* Navegación de Jornadas */}
      <div className="flex items-center justify-between">
        <button
          onClick={goToPrevious}
          disabled={currentIndex === 0}
          className={`p-2 rounded-lg transition-colors ${
            currentIndex === 0
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="text-center flex-1">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">
            {currentRoundData?.name || currentRound}
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {currentIndex + 1} de {filteredRounds.length} jornadas
          </p>
        </div>

        <button
          onClick={goToNext}
          disabled={currentIndex === filteredRounds.length - 1}
          className={`p-2 rounded-lg transition-colors ${
            currentIndex === filteredRounds.length - 1
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
};

// Componente Principal
function Fixtures() {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [currentRound, setCurrentRound] = useState('');
  const [fixtures, setFixtures] = useState([]);
  const [isMobile, setIsMobile] = useState(false);
  const [activeTab, setActiveTab] = useState('fixtures'); // 'fixtures' | 'ideal-eleven'
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (currentRound) {
      loadFixturesForRound(currentRound);
    }
  }, [currentRound]);

  const loadInitialData = async () => {
    try {
      setLoading(true);

      // 1. Obtener configuración del campeonato
      const configResponse = await fetch(`${API_BASE_URL}/api/competitions/config`);
      const configData = await configResponse.json();
      
      if (!configData.success) {
        throw new Error('Error al cargar configuración');
      }
      
      setConfig(configData.data);

      // 2. Obtener todas las jornadas
      const roundsResponse = await fetch(`${API_BASE_URL}/api/competitions/rounds`);
      const roundsData = await roundsResponse.json();
      
      if (!roundsData.success) {
        throw new Error('Error al cargar jornadas');
      }
      
      setRounds(roundsData.data);

      // 3. Establecer jornada actual
      setCurrentRound(configData.data.currentRound?.name || roundsData.data[0]?.name);

    } catch (error) {
      console.error('Error loading initial data:', error);
      toast.error('Error al cargar datos del campeonato');
    } finally {
      setLoading(false);
    }
  };

  const loadFixturesForRound = async (roundName) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/competitions/rounds/${encodeURIComponent(roundName)}/fixtures`);
      const data = await response.json();
      
      if (!data.success) {
        throw new Error('Error al cargar fixtures');
      }
      
      setFixtures(data.data.fixtures || []);
    } catch (error) {
      console.error('Error loading fixtures:', error);
      toast.error('Error al cargar partidos');
      setFixtures([]);
    }
  };

  const handleRoundChange = (roundName) => {
    setCurrentRound(roundName);
  };

  const handlePlayerClick = (player) => {
    setSelectedPlayerId(player.playerId);
    setShowPlayerModal(true);
  };

  const handleCloseModal = () => {
    setShowPlayerModal(false);
    setSelectedPlayerId(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando fixtures...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 px-2 md:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
            Fixtures - División Profesional
          </h1>
          <p className="text-gray-600">
            Temporada 2025 • {config?.type === 'apertura-clausura' ? 'Apertura y Clausura' : 'Torneo Único'}
          </p>
        </div>

        {/* Selector de Jornada */}
        <RoundSelector
          rounds={rounds}
          currentRound={currentRound}
          onRoundChange={handleRoundChange}
          competitionType={config?.type}
        />

        {/* Tabs */}
        <div className="mb-6 bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('fixtures')}
              className={`flex-1 px-6 py-4 font-semibold transition-all ${
                activeTab === 'fixtures'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-center space-x-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>Fixtures</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('ideal-eleven')}
              className={`flex-1 px-6 py-4 font-semibold transition-all ${
                activeTab === 'ideal-eleven'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-center space-x-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
                <span>11 Ideal</span>
              </div>
            </button>
          </div>
        </div>

        {/* Tab Content: Fixtures */}
        {activeTab === 'fixtures' && (
          <>
            {/* Lista de Fixtures */}
            {fixtures.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-gray-600 text-lg">No hay partidos programados para esta jornada</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fixtures.map((fixture) => (
              <FixtureCard
                key={fixture.id}
                fixture={fixture}
                isMobile={isMobile}
              />
            ))}
          </div>
        )}

        {/* Estadísticas de la Jornada */}
        {fixtures.length > 0 && (
          <div className="mt-6 bg-white rounded-lg shadow p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Estadísticas de la Jornada</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {fixtures.filter(f => f.status === 'FT').length}
                </div>
                <div className="text-sm text-gray-500">Finalizados</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">
                  {fixtures.filter(f => ['LIVE', '1H', '2H', 'HT'].includes(f.status)).length}
                </div>
                <div className="text-sm text-gray-500">En Vivo</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {fixtures.filter(f => f.status === 'NS').length}
                </div>
                <div className="text-sm text-gray-500">Por Jugar</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {fixtures.filter(f => f.status === 'FT').reduce((acc, f) => acc + (f.homeScore + f.awayScore), 0)}
                </div>
                <div className="text-sm text-gray-500">Goles Totales</div>
              </div>
            </div>
          </div>
        )}
          </>
        )}

        {/* Tab Content: 11 Ideal */}
        {activeTab === 'ideal-eleven' && (
          <div>
            <IdealEleven
              round={currentRound}
              showNavigation={true}
              onPlayerClick={handlePlayerClick}
            />
          </div>
        )}

        {/* Player Modal */}
        <PlayerModal
          playerId={selectedPlayerId}
          isOpen={showPlayerModal}
          onClose={handleCloseModal}
        />
      </div>
    </div>
  );
}

export default Fixtures;