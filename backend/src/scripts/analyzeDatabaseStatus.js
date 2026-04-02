/**
 * Script para analizar el estado actual de la base de datos
 * y determinar qué datos faltan antes de ejecutar la sincronización completa
 */

const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient();

async function analyzeDatabaseStatus() {
  try {
    console.log('\n╔═══════════════════════════════════════════════════════╗');
    console.log('║                                                       ║');
    console.log('║       ANÁLISIS DETALLADO DE BASE DE DATOS            ║');
    console.log('║                                                       ║');
    console.log('╚═══════════════════════════════════════════════════════╝\n');

    // ===== EQUIPOS =====
    console.log('⚽ EQUIPOS:\n');
    const teams = await prisma.team.findMany({
      include: {
        _count: {
          select: { players: true }
        }
      }
    });

    console.log(`   Total: ${teams.length} equipos\n`);
    
    teams.forEach(team => {
      console.log(`   📌 ${team.name.padEnd(30)} - ${team._count.players} jugadores`);
    });

    const teamsWithoutPlayers = teams.filter(t => t._count.players === 0);
    const teamsWithFewPlayers = teams.filter(t => t._count.players > 0 && t._count.players < 15);

    console.log(`\n   ${teamsWithoutPlayers.length > 0 ? '❌' : '✅'} Equipos sin jugadores: ${teamsWithoutPlayers.length}`);
    console.log(`   ${teamsWithFewPlayers.length > 0 ? '⚠️ ' : '✅'} Equipos con < 15 jugadores: ${teamsWithFewPlayers.length}`);

    // ===== JUGADORES =====
    console.log('\n\n👥 JUGADORES:\n');
    
    const [
      totalPlayers,
      playersByPosition,
      playersWithPhoto,
      playersWithStats
    ] = await Promise.all([
      prisma.player.count(),
      prisma.player.groupBy({
        by: ['position'],
        _count: true
      }),
      prisma.player.count({ where: { photo: { not: null } } }),
      prisma.player.count({ 
        where: { 
          OR: [
            { appearances: { gt: 0 } },
            { goals: { gt: 0 } },
            { assists: { gt: 0 } }
          ]
        } 
      })
    ]);

    console.log(`   Total: ${totalPlayers} jugadores\n`);
    console.log('   Por posición:');
    playersByPosition.forEach(pos => {
      const positionNames = {
        'GOALKEEPER': 'Porteros',
        'DEFENDER': 'Defensas',
        'MIDFIELDER': 'Mediocampistas',
        'FORWARD': 'Delanteros'
      };
      console.log(`     ${positionNames[pos.position]?.padEnd(20)} ${pos._count}`);
    });

    console.log(`\n   ${playersWithPhoto === totalPlayers ? '✅' : '⚠️ '} Con foto: ${playersWithPhoto}/${totalPlayers}`);
    console.log(`   ${playersWithStats > 0 ? '✅' : '❌'} Con estadísticas: ${playersWithStats}/${totalPlayers}`);

    // ===== FIXTURES =====
    console.log('\n\n📅 FIXTURES:\n');
    
    const [
      totalFixtures,
      fixturesByStatus,
      fixturesFinished
    ] = await Promise.all([
      prisma.fixture.count(),
      prisma.fixture.groupBy({
        by: ['status'],
        _count: true
      }),
      prisma.fixture.findMany({
        where: { status: 'FT' },
        include: {
          _count: {
            select: {
              playerStats: true,
              events: true
            }
          }
        }
      })
    ]);

    console.log(`   Total: ${totalFixtures} fixtures\n`);
    console.log('   Por estado:');
    fixturesByStatus.forEach(status => {
      console.log(`     ${status.status.padEnd(10)} ${status._count}`);
    });

    const fixturesWithStats = fixturesFinished.filter(f => f._count.playerStats > 0);
    const fixturesWithEvents = fixturesFinished.filter(f => f._count.events > 0);
    const fixturesWithoutStats = fixturesFinished.filter(f => f._count.playerStats === 0);
    const fixturesWithoutEvents = fixturesFinished.filter(f => f._count.events === 0);

    console.log(`\n   Fixtures finalizados: ${fixturesFinished.length}`);
    console.log(`   ${fixturesWithStats.length === fixturesFinished.length ? '✅' : '❌'} Con estadísticas: ${fixturesWithStats.length}/${fixturesFinished.length}`);
    console.log(`   ${fixturesWithEvents.length === fixturesFinished.length ? '✅' : '❌'} Con eventos: ${fixturesWithEvents.length}/${fixturesFinished.length}`);

    if (fixturesWithoutStats.length > 0) {
      console.log(`\n   ⚠️  Fixtures sin estadísticas (${fixturesWithoutStats.length}):`);
      fixturesWithoutStats.slice(0, 5).forEach(f => {
        console.log(`     - Fixture ID: ${f.apiId} (${new Date(f.date).toLocaleDateString()})`);
      });
      if (fixturesWithoutStats.length > 5) {
        console.log(`     ... y ${fixturesWithoutStats.length - 5} más`);
      }
    }

    if (fixturesWithoutEvents.length > 0) {
      console.log(`\n   ⚠️  Fixtures sin eventos (${fixturesWithoutEvents.length}):`);
      fixturesWithoutEvents.slice(0, 5).forEach(f => {
        console.log(`     - Fixture ID: ${f.apiId} (${new Date(f.date).toLocaleDateString()})`);
      });
      if (fixturesWithoutEvents.length > 5) {
        console.log(`     ... y ${fixturesWithoutEvents.length - 5} más`);
      }
    }

    // ===== ESTADÍSTICAS DE JUGADORES (PlayerStats) =====
    console.log('\n\n📈 ESTADÍSTICAS DE JUGADORES EN FIXTURES:\n');
    
    const [
      totalPlayerStatsInFixtures,
      playerStatsByFixture
    ] = await Promise.all([
      prisma.playerStats.count(),
      prisma.playerStats.groupBy({
        by: ['fixtureId'],
        _count: true
      })
    ]);

    console.log(`   Total: ${totalPlayerStatsInFixtures} registros`);
    console.log(`   Fixtures con stats: ${playerStatsByFixture.length}\n`);

    // ===== EVENTOS DE FIXTURES =====
    console.log('\n\n🎯 EVENTOS DE FIXTURES:\n');
    
    const [
      totalFixtureEvents,
      eventsByType
    ] = await Promise.all([
      prisma.fixtureEvent.count(),
      prisma.fixtureEvent.groupBy({
        by: ['type'],
        _count: true
      })
    ]);

    console.log(`   Total: ${totalFixtureEvents} eventos\n`);
    
    if (eventsByType.length > 0) {
      console.log('   Por tipo:');
      eventsByType.forEach(event => {
        console.log(`     ${event.type.padEnd(20)} ${event._count}`);
      });
    }

    // ===== ESTADÍSTICAS GENERALES DE JUGADORES =====
    console.log('\n\n📊 ESTADÍSTICAS GENERALES DE JUGADORES:\n');
    
    // PlayerStatistic no existe en el schema actual
    console.log(`   (Tabla no implementada en el schema actual)\n`);

    // ===== ROUNDS =====
    console.log('\n\n🏆 JORNADAS (ROUNDS):\n');
    
    const [
      totalRounds,
      roundsByStatus
    ] = await Promise.all([
      prisma.round.count(),
      prisma.round.groupBy({
        by: ['status'],
        _count: true
      })
    ]);

    console.log(`   Total: ${totalRounds} jornadas\n`);
    console.log('   Por estado:');
    roundsByStatus.forEach(round => {
      console.log(`     ${round.status.padEnd(15)} ${round._count}`);
    });

    // ===== PLAYER ROUND HISTORY =====
    console.log('\n\n📜 HISTORIAL DE JUGADORES POR JORNADA:\n');
    
    const totalPlayerRoundHistory = await prisma.playerRoundHistory.count();
    console.log(`   Total: ${totalPlayerRoundHistory} registros`);

    if (totalPlayerRoundHistory === 0) {
      console.log(`   ❌ No hay registros de historial por jornada`);
      console.log(`   💡 Esto se calculará automáticamente cuando se tengan eventos de fixtures`);
    }

    // ===== RESUMEN Y RECOMENDACIONES =====
    console.log('\n\n╔═══════════════════════════════════════════════════════╗');
    console.log('║                    RESUMEN                            ║');
    console.log('╚═══════════════════════════════════════════════════════╝\n');

    const recommendations = [];
    const estimatedCalls = [];

    // Equipos
    if (teams.length < 16) {
      recommendations.push('🔴 CRÍTICO: Sincronizar equipos faltantes');
      estimatedCalls.push({ task: 'Sincronizar equipos', calls: 1 });
    } else {
      console.log('✅ Equipos: Completos');
    }

    // Jugadores
    if (teamsWithoutPlayers.length > 0 || teamsWithFewPlayers.length > 0) {
      const teamsNeedingPlayers = teamsWithoutPlayers.length + teamsWithFewPlayers.length;
      recommendations.push(`🔴 CRÍTICO: Sincronizar jugadores de ${teamsNeedingPlayers} equipos`);
      estimatedCalls.push({ task: 'Sincronizar jugadores', calls: teamsNeedingPlayers });
    } else {
      console.log('✅ Jugadores: Completos');
    }

    // Estadísticas de fixtures
    if (fixturesWithoutStats.length > 0) {
      recommendations.push(`🟡 IMPORTANTE: Sincronizar estadísticas de ${fixturesWithoutStats.length} fixtures`);
      estimatedCalls.push({ task: 'Estadísticas de fixtures', calls: fixturesWithoutStats.length });
    } else {
      console.log('✅ Estadísticas de fixtures: Completas');
    }

    // Eventos de fixtures
    if (fixturesWithoutEvents.length > 0) {
      recommendations.push(`🟡 IMPORTANTE: Sincronizar eventos de ${fixturesWithoutEvents.length} fixtures`);
      estimatedCalls.push({ task: 'Eventos de fixtures', calls: fixturesWithoutEvents.length });
    } else {
      console.log('✅ Eventos de fixtures: Completos');
    }

    // PlayerRoundHistory
    if (totalPlayerRoundHistory === 0 && fixturesWithEvents.length > 0) {
      recommendations.push('🔵 OPCIONAL: Calcular historial de jugadores por jornada');
      estimatedCalls.push({ task: 'Calcular PlayerRoundHistory', calls: 0 });
    }

    if (recommendations.length > 0) {
      console.log('\n📋 RECOMENDACIONES:\n');
      recommendations.forEach(rec => console.log(`   ${rec}`));
    }

    // Estimación de llamadas
    if (estimatedCalls.length > 0) {
      console.log('\n\n📡 ESTIMACIÓN DE LLAMADAS A LA API:\n');
      
      let totalCalls = 0;
      estimatedCalls.forEach(item => {
        console.log(`   ${item.task.padEnd(35)} ${item.calls} llamadas`);
        totalCalls += item.calls;
      });
      
      console.log(`   ${'─'.repeat(50)}`);
      console.log(`   ${'TOTAL ESTIMADO'.padEnd(35)} ${totalCalls} llamadas`);
      console.log(`   ${'LÍMITE DIARIO (plan free)'.padEnd(35)} 100 llamadas`);
      
      if (totalCalls > 100) {
        console.log(`\n   ⚠️  ADVERTENCIA: Se excede el límite diario!`);
        console.log(`   📅 Se recomienda ejecutar en ${Math.ceil(totalCalls / 100)} días`);
      } else {
        console.log(`\n   ✅ Dentro del límite diario (${100 - totalCalls} llamadas restantes)`);
      }
    }

    console.log('\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

// Ejecutar
analyzeDatabaseStatus();
