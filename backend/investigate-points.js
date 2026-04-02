require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function investigatePoints() {
  try {
    console.log('\n🔍 INVESTIGACIÓN DE PUNTOS - Apertura 1-18\n');
    
    // 1. Verificar fixtures por ronda
    console.log('📊 1. FIXTURES POR RONDA:');
    const fixtures = await prisma.fixture.groupBy({
      by: ['round'],
      _count: { id: true },
      orderBy: { round: 'asc' }
    });
    
    console.log('Ronda | Cantidad Fixtures');
    console.log('------|------------------');
    fixtures.forEach(f => {
      if (f.round && f.round.includes('Apertura')) {
        console.log(`${f.round} | ${f._count.id}`);
      }
    });

    // 2. Verificar eventos por ronda
    console.log('\n📊 2. EVENTOS POR RONDA:');
    const fixturesWithEvents = await prisma.fixture.findMany({
      where: {
        round: {
          contains: 'Apertura'
        }
      },
      include: {
        events: true
      },
      orderBy: { round: 'asc' }
    });

    const eventsByRound = {};
    fixturesWithEvents.forEach(f => {
      if (!eventsByRound[f.round]) {
        eventsByRound[f.round] = 0;
      }
      eventsByRound[f.round] += f.events.length;
    });

    console.log('Ronda | Total Eventos');
    console.log('------|---------------');
    Object.entries(eventsByRound).sort().forEach(([round, count]) => {
      console.log(`${round} | ${count}`);
    });

    // 3. Verificar PlayerRoundHistory
    console.log('\n📊 3. PLAYERROUNDHISTORY POR RONDA:');
    const history = await prisma.playerRoundHistory.groupBy({
      by: ['round'],
      _count: { id: true },
      _sum: { points: true },
      orderBy: { round: 'asc' }
    });

    console.log('Ronda | Registros | Total Puntos');
    console.log('------|-----------|-------------');
    history.forEach(h => {
      if (h.round && h.round.includes('Apertura')) {
        console.log(`${h.round} | ${h._count.id} | ${h._sum.points || 0}`);
      }
    });

    // 4. Verificar IdealEleven
    console.log('\n📊 4. IDEAL ELEVEN POR RONDA:');
    const idealEleven = await prisma.idealEleven.findMany({
      where: {
        round: {
          contains: 'Apertura'
        }
      },
      orderBy: { round: 'asc' }
    });

    console.log('Ronda | Ideal XI');
    console.log('------|----------');
    idealEleven.forEach(i => {
      console.log(`${i.round} | ✅`);
    });

    if (idealEleven.length === 0) {
      console.log('⚠️ No hay registros de Ideal XI');
    }

    // 5. Verificar algunos fixtures de Apertura 11-18
    console.log('\n📊 5. DETALLES APERTURA 11-18:');
    const problemRounds = await prisma.fixture.findMany({
      where: {
        round: {
          in: ['Apertura - 11', 'Apertura - 12', 'Apertura - 13', 'Apertura - 14', 'Apertura - 15']
        }
      },
      include: {
        events: true
      },
      take: 5
    });

    console.log('\nSample fixtures:');
    problemRounds.forEach(f => {
      console.log(`- ${f.round}: Fixture ${f.apiId} | Status: ${f.status} | Events: ${f.events.length}`);
    });

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

investigatePoints();
