const PointsCalculationService = require('./src/services/pointsCalculationService');

async function debugRound() {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();

    console.log('Verificando equipos fantasy...');
    const teams = await prisma.fantasyTeam.findMany({
      include: {
        selections: {
          include: {
            player: true
          }
        }
      }
    });

    console.log(`Encontrados ${teams.length} equipos fantasy`);

    for (const team of teams.slice(0, 2)) { // Solo los primeros 2 para debug
      console.log(`\nEquipo: ${team.name} (${team.id})`);
      console.log(`Jugadores seleccionados: ${team.selections.length}`);

      const playerIds = team.selections.map(s => s.playerId);
      console.log('Player IDs:', playerIds);

      const roundStats = await prisma.playerRoundHistory.findMany({
        where: {
          playerId: { in: playerIds },
          round: 'Apertura - 1',
          season: 2025
        },
        include: {
          player: true
        }
      });

      console.log(`Estadísticas encontradas para la ronda: ${roundStats.length}`);

      roundStats.forEach(stat => {
        console.log(`- ${stat.player.name}: minutes=${stat.minutesPlayed}, goals=${stat.goals}, assists=${stat.assists}`);
      });

      // Crear mapa de estadísticas
      const statsMap = new Map();
      roundStats.forEach(stat => {
        statsMap.set(stat.playerId, stat);
      });

      console.log('\nCalculando puntos para cada selección...');
      for (const selection of team.selections) {
        const stats = statsMap.get(selection.playerId);
        console.log(`Jugador ${selection.player.name}: stats = ${stats ? 'ENCONTRADO' : 'NO ENCONTRADO'}`);

        if (stats) {
          console.log(`  Datos: minutesPlayed=${stats.minutesPlayed}, goals=${stats.goals}, assists=${stats.assists}`);
        }
      }
    }

    await prisma.$disconnect();
  } catch (error) {
    console.error('Error en debug:', error);
  }
}

debugRound();