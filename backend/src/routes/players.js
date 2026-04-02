const express = require('express');
const { prisma } = require('../utils/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { paginate, createPaginatedResponse } = require('../utils/helpers');

const router = express.Router();

/**
 * @swagger
 * /api/players:
 *   get:
 *     summary: Obtener lista de jugadores
 *     description: Retorna jugadores con filtros opcionales de posición, equipo, precio y búsqueda
 *     tags: [Players]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Número de página
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Jugadores por página
 *       - in: query
 *         name: position
 *         schema:
 *           type: string
 *           enum: [GOALKEEPER, DEFENDER, MIDFIELDER, FORWARD]
 *         description: Filtrar por posición
 *       - in: query
 *         name: teamId
 *         schema:
 *           type: string
 *         description: Filtrar por equipo
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Buscar por nombre del jugador
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *         description: Precio mínimo
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *         description: Precio máximo
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, price, points, form]
 *           default: name
 *         description: Campo para ordenar
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *         description: Orden ascendente o descendente
 *     responses:
 *       200:
 *         description: Lista de jugadores obtenida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     items:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Player'
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *       500:
 *         description: Error del servidor
 */
// @desc    Obtener jugadores con filtros
// @route   GET /api/players
// @access  Public
const getPlayers = asyncHandler(async (req, res) => {
  const { 
    page = 1, 
    limit = 20, 
    position, 
    teamId, 
    search, 
    minPrice, 
    maxPrice, 
    sortBy = 'name',
    order = 'asc' 
  } = req.query;

  const { skip, take } = paginate(parseInt(page), parseInt(limit));

  // Construir filtros
  const where = {};

  if (position) {
    where.position = position;
  }

  if (teamId) {
    where.teamId = teamId;
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } }
    ];
  }

  if (minPrice || maxPrice) {
    where.currentPrice = {};
    if (minPrice) where.currentPrice.gte = parseFloat(minPrice);
    if (maxPrice) where.currentPrice.lte = parseFloat(maxPrice);
  }

  // Construir ordenamiento
  const orderBy = {};
  if (sortBy === 'price') {
    orderBy.currentPrice = order;
  } else if (sortBy === 'points') {
    orderBy.totalPoints = order;
  } else if (sortBy === 'form') {
    orderBy.form = order;
  } else {
    orderBy.name = order;
  }

  // Obtener jugadores
  const [players, total] = await Promise.all([
    prisma.player.findMany({
      where,
      skip,
      take,
      orderBy,
      include: {
        team: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        }
      }
    }),
    prisma.player.count({ where })
  ]);

  const response = createPaginatedResponse(players, total, parseInt(page), parseInt(limit));

  res.json({
    success: true,
    data: {
      items: response.data,
      pagination: response.pagination
    }
  });
});

/**
 * @swagger
 * /api/players/{id}:
 *   get:
 *     summary: Obtener jugador por ID
 *     description: Retorna información detallada de un jugador incluyendo estadísticas recientes
 *     tags: [Players]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del jugador
 *     responses:
 *       200:
 *         description: Jugador obtenido correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Player'
 *       404:
 *         description: Jugador no encontrado
 *       500:
 *         description: Error del servidor
 */
// @desc    Obtener jugador por ID
// @route   GET /api/players/:id
// @access  Public
const getPlayer = asyncHandler(async (req, res) => {
  const player = await prisma.player.findUnique({
    where: { id: req.params.id },
    include: {
      team: {
        select: {
          id: true,
          name: true,
          logo: true,
          competition: {
            select: {
              id: true,
              name: true,
              country: true
            }
          }
        }
      },
      playerStats: {
        take: 10,
        orderBy: {
          fixture: {
            date: 'desc'
          }
        },
        include: {
          fixture: {
            select: {
              id: true,
              date: true,
              homeTeam: { select: { name: true, logo: true } },
              awayTeam: { select: { name: true, logo: true } },
              homeScore: true,
              awayScore: true,
              status: true
            }
          }
        }
      }
    }
  });

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Jugador no encontrado'
    });
  }

  res.json({
    success: true,
    data: player
  });
});

// @desc    Obtener estadísticas de jugador
// @route   GET /api/players/:id/stats
// @access  Public
const getPlayerStats = asyncHandler(async (req, res) => {
  const { season, limit = 100 } = req.query;
  
  // Obtener datos básicos del jugador con estadísticas agregadas
  const player = await prisma.player.findUnique({
    where: { id: req.params.id },
    select: {
      id: true,
      name: true,
      appearances: true,
      goals: true,
      assists: true,
      yellowCards: true,
      redCards: true,
      totalPoints: true,
      form: true,
      team: {
        select: {
          id: true,
          name: true,
          logo: true
        }
      }
    }
  });

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Jugador no encontrado'
    });
  }

  const where = {
    playerId: req.params.id
  };

  // Solo filtrar por temporada si se especifica explícitamente
  if (season) {
    where.season = parseInt(season);
  }

  // Usar PlayerRoundHistory que tiene datos más completos por ronda
  const roundHistory = await prisma.playerRoundHistory.findMany({
    where,
    take: parseInt(limit),
    orderBy: [
      { season: 'desc' },
      { calculatedAt: 'desc' }
    ],
    include: {
      fixture: {
        select: {
          id: true,
          date: true,
          round: true,
          homeTeam: { select: { name: true, logo: true } },
          awayTeam: { select: { name: true, logo: true } },
          homeScore: true,
          awayScore: true,
          status: true
        }
      }
    }
  });

  // Convertir el historial de rondas al formato esperado
  const processedStats = roundHistory.map(round => ({
    id: round.id,
    playerId: round.playerId,
    fixtureId: round.fixtureId,
    fixture: round.fixture,
    minutesPlayed: round.minutesPlayed,
    goals: round.goals,
    assists: round.assists,
    yellowCards: round.yellowCards,
    redCards: round.redCards,
    saves: round.saves,
    cleanSheet: round.cleanSheet,
    fantasyPoints: round.points,
    createdAt: round.calculatedAt,
    updatedAt: round.calculatedAt
  }));

  // Usar estadísticas calculadas desde PlayerRoundHistory para mayor precisión
  const playedStats = processedStats.filter(stat => stat.minutesPlayed > 0);
  
  const totals = {
    games: playedStats.length, // Solo contar partidos donde jugó
    goals: playedStats.reduce((acc, stat) => acc + stat.goals, 0),
    assists: playedStats.reduce((acc, stat) => acc + stat.assists, 0),
    yellowCards: playedStats.reduce((acc, stat) => acc + stat.yellowCards, 0),
    redCards: playedStats.reduce((acc, stat) => acc + stat.redCards, 0),
    fantasyPoints: playedStats.reduce((acc, stat) => acc + stat.fantasyPoints, 0),
    saves: playedStats.reduce((acc, stat) => acc + stat.saves, 0),
    cleanSheets: playedStats.filter(stat => stat.cleanSheet).length
  };

  // Calcular promedios
  const averages = {
    pointsPerGame: totals.games > 0 ? totals.fantasyPoints / totals.games : 0,
    minutesPerGame: totals.games > 0 ? playedStats.reduce((acc, stat) => acc + stat.minutesPlayed, 0) / totals.games : 0,
    goalsPerGame: totals.games > 0 ? totals.goals / totals.games : 0,
    assistsPerGame: totals.games > 0 ? totals.assists / totals.games : 0
  };

  res.json({
    success: true,
    data: {
      recentStats: processedStats,
      totals,
      averages
    }
  });
});

// @desc    Obtener jugadores más seleccionados
// @route   GET /api/players/popular
// @access  Public
const getPopularPlayers = asyncHandler(async (req, res) => {
  const { limit = 10, position } = req.query;

  const where = {};
  if (position) where.position = position;

  const players = await prisma.player.findMany({
    where,
    take: parseInt(limit),
    orderBy: [
      { form: 'desc' },
      { totalPoints: 'desc' }
    ],
    include: {
      team: {
        select: {
          id: true,
          name: true,
          logo: true
        }
      },
      _count: {
        select: {
          fantasySelections: true
        }
      }
    }
  });

  res.json({
    success: true,
    data: players
  });
});

// @desc    Obtener perfil completo de jugador con historial de puntos
// @route   GET /api/players/:id/profile
// @access  Public
const getPlayerProfile = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Obtener datos básicos del jugador
  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      team: {
        select: {
          id: true,
          name: true,
          logo: true
        }
      }
    }
  });

  if (!player) {
    return res.status(404).json({
      success: false,
      message: 'Jugador no encontrado'
    });
  }

  // Obtener historial de puntos por jornada
  const roundHistory = await prisma.playerRoundHistory.findMany({
    where: { playerId: id },
    orderBy: [
      { season: 'desc' },
      { calculatedAt: 'desc' }
    ],
    include: {
      fixture: {
        select: {
          id: true,
          date: true,
          round: true,
          homeTeam: {
            select: {
              name: true,
              logo: true
            }
          },
          awayTeam: {
            select: {
              name: true,
              logo: true
            }
          },
          homeScore: true,
          awayScore: true
        }
      }
    }
  });

  // Calcular estadísticas agregadas del historial
  const totalGames = roundHistory.length;
  const totalMinutes = roundHistory.reduce((sum, r) => sum + r.minutesPlayed, 0);
  const totalGoals = roundHistory.reduce((sum, r) => sum + r.goals, 0);
  const totalAssists = roundHistory.reduce((sum, r) => sum + r.assists, 0);
  const totalYellowCards = roundHistory.reduce((sum, r) => sum + r.yellowCards, 0);
  const totalRedCards = roundHistory.reduce((sum, r) => sum + r.redCards, 0);
  const totalCleanSheets = roundHistory.filter(r => r.cleanSheet).length;
  const avgPoints = totalGames > 0 ? player.totalPoints / totalGames : 0;

  // Preparar datos para el gráfico (últimos 10 partidos)
  const chartData = roundHistory.slice(0, 10).reverse().map(r => ({
    round: r.round,
    points: r.points,
    date: r.fixture.date
  }));

  // Preparar historial detallado para la tabla
  const detailedHistory = roundHistory.map(r => {
    const isHomeTeam = r.fixture.homeTeam.name === player.team.name;
    const opponent = isHomeTeam ? r.fixture.awayTeam : r.fixture.homeTeam;
    const result = `${r.fixture.homeScore ?? 0} - ${r.fixture.awayScore ?? 0}`;

    return {
      round: r.round,
      date: r.fixture.date,
      opponent: opponent.name,
      opponentLogo: opponent.logo,
      isHome: isHomeTeam,
      result,
      minutesPlayed: r.minutesPlayed,
      goals: r.goals,
      assists: r.assists,
      yellowCards: r.yellowCards,
      redCards: r.redCards,
      cleanSheet: r.cleanSheet,
      saves: r.saves,
      points: r.points
    };
  });

  // Respuesta completa
  res.json({
    success: true,
    data: {
      // Información básica
      player: {
        id: player.id,
        name: player.name,
        firstName: player.firstname,
        lastName: player.lastname,
        photo: player.photo,
        position: player.position,
        age: player.age,
        nationality: player.nationality,
        height: player.height,
        weight: player.weight,
        price: player.price,
        team: player.team
      },
      // Estadísticas totales
      stats: {
        totalPoints: player.totalPoints,
        form: player.form,
        totalGames,
        totalMinutes,
        totalGoals,
        totalAssists,
        totalYellowCards,
        totalRedCards,
        totalCleanSheets,
        avgPoints: Math.round(avgPoints * 10) / 10,
        avgMinutes: totalGames > 0 ? Math.round(totalMinutes / totalGames) : 0
      },
      // Datos para el gráfico
      chartData,
      // Historial detallado
      history: detailedHistory
    }
  });
});

// @desc    Obtener historial de precios de un jugador
// @route   GET /api/players/:id/price-history
// @access  Public
const getPlayerPriceHistory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { season } = req.query;

  // Verificar que el jugador existe
  const player = await prisma.player.findUnique({
    where: { id },
    select: { 
      id: true, 
      name: true, 
      price: true,
      team: {
        select: {
          name: true
        }
      }
    }
  });

  if (!player) {
    return res.status(404).json({
      success: false,
      message: 'Jugador no encontrado'
    });
  }

  // Construir filtro
  const where = { playerId: id };
  if (season) {
    where.season = parseInt(season);
  }

  // Obtener historial de precios
  const priceHistory = await prisma.playerPriceHistory.findMany({
    where,
    orderBy: [
      { season: 'asc' },
      { round: 'asc' }
    ]
  });

  // Calcular estadísticas del historial
  const stats = {
    currentPrice: player.price,
    initialPrice: priceHistory.length > 0 ? priceHistory[0].oldPrice : player.price,
    totalChange: player.price - (priceHistory.length > 0 ? priceHistory[0].oldPrice : player.price),
    maxPrice: Math.max(...priceHistory.map(h => h.newPrice), player.price),
    minPrice: Math.min(...priceHistory.map(h => h.oldPrice), player.price),
    numberOfChanges: priceHistory.length,
    increases: priceHistory.filter(h => h.change > 0).length,
    decreases: priceHistory.filter(h => h.change < 0).length
  };

  // Calcular porcentaje de cambio
  if (stats.initialPrice > 0) {
    stats.changePercentage = ((stats.totalChange / stats.initialPrice) * 100).toFixed(1);
  } else {
    stats.changePercentage = '0.0';
  }

  // Preparar datos para el gráfico
  const chartData = [];
  
  // Agregar precio inicial si hay historial
  if (priceHistory.length > 0) {
    chartData.push({
      round: 'Inicial',
      price: priceHistory[0].oldPrice,
      change: 0,
      season: priceHistory[0].season
    });
  }

  // Agregar todos los cambios de precio
  priceHistory.forEach(h => {
    chartData.push({
      round: h.round,
      price: h.newPrice,
      change: h.change,
      reason: h.reason,
      season: h.season,
      date: h.createdAt
    });
  });

  res.json({
    success: true,
    data: {
      player: {
        id: player.id,
        name: player.name,
        team: player.team.name,
        currentPrice: player.price
      },
      stats,
      history: priceHistory,
      chartData
    }
  });
});

// @desc    Obtener datos de jugador para una ronda específica
// @route   GET /api/players/:id/round/:round
// @access  Public
const getPlayerRoundData = asyncHandler(async (req, res) => {
  const { id, round } = req.params;

  // Obtener datos básicos del jugador
  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      team: {
        select: {
          id: true,
          name: true,
          logo: true
        }
      }
    }
  });

  if (!player) {
    return res.status(404).json({
      success: false,
      message: 'Jugador no encontrado'
    });
  }

  // Obtener datos de la ronda específica
  const roundHistory = await prisma.playerRoundHistory.findFirst({
    where: { 
      playerId: id,
      round: round
    },
    include: {
      fixture: {
        select: {
          id: true,
          date: true,
          round: true,
          homeTeam: {
            select: {
              name: true,
              logo: true
            }
          },
          awayTeam: {
            select: {
              name: true,
              logo: true
            }
          },
          homeScore: true,
          awayScore: true
        }
      }
    }
  });

  if (!roundHistory) {
    return res.status(404).json({
      success: false,
      message: 'Datos de ronda no encontrados'
    });
  }

  // Preparar datos de la ronda
  const isHomeTeam = roundHistory.fixture.homeTeam.name === player.team.name;
  const opponent = isHomeTeam ? roundHistory.fixture.awayTeam : roundHistory.fixture.homeTeam;
  const result = `${roundHistory.fixture.homeScore ?? 0} - ${roundHistory.fixture.awayScore ?? 0}`;

  const roundData = {
    round: roundHistory.round,
    date: roundHistory.fixture.date,
    opponent: opponent.name,
    opponentLogo: opponent.logo,
    isHome: isHomeTeam,
    result,
    minutesPlayed: roundHistory.minutesPlayed,
    goals: roundHistory.goals,
    assists: roundHistory.assists,
    yellowCards: roundHistory.yellowCards,
    redCards: roundHistory.redCards,
    cleanSheet: roundHistory.cleanSheet,
    saves: roundHistory.saves,
    points: roundHistory.points
  };

  res.json({
    success: true,
    data: {
      player: {
        id: player.id,
        name: player.name,
        firstName: player.firstname,
        lastName: player.lastname,
        photo: player.photo,
        position: player.position,
        age: player.age,
        nationality: player.nationality,
        height: player.height,
        weight: player.weight,
        price: player.price,
        team: player.team
      },
      roundData
    }
  });
});

router.get('/', getPlayers);
router.get('/popular', getPopularPlayers);
router.get('/:id/price-history', getPlayerPriceHistory);
router.get('/:id/profile', getPlayerProfile);
router.get('/:id/round/:round', getPlayerRoundData);
router.get('/:id', getPlayer);
router.get('/:id/stats', getPlayerStats);

module.exports = router;