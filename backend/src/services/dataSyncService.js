const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { logger } = require('../utils/logger');
const axios = require('axios');

const API_FOOTBALL_KEY = process.env.API_FOOTBALL_KEY;
const API_FOOTBALL_HOST = 'v3.football.api-sports.io';

/**
 * DATA SYNC SERVICE
 * 
 * Mantiene la base de datos actualizada con datos de la API
 * 
 * LÍMITES API (Free Plan):
 * - 100 llamadas/día
 * - 10 llamadas/minuto
 * 
 * Estrategia de Cache:
 * - BD local como proxy cache
 * - Solo sincroniza datos faltantes o en vivo
 * - Prioriza partidos en curso
 * 
 * Responsabilidades:
 * 1. Sincronizar eventos de partidos en vivo (PRIORIDAD)
 * 2. Actualizar estados de fixtures
 * 3. Recalcular puntos de jugadores
 * 4. Actualizar precios
 * 5. Calcular 11 ideal
 */
class DataSyncService {
  constructor() {
    this.apiCallsToday = 0;
    this.maxApiCallsPerDay = 100;
    this.maxApiCallsPerMinute = 10;
    this.apiCallsThisMinute = 0;
    this.lastMinuteReset = Date.now();
    this.callQueue = [];
  }

  /**
   * Hacer llamada a la API con control de límites estricto
   */
  async callAPI(endpoint, params = {}) {
    // Verificar límite diario
    if (this.apiCallsToday >= this.maxApiCallsPerDay) {
      logger.warn(`⚠️ Daily API limit reached (${this.maxApiCallsPerDay}/day)`);
      throw new Error('API daily limit reached');
    }

    // Resetear contador por minuto si pasó 1 minuto
    const now = Date.now();
    if (now - this.lastMinuteReset >= 60000) {
      this.apiCallsThisMinute = 0;
      this.lastMinuteReset = now;
    }

    // Verificar límite por minuto
    if (this.apiCallsThisMinute >= this.maxApiCallsPerMinute) {
      logger.warn(`⚠️ Rate limit reached (${this.maxApiCallsPerMinute}/min) - waiting...`);
      const waitTime = 60000 - (now - this.lastMinuteReset);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      this.apiCallsThisMinute = 0;
      this.lastMinuteReset = Date.now();
    }

    try {
      const response = await axios.get(`https://${API_FOOTBALL_HOST}${endpoint}`, {
        headers: {
          'x-rapidapi-key': API_FOOTBALL_KEY,
          'x-rapidapi-host': API_FOOTBALL_HOST
        },
        params
      });

      this.apiCallsToday++;
      this.apiCallsThisMinute++;
      
      logger.info(`📡 API Call - Daily: ${this.apiCallsToday}/${this.maxApiCallsPerDay} | Per minute: ${this.apiCallsThisMinute}/${this.maxApiCallsPerMinute}`);

      return response.data;

    } catch (error) {
      logger.error(`❌ API call failed: ${endpoint}`, error.message);
      throw error;
    }
  }

  /**
   * SINCRONIZACIÓN EN VIVO (días de juego)
   * PRIORIDAD MÁXIMA - Usa llamadas API solo para partidos en curso
   */
  async syncLiveMatches(gameDayId) {
    try {
      logger.info('📡 Syncing live matches...');

      // Obtener fixtures del GameDay
      const fixtures = await prisma.fixture.findMany({
        where: { gameDayId },
        select: { id: true, apiId: true, status: true }
      });

      // FILTRO 1: Solo sincronizar partidos que están en vivo o a punto de empezar
      const liveStatuses = ['LIVE', '1H', 'HT', '2H', 'ET', 'P', 'NS', 'TBD'];
      const liveFixtures = fixtures.filter(f => liveStatuses.includes(f.status));

      if (liveFixtures.length === 0) {
        logger.info('✅ No live matches to sync');
        return;
      }

      logger.info(`📊 Live fixtures to sync: ${liveFixtures.length}/${fixtures.length}`);

      // FILTRO 2: Verificar cuántas llamadas API podemos hacer
      const remainingCalls = this.getRemainingAPICalls();
      const maxFixturesToSync = Math.min(liveFixtures.length, Math.floor(remainingCalls / 2)); // 2 llamadas por fixture

      if (maxFixturesToSync === 0) {
        logger.warn('⚠️ Not enough API calls remaining for live sync');
        return;
      }

      let syncedCount = 0;

      // FILTRO 3: Priorizar por estado (primero los que están jugando)
      const sortedFixtures = liveFixtures.sort((a, b) => {
        const priority = { 'LIVE': 1, '1H': 1, '2H': 1, 'HT': 2, 'ET': 2, 'P': 2, 'NS': 3, 'TBD': 3 };
        return (priority[a.status] || 10) - (priority[b.status] || 10);
      });

      for (const fixture of sortedFixtures.slice(0, maxFixturesToSync)) {
        try {
          await this.syncFixtureEvents(fixture.apiId);
          syncedCount++;
        } catch (error) {
          logger.error(`❌ Error syncing live fixture ${fixture.apiId}: ${error.message || JSON.stringify(error)}`);
        }
      }

      logger.info(`✅ Synced ${syncedCount} live matches (${this.apiCallsToday}/${this.maxApiCallsPerDay} API calls used)`);

    } catch (error) {
      logger.error('❌ Error syncing live matches:', error);
    }
  }

  /**
   * Sincronizar lineup de un fixture (1 hora antes del partido)
   */
  async syncFixtureLineup(fixtureApiId, fixtureId) {
    try {
      logger.info(`📋 Fetching lineup for fixture ${fixtureApiId}...`);

      const data = await this.callAPI(`/fixtures`, {
        id: fixtureApiId
      });

      if (!data.response || data.response.length === 0) {
        logger.warn(`No lineup data for fixture ${fixtureApiId}`);
        return;
      }

      const fixtureData = data.response[0];
      const lineups = fixtureData.lineups;

      if (!lineups || lineups.length === 0) {
        logger.info(`Lineup not available yet for fixture ${fixtureApiId}`);
        return;
      }

      // Procesar lineups de ambos equipos
      let playersAdded = 0;
      
      for (const teamLineup of lineups) {
        const teamApiId = teamLineup.team.id;
        
        // Procesar titulares
        if (teamLineup.startXI) {
          for (const playerData of teamLineup.startXI) {
            const player = await prisma.player.findFirst({
              where: { apiId: playerData.player.id }
            });
            
            if (player) {
              await prisma.lineup.upsert({
                where: {
                  fixtureId_playerId: {
                    fixtureId,
                    playerId: player.id
                  }
                },
                update: {
                  position: playerData.player.pos,
                  grid: playerData.player.grid,
                  isStarter: true
                },
                create: {
                  fixtureId,
                  teamApiId,
                  playerId: player.id,
                  position: playerData.player.pos,
                  grid: playerData.player.grid,
                  isStarter: true
                }
              });
              playersAdded++;
            }
          }
        }
        
        // Procesar suplentes
        if (teamLineup.substitutes) {
          for (const playerData of teamLineup.substitutes) {
            const player = await prisma.player.findFirst({
              where: { apiId: playerData.player.id }
            });
            
            if (player) {
              await prisma.lineup.upsert({
                where: {
                  fixtureId_playerId: {
                    fixtureId,
                    playerId: player.id
                  }
                },
                update: {
                  position: playerData.player.pos,
                  isStarter: false
                },
                create: {
                  fixtureId,
                  teamApiId,
                  playerId: player.id,
                  position: playerData.player.pos,
                  isStarter: false
                }
              });
              playersAdded++;
            }
          }
        }
      }

      logger.info(`✅ Lineup saved for fixture ${fixtureApiId} - ${playersAdded} players`);

    } catch (error) {
      logger.error(`❌ Error syncing lineup:`, error);
      throw error;
    }
  }

  /**
   * Sincronizar eventos de un fixture
   * CACHE: Solo llama API si el fixture cambió de estado o está en vivo
   */
  async syncFixtureEvents(fixtureApiId) {
    try {
      // CACHE CHECK: Verificar si fixture ya está finalizado en BD
      const cachedFixture = await prisma.fixture.findFirst({
        where: { apiId: fixtureApiId },
        include: { events: true }
      });

      // Si está finalizado Y tiene eventos, NO llamar API (usar cache)
      if (cachedFixture && ['FT', 'AET', 'PEN'].includes(cachedFixture.status) && cachedFixture.events.length > 0) {
        logger.info(`📦 Using cached data for fixture ${fixtureApiId} (${cachedFixture.status})`);
        return;
      }

      // Solo llamar API si es necesario
      const data = await this.callAPI('/fixtures', { id: fixtureApiId });
      
      if (!data.response || data.response.length === 0) {
        logger.warn(`⚠️ No data received from API for fixture ${fixtureApiId}`);
        return;
      }

    const fixtureData = data.response[0];
    const fixture = cachedFixture || await prisma.fixture.findFirst({
      where: { apiId: fixtureApiId }
    });

    if (!fixture) return;

    // Actualizar estado del fixture
    await prisma.fixture.update({
      where: { id: fixture.id },
      data: {
        status: fixtureData.fixture.status.short,
        homeScore: fixtureData.goals.home,
        awayScore: fixtureData.goals.away
      }
    });

    // Sincronizar eventos
    const events = fixtureData.events || [];
    
    for (const event of events) {
      // Buscar jugador en CACHE (BD local)
      let player = null;
      if (event.player && event.player.id) {
        player = await prisma.player.findFirst({
          where: { apiId: event.player.id }
        });
      }

      // Mapear tipo de evento
      let eventType = 'OTHER';
      if (event.type === 'Goal') {
        eventType = event.detail.includes('Own') ? 'OWN_GOAL' : 
                   event.detail.includes('Penalty') ? 'GOAL' : 'GOAL';
      } else if (event.type === 'Card') {
        eventType = event.detail.includes('Red') ? 'RED_CARD' : 'YELLOW_CARD';
      } else if (event.type === 'subst') {
        eventType = 'SUBSTITUTION';
      }

      // Guardar evento (si no existe) - CACHE
      await prisma.fixtureEvent.upsert({
        where: {
          fixtureId_type_elapsed_playerId: {
            fixtureId: fixture.id,
            type: eventType,
            elapsed: event.time.elapsed || 0,
            playerId: player?.id || 'unknown'
          }
        },
        update: {},
        create: {
          fixtureId: fixture.id,
          type: eventType,
          elapsed: event.time.elapsed || 0,
          team: event.team.name,
          playerId: player?.id,
          playerName: event.player?.name || 'Unknown',
          detail: event.detail,
          comments: event.comments
        }
      });

      // Si el jugador existe, actualizar puntos en tiempo real
      if (player) {
        await this.updatePlayerLivePoints(player.id, eventType, player.position, fixture.id, fixture.round);
      }
    }
    } catch (error) {
      logger.error(`❌ Error syncing fixture ${fixtureApiId}:`, error.message || error);
      throw error;
    }
  }

  /**
   * Actualizar puntos en vivo de un jugador
   */
  async updatePlayerLivePoints(playerId, eventType, position, fixtureId, round) {
    const points = this.calculateEventPoints(eventType, position);
    
    if (points !== 0) {
      // Actualizar o crear PlayerRoundHistory por fixture
      await prisma.playerRoundHistory.upsert({
        where: {
          playerId_fixtureId: {
            playerId,
            fixtureId
          }
        },
        update: {
          points: {
            increment: points
          }
        },
        create: {
          playerId,
          fixtureId,
          round,
          season: new Date().getFullYear(),
          points,
          calculatedFrom: 'LIVE_EVENTS'
        }
      });

      // Actualizar puntos totales del jugador
      await prisma.player.update({
        where: { id: playerId },
        data: {
          totalPoints: {
            increment: points
          }
        }
      });
    }
  }

  /**
   * Calcular puntos de un evento según posición
   */
  calculateEventPoints(eventType, position) {
    const pointsTable = {
      GOAL: {
        GOALKEEPER: 10,
        DEFENDER: 8,
        MIDFIELDER: 6,
        FORWARD: 5
      },
      YELLOW_CARD: -1,
      RED_CARD: -3,
      OWN_GOAL: -3
    };

    if (eventType === 'GOAL') {
      return pointsTable.GOAL[position] || 5;
    }

    return pointsTable[eventType] || 0;
  }

  /**
   * MANTENIMIENTO (días sin juego)
   */

  /**
   * Actualizar estados de todos los fixtures
   * CACHE: Solo sincroniza fixtures activos, respetando presupuesto API
   */
  async updateFixturesStatus() {
    try {
      logger.info('🔄 Updating fixtures status...');

      // CACHE: Obtener fixtures no finalizados desde BD
      const pendingFixtures = await prisma.fixture.findMany({
        where: {
          status: {
            notIn: ['FT', 'AET', 'PEN', 'CANC', 'PST', 'ABD', 'AWD', 'WO']
          }
        },
        select: { apiId: true, status: true, date: true },
        orderBy: { date: 'asc' }
      });

      // FILTRO 1: Verificar presupuesto API disponible
      const remainingCalls = this.maxApiCallsPerDay - this.apiCallsToday;
      const maxFixturesToSync = Math.min(pendingFixtures.length, Math.floor(remainingCalls / 2)); // 2 calls por fixture aprox

      if (maxFixturesToSync === 0) {
        logger.warn(`⚠️ No API budget to update fixtures status (${remainingCalls} calls remaining)`);
        return;
      }

      // FILTRO 2: Priorizar fixtures más cercanos al momento actual
      const now = new Date();
      const prioritizedFixtures = pendingFixtures
        .map(f => ({
          ...f,
          hoursUntilMatch: (new Date(f.date) - now) / (1000 * 60 * 60)
        }))
        .sort((a, b) => Math.abs(a.hoursUntilMatch) - Math.abs(b.hoursUntilMatch))
        .slice(0, maxFixturesToSync);

      logger.info(`🎯 Syncing ${prioritizedFixtures.length} fixtures (out of ${pendingFixtures.length} pending) | API budget: ${remainingCalls}/100`);

      let updatedCount = 0;

      for (const fixture of prioritizedFixtures) {
        try {
          const data = await this.callAPI('/fixtures', { id: fixture.apiId });
          
          if (data.response && data.response[0]) {
            const fixtureData = data.response[0];
            
            await prisma.fixture.updateMany({
              where: { apiId: fixture.apiId },
              data: {
                status: fixtureData.fixture.status.short,
                date: new Date(fixtureData.fixture.date)
              }
            });

            logger.info(`✅ Updated fixture ${fixture.apiId}: ${fixtureData.fixture.status.short}`);
            updatedCount++;
          }
        } catch (error) {
          logger.error(`❌ Error updating fixture ${fixture.apiId}:`, error.message);
        }
      }

      logger.info(`✅ Updated ${updatedCount} fixtures status`);

    } catch (error) {
      logger.error('❌ Error updating fixtures status:', error);
    }
  }

  /**
   * Asegurar que todos los jugadores tengan puntos totales
   */
  async ensurePlayerPoints() {
    try {
      logger.info('🔍 Checking player points...');

      // Sumar puntos de PlayerRoundHistory para cada jugador
      const players = await prisma.player.findMany({
        select: { id: true }
      });

      let updatedCount = 0;

      for (const player of players) {
        const totalPoints = await prisma.playerRoundHistory.aggregate({
          where: { playerId: player.id },
          _sum: { points: true }
        });

        const calculatedTotal = totalPoints._sum.points || 0;

        await prisma.player.update({
          where: { id: player.id },
          data: { totalPoints: calculatedTotal }
        });

        updatedCount++;
      }

      logger.info(`✅ Updated ${updatedCount} player totals`);

    } catch (error) {
      logger.error('❌ Error ensuring player points:', error);
    }
  }

  /**
   * Sincronizar fixtures finalizados sin datos
   * CACHE: Solo sincroniza si realmente faltan datos, respeta presupuesto API
   */
  async syncMissingFixtureData() {
    try {
      logger.info('🔍 Checking for fixtures without data...');

      // CACHE: Buscar fixtures finalizados sin eventos en BD
      const fixturesWithoutData = await prisma.fixture.findMany({
        where: {
          status: 'FT',
          events: {
            none: {}
          }
        },
        orderBy: {
          date: 'desc'
        }
      });

      // FILTRO 1: Verificar presupuesto API disponible
      const remainingCalls = this.maxApiCallsPerDay - this.apiCallsToday;
      const maxFixturesToSync = Math.min(fixturesWithoutData.length, Math.floor(remainingCalls / 2)); // 2 calls por fixture aprox

      if (maxFixturesToSync === 0) {
        logger.warn(`⚠️ No API budget to sync missing fixtures (${remainingCalls} calls remaining)`);
        return;
      }

      // FILTRO 2: Priorizar fixtures más recientes (más importantes)
      const prioritizedFixtures = fixturesWithoutData.slice(0, maxFixturesToSync);

      logger.info(`🎯 Syncing ${prioritizedFixtures.length} missing fixtures (out of ${fixturesWithoutData.length} total) | API budget: ${remainingCalls}/100`);

      let syncedCount = 0;

      for (const fixture of prioritizedFixtures) {
        try {
          await this.syncFixtureEvents(fixture.apiId);
          logger.info(`✅ Synced events for fixture ${fixture.apiId}`);
          syncedCount++;
        } catch (error) {
          logger.error(`❌ Error syncing fixture ${fixture.apiId}: ${error.message || JSON.stringify(error)}`);
        }
      }

      logger.info(`✅ Synced ${syncedCount} missing fixtures`);

    } catch (error) {
      logger.error('❌ Error syncing missing fixtures:', error);
    }
  }

  /**
   * CIERRE DE JORNADA
   */

  /**
   * Recalcular puntos finales de una jornada
   */
  async recalculateRoundPoints(round) {
    try {
      logger.info(`📊 Recalculating points for ${round}...`);

      // Obtener todos los eventos de la jornada
      const fixtures = await prisma.fixture.findMany({
        where: { round },
        include: {
          events: {
            include: {
              player: true
            }
          }
        }
      });

      const playerFixturePoints = new Map(); // key: playerId-fixtureId

      for (const fixture of fixtures) {
        for (const event of fixture.events) {
          if (!event.player) continue;

          const playerId = event.playerId;
          const key = `${playerId}-${fixture.id}`;
          const points = this.calculateEventPoints(event.type, event.player.position);

          if (!playerFixturePoints.has(key)) {
            playerFixturePoints.set(key, {
              playerId,
              fixtureId: fixture.id,
              round: fixture.round,
              season: new Date().getFullYear(),
              points: 0,
              calculatedFrom: 'RECALCULATED'
            });
          }

          playerFixturePoints.get(key).points += points;
        }
      }

      // Actualizar PlayerRoundHistory por fixture
      for (const [key, data] of playerFixturePoints) {
        await prisma.playerRoundHistory.upsert({
          where: {
            playerId_fixtureId: {
              playerId: data.playerId,
              fixtureId: data.fixtureId
            }
          },
          update: {
            points: data.points,
            calculatedFrom: data.calculatedFrom
          },
          create: data
        });
      }

      logger.info(`✅ Recalculated points for ${playerFixturePoints.size} player-fixture combinations`);

    } catch (error) {
      logger.error('❌ Error recalculating round points:', error);
    }
  }

  /**
   * Calcular 11 ideal de una jornada
   */
  async calculateIdealEleven(round) {
    try {
      logger.info(`🌟 Calculating ideal XI for ${round}...`);

      // Borrar ideal XI anterior de esta jornada
      await prisma.idealEleven.deleteMany({
        where: { round }
      });

      // Obtener mejores jugadores por posición
      const goalkeepers = await prisma.playerRoundHistory.findMany({
        where: {
          round,
          player: { position: 'GOALKEEPER' }
        },
        include: { player: true },
        orderBy: { points: 'desc' },
        take: 1
      });

      const defenders = await prisma.playerRoundHistory.findMany({
        where: {
          round,
          player: { position: 'DEFENDER' }
        },
        include: { player: true },
        orderBy: { points: 'desc' },
        take: 4
      });

      const midfielders = await prisma.playerRoundHistory.findMany({
        where: {
          round,
          player: { position: 'MIDFIELDER' }
        },
        include: { player: true },
        orderBy: { points: 'desc' },
        take: 4
      });

      const forwards = await prisma.playerRoundHistory.findMany({
        where: {
          round,
          player: { position: 'FORWARD' }
        },
        include: { player: true },
        orderBy: { points: 'desc' },
        take: 2
      });

      // Guardar ideal XI
      const idealPlayers = [...goalkeepers, ...defenders, ...midfielders, ...forwards];

      for (const playerRound of idealPlayers) {
        await prisma.idealEleven.create({
          data: {
            round,
            playerId: playerRound.playerId,
            points: playerRound.points,
            position: playerRound.player.position
          }
        });
      }

      const totalPoints = idealPlayers.reduce((sum, p) => sum + (p.points || 0), 0);

      logger.info(`✅ Ideal XI calculated - Total points: ${totalPoints.toFixed(1)}`);

      return idealPlayers;

    } catch (error) {
      logger.error('❌ Error calculating ideal XI:', error);
      return [];
    }
  }

  /**
   * Actualizar precios después de una jornada
   */
  async updatePrices(round) {
    try {
      logger.info(`💰 Updating prices after ${round}...`);

      // Obtener jugadores del ideal XI
      const idealPlayers = await prisma.idealEleven.findMany({
        where: { round }
      });

      const idealPlayerIds = idealPlayers.map(p => p.playerId);

      // Subir precio a jugadores del ideal XI (+0.2M)
      for (const playerId of idealPlayerIds) {
        const player = await prisma.player.findUnique({
          where: { id: playerId }
        });

        const newPrice = Math.min(player.price + 0.2, 15.0); // Máximo 15M

        await prisma.player.update({
          where: { id: playerId },
          data: {
            price: newPrice,
            lastPriceUpdate: new Date(),
            priceChangeHistory: {
              push: {
                date: new Date().toISOString(),
                oldPrice: player.price,
                newPrice,
                reason: 'Ideal XI'
              }
            }
          }
        });
      }

      // Bajar precio a jugadores con puntos negativos (-0.1M)
      const negativePlayers = await prisma.playerRoundHistory.findMany({
        where: {
          round,
          points: { lt: 0 },
          playerId: { notIn: idealPlayerIds }
        }
      });

      for (const playerRound of negativePlayers) {
        const player = await prisma.player.findUnique({
          where: { id: playerRound.playerId }
        });

        const newPrice = Math.max(player.price - 0.1, 0.5); // Mínimo 0.5M

        await prisma.player.update({
          where: { id: playerRound.playerId },
          data: {
            price: newPrice,
            lastPriceUpdate: new Date(),
            priceChangeHistory: {
              push: {
                date: new Date().toISOString(),
                oldPrice: player.price,
                newPrice,
                reason: 'Negative points'
              }
            }
          }
        });
      }

      logger.info(`✅ Prices updated - ${idealPlayerIds.length} increased, ${negativePlayers.length} decreased`);

    } catch (error) {
      logger.error('❌ Error updating prices:', error);
    }
  }

  /**
   * Recalcular precios de TODOS los jugadores basado en rendimiento
   * (Para días sin juegos - mantenimiento)
   */
  async recalculateAllPlayerPrices() {
    try {
      logger.info('💰 Recalculating all player prices based on performance...');

      // Obtener todos los jugadores con sus estadísticas
      const players = await prisma.player.findMany({
        select: {
          id: true,
          price: true,
          totalPoints: true,
          appearances: true
        }
      });

      let updated = 0;

      for (const player of players) {
        // Calcular precio basado en puntos promedio
        const avgPoints = player.appearances > 0 ? player.totalPoints / player.appearances : 0;
        
        let newPrice = player.price;

        // Ajustar precio según promedio de puntos
        if (avgPoints > 7) {
          // Excelente rendimiento: +0.1M
          newPrice = Math.min(player.price + 0.1, 15.0);
        } else if (avgPoints < 3 && player.appearances >= 3) {
          // Mal rendimiento consistente: -0.1M
          newPrice = Math.max(player.price - 0.1, 0.5);
        }

        // Solo actualizar si cambió el precio
        if (newPrice !== player.price) {
          await prisma.player.update({
            where: { id: player.id },
            data: {
              price: newPrice,
              lastPriceUpdate: new Date()
            }
          });
          updated++;
        }
      }

      logger.info(`✅ Price recalculation completed - ${updated} players updated`);

    } catch (error) {
      logger.error('❌ Error recalculating prices:', error);
    }
  }

  /**
   * Obtener contador de llamadas API
   */
  getApiCallsCount() {
    return {
      used: this.apiCallsToday,
      total: this.maxApiCalls,
      remaining: this.maxApiCalls - this.apiCallsToday
    };
  }

  /**
   * Resetear contador (llamar diariamente)
   */
  resetApiCallsCount() {
    this.apiCallsToday = 0;
    logger.info('🔄 API calls counter reset');
  }
}

// Singleton
const dataSyncService = new DataSyncService();

module.exports = dataSyncService;
