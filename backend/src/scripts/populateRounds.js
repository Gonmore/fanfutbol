/**
 * Script para poblar la tabla de Rounds (Jornadas)
 * 
 * Este script:
 * 1. Analiza los fixtures existentes para extraer las jornadas únicas
 * 2. Determina el tipo de campeonato (Apertura-Clausura, Liga Única, Copa)
 * 3. Crea los registros de rounds con su información y estado
 * 4. Establece la jornada actual basándose en los fixtures
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const logger = require('../utils/logger');
const CompetitionConfigService = require('../services/competitionConfigService');

class RoundPopulationService {
  constructor() {
    this.competitionConfigService = new CompetitionConfigService();
    this.leagueId = parseInt(process.env.LEAGUE_ID) || 344;
    this.season = parseInt(process.env.SEASON) || 2025;
  }

  /**
   * Ejecuta el proceso completo de población de rounds
   */
  async execute() {
    try {
      console.log('\n╔═══════════════════════════════════════════════════════╗');
      console.log('║  POBLACIÓN DE JORNADAS (ROUNDS)                      ║');
      console.log('╚═══════════════════════════════════════════════════════╝\n');

      // Paso 1: Verificar si ya existen rounds
      const existingRounds = await prisma.round.count();
      if (existingRounds > 0) {
        console.log(`⚠️  Ya existen ${existingRounds} jornadas en la base de datos.`);
        const readline = require('readline').createInterface({
          input: process.stdin,
          output: process.stdout
        });

        const answer = await new Promise(resolve => {
          readline.question('¿Deseas eliminarlas y recrearlas? (s/n): ', resolve);
        });
        readline.close();

        if (answer.toLowerCase() !== 's') {
          console.log('❌ Operación cancelada.');
          return;
        }

        console.log('🗑️  Eliminando jornadas existentes...');
        await prisma.round.deleteMany({});
        console.log('✅ Jornadas eliminadas.\n');
      }

      // Paso 2: Obtener configuración del campeonato
      console.log('📋 PASO 1: Obteniendo configuración del campeonato...');
      const config = await this.competitionConfigService.detectCompetitionType(
        this.leagueId,
        this.season
      );
      
      console.log(`   Tipo de campeonato: ${config.type}`);
      console.log(`   Fuente: ${config.source}`);
      if (config.phases && Array.isArray(config.phases)) {
        console.log(`   Fases detectadas: ${config.phases.join(', ')}`);
      }
      console.log();

      // Paso 3: Obtener todos los fixtures
      console.log('📊 PASO 2: Analizando fixtures existentes...');
      const fixtures = await prisma.fixture.findMany({
        orderBy: [
          { round: 'asc' },
          { date: 'asc' }
        ],
        include: {
          homeTeam: true,
          awayTeam: true
        }
      });

      console.log(`   Total fixtures: ${fixtures.length}`);
      
      if (fixtures.length === 0) {
        console.log('❌ No hay fixtures en la base de datos.');
        console.log('   Ejecuta primero el script de sincronización de fixtures.');
        return;
      }

      // Paso 4: Extraer jornadas únicas
      console.log('\n🔍 PASO 3: Extrayendo jornadas únicas...');
      const roundsMap = new Map();

      for (const fixture of fixtures) {
        if (!fixture.round) continue;

        if (!roundsMap.has(fixture.round)) {
          roundsMap.set(fixture.round, {
            name: fixture.round,
            fixtures: [],
            dates: []
          });
        }

        const roundData = roundsMap.get(fixture.round);
        roundData.fixtures.push(fixture);
        roundData.dates.push(new Date(fixture.date));
      }

      console.log(`   Jornadas únicas encontradas: ${roundsMap.size}`);

      // Paso 5: Determinar información de cada jornada
      console.log('\n📝 PASO 4: Creando registros de jornadas...');
      const roundsToCreate = [];
      let roundNumber = 0;

      for (const [roundName, data] of roundsMap) {
        roundNumber++;

        // Determinar fase (Apertura, Clausura, etc.)
        let phase = null;
        const nameLower = roundName.toLowerCase();
        if (nameLower.includes('apertura')) {
          phase = 'Apertura';
        } else if (nameLower.includes('clausura')) {
          phase = 'Clausura';
        }

        // Calcular fechas
        const startDate = new Date(Math.min(...data.dates));
        const endDate = new Date(Math.max(...data.dates));

        // Determinar estado
        const now = new Date();
        let status = 'PENDING'; // Por defecto

        const allFinished = data.fixtures.every(f => f.status === 'FT');
        const someStarted = data.fixtures.some(f => 
          f.status !== 'NS' && f.status !== 'TBD' && f.status !== 'PST'
        );
        const hasLive = data.fixtures.some(f => 
          ['LIVE', '1H', '2H', 'HT'].includes(f.status)
        );

        if (allFinished) {
          status = 'COMPLETED';
        } else if (hasLive || (someStarted && !allFinished)) {
          status = 'ACTIVE';
        } else if (endDate < now) {
          status = 'COMPLETED'; // Pasó la fecha y no hay live
        } else if (startDate <= now) {
          status = 'ACTIVE'; // En el rango de fechas
        }

        // Calcular estadísticas
        const totalMatches = data.fixtures.length;
        const completedMatches = data.fixtures.filter(f => f.status === 'FT').length;
        const totalGoals = data.fixtures
          .filter(f => f.status === 'FT')
          .reduce((sum, f) => sum + (f.homeScore || 0) + (f.awayScore || 0), 0);

        // Calcular deadline (1 hora antes del primer partido)
        const deadline = new Date(startDate);
        deadline.setHours(deadline.getHours() - 1);

        roundsToCreate.push({
          name: roundName,
          number: roundNumber,
          season: this.season,
          startDate: startDate,
          endDate: endDate,
          deadline: deadline,
          status: status
        });

        console.log(`   ✓ ${roundName}`);
        console.log(`     - Estado: ${status}`);
        console.log(`     - Partidos: ${completedMatches}/${totalMatches} completados`);
        console.log(`     - Goles: ${totalGoals}`);
        if (phase) console.log(`     - Fase: ${phase}`);
      }

      // Paso 6: Insertar en base de datos
      console.log(`\n💾 PASO 5: Guardando ${roundsToCreate.length} jornadas en la base de datos...`);
      
      const created = await prisma.round.createMany({
        data: roundsToCreate,
        skipDuplicates: true
      });

      console.log(`   ✅ ${created.count} jornadas creadas exitosamente.`);

      // Paso 7: Identificar jornada actual
      console.log('\n🎯 PASO 6: Identificando jornada actual...');
      
      const activeRound = await prisma.round.findFirst({
        where: { status: 'ACTIVE' },
        orderBy: { number: 'asc' }
      });

      const currentRound = activeRound || await prisma.round.findFirst({
        where: { status: 'PENDING' },
        orderBy: { number: 'asc' }
      });

      if (currentRound) {
        console.log(`   Jornada actual: ${currentRound.name}`);
        console.log(`   Estado: ${currentRound.status}`);
        console.log(`   Partidos completados: ${currentRound.completedMatches}/${currentRound.totalMatches}`);
      }

      // Paso 8: Resumen
      console.log('\n╔═══════════════════════════════════════════════════════╗');
      console.log('║  RESUMEN                                              ║');
      console.log('╚═══════════════════════════════════════════════════════╝\n');

      const summary = await this.getSummary();
      console.log(`   Total de jornadas: ${summary.total}`);
      console.log(`   Completadas: ${summary.completed}`);
      console.log(`   Activas: ${summary.active}`);
      console.log(`   Pendientes: ${summary.pending}`);
      
      if (config.type === 'apertura-clausura') {
        console.log(`\n   Jornadas Apertura: ${summary.apertura}`);
        console.log(`   Jornadas Clausura: ${summary.clausura}`);
      }

      console.log('\n✨ Proceso completado exitosamente.\n');

    } catch (error) {
      console.error('\n❌ Error en el proceso:', error);
      if (logger && typeof logger.error === 'function') {
        logger.error('Error populating rounds', { error: error.message, stack: error.stack });
      }
      throw error;
    } finally {
      await prisma.$disconnect();
    }
  }

  /**
   * Obtiene un resumen de las jornadas
   */
  async getSummary() {
    const [total, completed, active, pending, apertura, clausura] = await Promise.all([
      prisma.round.count(),
      prisma.round.count({ where: { status: 'COMPLETED' } }),
      prisma.round.count({ where: { status: 'ACTIVE' } }),
      prisma.round.count({ where: { status: 'PENDING' } }),
      prisma.round.count({ where: { phase: 'Apertura' } }),
      prisma.round.count({ where: { phase: 'Clausura' } })
    ]);

    return { total, completed, active, pending, apertura, clausura };
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  const service = new RoundPopulationService();
  service.execute()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

module.exports = RoundPopulationService;
