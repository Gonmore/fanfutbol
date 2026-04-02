/**
 * History Routes
 * Endpoints para consultar el historial de puntuaciones
 */

const express = require('express');
const router = express.Router();
const roundHistoryService = require('../services/roundHistoryService');
const { authenticate } = require('../middleware/auth');

/**
 * POST /api/history/process-round
 * Procesa una jornada completa (solo admin)
 */
router.post('/process-round', authenticate, async (req, res) => {
  try {
    const { round, season } = req.body;
    
    if (!req.user.isAdmin) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    
    if (!round || !season) {
      return res.status(400).json({ error: 'Round and season are required' });
    }
    
    const result = await roundHistoryService.processRound(round, season);
    
    res.json(result);
  } catch (error) {
    console.error('Error processing round:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/history/player/:playerId
 * Obtiene el historial de un jugador
 */
router.get('/player/:playerId', async (req, res) => {
  try {
    const { playerId } = req.params;
    const { season = 2025, limit = 10 } = req.query;
    
    const history = await roundHistoryService.getPlayerHistory(
      playerId,
      parseInt(season),
      parseInt(limit)
    );
    
    res.json(history);
  } catch (error) {
    console.error('Error getting player history:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/history/team/:userId
 * Obtiene el historial de un equipo de usuario
 */
router.get('/team/:userId', authenticate, async (req, res) => {
  try {
    const { userId } = req.params;
    const { season = 2025, limit = 10 } = req.query;
    
    // Verificar que el usuario solo pueda ver su propio historial o ser admin
    if (req.user.id !== userId && !req.user.isAdmin) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    
    const history = await roundHistoryService.getUserTeamHistory(
      userId,
      parseInt(season),
      parseInt(limit)
    );
    
    res.json(history);
  } catch (error) {
    console.error('Error getting team history:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/history/league/:leagueId
 * Obtiene el historial de ranking de una liga
 */
router.get('/league/:leagueId', authenticate, async (req, res) => {
  try {
    const { leagueId } = req.params;
    const { season = 2025, limit = 10 } = req.query;
    
    const history = await roundHistoryService.getLeagueHistory(
      leagueId,
      parseInt(season),
      parseInt(limit)
    );
    
    res.json(history);
  } catch (error) {
    console.error('Error getting league history:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/history/round-details
 * Obtiene detalles completos de una jornada para un usuario
 */
router.get('/round-details', authenticate, async (req, res) => {
  try {
    const { userId, round, season = 2025 } = req.query;
    
    if (!userId || !round) {
      return res.status(400).json({ error: 'userId and round are required' });
    }
    
    // Verificar permisos
    if (req.user.id !== userId && !req.user.isAdmin) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    
    const details = await roundHistoryService.getRoundDetails(
      userId,
      round,
      parseInt(season)
    );
    
    if (!details) {
      return res.status(404).json({ error: 'Round details not found' });
    }
    
    res.json(details);
  } catch (error) {
    console.error('Error getting round details:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/history/my-history
 * Obtiene el historial del usuario autenticado
 */
router.get('/my-history', authenticate, async (req, res) => {
  try {
    const { season = 2025, limit = 10 } = req.query;
    
    const history = await roundHistoryService.getUserTeamHistory(
      req.user.id,
      parseInt(season),
      parseInt(limit)
    );
    
    res.json(history);
  } catch (error) {
    console.error('Error getting user history:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
