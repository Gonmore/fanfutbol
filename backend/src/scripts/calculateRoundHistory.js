/**
 * Script para calcular y poblar PlayerRoundHistory
 * 
 * Procesa todos los fixtures que tienen datos (PlayerStats o Events)
 * y genera el historial de puntos por jugador por jornada.
 * 
 * NO USA API - Solo procesa datos existentes en BD
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

class RoundHistoryCalculator {
  constructor() {
    this.processedFixtures = 0;
    this.createdRecords = 0;
    this.updatedPlayers = 0;
    this.errors = [];
  }

  /**
   * Calcula puntos fantasy desde PlayerStats
   */
  calculatePointsFromStats(stats, position, cleanSheet) {
    let points = 0;

    // Punto base por aparecer
    if (stats.minutesPlayed > 0) {
      points += 1;
    }

    // Bonus por jugar 60+ minutos
    if (stats.minutesPlayed >= 60) {
      points += 1;
    }

    // Puntos por goles (según posición)
    const goalPoints = {
      GOALKEEPER: 10,
      DEFENDER: 8,
      MIDFIELDER: 6,
      FORWARD: 5
    };
    points += stats.goals * (goalPoints[position] || 5);

    // Puntos por asistencias
    points += stats.assists * 3;

    // Penalizaciones por tarjetas
    points -= stats.yellowCards * 1;
    points -= stats.redCards * 3;

    // Penalizaciones por autogoles y penales fallados
    points -= stats.ownGoals * 2;
    points -= stats.penaltiesMissed * 3;

    // Bonus de clean sheet para porteros y defensas
    if ((position === 'GOALKEEPER' || position === 'DEFENDER') && 
        cleanSheet && stats.minutesPlayed >= 60) {
      points += position === 'GOALKEEPER' ? 5 : 4;
    }

    // Bonus por salvadas (porteros, 1 punto cada 3)
    if (position === 'GOALKEEPER' && stats.saves > 0) {
      points += Math.floor(stats.saves / 3);
    }

    // Bonus por acciones defensivas (1 punto cada 3)
    if (position === 'DEFENDER' || position === 'MIDFIELDER') {
      const defensiveActions = (stats.tackles || 0) + 
                             (stats.interceptions || 0) + 
                             (stats.blocks || 0);
      points += Math.floor(defensiveActions / 3);
    }

    return Math.round(points * 10) / 10; // Redondear a 1 decimal
  }

  /**
   * Extrae el número de round del string (ej: "Apertura - 1" -> 1)
   */
  extractRoundNumber(roundString) {
    if (!roundString) return null;
    const match = roundString.match(/(\d+)$/);
    return match ? parseInt(match[1]) : null;
  }

  /**
   * Procesa fixtures con PlayerStats
   */
  async processFixturesWithStats() {
    console.log('\n📊 Procesando fixtures con PlayerStats...\n');

    const fixtures = await prisma.fixture.findMany({
      where: {
        status: 'FT',
        playerStats: {
          some: {}
        }
      },
      include: {
        playerStats: {
          include: {
            player: true
          }
        },
        homeTeam: true,
        awayTeam: true
      },
      orderBy: {
        date: 'asc'
      }
    });

    console.log(`   Encontrados ${fixtures.length} fixtures con PlayerStats`);

    for (const fixture of fixtures) {
      try {
        const roundNumber = this.extractRoundNumber(fixture.round);
        if (!roundNumber) {
          console.log(`   ⚠️  Fixture ${fixture.apiId} - Round inválido: ${fixture.round}`);
          continue;
        }

        // Determinar clean sheets
        const homeCleanSheet = fixture.awayScore === 0;
        const awayCleanSheet = fixture.homeScore === 0;

        let recordsThisFixture = 0;

        for (const stats of fixture.playerStats) {
          if (stats.minutesPlayed === 0) continue; // Ignorar jugadores sin minutos

          // Determinar si tuvo clean sheet
          const isHomeTeam = stats.player.teamId === fixture.homeTeamId;
          const cleanSheet = isHomeTeam ? homeCleanSheet : awayCleanSheet;

          // Calcular puntos
          const fantasyPoints = this.calculatePointsFromStats(
            stats,
            stats.player.position,
            cleanSheet
          );

          // Crear o actualizar registro en player_round_history
          await prisma.playerRoundHistory.upsert({
            where: {
              playerId_fixtureId: {
                playerId: stats.playerId,
                fixtureId: fixture.id
              }
            },
            create: {
              playerId: stats.playerId,
              round: fixture.round, // String completo "Apertura - 1"
              season: 2025,
              fixtureId: fixture.id,
              minutesPlayed: stats.minutesPlayed,
              goals: stats.goals,
              assists: stats.assists,
              yellowCards: stats.yellowCards,
              redCards: stats.redCards,
              ownGoals: stats.ownGoals || 0,
              saves: stats.saves || 0,
              cleanSheet: cleanSheet && stats.minutesPlayed >= 60,
              points: fantasyPoints,
              calculatedFrom: 'PLAYER_STATS'
            },
            update: {
              round: fixture.round,
              minutesPlayed: stats.minutesPlayed,
              goals: stats.goals,
              assists: stats.assists,
              yellowCards: stats.yellowCards,
              redCards: stats.redCards,
              ownGoals: stats.ownGoals || 0,
              saves: stats.saves || 0,
              cleanSheet: cleanSheet && stats.minutesPlayed >= 60,
              points: fantasyPoints,
              calculatedFrom: 'PLAYER_STATS',
              calculatedAt: new Date()
            }
          });

          recordsThisFixture++;
        }

        console.log(`   ✓ Fixture ${fixture.apiId} | Round ${roundNumber} | ${recordsThisFixture} jugadores`);
        this.processedFixtures++;
        this.createdRecords += recordsThisFixture;

      } catch (error) {
        console.error(`   ✗ Error en fixture ${fixture.apiId}:`, error.message);
        this.errors.push({ fixtureId: fixture.id, error: error.message });
      }
    }
  }

  /**
   * Procesa fixtures con Events (cuando no hay PlayerStats)
   * MEJORADO: Incluye cálculo de porteros basado en el score del partido
   */
  async processFixturesWithEvents() {
    console.log('\n🎯 Procesando fixtures con Events...\n');

    const fixtures = await prisma.fixture.findMany({
      where: {
        status: 'FT',
        events: {
          some: {}
        },
        playerStats: {
          none: {} // Solo fixtures SIN PlayerStats
        }
      },
      include: {
        events: true,
        homeTeam: true,
        awayTeam: true
      },
      orderBy: {
        date: 'asc'
      }
    });

    console.log(`   Encontrados ${fixtures.length} fixtures con Events (sin stats)`);

    for (const fixture of fixtures) {
      try {
        const roundNumber = this.extractRoundNumber(fixture.round);
        if (!roundNumber) {
          console.log(`   ⚠️  Fixture ${fixture.apiId} - Round inválido: ${fixture.round}`);
          continue;
        }

        // Agrupar eventos por jugador
        const playerEvents = {};
        
        // Rastrear sustituciones para identificar titulares
        const substitutedPlayers = new Set(); // Jugadores que salieron
        const playersWhoEntered = new Set(); // Jugadores que entraron

        for (const event of fixture.events) {
          if (!event.playerId) continue;

          if (!playerEvents[event.playerId]) {
            playerEvents[event.playerId] = {
              goals: 0,
              assists: 0,
              penaltyGoals: 0,
              ownGoals: 0,
              yellowCards: 0,
              redCards: 0,
              penaltiesMissed: 0,
              substitutionMinute: null,
              enteredAsSubstitute: false,
              lastEventMinute: 0,
              teamId: event.teamId
            };
          }

          const stats = playerEvents[event.playerId];

          switch (event.type) {
            case 'GOAL':
              if (event.detail?.includes('Own')) {
                stats.ownGoals++;
              } else if (event.detail?.includes('Penalty')) {
                stats.penaltyGoals++;
                stats.goals++;
              } else {
                stats.goals++;
              }
              break;

            case 'ASSIST':
              stats.assists++;
              break;

            case 'YELLOW_CARD':
              stats.yellowCards++;
              break;

            case 'RED_CARD':
              stats.redCards++;
              break;

            case 'SUBSTITUTION':
              // El jugador con playerId es quien SALE
              stats.substitutionMinute = event.minute;
              substitutedPlayers.add(event.playerId);
              break;

            case 'PENALTY':
              if (event.detail?.includes('Missed') || event.detail?.includes('Saved')) {
                stats.penaltiesMissed++;
              }
              break;
          }

          if (event.minute > stats.lastEventMinute) {
            stats.lastEventMinute = event.minute;
          }
        }

        // NUEVO: Identificar porteros titulares basado en equipos y sustituciones
        const homeGoalkeepers = await prisma.player.findMany({
          where: {
            teamId: fixture.homeTeamId,
            position: 'GOALKEEPER'
          }
        });

        const awayGoalkeepers = await prisma.player.findMany({
          where: {
            teamId: fixture.awayTeamId,
            position: 'GOALKEEPER'
          }
        });

        // Agregar porteros si no están en eventos (generalmente no aparecen)
        for (const gk of [...homeGoalkeepers, ...awayGoalkeepers]) {
          const gkApiId = gk.apiId.toString();
          
          // Si el portero fue sustituido, lo tenemos en eventos
          if (substitutedPlayers.has(gkApiId)) {
            continue; // Ya está en playerEvents
          }

          // Si no está en eventos, probablemente jugó todo el partido
          if (!playerEvents[gkApiId]) {
            playerEvents[gkApiId] = {
              goals: 0,
              assists: 0,
              penaltyGoals: 0,
              ownGoals: 0,
              yellowCards: 0,
              redCards: 0,
              penaltiesMissed: 0,
              substitutionMinute: null,
              enteredAsSubstitute: false,
              lastEventMinute: 90,
              teamId: gk.teamId,
              isInferredGoalkeeper: true // Marca que lo inferimos
            };
          }
        }

        let recordsThisFixture = 0;

        // Calcular puntos para cada jugador
        for (const [playerApiId, stats] of Object.entries(playerEvents)) {
          const player = await prisma.player.findFirst({
            where: { apiId: parseInt(playerApiId) }
          });

          if (!player) continue;

          // Inferir minutos jugados
          let minutesPlayed = 90; // Por defecto todo el partido
          
          if (stats.substitutionMinute) {
            // Si fue sustituido, jugó hasta ese minuto
            minutesPlayed = stats.substitutionMinute;
          } else if (stats.enteredAsSubstitute) {
            // Si entró como sustituto, calculamos desde cuándo entró
            minutesPlayed = 90 - (stats.lastEventMinute || 0);
          } else if (stats.lastEventMinute > 0) {
            // Si no fue sustituido y tiene eventos, jugó todo
            minutesPlayed = 90;
          }

          // Determinar clean sheet basado en el SCORE del partido
          const isHomeTeam = player.teamId === fixture.homeTeamId;
          const goalsReceived = isHomeTeam ? (fixture.awayScore || 0) : (fixture.homeScore || 0);
          const cleanSheet = goalsReceived === 0 && minutesPlayed >= 60;

          // Calcular puntos
          let points = 0;

          // Base: 1 punto por aparecer
          if (minutesPlayed > 0) {
            points += 1;
          }

          // Bonus por jugar 60+ minutos
          if (minutesPlayed >= 60) {
            points += 1;
          }

          // Puntos por goles (según posición)
          const goalPoints = {
            GOALKEEPER: 10,
            DEFENDER: 8,
            MIDFIELDER: 6,
            FORWARD: 5
          };
          points += stats.goals * (goalPoints[player.position] || 5);

          // Puntos por asistencias
          points += (stats.assists || 0) * 3;

          // NUEVO: Clean Sheet para porteros y defensas
          if ((player.position === 'GOALKEEPER' || player.position === 'DEFENDER') && cleanSheet) {
            points += player.position === 'GOALKEEPER' ? 5 : 4;
          }

          // Penalizaciones
          points -= stats.yellowCards * 1;
          points -= stats.redCards * 3;
          points -= (stats.ownGoals || 0) * 2;
          points -= (stats.penaltiesMissed || 0) * 3;

          // NUEVO: Bonus por penales salvados (porteros)
          // Si el rival falló penales y el portero jugó 60+, asumimos que los salvó
          if (player.position === 'GOALKEEPER' && minutesPlayed >= 60) {
            const rivalPenaltiesMissed = Object.entries(playerEvents)
              .filter(([apiId, s]) => {
                const sameTeam = s.teamId === stats.teamId;
                return !sameTeam && (s.penaltiesMissed || 0) > 0;
              })
              .reduce((sum, [_, s]) => sum + (s.penaltiesMissed || 0), 0);
            
            if (rivalPenaltiesMissed > 0) {
              points += rivalPenaltiesMissed * 2; // 2 puntos por penal salvado
            }
          }

          // Crear o actualizar registro
          await prisma.playerRoundHistory.upsert({
            where: {
              playerId_fixtureId: {
                playerId: player.id,
                fixtureId: fixture.id
              }
            },
            create: {
              playerId: player.id,
              round: fixture.round, // String completo "Apertura - 1"
              season: 2025,
              fixtureId: fixture.id,
              minutesPlayed: minutesPlayed,
              goals: stats.goals,
              assists: stats.assists || 0,
              yellowCards: stats.yellowCards,
              redCards: stats.redCards,
              ownGoals: stats.ownGoals || 0,
              saves: 0,
              cleanSheet: cleanSheet,
              points: points,
              calculatedFrom: 'FIXTURE_EVENTS'
            },
            update: {
              round: fixture.round,
              minutesPlayed: minutesPlayed,
              goals: stats.goals,
              yellowCards: stats.yellowCards,
              redCards: stats.redCards,
              ownGoals: stats.ownGoals || 0,
              cleanSheet: cleanSheet,
              points: points,
              calculatedFrom: 'FIXTURE_EVENTS',
              calculatedAt: new Date()
            }
          });

          recordsThisFixture++;
        }

        console.log(`   ✓ Fixture ${fixture.apiId} | Round ${roundNumber} | ${recordsThisFixture} jugadores (desde eventos)`);
        this.processedFixtures++;
        this.createdRecords += recordsThisFixture;

      } catch (error) {
        console.error(`   ✗ Error en fixture ${fixture.apiId}:`, error.message);
        this.errors.push({ fixtureId: fixture.id, error: error.message });
      }
    }
  }

  /**
   * Actualiza totalPoints y form de todos los jugadores
   */
  async updatePlayerTotals() {
    console.log('\n👥 Actualizando puntos totales de jugadores...\n');

    const players = await prisma.player.findMany({
      include: {
        roundHistory: {
          orderBy: {
            round: 'desc'
          }
        }
      }
    });

    for (const player of players) {
      if (player.roundHistory.length === 0) continue;

      try {
        // Calcular puntos totales (usar 'points' no 'fantasyPoints')
        const totalPoints = player.roundHistory.reduce(
          (sum, history) => sum + (history.points || 0),
          0
        );

        // Calcular form (últimos 5 partidos)
        const last5Games = player.roundHistory.slice(0, 5);
        const form = last5Games.length > 0
          ? last5Games.reduce((sum, h) => sum + (h.points || 0), 0) / last5Games.length
          : 0;

        // Validar que los valores no sean NaN
        const validTotalPoints = isNaN(totalPoints) ? 0 : Math.round(totalPoints);
        const validForm = isNaN(form) ? 0 : Math.round(form * 10) / 10;

        // Actualizar jugador (solo campos que existen en el schema)
        await prisma.player.update({
          where: { id: player.id },
          data: {
            totalPoints: validTotalPoints,
            form: validForm
          }
        });

        this.updatedPlayers++;

        if (this.updatedPlayers % 50 === 0) {
          console.log(`   Procesados ${this.updatedPlayers} jugadores...`);
        }

      } catch (error) {
        console.error(`   ✗ Error actualizando jugador ${player.name}:`, error.message);
        this.errors.push({ playerId: player.id, error: error.message });
      }
    }

    console.log(`\n   ✓ ${this.updatedPlayers} jugadores actualizados`);
  }

  /**
   * Muestra estadísticas finales
   */
  async showStatistics() {
    console.log('\n╔═══════════════════════════════════════════════════════╗');
    console.log('║              ESTADÍSTICAS FINALES                     ║');
    console.log('╚═══════════════════════════════════════════════════════╝\n');

    const [
      totalRecords,
      totalPlayers,
      totalRounds,
      topScorers
    ] = await Promise.all([
      prisma.playerRoundHistory.count(),
      prisma.player.count({
        where: {
          roundHistory: {
            some: {}
          }
        }
      }),
      prisma.playerRoundHistory.groupBy({
        by: ['round'],
        _count: true
      }),
      prisma.player.findMany({
        where: {
          totalPoints: {
            gt: 0
          }
        },
        orderBy: {
          totalPoints: 'desc'
        },
        take: 5,
        include: {
          team: true
        }
      })
    ]);

    console.log('📊 DATOS GENERADOS:\n');
    console.log(`   Total registros en player_round_history: ${totalRecords}`);
    console.log(`   Jugadores con historial: ${totalPlayers}`);
    console.log(`   Rounds con datos: ${totalRounds.length}`);

    console.log('\n🏆 TOP 5 JUGADORES POR PUNTOS:\n');
    topScorers.forEach((player, index) => {
      console.log(`   ${index + 1}. ${player.name} (${player.team.name})`);
      console.log(`      Posición: ${player.position} | Puntos: ${player.totalPoints} | Form: ${player.form}`);
    });

    if (this.errors.length > 0) {
      console.log(`\n⚠️  ERRORES ENCONTRADOS: ${this.errors.length}\n`);
      this.errors.slice(0, 5).forEach(err => {
        console.log(`   - ${err.fixtureId || err.playerId}: ${err.error}`);
      });
      if (this.errors.length > 5) {
        console.log(`   ... y ${this.errors.length - 5} errores más`);
      }
    }
  }

  /**
   * Ejecuta el proceso completo
   */
  async execute() {
    const startTime = Date.now();

    try {
      console.log('\n╔═══════════════════════════════════════════════════════╗');
      console.log('║                                                       ║');
      console.log('║      CÁLCULO DE PLAYER ROUND HISTORY                 ║');
      console.log('║                                                       ║');
      console.log('╚═══════════════════════════════════════════════════════╝\n');

      console.log('⚡ SIN USO DE API - Solo procesamiento local\n');

      // 1. Procesar fixtures con PlayerStats
      await this.processFixturesWithStats();

      // 2. Procesar fixtures con Events
      await this.processFixturesWithEvents();

      // 3. Actualizar totales de jugadores
      await this.updatePlayerTotals();

      // 4. Mostrar estadísticas
      await this.showStatistics();

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

      console.log('\n╔═══════════════════════════════════════════════════════╗');
      console.log('║                  RESUMEN FINAL                        ║');
      console.log('╚═══════════════════════════════════════════════════════╝\n');

      console.log(`✅ Fixtures procesados: ${this.processedFixtures}`);
      console.log(`✅ Registros creados/actualizados: ${this.createdRecords}`);
      console.log(`✅ Jugadores actualizados: ${this.updatedPlayers}`);
      console.log(`⏱️  Tiempo total: ${elapsed}s`);
      console.log(`\n🎉 ¡Proceso completado exitosamente!\n`);

    } catch (error) {
      console.error('\n❌ Error fatal:', error.message);
      console.error(error.stack);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  }
}

// Ejecutar
const calculator = new RoundHistoryCalculator();
calculator.execute();
