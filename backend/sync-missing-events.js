require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const dataSyncService = require('./src/services/dataSyncService');

const prisma = new PrismaClient();

/**
 * SINCRONIZACIÓN MASIVA DE EVENTOS FALTANTES
 * 
 * Este script sincroniza todos los eventos de fixtures finalizadas
 * que NO tienen eventos en la BD.
 * 
 * Límites API:
 * - 100 llamadas/día
 * - 10 llamadas/minuto
 * 
 * El script se puede ejecutar múltiples veces hasta completar todo.
 */

async function syncMissingEvents() {
  try {
    console.log('\n🔄 SINCRONIZACIÓN MASIVA DE EVENTOS FALTANTES\n');
    console.log('Este proceso puede tomar tiempo debido a límites de API (100/día, 10/min)');
    console.log('Puedes detenerlo con Ctrl+C y volver a ejecutarlo mañana.\n');

    // 1. Obtener fixtures finalizadas SIN eventos
    console.log('📊 Buscando fixtures finalizadas sin eventos...\n');
    
    const fixturesWithoutEvents = await prisma.fixture.findMany({
      where: {
        status: {
          in: ['FT', 'AET', 'PEN'] // Solo finalizadas
        },
        events: {
          none: {} // Sin eventos
        }
      },
      orderBy: {
        date: 'asc' // Más antiguas primero
      }
    });

    console.log(`✅ Encontradas ${fixturesWithoutEvents.length} fixtures finalizadas sin eventos\n`);

    if (fixturesWithoutEvents.length === 0) {
      console.log('✅ Todas las fixtures finalizadas ya tienen eventos!\n');
      return;
    }

    // 2. Agrupar por ronda para mostrar progreso
    const byRound = {};
    fixturesWithoutEvents.forEach(f => {
      if (!byRound[f.round]) byRound[f.round] = [];
      byRound[f.round].push(f);
    });

    console.log('📋 Fixtures por ronda:');
    Object.entries(byRound).sort().forEach(([round, fixtures]) => {
      console.log(`   ${round}: ${fixtures.length} fixtures`);
    });
    console.log('');

    // 3. Sincronizar con control de límites
    const maxCallsToday = 90; // Dejar margen de 10 llamadas por seguridad
    
    console.log(`📡 Límite API: ${maxCallsToday} llamadas disponibles\n`);

    const toSync = Math.min(fixturesWithoutEvents.length, maxCallsToday);
    console.log(`🎯 Sincronizando ${toSync} fixtures (de ${fixturesWithoutEvents.length} totales)...\n`);

    let synced = 0;
    let failed = 0;
    let currentRound = null;

    for (const fixture of fixturesWithoutEvents.slice(0, toSync)) {
      // Mostrar progreso por ronda
      if (fixture.round !== currentRound) {
        if (currentRound) console.log(''); // Nueva línea entre rondas
        console.log(`\n📍 ${fixture.round}:`);
        currentRound = fixture.round;
      }

      try {
        await dataSyncService.syncFixtureEvents(fixture.apiId);
        
        // Verificar si se guardaron eventos
        const eventsCount = await prisma.fixtureEvent.count({
          where: { fixtureId: fixture.id }
        });

        if (eventsCount > 0) {
          console.log(`   ✅ Fixture ${fixture.apiId}: ${eventsCount} eventos`);
          synced++;
        } else {
          console.log(`   ⚠️ Fixture ${fixture.apiId}: Sin eventos en API`);
        }

      } catch (error) {
        console.log(`   ❌ Fixture ${fixture.apiId}: ${error.message}`);
        failed++;
      }

      // Pequeña pausa para no sobrecargar
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 RESUMEN:');
    console.log(`   ✅ Sincronizadas: ${synced}`);
    console.log(`   ❌ Fallidas: ${failed}`);
    console.log(`   📡 Llamadas API usadas: ~${synced + failed}`);
    
    const remaining = fixturesWithoutEvents.length - toSync;
    if (remaining > 0) {
      console.log(`   ⏳ Pendientes: ${remaining} fixtures`);
      console.log('\n💡 Ejecuta este script mañana para continuar.');
    } else {
      console.log('\n🎉 TODAS LAS FIXTURES SINCRONIZADAS!');
    }
    console.log('='.repeat(60) + '\n');

  } catch (error) {
    console.error('\n❌ Error fatal:', error.message);
    console.error(error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

// Ejecutar
console.log('\n⚠️  IMPORTANTE: Este script consume llamadas de API.');
console.log('Presiona Ctrl+C en los próximos 3 segundos para cancelar...\n');

setTimeout(() => {
  syncMissingEvents();
}, 3000);
