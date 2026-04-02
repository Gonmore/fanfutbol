const express = require('express');
const { protect } = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const { logger } = require('../utils/logger');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/competitions/config - Obtener configuración del campeonato
router.get('/config', protect, async (req, res) => {
  try {
    const season = parseInt(process.env.SEASON || '2025');
    const leagueId = parseInt(process.env.LEAGUE_ID || '344');
    
    // Obtener jornadas desde fixtures
    const rounds = await prisma.fixture.findMany({
      select: { round: true },
      distinct: ['round'],
      orderBy: { round: 'asc' }
    });

    // Calcular jornada actual (última con partidos finalizados o en curso)
    const now = new Date();
    const currentRoundData = await prisma.fixture.findFirst({
      where: {
        OR: [
          { status: { in: ['LIVE', '1H', 'HT', '2H', 'ET', 'P'] } },
          { 
            status: 'FT',
            date: { lte: now }
          }
        ]
      },
      orderBy: { date: 'desc' },
      select: { round: true }
    });

    // Próxima jornada (primer fixture futuro)
    const nextRoundData = await prisma.fixture.findFirst({
      where: {
        date: { gte: now },
        status: { in: ['NS', 'TBD'] }
      },
      orderBy: { date: 'asc' },
      select: { round: true, date: true }
    });

    res.json({
      success: true,
      data: {
        season,
        leagueId,
        totalRounds: rounds.length,
        availableRounds: rounds.map(r => r.round),
        currentRound: currentRoundData?.round || null,
        nextRound: nextRoundData ? {
          name: nextRoundData.round,
          startDate: nextRoundData.date
        } : null
      }
    });
  } catch (error) {
    logger.error('Error al obtener configuración del campeonato:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener configuración del campeonato'
    });
  }
});

// GET /api/competitions/type - Obtener tipo de campeonato
router.get('/type', protect, async (req, res) => {
  try {
    // Detectar tipo desde fixtures en BD
    const rounds = await prisma.fixture.groupBy({
      by: ['round'],
      _count: { round: true }
    });

    // Si todas las jornadas tienen similar cantidad de partidos, es liga
    // Si varían mucho, es copa/torneo
    const isLeague = rounds.length > 20; // Liga típicamente tiene 38+ jornadas
    
    res.json({
      success: true,
      data: {
        type: isLeague ? 'League' : 'Cup',
        totalRounds: rounds.length
      }
    });
  } catch (error) {
    logger.error('Error al detectar tipo de campeonato:', error);
    res.status(500).json({
      success: false,
      error: 'Error al detectar tipo de campeonato'
    });
  }
});

// GET /api/competitions/rounds - Obtener todas las fechas disponibles
router.get('/rounds', protect, async (req, res) => {
  try {
    const rounds = await prisma.fixture.findMany({
      select: { round: true },
      distinct: ['round'],
      orderBy: { round: 'asc' }
    });

    res.json({
      success: true,
      data: rounds.map(r => r.round)
    });
  } catch (error) {
    logger.error('Error al obtener fechas:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener fechas'
    });
  }
});

// GET /api/competitions/current-round - Obtener fecha actual
router.get('/current-round', protect, async (req, res) => {
  try {
    const now = new Date();
    const currentRound = await prisma.fixture.findFirst({
      where: {
        OR: [
          { status: { in: ['LIVE', '1H', 'HT', '2H', 'ET', 'P'] } },
          { 
            status: 'FT',
            date: { lte: now }
          }
        ]
      },
      orderBy: { date: 'desc' },
      select: { round: true }
    });

    res.json({
      success: true,
      data: currentRound?.round || null
    });
  } catch (error) {
    logger.error('Error al obtener fecha actual:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener fecha actual'
    });
  }
});

// GET /api/competitions/next-round - Obtener próxima fecha
router.get('/next-round', protect, async (req, res) => {
  try {
    const now = new Date();
    const nextRound = await prisma.fixture.findFirst({
      where: {
        date: { gte: now },
        status: { in: ['NS', 'TBD'] }
      },
      orderBy: { date: 'asc' },
      select: { round: true, date: true }
    });

    res.json({
      success: true,
      data: nextRound ? {
        name: nextRound.round,
        startDate: nextRound.date
      } : null
    });
  } catch (error) {
    logger.error('Error al obtener próxima fecha:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener próxima fecha'
    });
  }
});

// GET /api/competitions/rounds/:roundName/fixtures - Obtener fixtures de una jornada específica
router.get('/rounds/:roundName/fixtures', protect, async (req, res) => {
  try {
    const { roundName } = req.params;
    
    // Buscar fixtures por el nombre de la jornada
    const fixtures = await prisma.fixture.findMany({
      where: {
        round: roundName
      },
      include: {
        homeTeam: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        },
        awayTeam: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        }
      },
      orderBy: {
        date: 'asc'
      }
    });
    
    res.json({
      success: true,
      data: fixtures
    });
  } catch (error) {
    logger.error('Error al obtener partidos de la jornada:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener partidos de la jornada'
    });
  }
});

module.exports = router;
