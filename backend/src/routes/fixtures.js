const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { asyncHandler } = require('../middleware/errorHandler');

const prisma = new PrismaClient();

// @desc    Obtener fixtures con filtros
// @route   GET /api/fixtures
// @access  Public
const getFixtures = asyncHandler(async (req, res) => {
  const {
    teamId,
    teamName,
    status,
    limit = 10,
    sortBy = 'date',
    order = 'asc'
  } = req.query;

  const where = {};

  // Filtrar por equipo (si el equipo juega como local o visitante)
  if (teamId) {
    where.OR = [
      { homeTeamId: teamId },
      { awayTeamId: teamId }
    ];
  } else if (teamName) {
    // Filtrar por nombre de equipo si no hay teamId
    where.OR = [
      { homeTeam: { name: { contains: teamName, mode: 'insensitive' } } },
      { awayTeam: { name: { contains: teamName, mode: 'insensitive' } } }
    ];
  }

  // Filtrar por estado del partido
  if (status) {
    where.status = status;
  } else {
    // Si no se especifica status, obtener partidos futuros por defecto
    // Para consultas específicas de equipo, solo mostrar partidos futuros
    if (teamId || teamName) {
      where.date = {
        gte: new Date()
      };
    } else {
      where.date = {
        gte: new Date()
      };
    }
  }

  // Ordenamiento
  const orderBy = {};
  if (sortBy === 'date') {
    orderBy.date = order === 'desc' ? 'desc' : 'asc';
  }

  const fixtures = await prisma.fixture.findMany({
    where,
    take: parseInt(limit),
    orderBy,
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
    }
  });

  res.json({
    success: true,
    data: {
      items: fixtures,
      total: fixtures.length
    }
  });
});

router.get('/', getFixtures);

module.exports = router;