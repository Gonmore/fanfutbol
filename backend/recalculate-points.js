require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const dataSyncService = require('./src/services/dataSyncService');

const prisma = new PrismaClient();

async function recalculatePoints() {
  try {
    console.log('\n🔄 RECALCULAR PUNTOS DE RONDAS CON EVENTOS\n');

    // 1. Obtener rondas que tienen eventos
    const fixturesWithEvents = await prisma.fixture.findMany({
      where: {
        events: {
          some: {}
        }
      },
      select: {
        round: true
      },
      distinct: ['round'],
      orderBy: {
        round: 'asc'
      }
    });

    const rounds = fixturesWithEvents.map(f => f.round);
    console.log(`✅ Encontradas ${rounds.length} rondas con eventos:\n`);
    rounds.forEach(r => console.log(`   - ${r}`));
    console.log('');

    // 2. Recalcular puntos por ronda
    for (const round of rounds) {
      console.log(`📊 Procesando ${round}...`);
      await dataSyncService.recalculateRoundPoints(round);
    }

    // 3. Verificar resultados
    console.log('\n📊 RESUMEN POR RONDA:\n');
    
    for (const round of rounds) {
      const history = await prisma.playerRoundHistory.findMany({
        where: { round }
      });

      const totalPoints = history.reduce((sum, h) => sum + h.points, 0);
      const totalPlayers = history.length;

      console.log(`${round}:`);
      console.log(`   Jugadores: ${totalPlayers}`);
      console.log(`   Puntos totales: ${totalPoints.toFixed(1)}`);
      console.log(`   Promedio: ${(totalPoints / (totalPlayers || 1)).toFixed(1)}`);
      console.log('');
    }

    console.log('✅ Recálculo completado!\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

recalculatePoints();
