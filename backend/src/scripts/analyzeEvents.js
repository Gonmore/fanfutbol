const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function analyzeEvents() {
  console.log('🔍 Analizando eventos del fixture 1469039...\n');
  
  // Obtener el fixture con sus eventos
  const fixture = await prisma.fixture.findFirst({
    where: { apiId: 1469039 },
    include: { 
      homeTeam: true, 
      awayTeam: true,
      events: {
        orderBy: {
          minute: 'asc'
        }
      }
    }
  });

  // Obtener todos los jugadores involucrados
  const playerIds = [...new Set(fixture.events.filter(e => e.playerId).map(e => e.playerId))];
  const players = await prisma.player.findMany({
    where: { apiId: { in: playerIds } },
    include: { team: true }
  });
  
  const playersMap = players.reduce((acc, p) => {
    acc[p.apiId] = p;
    return acc;
  }, {});

  // Obtener equipos involucrados
  const teamIds = [...new Set(fixture.events.map(e => e.teamId))];
  const teams = await prisma.team.findMany({
    where: { apiId: { in: teamIds } }
  });
  
  const teamsMap = teams.reduce((acc, t) => {
    acc[t.apiId] = t;
    return acc;
  }, {});

  console.log(`📊 FIXTURE: ${fixture.homeTeam.name} ${fixture.homeScore} - ${fixture.awayScore} ${fixture.awayTeam.name}\n`);
  console.log(`📅 Fecha: ${new Date(fixture.date).toLocaleDateString()}`);
  console.log(`🏆 Jornada: ${fixture.round}\n`);
  
  console.log(`📋 EVENTOS (${fixture.events.length}):\n`);
  
  // Agrupar eventos por tipo
  const eventsByType = {};
  fixture.events.forEach(event => {
    if (!eventsByType[event.type]) {
      eventsByType[event.type] = [];
    }
    eventsByType[event.type].push(event);
  });

  // Mostrar resumen por tipo
  console.log('📊 RESUMEN POR TIPO DE EVENTO:');
  Object.entries(eventsByType).forEach(([type, events]) => {
    console.log(`\n   ${type}: ${events.length} eventos`);
    
    // Mostrar detalles de cada evento
    events.forEach((event, i) => {
      const player = playersMap[event.playerId];
      const team = teamsMap[event.teamId];
      const playerName = player ? player.name : `ID:${event.playerId}`;
      const teamName = team ? team.name : `ID:${event.teamId}`;
      const minute = event.minute ? `${event.minute}'` : 'N/A';
      const detail = event.detail || 'Normal';
      
      console.log(`      ${i + 1}. [${minute}] ${playerName} (${teamName}) - ${detail}`);
    });
  });

  // Análisis de jugadores únicos
  console.log('\n\n👥 JUGADORES INVOLUCRADOS:\n');
  
  const playerStats = {};
  
  fixture.events.forEach(event => {
    if (event.playerId) {
      if (!playerStats[event.playerId]) {
        const player = playersMap[event.playerId];
        const team = teamsMap[event.teamId];
        playerStats[event.playerId] = {
          name: player?.name || `ID:${event.playerId}`,
          team: team?.name || `ID:${event.teamId}`,
          goals: 0,
          assists: 0,
          yellowCards: 0,
          redCards: 0,
          substitutions: 0
        };
      }
      
      const stats = playerStats[event.playerId];
      
      if (event.type === 'GOAL') {
        if (event.detail === 'Own Goal') {
          stats.ownGoals = (stats.ownGoals || 0) + 1;
        } else if (event.detail === 'Penalty') {
          stats.penaltyGoals = (stats.penaltyGoals || 0) + 1;
          stats.goals++;
        } else {
          stats.goals++;
        }
      } else if (event.type === 'CARD') {
        if (event.detail === 'Yellow Card') {
          stats.yellowCards++;
        } else if (event.detail === 'Red Card') {
          stats.redCards++;
        }
      } else if (event.type === 'SUBST') {
        stats.substitutions++;
      }
    }
  });

  // Mostrar estadísticas por jugador
  Object.entries(playerStats).forEach(([playerId, stats]) => {
    console.log(`   ${stats.name} (${stats.team}):`);
    if (stats.goals > 0) console.log(`      ⚽ Goles: ${stats.goals}`);
    if (stats.penaltyGoals > 0) console.log(`      🎯 Penales: ${stats.penaltyGoals}`);
    if (stats.ownGoals > 0) console.log(`      ⚠️ Autogoles: ${stats.ownGoals}`);
    if (stats.assists > 0) console.log(`      🅰️ Asistencias: ${stats.assists}`);
    if (stats.yellowCards > 0) console.log(`      🟨 Tarjetas amarillas: ${stats.yellowCards}`);
    if (stats.redCards > 0) console.log(`      🟥 Tarjetas rojas: ${stats.redCards}`);
    if (stats.substitutions > 0) console.log(`      ↔️ Sustituciones: ${stats.substitutions}`);
    console.log('');
  });

  console.log('\n📝 ESTRUCTURA DE EVENTO (ejemplo):');
  if (fixture.events.length > 0) {
    console.log(JSON.stringify(fixture.events[0], null, 2));
  }

  await prisma.$disconnect();
}

analyzeEvents().catch(console.error);
