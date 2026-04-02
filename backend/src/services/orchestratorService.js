const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { logger } = require('../utils/logger');
const dataSyncService = require('./dataSyncService');

/**
 * ORCHESTRATOR SERVICE
 * 
 * Servicio principal que coordina toda la aplicación 24/7
 * 
 * Responsabilidades:
 * 1. Verificar si es día de juego (al inicio y cada día a las 6 AM)
 * 2. Coordinar sincronización de datos según sea día de juego o no
 * 3. Gestionar estados de transferencias (abrir/cerrar)
 * 4. Mantener la aplicación actualizada
 */
class OrchestratorService {
  constructor() {
    this.isGameDay = false;
    this.currentGameDay = null;
    this.checkInterval = null;
  }

  /**
   * Inicializar el servicio al arrancar la aplicación
   */
  async initialize() {
    logger.info('🚀 Initializing Orchestrator Service...');
    
    // Verificar inmediatamente si es día de juego
    await this.checkForGameDay();
    
    // Programar verificación diaria a las 6 AM
    this.scheduleDailyCheck();
    
    // Si no es día de juego, verificar si necesita sincronización de mantenimiento
    if (!this.isGameDay) {
      const needsSync = await this.checkIfMaintenanceSyncNeeded();
      if (needsSync) {
        logger.info('🔧 Maintenance sync needed - last update was not today');
        await this.runMaintenanceSync();
      } else {
        logger.info('✅ Maintenance sync not needed - already updated today');
      }
    }
    
    logger.info('✅ Orchestrator Service initialized');
  }

  /**
   * Verificar si se necesita sincronización de mantenimiento
   * (Retorna true solo si no se ha sincronizado hoy)
   */
  async checkIfMaintenanceSyncNeeded() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Buscar el último registro de sincronización (COMPLETED o IN_PROGRESS reciente)
      const lastSync = await prisma.syncLog.findFirst({
        where: {
          type: 'MAINTENANCE',
          status: { in: ['COMPLETED', 'IN_PROGRESS'] }
        },
        orderBy: {
          startedAt: 'desc'
        }
      });

      // Si no hay registro, necesita sync
      if (!lastSync) {
        logger.info('📊 No previous maintenance sync found');
        return true;
      }

      const lastSyncDate = new Date(lastSync.startedAt);
      lastSyncDate.setHours(0, 0, 0, 0);

      // Si el último sync fue hoy (aunque esté IN_PROGRESS), NO hacer otro
      if (lastSyncDate.getTime() === today.getTime()) {
        if (lastSync.status === 'IN_PROGRESS') {
          logger.info(`⏳ Maintenance sync already in progress today (started: ${lastSync.startedAt.toLocaleTimeString()})`);
        } else {
          logger.info(`✅ Maintenance sync already completed today (${lastSync.startedAt.toLocaleTimeString()})`);
        }
        return false;
      }

      // Si el último sync fue antes de hoy, necesita sync
      logger.info(`📅 Last maintenance sync: ${lastSync.startedAt.toLocaleDateString()} - needs update`);
      return true;

    } catch (error) {
      logger.error('❌ Error checking sync status:', error);
      // En caso de error, NO hacer sync para evitar llamadas API innecesarias
      return false;
    }
  }

  /**
   * Verificar si hoy es día de juego
   */
  async checkForGameDay() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      logger.info(`🔍 Checking if today (${today.toISOString().split('T')[0]}) is a game day...`);

      // Buscar fixtures para hoy
      const todaysFixtures = await prisma.fixture.findMany({
        where: {
          date: {
            gte: today,
            lt: tomorrow
          },
          status: {
            notIn: ['FT', 'AET', 'PEN', 'CANC', 'PST', 'ABD', 'AWD', 'WO']
          }
        },
        orderBy: {
          date: 'asc'
        }
      });

      if (todaysFixtures.length > 0) {
        // Es día de juego
        this.isGameDay = true;
        
        // Crear o actualizar GameDay
        const round = todaysFixtures[0].round;
        const firstKickoff = new Date(Math.min(...todaysFixtures.map(f => new Date(f.date))));
        const lastKickoff = new Date(Math.max(...todaysFixtures.map(f => new Date(f.date))));

        this.currentGameDay = await prisma.gameDay.upsert({
          where: {
            date_round: {
              date: today,
              round: round
            }
          },
          update: {
            firstKickoff,
            lastKickoff,
            fixtureCount: todaysFixtures.length
          },
          create: {
            date: today,
            round: round,
            firstKickoff,
            lastKickoff,
            fixtureCount: todaysFixtures.length,
            status: 'PENDING'
          }
        });

        // Asociar fixtures con GameDay
        await prisma.fixture.updateMany({
          where: {
            id: { in: todaysFixtures.map(f => f.id) }
          },
          data: {
            gameDayId: this.currentGameDay.id
          }
        });

        logger.info(`⚽ GAME DAY DETECTED!`);
        logger.info(`   Round: ${round}`);
        logger.info(`   Fixtures: ${todaysFixtures.length}`);
        logger.info(`   First kickoff: ${firstKickoff.toLocaleTimeString()}`);
        
        // Programar cierre de transferencias (10 min antes del primer partido)
        this.scheduleTransfersClose(firstKickoff);
        
        // Programar sync de lineups (1 hora antes de cada partido)
        this.scheduleLineupsSync(todaysFixtures);
        
        // Programar monitoreo en vivo
        this.scheduleGameDayMonitoring(firstKickoff, lastKickoff);
        
      } else {
        // No es día de juego
        this.isGameDay = false;
        this.currentGameDay = null;
        logger.info('📅 Not a game day - maintenance mode');
      }

      return this.isGameDay;

    } catch (error) {
      logger.error('❌ Error checking for game day:', error);
      return false;
    }
  }

  /**
   * Programar verificación diaria a las 6 AM
   */
  scheduleDailyCheck() {
    const now = new Date();
    const next6AM = new Date(now);
    next6AM.setHours(6, 0, 0, 0);
    
    if (next6AM <= now) {
      next6AM.setDate(next6AM.getDate() + 1);
    }

    const msUntil6AM = next6AM - now;
    
    setTimeout(() => {
      this.checkForGameDay();
      // Repetir cada 24 horas
      setInterval(() => this.checkForGameDay(), 24 * 60 * 60 * 1000);
    }, msUntil6AM);

    logger.info(`⏰ Daily check scheduled for ${next6AM.toLocaleString()}`);
  }

  /**
   * Programar cierre de transferencias
   */
  scheduleTransfersClose(firstKickoff) {
    const closeTime = new Date(firstKickoff);
    closeTime.setMinutes(closeTime.getMinutes() - 10);
    
    const now = new Date();
    const msUntilClose = closeTime - now;

    if (msUntilClose > 0) {
      setTimeout(async () => {
        await this.closeTransfers();
      }, msUntilClose);
      
      logger.info(`🔒 Transfers will close at ${closeTime.toLocaleTimeString()}`);
    } else {
      // Ya pasó el tiempo, cerrar inmediatamente
      this.closeTransfers();
    }
  }

  /**
   * Cerrar transferencias
   */
  async closeTransfers() {
    try {
      if (!this.currentGameDay) return;

      logger.info('🔒 Closing transfers...');

      // Actualizar GameDay
      await prisma.gameDay.update({
        where: { id: this.currentGameDay.id },
        data: {
          status: 'TRANSFERS_CLOSED',
          transfersClosed: true
        }
      });

      // Bloquear equipos fantasy
      const teams = await prisma.fantasyTeam.updateMany({
        where: {
          isLocked: false
        },
        data: {
          isLocked: true,
          lockedAt: new Date(),
          lockedRound: this.currentGameDay.round
        }
      });

      logger.info(`✅ Transfers closed - ${teams.count} teams locked`);

    } catch (error) {
      logger.error('❌ Error closing transfers:', error);
    }
  }

  /**
   * Programar sincronización de lineups para cada partido
   */
  scheduleLineupsSync(fixtures) {
    fixtures.forEach(fixture => {
      const syncTime = new Date(fixture.date);
      syncTime.setHours(syncTime.getHours() - 1); // 1 hora antes
      
      const now = new Date();
      const msUntilSync = syncTime - now;

      if (msUntilSync > 0) {
        setTimeout(async () => {
          try {
            logger.info(`📋 Syncing lineup for fixture ${fixture.id}...`);
            await dataSyncService.syncFixtureLineup(fixture.apiId, fixture.id);
          } catch (error) {
            logger.error(`❌ Error syncing lineup for fixture ${fixture.id}:`, error);
          }
        }, msUntilSync);
        
        logger.info(`📋 Lineup sync scheduled for fixture ${fixture.id} at ${syncTime.toLocaleTimeString()}`);
      }
    });
  }

  /**
   * Programar monitoreo de día de juego
   */
  scheduleGameDayMonitoring(firstKickoff, lastKickoff) {
    // Iniciar 1 hora antes del primer partido
    const startTime = new Date(firstKickoff);
    startTime.setHours(startTime.getHours() - 1);
    
    const now = new Date();
    const msUntilStart = startTime - now;

    if (msUntilStart > 0) {
      setTimeout(() => {
        this.startGameDayMonitoring(lastKickoff);
      }, msUntilStart);
      
      logger.info(`📡 Live monitoring will start at ${startTime.toLocaleTimeString()}`);
    } else {
      // Ya comenzó, iniciar inmediatamente
      this.startGameDayMonitoring(lastKickoff);
    }
  }

  /**
   * Iniciar monitoreo en vivo (durante el día de juego)
   */
  async startGameDayMonitoring(lastKickoff) {
    logger.info('📡 Starting live game day monitoring...');

    // Monitorear cada 5 minutos
    this.checkInterval = setInterval(async () => {
      try {
        // 1. Sincronizar eventos de partidos en vivo
        await dataSyncService.syncLiveMatches(this.currentGameDay.id);
        
        // 2. Recalcular puntos de la jornada actual (automático)
        logger.info('📊 Recalculating round points...');
        await dataSyncService.recalculateRoundPoints(this.currentGameDay.round);
        
        // 3. Verificar si todos los partidos terminaron
        const allFinished = await this.checkIfAllMatchesFinished();
        
        if (allFinished) {
          logger.info('🏁 All matches finished - starting round closure...');
          clearInterval(this.checkInterval);
          await this.closeRound();
        }
        
      } catch (error) {
        logger.error('❌ Error in live monitoring:', error);
      }
    }, 5 * 60 * 1000); // Cada 5 minutos

    // Asegurar que se detenga después del último partido + 3 horas
    const stopTime = new Date(lastKickoff);
    stopTime.setHours(stopTime.getHours() + 3);
    
    const msUntilStop = stopTime - new Date();
    if (msUntilStop > 0) {
      setTimeout(() => {
        if (this.checkInterval) {
          clearInterval(this.checkInterval);
          logger.info('⏹️ Live monitoring stopped (timeout)');
        }
      }, msUntilStop);
    }
  }

  /**
   * Verificar si todos los partidos terminaron
   */
  async checkIfAllMatchesFinished() {
    const liveMatches = await prisma.fixture.count({
      where: {
        gameDayId: this.currentGameDay.id,
        status: {
          in: ['NS', 'TBD', 'LIVE', '1H', 'HT', '2H', 'ET', 'P', 'SUSP', 'INT', 'BT']
        }
      }
    });

    return liveMatches === 0;
  }

  /**
   * Cerrar jornada (cuando todos los partidos terminaron)
   */
  async closeRound() {
    try {
      logger.info('🔒 Closing round...');

      // 1. Recalcular puntos finales de todos los jugadores
      await dataSyncService.recalculateRoundPoints(this.currentGameDay.round);

      // 2. Calcular 11 ideal
      await dataSyncService.calculateIdealEleven(this.currentGameDay.round);

      // 3. Actualizar precios
      await dataSyncService.updatePrices(this.currentGameDay.round);

      // 4. Actualizar GameDay
      await prisma.gameDay.update({
        where: { id: this.currentGameDay.id },
        data: {
          status: 'COMPLETED',
          processedAt: new Date()
        }
      });

      // 5. Abrir transferencias
      await this.openTransfers();

      logger.info('✅ Round closed successfully');

      // Resetear estado
      this.isGameDay = false;
      this.currentGameDay = null;

    } catch (error) {
      logger.error('❌ Error closing round:', error);
    }
  }

  /**
   * Abrir transferencias
   */
  async openTransfers() {
    try {
      logger.info('🔓 Opening transfers...');

      // Desbloquear equipos
      const teams = await prisma.fantasyTeam.updateMany({
        where: {
          isLocked: true,
          lockedRound: this.currentGameDay.round
        },
        data: {
          isLocked: false,
          lockedAt: null,
          lockedRound: null
        }
      });

      logger.info(`✅ Transfers opened - ${teams.count} teams unlocked`);

    } catch (error) {
      logger.error('❌ Error opening transfers:', error);
    }
  }

  /**
   * Ejecutar sincronización de mantenimiento (cuando NO es día de juego)
   * Incluye recálculo de precios de jugadores
   */
  async runMaintenanceSync() {
    const syncStart = new Date();
    
    try {
      logger.info('🔧 Running maintenance sync...');

      // Crear registro de inicio de sync
      const syncLog = await prisma.syncLog.create({
        data: {
          type: 'MAINTENANCE',
          status: 'IN_PROGRESS',
          startedAt: syncStart
        }
      });

      // 1. Actualizar fixtures (estados, fechas)
      await dataSyncService.updateFixturesStatus();

      // 2. Verificar que todos los jugadores tengan puntos totales
      await dataSyncService.ensurePlayerPoints();

      // 3. Sincronizar fixtures finalizados sin datos
      await dataSyncService.syncMissingFixtureData();

      // 4. Recalcular precios de jugadores (importante para días sin juegos)
      logger.info('💰 Recalculating player prices...');
      await dataSyncService.recalculateAllPlayerPrices();

      // Actualizar registro como completado
      await prisma.syncLog.update({
        where: { id: syncLog.id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          duration: Math.floor((new Date() - syncStart) / 1000)
        }
      });

      logger.info('✅ Maintenance sync completed');

    } catch (error) {
      logger.error('❌ Error in maintenance sync:', error);
      
      // Registrar error si existe el log
      try {
        const failedLog = await prisma.syncLog.findFirst({
          where: {
            type: 'MAINTENANCE',
            status: 'IN_PROGRESS',
            startedAt: syncStart
          }
        });
        
        if (failedLog) {
          await prisma.syncLog.update({
            where: { id: failedLog.id },
            data: {
              status: 'FAILED',
              error: error.message,
              completedAt: new Date()
            }
          });
        }
      } catch (logError) {
        logger.error('Failed to update sync log:', logError);
      }
    }
  }

  /**
   * Obtener estado actual del orchestrator
   */
  getStatus() {
    return {
      isGameDay: this.isGameDay,
      currentGameDay: this.currentGameDay,
      monitoringActive: this.checkInterval !== null
    };
  }
}

// Singleton
const orchestratorService = new OrchestratorService();

module.exports = orchestratorService;
