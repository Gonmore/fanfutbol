/**
 * Live Tracking Routes
 * 
 * Endpoints para seguimiento en vivo de partidos y puntos
 */

const express = require('express');
const router = express.Router();
const { logger } = require('../utils/logger');
const { prisma } = require('../utils/database');

/**
 * @swagger
 * /api/live/current-matches:
 *   get:
 *     summary: Obtener partidos del día actual
 *     description: Retorna partidos en vivo, por comenzar y finalizados del día actual
 *     tags: [Live]
 *     responses:
 *       200:
 *         description: Lista de partidos obtenida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 live:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Fixture'
 *                 upcoming:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Fixture'
 *                 finished:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Fixture'
 *                 summary:
 *                   type: object
 *                   properties:
 *                     totalMatches:
 *                       type: integer
 *                     liveCount:
 *                       type: integer
 *                     upcomingCount:
 *                       type: integer
 *                     finishedCount:
 *                       type: integer
 *       500:
 *         description: Error del servidor
 */
router.get('/current-matches', async (req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    // Buscar fixtures de hoy
    const fixtures = await prisma.fixture.findMany({
      where: {
        date: {
          gte: todayStart,
          lte: todayEnd
        },
        status: {
          in: ['SCHEDULED', 'LIVE', '1H', '2H', 'HT', 'ET', 'P', 'FINISHED']
        }
      },
      orderBy: {
        date: 'asc'
      },
      select: {
        id: true,
        apiId: true,
        date: true,
        status: true,
        homeTeam: true,
        awayTeam: true,
        homeScore: true,
        awayScore: true,
        round: true,
        venue: true
      }
    });

    // Clasificar por estado
    const live = fixtures.filter(f => ['LIVE', '1H', '2H', 'HT', 'ET', 'P'].includes(f.status));
    const upcoming = fixtures.filter(f => f.status === 'SCHEDULED');
    const finished = fixtures.filter(f => f.status === 'FINISHED');

    logger.info(`✅ Current matches: ${live.length} live, ${upcoming.length} upcoming, ${finished.length} finished`);

    res.json({
      live,
      upcoming,
      finished,
      summary: {
        totalMatches: fixtures.length,
        liveCount: live.length,
        upcomingCount: upcoming.length,
        finishedCount: finished.length
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching current matches:', error);
    res.status(500).json({ error: 'Failed to fetch current matches' });
  }
});

/**
 * @swagger
 * /api/live/match/{fixtureId}:
 *   get:
 *     summary: Obtener detalles completos de un partido
 *     description: Retorna información detallada del partido incluyendo alineaciones y eventos
 *     tags: [Live]
 *     parameters:
 *       - in: path
 *         name: fixtureId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del partido
 *     responses:
 *       200:
 *         description: Detalles del partido obtenidos correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 fixture:
 *                   $ref: '#/components/schemas/Fixture'
 *                 events:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       player:
 *                         $ref: '#/components/schemas/Player'
 *                       points:
 *                         type: integer
 *                       goals:
 *                         type: integer
 *                       assists:
 *                         type: integer
 *                 summary:
 *                   type: object
 *                   properties:
 *                     totalEvents:
 *                       type: integer
 *                     homeLineup:
 *                       type: integer
 *                     awayLineup:
 *                       type: integer
 *       404:
 *         description: Partido no encontrado
 *       500:
 *         description: Error del servidor
 */
router.get('/match/:fixtureId', async (req, res) => {
  try {
    const { fixtureId } = req.params;

    const fixture = await prisma.fixture.findUnique({
      where: { id: fixtureId },
      include: {
        lineups: {
          include: {
            player: {
              select: {
                id: true,
                name: true,
                position: true,
                photo: true,
                price: true
              }
            }
          }
        }
      }
    });

    if (!fixture) {
      return res.status(404).json({ error: 'Match not found' });
    }

    // Obtener eventos del partido (si existen)
    const events = await prisma.playerRoundHistory.findMany({
      where: {
        fixtureId: fixtureId,
        round: fixture.round
      },
      include: {
        player: {
          select: {
            id: true,
            name: true,
            position: true,
            team: true,
            photo: true
          }
        }
      },
      orderBy: {
        points: 'desc'
      }
    });

    logger.info(`✅ Match details fetched: ${fixture.homeTeam} vs ${fixture.awayTeam}`);

    res.json({
      fixture,
      events,
      summary: {
        totalEvents: events.length,
        homeLineup: fixture.lineups.filter(l => l.team === fixture.homeTeam).length,
        awayLineup: fixture.lineups.filter(l => l.team === fixture.awayTeam).length
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching match details:', error);
    res.status(500).json({ error: 'Failed to fetch match details' });
  }
});

/**
 * @swagger
 * /api/live/my-points/{teamId}:
 *   get:
 *     summary: Obtener puntos en vivo del equipo fantasy
 *     description: Retorna los puntos acumulados en tiempo real de todos los jugadores del equipo durante la jornada activa
 *     tags: [Live]
 *     parameters:
 *       - in: path
 *         name: teamId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del equipo fantasy
 *     responses:
 *       200:
 *         description: Puntos en vivo obtenidos correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 team:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                 gameDay:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     round:
 *                       type: integer
 *                     status:
 *                       type: string
 *                 livePoints:
 *                   type: integer
 *                   description: Puntos totales del equipo (con multiplicador de capitán)
 *                 players:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       player:
 *                         $ref: '#/components/schemas/Player'
 *                       isCaptain:
 *                         type: boolean
 *                       isViceCaptain:
 *                         type: boolean
 *                       livePoints:
 *                         type: integer
 *                       multiplier:
 *                         type: integer
 *                         description: 2 si es capitán, 1 si no
 *                       finalPoints:
 *                         type: integer
 *                         description: Puntos con multiplicador aplicado
 *                       stats:
 *                         type: object
 *                         nullable: true
 *                 byPosition:
 *                   type: object
 *                   description: Jugadores agrupados por posición
 *                 summary:
 *                   type: object
 *                   properties:
 *                     playersPlaying:
 *                       type: integer
 *                       description: Jugadores con puntos > 0
 *                     captainPoints:
 *                       type: integer
 *                     benchPoints:
 *                       type: integer
 *       404:
 *         description: Equipo no encontrado
 *       500:
 *         description: Error del servidor
 */
router.get('/my-points/:teamId', async (req, res) => {
  try {
    const { teamId } = req.params;

    // Verificar equipo existe
    const team = await prisma.fantasyTeam.findUnique({
      where: { id: teamId },
      include: {
        selections: {
          include: {
            player: {
              select: {
                id: true,
                name: true,
                position: true,
                team: true,
                photo: true,
                price: true
              }
            }
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Obtener GameDay activo
    const activeGameDay = await prisma.gameDay.findFirst({
      where: {
        status: {
          in: ['IN_PROGRESS', 'CALCULATING']
        }
      },
      orderBy: {
        date: 'desc'
      }
    });

    if (!activeGameDay) {
      return res.json({
        team: {
          id: team.id,
          name: team.name
        },
        livePoints: 0,
        players: [],
        message: 'No active game day'
      });
    }

    // Obtener puntos en vivo de los jugadores del equipo
    const playerIds = team.selections.map(s => s.playerId);

    const liveStats = await prisma.playerRoundHistory.findMany({
      where: {
        playerId: {
          in: playerIds
        },
        round: activeGameDay.round
      },
      include: {
        player: {
          select: {
            id: true,
            name: true,
            position: true,
            team: true,
            photo: true
          }
        },
        fixture: {
          select: {
            id: true,
            status: true,
            minute: true,
            homeTeam: true,
            awayTeam: true,
            homeScore: true,
            awayScore: true
          }
        }
      }
    });

    // Mapear jugadores con sus puntos
    const playersWithPoints = team.selections.map(selection => {
      const liveData = liveStats.find(ls => ls.playerId === selection.playerId);
      
      return {
        selectionId: selection.id,
        player: selection.player,
        isCaptain: selection.isCaptain,
        isViceCaptain: selection.isViceCaptain,
        livePoints: liveData?.points || 0,
        multiplier: selection.isCaptain ? 2 : 1,
        finalPoints: (liveData?.points || 0) * (selection.isCaptain ? 2 : 1),
        stats: liveData ? {
          minutes: liveData.minutesPlayed,
          goals: liveData.goals,
          assists: liveData.assists,
          yellowCards: liveData.yellowCards,
          redCards: liveData.redCards,
          cleanSheet: liveData.cleanSheet,
          saves: liveData.saves
        } : null,
        match: liveData?.fixture || null
      };
    });

    // Calcular puntos totales
    const totalLivePoints = playersWithPoints.reduce((sum, p) => sum + p.finalPoints, 0);

    // Agrupar por posición
    const byPosition = {
      GOALKEEPER: playersWithPoints.filter(p => p.player.position === 'GOALKEEPER'),
      DEFENDER: playersWithPoints.filter(p => p.player.position === 'DEFENDER'),
      MIDFIELDER: playersWithPoints.filter(p => p.player.position === 'MIDFIELDER'),
      FORWARD: playersWithPoints.filter(p => p.player.position === 'FORWARD')
    };

    logger.info(`✅ Live points for team ${team.name}: ${totalLivePoints} points`);

    res.json({
      team: {
        id: team.id,
        name: team.name
      },
      gameDay: {
        id: activeGameDay.id,
        round: activeGameDay.round,
        status: activeGameDay.status
      },
      livePoints: totalLivePoints,
      players: playersWithPoints,
      byPosition,
      summary: {
        playersPlaying: playersWithPoints.filter(p => p.livePoints > 0).length,
        captainPoints: playersWithPoints.find(p => p.isCaptain)?.finalPoints || 0,
        benchPoints: 0 // TODO: implementar banco
      }
    });

  } catch (error) {
    logger.error('❌ Error fetching live points:', error);
    res.status(500).json({ error: 'Failed to fetch live points' });
  }
});

/**
 * @swagger
 * /api/live/top-scorers:
 *   get:
 *     summary: Obtener mejores jugadores de la jornada
 *     description: Retorna el top de jugadores con más puntos en la jornada activa
 *     tags: [Live]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Número de jugadores a retornar (máximo)
 *     responses:
 *       200:
 *         description: Top jugadores obtenido correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 round:
 *                   type: integer
 *                 status:
 *                   type: string
 *                   example: "IN_PROGRESS"
 *                 topScorers:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       player:
 *                         $ref: '#/components/schemas/Player'
 *                       points:
 *                         type: integer
 *                       stats:
 *                         type: object
 *                         properties:
 *                           minutes:
 *                             type: integer
 *                           goals:
 *                             type: integer
 *                           assists:
 *                             type: integer
 *                           cleanSheet:
 *                             type: boolean
 *                           saves:
 *                             type: integer
 *                           yellowCards:
 *                             type: integer
 *                           redCards:
 *                             type: integer
 *                       match:
 *                         type: object
 *                         properties:
 *                           homeTeam:
 *                             type: string
 *                           awayTeam:
 *                             type: string
 *                           homeScore:
 *                             type: integer
 *                           awayScore:
 *                             type: integer
 *                           status:
 *                             type: string
 *       500:
 *         description: Error del servidor
 */
router.get('/top-scorers', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Obtener GameDay activo
    const activeGameDay = await prisma.gameDay.findFirst({
      where: {
        status: {
          in: ['IN_PROGRESS', 'CALCULATING', 'COMPLETED']
        }
      },
      orderBy: {
        date: 'desc'
      }
    });

    if (!activeGameDay) {
      return res.json({
        topScorers: [],
        message: 'No active game day'
      });
    }

    const topScorers = await prisma.playerRoundHistory.findMany({
      where: {
        round: activeGameDay.round
      },
      orderBy: {
        points: 'desc'
      },
      take: parseInt(limit),
      include: {
        player: {
          select: {
            id: true,
            name: true,
            position: true,
            team: true,
            photo: true,
            price: true
          }
        },
        fixture: {
          select: {
            homeTeam: true,
            awayTeam: true,
            homeScore: true,
            awayScore: true,
            status: true
          }
        }
      }
    });

    logger.info(`✅ Top scorers: ${topScorers.length} players`);

    res.json({
      round: activeGameDay.round,
      status: activeGameDay.status,
      topScorers: topScorers.map(scorer => ({
        player: scorer.player,
        points: scorer.points,
        stats: {
          minutes: scorer.minutesPlayed,
          goals: scorer.goals,
          assists: scorer.assists,
          cleanSheet: scorer.cleanSheet,
          saves: scorer.saves,
          yellowCards: scorer.yellowCards,
          redCards: scorer.redCards
        },
        match: scorer.fixture
      }))
    });

  } catch (error) {
    logger.error('❌ Error fetching top scorers:', error);
    res.status(500).json({ error: 'Failed to fetch top scorers' });
  }
});

module.exports = router;
