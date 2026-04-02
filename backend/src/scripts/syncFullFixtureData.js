/**
 * Script para sincronizar datos completos de fixtures:
 * - Todos los equipos de la liga
 * - Todos los jugadores de cada equipo
 * - Estadísticas de partidos (fixture statistics)
 * - Eventos de partidos (fixture events: goles, tarjetas, sustituciones)
 * 
 * Esto permitirá calcular PlayerRoundHistory automáticamente
 */

const { PrismaClient } = require('@prisma/client');
const axios = require('axios');
const { logger } = require('../utils/logger');
require('dotenv').config();

const prisma = new PrismaClient();

class FullFixtureDataSync {
  constructor(maxCallsPerDay = 95) {
    this.apiKey = process.env.API_FOOTBALL_KEY;
    this.leagueId = parseInt(process.env.LEAGUE_ID) || 344;
    this.season = parseInt(process.env.CURRENT_SEASON) || 2025;
    this.baseURL = 'https://v3.football.api-sports.io';
    this.apiCallCount = 0;
    this.maxCalls = maxCallsPerDay; // Límite configurable (dejamos margen de 5 llamadas)
    
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      headers: {
        'x-apisports-key': this.apiKey
      },
      timeout: 30000
    });
  }

  async makeApiCall(endpoint, params = {}) {
    if (this.apiCallCount >= this.maxCalls) {
      throw new Error(`Se alcanzó el límite de ${this.maxCalls} llamadas a la API`);
    }

    try {
      // ⏱️ IMPORTANTE: Delay de 6 segundos entre llamadas para respetar límite de 10 llamadas/minuto
      if (this.apiCallCount > 0) {
        console.log('   ⏳ Esperando 6 segundos... (límite: 10 llamadas/minuto)');
        await this.sleep(6000);
      }

      this.apiCallCount++;
      console.log(`\n📡 API Call #${this.apiCallCount}: ${endpoint}`);
      console.log('   Params:', JSON.stringify(params));
      
      const response = await this.axiosInstance.get(endpoint, { params });
      
      console.log(`   ✓ Response: ${response.data.response?.length || 0} items`);
      
      return response.data.response;
    } catch (error) {
      console.error(`   ✗ Error en ${endpoint}:`, error.message);
      throw error;
    }
  }

  // Función helper para sleep
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async syncTeams() {
    console.log('\n╔═══════════════════════════════════════════════════════╗');
    console.log('║  PASO 1: Sincronizar TODOS los equipos               ║');
    console.log('╚═══════════════════════════════════════════════════════╝\n');

    try {
      const teamsData = await this.makeApiCall('/teams', {
        league: this.leagueId,
        season: this.season
      });

      console.log(`\n📊 Equipos obtenidos de la API: ${teamsData.length}`);

      for (const teamData of teamsData) {
        const team = teamData.team;
        
        await prisma.team.upsert({
          where: { apiId: team.id },
          update: {
            name: team.name,
            logo: team.logo,
            founded: team.founded,
            venue: teamData.venue?.name,
            city: teamData.venue?.city
          },
          create: {
            apiId: team.id,
            name: team.name,
            code: team.code || team.name.substring(0, 3).toUpperCase(),
            logo: team.logo,
            country: team.country,
            founded: team.founded,
            venue: teamData.venue?.name,
            city: teamData.venue?.city,
            leagueId: this.leagueId
          }
        });

        console.log(`   ✓ ${team.name}`);
      }

      const totalTeams = await prisma.team.count();
      console.log(`\n✅ Total equipos en BD: ${totalTeams}`);

      return teamsData;
    } catch (error) {
      console.error('❌ Error sincronizando equipos:', error.message);
      throw error;
    }
  }

  async syncPlayers() {
    console.log('\n╔═══════════════════════════════════════════════════════╗');
    console.log('║  PASO 2: Sincronizar TODOS los jugadores             ║');
    console.log('╚═══════════════════════════════════════════════════════╝\n');

    try {
      const teams = await prisma.team.findMany({
        where: { leagueId: this.leagueId }
      });

      console.log(`\n📊 Sincronizando jugadores de ${teams.length} equipos...\n`);

      let totalPlayers = 0;
      let skippedTeams = 0;

      for (const team of teams) {
        console.log(`\n🔹 ${team.name} (API ID: ${team.apiId})`);

        try {
          // Verificar si el equipo ya tiene jugadores
          const existingPlayers = await prisma.player.count({
            where: { teamId: team.id }
          });

          if (existingPlayers > 15) {
            console.log(`   ⏭️  Ya tiene ${existingPlayers} jugadores - Saltando`);
            skippedTeams++;
            totalPlayers += existingPlayers;
            continue;
          }

          const playersData = await this.makeApiCall('/players', {
            team: team.apiId,
            season: this.season,
            league: this.leagueId
          });

          if (!playersData || playersData.length === 0) {
            console.log('   ⚠️  No se encontraron jugadores');
            continue;
          }

          let teamPlayersAdded = 0;

          for (const playerData of playersData) {
            const player = playerData.player;
            const statistics = playerData.statistics?.[0] || {};

            const position = this.mapPosition(statistics.games?.position);
            if (!position) continue;

            await prisma.player.upsert({
              where: { apiId: player.id },
              update: {
                name: player.name,
                firstName: player.firstname,
                lastName: player.lastname,
                age: player.age,
                photo: player.photo,
                nationality: player.nationality,
                height: player.height,
                weight: player.weight,
                position: position,
                
                appearances: statistics.games?.appearences || 0,
                minutesPlayed: statistics.games?.minutes || 0,
                goals: statistics.goals?.total || 0,
                assists: statistics.goals?.assists || 0,
                yellowCards: statistics.cards?.yellow || 0,
                redCards: statistics.cards?.red || 0,
                
                form: parseFloat(statistics.games?.rating || 0),
                totalPoints: 0
              },
              create: {
                apiId: player.id,
                teamId: team.id,
                name: player.name,
                firstName: player.firstname,
                lastName: player.lastname,
                age: player.age,
                photo: player.photo,
                nationality: player.nationality,
                height: player.height,
                weight: player.weight,
                position: position,
                number: statistics.games?.number,
                
                price: this.calculateInitialPrice(statistics),
                currentPrice: this.calculateInitialPrice(statistics),
                
                appearances: statistics.games?.appearences || 0,
                minutesPlayed: statistics.games?.minutes || 0,
                goals: statistics.goals?.total || 0,
                assists: statistics.goals?.assists || 0,
                yellowCards: statistics.cards?.yellow || 0,
                redCards: statistics.cards?.red || 0,
                
                form: parseFloat(statistics.games?.rating || 0),
                totalPoints: 0
              }
            });

            teamPlayersAdded++;
          }

          totalPlayers += teamPlayersAdded;
          console.log(`   ✓ ${teamPlayersAdded} jugadores procesados`);

          await this.sleep(500);

        } catch (error) {
          console.error(`   ✗ Error procesando ${team.name}:`, error.message);
        }
      }

      console.log(`\n✅ Total jugadores sincronizados: ${totalPlayers}`);
      console.log(`   Equipos saltados (ya tenían jugadores): ${skippedTeams}`);

      return totalPlayers;
    } catch (error) {
      console.error('❌ Error sincronizando jugadores:', error.message);
      throw error;
    }
  }

  async syncFixtureData() {
    console.log('\n╔═══════════════════════════════════════════════════════╗');
    console.log('║  PASO 4: Sincronizar datos de fixtures               ║');
    console.log('║  Estrategia: Stats (antiguos) → Events (recientes)   ║');
    console.log('╚═══════════════════════════════════════════════════════╝\n');

    try {
      const fixtures = await prisma.fixture.findMany({
        where: {
          status: 'FT'
        },
        orderBy: { date: 'asc' } // Procesar de más antiguo a más reciente
      });

      console.log(`\n📊 Fixtures finalizados: ${fixtures.length}`);
      console.log('   💡 Intentando obtener player stats primero, luego events como fallback\n');

      let statsCount = 0;
      let eventsCount = 0;
      let processedCount = 0;
      let skippedCount = 0;

      for (const fixture of fixtures) {
        // VERIFICAR LÍMITE DE API CALLS
        if (this.apiCallCount >= this.maxCalls) {
          console.log(`\n⚠️  LÍMITE DE LLAMADAS ALCANZADO (${this.apiCallCount}/${this.maxCalls})`);
          console.log(`   Fixtures procesados: ${processedCount}/${fixtures.length}`);
          console.log(`   Fixtures restantes: ${fixtures.length - processedCount - skippedCount}`);
          console.log(`\n💡 Ejecuta el script nuevamente mañana para continuar.\n`);
          break;
        }

        try {
          // Verificar si ya tiene datos (stats o eventos)
          const [existingStats, existingEvents] = await Promise.all([
            prisma.playerStats.count({ where: { fixtureId: fixture.id } }),
            prisma.fixtureEvent.count({ where: { fixtureId: fixture.id } })
          ]);

          if (existingStats > 0 || existingEvents > 0) {
            console.log(`   ⏭️  Fixture ${fixture.apiId} - Ya tiene datos (${existingStats} stats, ${existingEvents} events)`);
            skippedCount++;
            continue;
          }

          console.log(`\n🔹 Fixture ${processedCount + 1}/${fixtures.length}: API ID ${fixture.apiId}`);
          console.log(`   📅 ${fixture.date.toISOString().split('T')[0]} | Round: ${fixture.round}`);
          console.log(`   Llamadas usadas: ${this.apiCallCount}/${this.maxCalls}`);

          // INTENTO 1: Obtener player stats (más completo, disponible en fixtures antiguos)
          const statsData = await this.makeApiCall('/fixtures/players', {
            fixture: fixture.apiId
          });

          if (statsData && statsData.length > 0) {
            // Procesar player stats
            let fixtureStatsCount = 0;
            for (const teamData of statsData) {
              const team = await prisma.team.findFirst({
                where: { apiId: teamData.team.id }
              });
              if (!team) continue;

              for (const playerData of teamData.players) {
                try {
                  const player = await prisma.player.findFirst({
                    where: { apiId: playerData.player.id }
                  });
                  if (!player) continue;

                  const stats = playerData.statistics[0];
                  
                  await prisma.playerStats.create({
                    data: {
                      playerId: player.id,
                      fixtureId: fixture.id,
                      minutesPlayed: stats.games?.minutes || 0,
                      goals: stats.goals?.total || 0,
                      assists: stats.goals?.assists || 0,
                      yellowCards: stats.cards?.yellow || 0,
                      redCards: stats.cards?.red || 0,
                      ownGoals: stats.goals?.conceded || 0,
                      penaltiesMissed: stats.penalty?.missed || 0,
                      saves: stats.goals?.saves || 0,
                      cleanSheet: (stats.goals?.conceded || 0) === 0 && (stats.games?.minutes || 0) >= 60,
                      tackles: stats.tackles?.total || 0,
                      interceptions: stats.tackles?.interceptions || 0,
                      blocks: stats.tackles?.blocks || 0,
                      fantasyPoints: 0
                    }
                  });

                  fixtureStatsCount++;
                } catch (error) {
                  console.log(`     ✗ Error guardando stats: ${error.message}`);
                }
              }
            }

            console.log(`   ✓ ${fixtureStatsCount} player stats guardados`);
            statsCount += fixtureStatsCount;
            processedCount++;
            continue;
          }

          // INTENTO 2: Si no hay stats, intentar obtener eventos
          console.log('   ⚠️  No hay stats, intentando eventos...');
          
          const eventsData = await this.makeApiCall('/fixtures/events', {
            fixture: fixture.apiId
          });

          if (!eventsData || eventsData.length === 0) {
            console.log('   ⚠️  No hay eventos disponibles tampoco');
            processedCount++;
            continue;
          }

          // Procesar cada evento
          let fixtureEventsCount = 0;
          for (const event of eventsData) {
            try {
              // Buscar el jugador por apiId
              const player = event.player?.id ? await prisma.player.findFirst({
                where: { apiId: event.player.id }
              }) : null;

              // Buscar el equipo por apiId
              const team = await prisma.team.findFirst({
                where: { apiId: event.team.id }
              });

              if (!team) continue;

              // Mapear el tipo de evento
              const eventType = this.mapEventType(event.type, event.detail);
              if (!eventType) continue; // Ignorar eventos no soportados (VAR, etc.)

              await prisma.fixtureEvent.create({
                data: {
                  fixtureId: fixture.id,
                  teamId: team.apiId,  // Usar apiId (Int), no id (String)
                  playerId: player?.apiId,  // Usar apiId (Int), no id (String)
                  minute: event.time.elapsed,
                  type: eventType,
                  detail: event.detail,
                }
              });

              fixtureEventsCount++;
              fixtureEventsCount++;
              eventsCount++;
            } catch (error) {
              console.error(`     ✗ Error guardando evento:`, error.message);
            }
          }

          console.log(`   ✓ ${fixtureEventsCount} eventos guardados`);
          processedCount++;

          // Pausa breve
          await this.sleep(200);

        } catch (error) {
          console.error(`   ✗ Error en fixture ${fixture.apiId}:`, error.message);
          processedCount++;
        }
      }

      console.log(`\n✅ Resumen de sincronización:`);
      console.log(`   Total player stats guardados: ${statsCount}`);
      console.log(`   Total eventos guardados: ${eventsCount}`);
      console.log(`   Fixtures procesados: ${processedCount}`);
      console.log(`   Fixtures saltados (ya tenían datos): ${skippedCount}`);
      console.log(`   Fixtures restantes: ${fixtures.length - processedCount - skippedCount}`);

      return { statsCount, eventsCount };
    } catch (error) {
      console.error('❌ Error sincronizando eventos:', error.message);
      throw error;
    }
  }

  // Helpers
  mapEventType(apiType, detail) {
    // Mapear tipos de eventos de la API a nuestro enum EventType
    const type = apiType.toLowerCase();
    const detailLower = (detail || '').toLowerCase();

    // Goals
    if (type === 'goal') {
      if (detailLower.includes('own')) return 'OWN_GOAL';
      if (detailLower.includes('penalty')) return 'PENALTY';
      return 'GOAL';
    }

    // Cards
    if (type === 'card') {
      if (detailLower.includes('yellow')) return 'YELLOW_CARD';
      if (detailLower.includes('red')) return 'RED_CARD';
      return 'YELLOW_CARD'; // Default a yellow
    }

    // Substitutions
    if (type === 'subst') return 'SUBSTITUTION';

    // VAR y otros - ignorar por ahora
    return null;
  }

  mapPosition(apiPosition) {
    if (!apiPosition) return null;
    
    const positionMap = {
      'Goalkeeper': 'GOALKEEPER',
      'Defender': 'DEFENDER',
      'Midfielder': 'MIDFIELDER',
      'Attacker': 'FORWARD',
      'Forward': 'FORWARD'
    };

    return positionMap[apiPosition] || null;
  }

  calculateInitialPrice(statistics) {
    // Precio base de 5M
    let price = 5.0;

    // +0.5M por cada 5 partidos jugados
    const appearances = statistics.games?.appearences || 0;
    price += (appearances / 5) * 0.5;

    // +1M por cada 2 goles
    const goals = statistics.goals?.total || 0;
    price += (goals / 2) * 1.0;

    // +0.5M por cada 3 asistencias
    const assists = statistics.goals?.assists || 0;
    price += (assists / 3) * 0.5;

    // +0.5M por rating alto
    const rating = parseFloat(statistics.games?.rating || 0);
    if (rating >= 7.5) price += 1.0;
    else if (rating >= 7.0) price += 0.5;

    // Máximo 15M, mínimo 4M
    return Math.min(15, Math.max(4, Math.round(price * 10) / 10));
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async waitForUserConfirmation() {
    return new Promise((resolve) => {
      const readline = require('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });

      rl.question('', () => {
        rl.close();
        resolve();
      });
    });
  }

  async analyzeCurrent() {
    console.log('\n╔═══════════════════════════════════════════════════════╗');
    console.log('║  ANÁLISIS DE DATOS ACTUALES EN BASE DE DATOS        ║');
    console.log('╚═══════════════════════════════════════════════════════╝\n');

    try {
      // Contar datos actuales
      const [
        teamsCount,
        playersCount,
        fixturesCount,
        fixturesFinishedCount,
        fixtureEventsCount,
        playerStatsCount
      ] = await Promise.all([
        prisma.team.count(),
        prisma.player.count(),
        prisma.fixture.count(),
        prisma.fixture.count({ where: { status: 'FT' } }),
        prisma.fixtureEvent.count(),
        prisma.playerStats.count()
      ]);

      console.log('📊 DATOS ACTUALES:\n');
      console.log(`   ⚽ Equipos: ${teamsCount}`);
      console.log(`   👥 Jugadores: ${playersCount}`);
      console.log(`   📅 Fixtures totales: ${fixturesCount}`);
      console.log(`   ✅ Fixtures finalizados: ${fixturesFinishedCount}`);
      console.log(`   🎯 Eventos de fixtures: ${fixtureEventsCount}`);
      console.log(`   📊 PlayerStats: ${playerStatsCount}\n`);

      // Análisis detallado
      const analysis = {
        needsTeams: teamsCount < 16,
        needsPlayers: playersCount < 200, // Esperamos ~300-400 jugadores
        fixturesWithoutEvents: 0
      };

      // Verificar fixtures sin eventos
      const fixturesWithEvents = await prisma.fixture.findMany({
        where: {
          status: 'FT',
          events: {
            some: {}
          }
        },
        select: { id: true }
      });

      analysis.fixturesWithoutEvents = fixturesFinishedCount - fixturesWithEvents.length;

      // Verificar fixtures sin stats
      const fixturesWithStats = await prisma.fixture.findMany({
        where: {
          status: 'FT',
          playerStats: {
            some: {}
          }
        },
        select: { id: true }
      });

      analysis.fixturesWithoutStats = fixturesFinishedCount - fixturesWithStats.length;

      console.log('🔍 ANÁLISIS DE FALTANTES:\n');
      console.log(`   ${analysis.needsTeams ? '❌' : '✅'} Equipos: ${analysis.needsTeams ? 'Incompletos' : 'Completos'}`);
      console.log(`   ${analysis.needsPlayers ? '❌' : '✅'} Jugadores: ${analysis.needsPlayers ? 'Incompletos' : 'Completos'}`);
      console.log(`   ${analysis.fixturesWithoutEvents > 0 ? '❌' : '✅'} Fixtures sin eventos: ${analysis.fixturesWithoutEvents}`);
      console.log(`   ${analysis.fixturesWithoutStats > 0 ? '❌' : '✅'} Fixtures sin stats: ${analysis.fixturesWithoutStats}\n`);

      // Estimación de llamadas necesarias
      const estimatedCalls = Math.max(analysis.fixturesWithoutEvents, analysis.fixturesWithoutStats);

      console.log('📡 ESTIMACIÓN DE LLAMADAS A LA API:\n');
      console.log(`   Fixtures sin datos: ${estimatedCalls}`);
      console.log(`   💡 Estrategia: Intentar stats primero (antiguos), luego events (recientes)`);
      console.log(`   ─────────────────────────────────────`);
      console.log(`   TOTAL ESTIMADO: ${estimatedCalls} llamadas`);
      console.log(`   LÍMITE HOY: ${this.maxCalls} llamadas\n`);

      if (estimatedCalls > this.maxCalls) {
        console.log('⚠️  ADVERTENCIA: Las llamadas estimadas exceden el límite diario!');
        console.log('   Se recomienda ejecutar en múltiples días.\n');
      }

      return analysis;

    } catch (error) {
      console.error('❌ Error en análisis:', error.message);
      throw error;
    }
  }

  async execute() {
    const startTime = Date.now();

    try {
      console.log('\n╔═══════════════════════════════════════════════════════╗');
      console.log('║                                                       ║');
      console.log('║     SINCRONIZACIÓN COMPLETA DE DATOS DE FIXTURES     ║');
      console.log('║                                                       ║');
      console.log('╚═══════════════════════════════════════════════════════╝\n');

      console.log(`📅 Liga: ${this.leagueId}`);
      console.log(`📅 Temporada: ${this.season}`);
      console.log(`🔑 API Key: ${this.apiKey?.substring(0, 10)}...`);
      console.log(`⚠️  Límite de llamadas: ${this.maxCalls} por día\n`);

      // PASO 0: Análisis de datos actuales
      const analysis = await this.analyzeCurrent();

      // Preguntar confirmación
      console.log('═══════════════════════════════════════════════════════\n');
      console.log(`📋 PLAN PARA HOY (DÍA 1):`);
      console.log(`   - Sincronizar eventos de fixtures`);
      console.log(`   - Límite: ${this.maxCalls} llamadas`);
      console.log(`   - Fixtures sin eventos: ${analysis.fixturesWithoutEvents}`);
      console.log(`\n⚠️  ¿Deseas continuar?`);
      console.log('   Presiona Ctrl+C para cancelar o Enter para continuar...\n');
      
      await this.waitForUserConfirmation();

      // Solo ejecutar sincronización de eventos
      console.log('\n╔═══════════════════════════════════════════════════════╗');
      console.log('║              DÍA 1: EVENTOS DE FIXTURES               ║');
      console.log('╚═══════════════════════════════════════════════════════╝\n');

      await this.syncFixtureData();

      // Resumen final
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

      console.log('\n╔═══════════════════════════════════════════════════════╗');
      console.log('║                    RESUMEN FINAL                      ║');
      console.log('╚═══════════════════════════════════════════════════════╝\n');

      const teams = await prisma.team.count();
      const players = await prisma.player.count();
      const fixtures = await prisma.fixture.count({ where: { status: 'FT' } });
      const events = await prisma.fixtureEvent.count();
      const playerStats = await prisma.playerStats.count();

      console.log(`📊 Equipos en BD: ${teams}`);
      console.log(`👥 Jugadores en BD: ${players}`);
      console.log(`⚽ Fixtures finalizados: ${fixtures}`);
      console.log(`🎯 Eventos: ${events}`);
      console.log(`📊 PlayerStats: ${playerStats}`);
      console.log(`📡 Llamadas a API: ${this.apiCallCount}/${this.maxCalls}`);
      console.log(`⏱️  Tiempo total: ${elapsed}s`);

      console.log('\n✅ Sincronización completada exitosamente!\n');

    } catch (error) {
      console.error('\n❌ Error fatal:', error.message);
      console.error(error.stack);
    } finally {
      await prisma.$disconnect();
    }
  }
}

// Ejecutar
const sync = new FullFixtureDataSync();
sync.execute();
