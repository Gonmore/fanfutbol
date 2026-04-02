const express = require('express');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const AppConfigService = require('../services/appConfigService');
const AdminToolsService = require('../services/adminToolsService');
const CompetitionConfigService = require('../services/competitionConfigService');
const dataCompletionService = require('../services/dataCompletionService');
const apiFootballService = require('../services/apiFootballService');
const { logger } = require('../utils/logger');

const router = express.Router();
const appConfigService = new AppConfigService();
const adminToolsService = new AdminToolsService();
const competitionConfigService = new CompetitionConfigService();

// Middleware: Solo admins pueden acceder a estas rutas
router.use(authenticateToken);
router.use(requireAdmin);

// ===== CONFIGURACIÓN Y TEMAS =====

// Obtener todas las configuraciones
router.get('/config', async (req, res) => {
  try {
    const config = await appConfigService.getAllSettings();
    res.json({ success: true, config });
  } catch (error) {
    logger.error('Error getting admin config:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener configuración',
      error: error.message
    });
  }
});

// Obtener configuración de tema
router.get('/config/theme', async (req, res) => {
  try {
    const themeSettings = await appConfigService.getThemeSettings();
    res.json({ success: true, theme: themeSettings });
  } catch (error) {
    logger.error('Error getting theme settings:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener configuración del tema',
      error: error.message
    });
  }
});

// Actualizar configuración individual
router.put('/config/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;
    const adminId = req.user.id;

    const updated = await appConfigService.updateSetting(key, value, adminId);
    
    res.json({
      success: true,
      message: 'Configuración actualizada exitosamente',
      setting: updated
    });
  } catch (error) {
    logger.error('Error updating config setting:', error);
    res.status(400).json({
      success: false,
      message: 'Error al actualizar configuración',
      error: error.message
    });
  }
});

// Actualizar múltiples configuraciones
router.put('/config', async (req, res) => {
  try {
    const { settings } = req.body;
    const adminId = req.user.id;

    if (!Array.isArray(settings)) {
      return res.status(400).json({
        success: false,
        message: 'settings debe ser un array de objetos {key, value}'
      });
    }

    const results = [];
    
    for (const { key, value } of settings) {
      try {
        const updated = await appConfigService.updateSetting(key, value, adminId);
        results.push({ key, success: true, setting: updated });
      } catch (error) {
        results.push({ key, success: false, error: error.message });
      }
    }

    const successCount = results.filter(r => r.success).length;
    
    res.json({
      success: true,
      message: `${successCount}/${settings.length} configuraciones actualizadas`,
      results
    });
  } catch (error) {
    logger.error('Error updating multiple config settings:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar configuraciones',
      error: error.message
    });
  }
});

// Restablecer configuración por defecto
router.post('/config/reset', async (req, res) => {
  try {
    const adminId = req.user.id;
    await appConfigService.resetToDefaults(adminId);
    
    res.json({
      success: true,
      message: 'Configuración restablecida a valores por defecto'
    });
  } catch (error) {
    logger.error('Error resetting config:', error);
    res.status(500).json({
      success: false,
      message: 'Error al restablecer configuración',
      error: error.message
    });
  }
});

// Exportar configuración
router.get('/config/export', async (req, res) => {
  try {
    const exportData = await appConfigService.exportSettings();
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="fanfutbol-config.json"');
    res.json(exportData);
  } catch (error) {
    logger.error('Error exporting config:', error);
    res.status(500).json({
      success: false,
      message: 'Error al exportar configuración',
      error: error.message
    });
  }
});

// Importar configuración
router.post('/config/import', async (req, res) => {
  try {
    const { config } = req.body;
    const adminId = req.user.id;

    if (!config) {
      return res.status(400).json({
        success: false,
        message: 'Datos de configuración requeridos'
      });
    }

    const result = await appConfigService.importSettings(config, adminId);
    
    res.json({
      success: true,
      message: 'Configuración importada exitosamente',
      result
    });
  } catch (error) {
    logger.error('Error importing config:', error);
    res.status(400).json({
      success: false,
      message: 'Error al importar configuración',
      error: error.message
    });
  }
});

// ===== HERRAMIENTAS ADMINISTRATIVAS =====

// Recalcular puntos totales
router.post('/tools/recalculate-points', async (req, res) => {
  try {
    const adminId = req.user.id;
    const result = await adminToolsService.recalculateTotalPoints(adminId);
    
    res.json({
      success: true,
      message: 'Puntos totales recalculados exitosamente',
      result
    });
  } catch (error) {
    logger.error('Error recalculating points:', error);
    res.status(500).json({
      success: false,
      message: 'Error al recalcular puntos totales',
      error: error.message
    });
  }
});

// Recalcular estadísticas de ligas
router.post('/tools/recalculate-leagues', async (req, res) => {
  try {
    const adminId = req.user.id;
    const result = await adminToolsService.recalculateLeagueStats(adminId);
    
    res.json({
      success: true,
      message: 'Estadísticas de ligas recalculadas exitosamente',
      result
    });
  } catch (error) {
    logger.error('Error recalculating league stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error al recalcular estadísticas de ligas',
      error: error.message
    });
  }
});

// Recalcular precios de jugadores
router.post('/tools/recalculate-prices', async (req, res) => {
  try {
    const adminId = req.user.id;
    const result = await adminToolsService.recalculatePlayerPrices(adminId);
    
    res.json({
      success: true,
      message: 'Precios de jugadores recalculados exitosamente',
      result
    });
  } catch (error) {
    logger.error('Error recalculating player prices:', error);
    res.status(500).json({
      success: false,
      message: 'Error al recalcular precios de jugadores',
      error: error.message
    });
  }
});

// Obtener estado de trabajos en progreso
router.get('/tools/jobs/:jobId?', (req, res) => {
  try {
    const { jobId } = req.params;
    const jobStatus = adminToolsService.getJobStatus(jobId);
    
    if (jobId && !jobStatus) {
      return res.status(404).json({
        success: false,
        message: 'Trabajo no encontrado'
      });
    }
    
    res.json({
      success: true,
      jobs: jobId ? jobStatus : jobStatus
    });
  } catch (error) {
    logger.error('Error getting job status:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estado de trabajos',
      error: error.message
    });
  }
});

// ===== GESTIÓN DE LOGOS DE EQUIPOS =====

// Obtener todos los equipos con sus logos
router.get('/teams/logos', async (req, res) => {
  try {
    const teams = await adminToolsService.getTeamsWithLogos();
    res.json({ success: true, teams });
  } catch (error) {
    logger.error('Error getting teams with logos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener equipos con logos',
      error: error.message
    });
  }
});

// Subir logo personalizado para equipo
router.post('/teams/:teamId/logo', async (req, res) => {
  try {
    const { teamId } = req.params;
    const { logoUrl } = req.body;
    const adminId = req.user.id;

    if (!logoUrl) {
      return res.status(400).json({
        success: false,
        message: 'URL del logo requerida'
      });
    }

    const result = await adminToolsService.uploadTeamLogo(
      parseInt(teamId),
      logoUrl,
      adminId
    );
    
    res.json({
      success: true,
      message: 'Logo de equipo subido exitosamente',
      result
    });
  } catch (error) {
    logger.error('Error uploading team logo:', error);
    res.status(400).json({
      success: false,
      message: 'Error al subir logo de equipo',
      error: error.message
    });
  }
});

// Eliminar logo personalizado de equipo
router.delete('/teams/:teamId/logo', async (req, res) => {
  try {
    const { teamId } = req.params;
    const adminId = req.user.id;

    const result = await adminToolsService.removeTeamLogo(
      parseInt(teamId),
      adminId
    );
    
    if (!result.success) {
      return res.status(404).json(result);
    }
    
    res.json({
      success: true,
      message: 'Logo personalizado eliminado exitosamente',
      result
    });
  } catch (error) {
    logger.error('Error removing team logo:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar logo de equipo',
      error: error.message
    });
  }
});

// ===== ESTADÍSTICAS DEL SISTEMA =====

// Obtener estadísticas generales del sistema
router.get('/stats/system', async (req, res) => {
  try {
    const stats = await adminToolsService.getSystemStats();
    res.json({ success: true, stats });
  } catch (error) {
    logger.error('Error getting system stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estadísticas del sistema',
      error: error.message
    });
  }
});

// Limpiar trabajos antiguos completados
router.post('/maintenance/cleanup-jobs', (req, res) => {
  try {
    adminToolsService.cleanupOldJobs();
    res.json({
      success: true,
      message: 'Trabajos antiguos limpiados exitosamente'
    });
  } catch (error) {
    logger.error('Error cleaning up old jobs:', error);
    res.status(500).json({
      success: false,
      message: 'Error al limpiar trabajos antiguos',
      error: error.message
    });
  }
});

// ===== SINCRONIZACIÓN DE DATOS =====

// Análisis del estado actual de los datos
router.get('/data/analysis', async (req, res) => {
  try {
    const analysis = await dataCompletionService.analyzeDataStatus();
    res.json({ success: true, analysis });
  } catch (error) {
    logger.error('Error analyzing data:', error);
    res.status(500).json({
      success: false,
      message: 'Error al analizar datos',
      error: error.message
    });
  }
});

// Verificar llamadas API disponibles
router.get('/data/api-status', async (req, res) => {
  try {
    const status = await apiFootballService.getRemainingCalls();
    res.json({ success: true, apiStatus: status });
  } catch (error) {
    logger.error('Error checking API status:', error);
    res.status(500).json({
      success: false,
      message: 'Error al verificar estado de API',
      error: error.message
    });
  }
});

// Sincronización inteligente completa
router.post('/data/intelligent-sync', async (req, res) => {
  try {
    const { 
      maxApiCalls = 80, 
      prioritizePlayers = true, 
      prioritizeRecentFixtures = true 
    } = req.body;

    logger.info('Starting intelligent sync from admin request', {
      maxApiCalls,
      prioritizePlayers,
      prioritizeRecentFixtures
    });

    const result = await dataCompletionService.intelligentSync({
      maxApiCalls,
      prioritizePlayers,
      prioritizeRecentFixtures
    });

    res.json({
      success: true,
      message: 'Sincronización inteligente completada',
      result
    });
  } catch (error) {
    logger.error('Error in intelligent sync:', error);
    res.status(500).json({
      success: false,
      message: 'Error en sincronización inteligente',
      error: error.message
    });
  }
});

// Sincronizar todos los equipos y jugadores
router.post('/data/sync-teams-players', async (req, res) => {
  try {
    logger.info('Starting teams and players sync from admin request');
    
    const result = await dataCompletionService.syncAllTeamsAndPlayers();
    
    res.json({
      success: true,
      message: 'Equipos y jugadores sincronizados',
      result
    });
  } catch (error) {
    logger.error('Error syncing teams and players:', error);
    res.status(500).json({
      success: false,
      message: 'Error al sincronizar equipos y jugadores',
      error: error.message
    });
  }
});

// Sincronizar todos los fixtures
router.post('/data/sync-fixtures', async (req, res) => {
  try {
    logger.info('Starting fixtures sync from admin request');
    
    const result = await dataCompletionService.syncAllFixtures();
    
    res.json({
      success: true,
      message: 'Fixtures sincronizados',
      result
    });
  } catch (error) {
    logger.error('Error syncing fixtures:', error);
    res.status(500).json({
      success: false,
      message: 'Error al sincronizar fixtures',
      error: error.message
    });
  }
});

// Sincronizar estadísticas de un fixture específico
router.post('/data/sync-fixture-stats/:fixtureApiId', async (req, res) => {
  try {
    const { fixtureApiId } = req.params;
    
    logger.info(`Starting fixture stats sync for ${fixtureApiId}`);
    
    const result = await dataCompletionService.syncFixturePlayerStats(parseInt(fixtureApiId));
    
    res.json({
      success: true,
      message: 'Estadísticas de fixture sincronizadas',
      result
    });
  } catch (error) {
    logger.error('Error syncing fixture stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error al sincronizar estadísticas de fixture',
      error: error.message
    });
  }
});

// Sincronizar eventos de un fixture específico
router.post('/data/sync-fixture-events/:fixtureApiId', async (req, res) => {
  try {
    const { fixtureApiId } = req.params;
    
    logger.info(`Starting fixture events sync for ${fixtureApiId}`);
    
    const result = await dataCompletionService.syncFixtureEvents(parseInt(fixtureApiId));
    
    res.json({
      success: true,
      message: 'Eventos de fixture sincronizados',
      result
    });
  } catch (error) {
    logger.error('Error syncing fixture events:', error);
    res.status(500).json({
      success: false,
      message: 'Error al sincronizar eventos de fixture',
      error: error.message
    });
  }
});

// ===== CONFIGURACIÓN DEL CAMPEONATO =====

// Obtener configuración completa del campeonato
router.get('/competition/config', async (req, res) => {
  try {
    const config = await competitionConfigService.getCompetitionConfig();
    
    res.json({
      success: true,
      data: config,
      message: 'Configuración del campeonato obtenida correctamente'
    });
  } catch (error) {
    logger.error('Error getting competition config:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener configuración del campeonato',
      details: error.message
    });
  }
});

// Obtener tipo de campeonato
router.get('/competition/type', async (req, res) => {
  try {
    const competitionType = await competitionConfigService.detectCompetitionType();
    
    res.json({
      success: true,
      data: competitionType
    });
  } catch (error) {
    logger.error('Error detecting competition type:', error);
    res.status(500).json({
      success: false,
      error: 'Error al detectar tipo de campeonato'
    });
  }
});

// Obtener total de fechas
router.get('/competition/rounds', async (req, res) => {
  try {
    const totalRounds = await competitionConfigService.getTotalRounds();
    
    res.json({
      success: true,
      data: totalRounds
    });
  } catch (error) {
    logger.error('Error getting total rounds:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener total de fechas'
    });
  }
});

// Obtener fecha actual
router.get('/competition/current-round', async (req, res) => {
  try {
    const currentRound = await competitionConfigService.getCurrentRound();
    
    if (!currentRound) {
      return res.json({
        success: true,
        data: null,
        message: 'No hay fecha activa en este momento'
      });
    }
    
    res.json({
      success: true,
      data: currentRound
    });
  } catch (error) {
    logger.error('Error getting current round:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener fecha actual'
    });
  }
});

// Obtener fechas procesadas
router.get('/competition/processed-rounds', async (req, res) => {
  try {
    const processedRounds = await competitionConfigService.getProcessedRounds();
    
    res.json({
      success: true,
      data: {
        count: processedRounds.length,
        rounds: processedRounds
      }
    });
  } catch (error) {
    logger.error('Error getting processed rounds:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener fechas procesadas'
    });
  }
});

module.exports = router;