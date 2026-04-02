const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect: auth } = require('../middleware/auth');
const { logger } = require('../utils/logger');

const prisma = new PrismaClient();
const router = express.Router();

// Constantes de configuración
const FORMATIONS = {
  'FORMATION_3_4_3': { gk: 1, def: 3, mid: 4, for: 3 },
  'FORMATION_3_5_2': { gk: 1, def: 3, mid: 5, for: 2 },
  'FORMATION_4_3_3': { gk: 1, def: 4, mid: 3, for: 3 },
  'FORMATION_4_4_2': { gk: 1, def: 4, mid: 4, for: 2 },
  'FORMATION_4_5_1': { gk: 1, def: 4, mid: 5, for: 1 },
  'FORMATION_5_3_2': { gk: 1, def: 5, mid: 3, for: 2 },
  'FORMATION_5_4_1': { gk: 1, def: 5, mid: 4, for: 1 }
};

const SQUAD_LIMITS = {
  total: 15,
  goalkeepers: 2,
  defenders: 5,
  midfielders: 5,
  forwards: 3,
  starting: 11
};

// GET /api/fantasy/my-team - Obtener equipo actual del usuario (para Dashboard)
router.get('/my-team', auth, async (req, res) => {
  try {
    // Buscar el equipo del usuario (primer equipo encontrado)
    const team = await prisma.fantasyTeam.findFirst({
      where: { 
        userId: req.user.id
      },
      include: {
        selections: {
          include: {
            player: {
              include: {
                team: {
                  select: {
                    id: true,
                    name: true,
                    logo: true
                  }
                }
              }
            }
          },
          orderBy: {
            createdAt: 'asc'
          }
        },
        user: {
          select: {
            avatar: true,
            favoriteTeamId: true,
            favoriteTeam: {
              select: {
                id: true,
                name: true,
                logo: true
              }
            }
          }
        }
      }
    });

    // Si no tiene equipo, retornar null
    if (!team) {
      return res.json({
        success: true,
        data: null
      });
    }

    // Calcular estadísticas del equipo
    const players = team.selections.map(sel => sel.player);
    const totalValue = players.reduce((sum, p) => sum + (p.price || 0), 0);
    const budget = 110 - totalValue; // Presupuesto inicial de 110M

    // Obtener puntos de la última jornada (si existe)
    const season = parseInt(process.env.SEASON || '2025');
    const lastRoundPoints = await prisma.playerRoundHistory.aggregate({
      where: {
        playerId: { in: players.map(p => p.id) },
        season
      },
      _sum: {
        points: true
      }
    });

    // Formatear respuesta
    const response = {
      id: team.id,
      teamName: team.name,
      formation: team.formation || '4-3-3',
      budget: Math.round(budget * 10) / 10,
      totalPoints: players.reduce((sum, p) => sum + (p.totalPoints || 0), 0),
      lastRoundPoints: lastRoundPoints._sum.points || 0,
      avatar: team.user.avatar,
      favoriteTeam: team.user.favoriteTeam,
      players: team.selections.map(sel => ({
        id: sel.player.id,
        name: sel.player.name,
        position: sel.player.position,
        photo: sel.player.photo,
        price: sel.player.price,
        totalPoints: sel.player.totalPoints,
        form: sel.player.form,
        team: sel.player.team,
        isStarting: sel.isStarting,
        isCaptain: sel.isCaptain,
        isViceCaptain: sel.isViceCaptain,
        purchasePrice: sel.purchasePrice
      })),
      playerCount: players.length
    };

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('Error fetching my-team:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener el equipo',
      error: error.message
    });
  }
});

// GET /api/fantasy/teams - Obtener equipos del usuario
router.get('/teams', auth, async (req, res) => {
  try {
    const teams = await prisma.fantasyTeam.findMany({
      where: { userId: req.user.id },
      include: {
        selections: {
          include: {
            player: {
              include: { team: true }
            }
          }
        }
      }
    });

    res.json({
      success: true,
      data: teams
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// POST /api/fantasy/teams - Crear nuevo equipo
router.post('/teams', auth, async (req, res) => {
  try {
    const { name, avatar, favoriteTeamId } = req.body;
    
    if (!name || name.trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: 'El nombre del equipo debe tener al menos 3 caracteres'
      });
    }

    // Verificar si el usuario ya tiene un equipo
    const existingTeam = await prisma.fantasyTeam.findFirst({
      where: { userId: req.user.id }
    });

    if (existingTeam) {
      return res.status(400).json({
        success: false,
        error: 'Ya tienes un equipo creado. Cada usuario solo puede tener un equipo.'
      });
    }

    // Verificar que el equipo favorito existe si se especifica
    if (favoriteTeamId) {
      const favoriteTeam = await prisma.team.findUnique({
        where: { id: favoriteTeamId }
      });
      if (!favoriteTeam) {
        return res.status(400).json({
          success: false,
          error: 'El equipo favorito seleccionado no existe.'
        });
      }
    }

    // Actualizar el perfil del usuario con avatar y equipo favorito
    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        avatar: avatar,
        favoriteTeamId: favoriteTeamId
      }
    });

    // Crear equipo fantasy
    const team = await prisma.fantasyTeam.create({
      data: {
        name: name.trim(),
        userId: req.user.id,
        formation: 'FORMATION_4_4_2' // Formación por defecto
      }
    });
    
    res.status(201).json({
      success: true,
      data: team
    });
  } catch (error) {
    console.error('Error creating fantasy team:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/fantasy/teams/:id - Obtener equipo específico con alineación
router.get('/teams/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Obtener equipo con todas sus selecciones y jugadores
    const team = await prisma.fantasyTeam.findUnique({
      where: { id },
      include: {
        selections: {
          include: {
            player: {
              include: {
                team: {
                  select: {
                    id: true,
                    name: true,
                    logo: true
                  }
                }
              }
            }
          },
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Equipo no encontrado'
      });
    }
    
    // Verificar que el equipo pertenece al usuario
    if (team.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Acceso denegado'
      });
    }

    res.json({
      success: true,
      data: team
    });
  } catch (error) {
    logger.error('Error obteniendo equipo:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// GET /api/fantasy/teams/:id/history - Obtener historial del equipo por fecha
router.get('/teams/:id/history', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { round, limit = 10 } = req.query;
    const season = parseInt(process.env.SEASON || '2025');

    // Verificar que el equipo pertenece al usuario
    const team = await prisma.fantasyTeam.findUnique({
      where: { id }
    });

    if (!team || team.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Acceso denegado'
      });
    }

    // Si se especifica una fecha, obtener solo esa fecha
    if (round) {
      const roundHistory = await prisma.userTeamRoundHistory.findUnique({
        where: {
          fantasyTeamId_round_season: {
            fantasyTeamId: id,
            round,
            season
          }
        }
      });

      if (!roundHistory) {
        return res.status(404).json({
          success: false,
          message: 'No hay historial para esta fecha'
        });
      }

      // Obtener IDs de jugadores del lineup y bench
      const lineupPlayerIds = roundHistory.lineup.map(p => p.playerId);
      const benchPlayerIds = roundHistory.bench.map(p => p.playerId);
      const allPlayerIds = [...lineupPlayerIds, ...benchPlayerIds];

      const players = await prisma.player.findMany({
        where: {
          id: {
            in: allPlayerIds
          }
        },
        include: {
          team: {
            select: {
              name: true,
              logo: true
            }
          }
        }
      });

      const playersMap = players.reduce((acc, player) => {
        acc[player.id] = player;
        return acc;
      }, {});

      // Obtener estadísticas detalladas de la ronda para cada jugador
      const playerStats = await prisma.playerRoundHistory.findMany({
        where: {
          playerId: { in: allPlayerIds },
          round: roundData.name,
          season
        },
        include: {
          fixture: {
            select: {
              id: true,
              homeTeam: true,
              awayTeam: true,
              homeScore: true,
              awayScore: true,
              status: true,
              date: true
            }
          }
        }
      });

      const statsMap = playerStats.reduce((acc, stat) => {
        acc[stat.playerId] = stat;
        return acc;
      }, {});

      const enrichedLineup = roundHistory.lineup.map(p => {
        const player = playersMap[p.playerId];
        const stats = statsMap[p.playerId];

        return {
          playerId: p.playerId,
          isCaptain: p.isCaptain,
          isViceCaptain: p.isViceCaptain,
          points: p.points,
          multiplier: p.isCaptain ? 2 : 1,
          finalPoints: p.points * (p.isCaptain ? 2 : 1),
          player: player ? {
            id: player.id,
            name: player.name,
            position: player.position,
            photo: player.photo,
            team: player.team
          } : null,
          stats: stats ? {
            minutesPlayed: stats.minutesPlayed,
            goals: stats.goals,
            assists: stats.assists,
            yellowCards: stats.yellowCards,
            redCards: stats.redCards,
            cleanSheet: stats.cleanSheet,
            saves: stats.saves,
            penaltiesSaved: stats.penaltiesSaved,
            penaltiesMissed: stats.penaltiesMissed,
            ownGoals: stats.ownGoals,
            fixture: stats.fixture
          } : null
        };
      });

      const enrichedBench = roundHistory.bench.map(p => {
        const player = playersMap[p.playerId];
        const stats = statsMap[p.playerId];

        return {
          playerId: p.playerId,
          points: p.points,
          player: player ? {
            id: player.id,
            name: player.name,
            position: player.position,
            photo: player.photo,
            team: player.team
          } : null,
          stats: stats ? {
            minutesPlayed: stats.minutesPlayed,
            goals: stats.goals,
            assists: stats.assists,
            yellowCards: stats.yellowCards,
            redCards: stats.redCards,
            cleanSheet: stats.cleanSheet,
            saves: stats.saves,
            penaltiesSaved: stats.penaltiesSaved,
            penaltiesMissed: stats.penaltiesMissed,
            ownGoals: stats.ownGoals,
            fixture: stats.fixture
          } : null
        };
      });

      return res.json({
        success: true,
        data: {
          round: roundHistory.round,
          season: roundHistory.season,
          weekPoints: roundHistory.weekPoints,
          totalPoints: roundHistory.totalPoints,
          teamValue: roundHistory.teamValue,
          formation: roundHistory.formation,
          transfersMade: roundHistory.transfersMade,
          wildcardUsed: roundHistory.wildcardUsed,
          lineup: enrichedLineup,
          bench: enrichedBench,
          summary: {
            lineupPoints: enrichedLineup.reduce((sum, p) => sum + p.finalPoints, 0),
            benchPoints: enrichedBench.reduce((sum, p) => sum + p.points, 0),
            captainPoints: enrichedLineup.find(p => p.isCaptain)?.finalPoints || 0,
            playersPlayed: enrichedLineup.filter(p => p.stats && p.stats.minutesPlayed > 0).length
          },
          createdAt: roundHistory.createdAt
        }
      });
    }

    // Obtener historial de las últimas fechas
    const history = await prisma.userTeamRoundHistory.findMany({
      where: {
        fantasyTeamId: id,
        season
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: parseInt(limit)
    });

    res.json({
      success: true,
      data: {
        season,
        history: history.map(h => ({
          round: h.round,
          weekPoints: h.weekPoints,
          totalPoints: h.totalPoints,
          teamValue: h.teamValue,
          formation: h.formation,
          transfersMade: h.transfersMade,
          wildcardUsed: h.wildcardUsed,
          createdAt: h.createdAt
        }))
      }
    });
  } catch (error) {
    logger.error('Error getting team history:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener historial del equipo'
    });
  }
});

// GET /api/fantasy/players - Obtener jugadores disponibles
router.get('/players', auth, async (req, res) => {
  try {
    const {
      position,
      maxPrice,
      minPrice,
      teamId,
      page = 1,
      limit = 20
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Construir cláusula WHERE
    const where = {};

    if (position) {
      const positionMap = {
        'Goalkeeper': 'GOALKEEPER',
        'Defender': 'DEFENDER',
        'Midfielder': 'MIDFIELDER',
        'Attacker': 'FORWARD',
        'Forward': 'FORWARD'
      };
      where.position = positionMap[position] || position.toUpperCase();
    }

    if (maxPrice || minPrice) {
      where.price = {};
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
      if (minPrice) where.price.gte = parseFloat(minPrice);
    }

    if (teamId) {
      where.teamId = teamId;
    }

    // Obtener total de jugadores que cumplen filtros para paginación
    const totalCount = await prisma.player.count({ where });

    // Obtener jugadores
    const players = await prisma.player.findMany({
      where,
      skip: offset,
      take: parseInt(limit),
      include: {
        team: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        }
      },
      orderBy: {
        totalPoints: 'desc'
      }
    });

    // Devolver en formato consistente
    res.json({
      success: true,
      data: {
        items: players,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: totalCount,
          totalPages: Math.max(1, Math.ceil(totalCount / parseInt(limit)))
        }
      }
    });
  } catch (error) {
    logger.error('Error obteniendo jugadores:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// POST /api/fantasy/teams/:id/players - Añadir jugador al equipo
router.post('/teams/:id/players', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { playerId } = req.body;

    // Verificar que el equipo pertenece al usuario
    const team = await prisma.fantasyTeam.findUnique({
      where: { id },
      include: {
        selections: true
      }
    });

    if (!team || team.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Acceso denegado'
      });
    }

    // Obtener el jugador
    const player = await prisma.player.findUnique({
      where: { id: playerId }
    });

    if (!player) {
      return res.status(404).json({
        success: false,
        message: 'Jugador no encontrado'
      });
    }

    // Validaciones
    const currentSelections = team.selections;

    // Verificar si ya está en el equipo
    if (currentSelections.some(s => s.playerId === playerId)) {
      return res.status(400).json({
        success: false,
        message: 'El jugador ya está en el equipo'
      });
    }

    // Verificar límite total (15 jugadores)
    if (currentSelections.length >= SQUAD_LIMITS.total) {
      return res.status(400).json({
        success: false,
        message: 'Equipo completo (15/15 jugadores)'
      });
    }

    // Contar jugadores por posición
    const positionCounts = {
      gk: currentSelections.filter(s => s.player?.position === 'GOALKEEPER').length,
      def: currentSelections.filter(s => s.player?.position === 'DEFENDER').length,
      mid: currentSelections.filter(s => s.player?.position === 'MIDFIELDER').length,
      for: currentSelections.filter(s => s.player?.position === 'FORWARD').length
    };

    // Verificar límites por posición
    switch (player.position) {
      case 'GOALKEEPER':
        if (positionCounts.gk >= SQUAD_LIMITS.goalkeepers) {
          return res.status(400).json({
            success: false,
            message: `Límite de porteros alcanzado (${SQUAD_LIMITS.goalkeepers}/${SQUAD_LIMITS.goalkeepers})`
          });
        }
        break;
      case 'DEFENDER':
        if (positionCounts.def >= SQUAD_LIMITS.defenders) {
          return res.status(400).json({
            success: false,
            message: `Límite de defensores alcanzado (${SQUAD_LIMITS.defenders}/${SQUAD_LIMITS.defenders})`
          });
        }
        break;
      case 'MIDFIELDER':
        if (positionCounts.mid >= SQUAD_LIMITS.midfielders) {
          return res.status(400).json({
            success: false,
            message: `Límite de mediocampistas alcanzado (${SQUAD_LIMITS.midfielders}/${SQUAD_LIMITS.midfielders})`
          });
        }
        break;
      case 'FORWARD':
        if (positionCounts.for >= SQUAD_LIMITS.forwards) {
          return res.status(400).json({
            success: false,
            message: `Límite de delanteros alcanzado (${SQUAD_LIMITS.forwards}/${SQUAD_LIMITS.forwards})`
          });
        }
        break;
    }

    // Verificar presupuesto
    const totalValue = currentSelections.reduce((sum, s) => sum + s.purchasePrice, 0);
    if (totalValue + player.price > team.budget) {
      return res.status(400).json({
        success: false,
        message: 'Presupuesto insuficiente'
      });
    }

    // Crear selección
    const selection = await prisma.fantasySelection.create({
      data: {
        fantasyTeamId: id,
        playerId,
        purchasePrice: player.price,
        isStarting: false
      },
      include: {
        player: {
          include: {
            team: {
              select: {
                id: true,
                name: true,
                logo: true
              }
            }
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      data: selection
    });
  } catch (error) {
    logger.error('Error añadiendo jugador:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// DELETE /api/fantasy/teams/:id/players/:playerId - Remover jugador del equipo
router.delete('/teams/:id/players/:playerId', auth, async (req, res) => {
  try {
    const { id, playerId } = req.params;

    // Verificar que el equipo pertenece al usuario
    const team = await prisma.fantasyTeam.findUnique({
      where: { id }
    });

    if (!team || team.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Acceso denegado'
      });
    }

    // Buscar la selección
    const selection = await prisma.fantasySelection.findUnique({
      where: {
        fantasyTeamId_playerId: {
          fantasyTeamId: id,
          playerId
        }
      }
    });

    if (!selection) {
      return res.status(404).json({
        success: false,
        message: 'Jugador no encontrado en el equipo'
      });
    }

    // Eliminar selección
    await prisma.fantasySelection.delete({
      where: { id: selection.id }
    });

    res.json({
      success: true,
      message: 'Jugador eliminado del equipo'
    });
  } catch (error) {
    logger.error('Error eliminando jugador:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// PUT /api/fantasy/teams/:id/lineup - Configurar alineación automática
router.put('/teams/:id/lineup', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { formation = 'FORMATION_4_4_2' } = req.body;

    // Verificar que el equipo pertenece al usuario
    const team = await prisma.fantasyTeam.findUnique({
      where: { id }
    });

    if (!team || team.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Acceso denegado'
      });
    }

    // Por ahora solo actualizar formación (lineup automático se puede implementar después)
    const updatedTeam = await prisma.fantasyTeam.update({
      where: { id },
      data: { formation }
    });

    res.json({
      success: true,
      data: updatedTeam,
      message: 'Formación actualizada'
    });
  } catch (error) {
    logger.error('Error actualizando lineup:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// PUT /api/fantasy/teams/:id/formation - Cambiar formación
router.put('/teams/:id/formation', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { formation } = req.body;

    // Verificar que el equipo pertenece al usuario
    const team = await prisma.fantasyTeam.findUnique({
      where: { id }
    });

    if (!team || team.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Acceso denegado'
      });
    }

    // Verificar que la formación existe
    if (!FORMATIONS[formation]) {
      return res.status(400).json({
        success: false,
        message: 'Formación inválida'
      });
    }

    const updatedTeam = await prisma.fantasyTeam.update({
      where: { id },
      data: { formation },
      include: {
        selections: {
          include: {
            player: {
              include: { team: true }
            }
          }
        }
      }
    });

    res.json({
      success: true,
      data: updatedTeam
    });
  } catch (error) {
    logger.error('Error cambiando formación:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// GET /api/fantasy/teams/:id/stats - Obtener estadísticas del equipo
router.get('/teams/:id/stats', auth, async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar que el equipo pertenece al usuario
    const team = await prisma.fantasyTeam.findUnique({
      where: { id },
      include: {
        selections: {
          include: {
            player: true
          }
        }
      }
    });

    if (!team || team.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Acceso denegado'
      });
    }

    // Calcular estadísticas básicas
    const stats = {
      totalPlayers: team.selections.length,
      totalValue: team.selections.reduce((sum, s) => sum + s.purchasePrice, 0),
      remainingBudget: team.budget - team.selections.reduce((sum, s) => sum + s.purchasePrice, 0),
      totalPoints: team.totalPoints,
      averagePoints: team.selections.length > 0 ? 
        team.selections.reduce((sum, s) => sum + (s.player?.totalPoints || 0), 0) / team.selections.length : 0,
      positionBreakdown: {
        goalkeepers: team.selections.filter(s => s.player?.position === 'GOALKEEPER').length,
        defenders: team.selections.filter(s => s.player?.position === 'DEFENDER').length,
        midfielders: team.selections.filter(s => s.player?.position === 'MIDFIELDER').length,
        forwards: team.selections.filter(s => s.player?.position === 'FORWARD').length
      }
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Error obteniendo stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estadísticas'
    });
  }
});

// GET /api/fantasy/debug/all-history - Ver TODOS los datos de historial (temporal debug)
router.get('/debug/all-history', async (req, res) => {
  try {
    const season = parseInt(process.env.SEASON || '2025');

    const historyRecords = await prisma.userTeamRoundHistory.findMany({
      where: {
        season
      },
      select: {
        fantasyTeamId: true,
        round: true,
        season: true,
        weekPoints: true,
        totalPoints: true
      },
      take: 10 // Solo los primeros 10 registros para no saturar
    });

    res.json({
      success: true,
      data: {
        season,
        totalRecords: historyRecords.length,
        sampleRecords: historyRecords
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// POST /api/fantasy/admin/process-round/:roundNumber - Procesar y guardar historial de una ronda (admin)
router.post('/admin/process-round/:roundNumber', async (req, res) => {
  try {
    const { roundNumber } = req.params;
    const season = parseInt(process.env.SEASON || '2025');

    // Buscar la ronda
    const round = await prisma.round.findFirst({
      where: {
        number: parseInt(roundNumber),
        season
      }
    });

    if (!round) {
      return res.status(404).json({
        success: false,
        message: 'Ronda no encontrada'
      });
    }

    // Obtener todos los equipos activos
    const teams = await prisma.fantasyTeam.findMany({
      include: {
        selections: {
          include: {
            player: true
          }
        }
      }
    });

    console.log(`Procesando historial de ${teams.length} equipos para ${round.name}...`);

    let processedCount = 0;
    const errors = [];

    for (const team of teams) {
      try {
        // Calcular puntos de la semana basado en las selecciones actuales
        // NOTA: Esto es una implementación básica. Debería obtener los puntos reales de esa ronda.
        const lineup = team.selections
          .filter(s => s.isStarting)
          .map(s => ({
            playerId: s.playerId,
            position: s.position || 0,
            isCaptain: s.isCaptain,
            isViceCaptain: s.isViceCaptain
          }));

        const bench = team.selections
          .filter(s => !s.isStarting)
          .map(s => ({
            playerId: s.playerId,
            position: s.position || 0
          }));

        // Por ahora guardamos con 0 puntos. Esto debería calcularse con los puntos reales.
        const weekPoints = 0;

        // Crear o actualizar el registro de historial
        await prisma.userTeamRoundHistory.upsert({
          where: {
            fantasyTeamId_round_season: {
              fantasyTeamId: team.id,
              round: round.name,
              season
            }
          },
          create: {
            userId: team.userId,
            fantasyTeamId: team.id,
            round: round.name,
            season,
            weekPoints,
            totalPoints: team.totalPoints,
            teamValue: team.totalValue,
            formation: team.formation,
            lineup,
            bench,
            transfersMade: 0,
            wildcardUsed: false
          },
          update: {
            weekPoints,
            totalPoints: team.totalPoints,
            teamValue: team.totalValue,
            formation: team.formation,
            lineup,
            bench
          }
        });

        processedCount++;
      } catch (error) {
        console.error(`Error procesando equipo ${team.id}:`, error);
        errors.push({
          teamId: team.id,
          teamName: team.name,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      data: {
        round: round.name,
        roundNumber: round.number,
        season,
        totalTeams: teams.length,
        processedCount,
        errorCount: errors.length,
        errors: errors.length > 0 ? errors : undefined
      }
    });
  } catch (error) {
    console.error('Error procesando ronda:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// GET /api/fantasy/teams/:id/history/debug - Ver qué datos de historial existen (temporal debug)
router.get('/teams/:id/history/debug', async (req, res) => {
  try {
    const { id } = req.params;
    const season = parseInt(process.env.SEASON || '2025');

    const historyRecords = await prisma.userTeamRoundHistory.findMany({
      where: {
        fantasyTeamId: id,
        season
      },
      select: {
        round: true,
        season: true,
        weekPoints: true,
        totalPoints: true
      }
    });

    res.json({
      success: true,
      data: {
        teamId: id,
        season,
        totalRecords: historyRecords.length,
        records: historyRecords
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// GET /api/fantasy/teams/:id/round/:round - Obtener puntos de un equipo en una ronda específica (público)
router.get('/teams/:id/round/:round', auth, async (req, res) => {
  try {
    const { id, round } = req.params;
    const season = parseInt(process.env.SEASON || '2025');

    // Verificar que el equipo existe
    const team = await prisma.fantasyTeam.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            avatar: true
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Equipo no encontrado'
      });
    }

    // Buscar la ronda por número para obtener su nombre
    const roundNumber = parseInt(round);
    const roundData = await prisma.round.findFirst({
      where: {
        number: roundNumber,
        season
      }
    });

    console.log(`[DEBUG] Buscando ronda ${roundNumber} en temporada ${season}`);
    console.log(`[DEBUG] Ronda encontrada:`, roundData);

    if (!roundData) {
      return res.status(404).json({
        success: false,
        message: 'Ronda no encontrada'
      });
    }

    // Buscar el historial de la ronda específica usando el nombre de la ronda
    console.log(`[DEBUG] Buscando historial con:`, {
      fantasyTeamId: id,
      round: roundData.name,
      season
    });

    const roundHistory = await prisma.userTeamRoundHistory.findUnique({
      where: {
        fantasyTeamId_round_season: {
          fantasyTeamId: id,
          round: roundData.name, // Usar el nombre de la ronda, no el número
          season
        }
      }
    });

    console.log(`[DEBUG] Historial encontrado:`, roundHistory ? 'SÍ' : 'NO');

    if (!roundHistory) {
      return res.status(404).json({
        success: false,
        message: 'No hay datos para esta ronda'
      });
    }

    // Obtener IDs de jugadores del lineup y bench
    const lineupPlayerIds = roundHistory.lineup.map(p => p.playerId);
    const benchPlayerIds = roundHistory.bench.map(p => p.playerId);
    const allPlayerIds = [...lineupPlayerIds, ...benchPlayerIds];

    // Obtener datos completos de los jugadores
    const players = await prisma.player.findMany({
      where: {
        id: { in: allPlayerIds }
      },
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

    const playersMap = players.reduce((acc, player) => {
      acc[player.id] = player;
      return acc;
    }, {});

    // Obtener estadísticas detalladas de la ronda para cada jugador
    const playerStats = await prisma.playerRoundHistory.findMany({
      where: {
        playerId: { in: allPlayerIds },
        round: roundData.name, // Usar el nombre de la ronda, no el número
        season
      },
      include: {
        fixture: {
          select: {
            id: true,
            homeTeam: true,
            awayTeam: true,
            homeScore: true,
            awayScore: true,
            status: true,
            date: true
          }
        }
      }
    });

    const statsMap = playerStats.reduce((acc, stat) => {
      acc[stat.playerId] = stat;
      return acc;
    }, {});

    // Enriquecer lineup con datos completos
    const enrichedLineup = roundHistory.lineup.map(p => {
      const player = playersMap[p.playerId];
      const stats = statsMap[p.playerId];
      
      return {
        playerId: p.playerId,
        isCaptain: p.isCaptain,
        isViceCaptain: p.isViceCaptain,
        points: stats ? stats.points : 0,
        multiplier: p.isCaptain ? 2 : 1,
        finalPoints: (stats ? stats.points : 0) * (p.isCaptain ? 2 : 1),
        player: player ? {
          id: player.id,
          name: player.name,
          position: player.position,
          photo: player.photo,
          price: player.price,
          team: player.team
        } : null,
        stats: stats ? {
          minutesPlayed: stats.minutesPlayed,
          goals: stats.goals,
          assists: stats.assists,
          yellowCards: stats.yellowCards,
          redCards: stats.redCards,
          cleanSheet: stats.cleanSheet,
          saves: stats.saves,
          penaltiesSaved: stats.penaltiesSaved,
          penaltiesMissed: stats.penaltiesMissed,
          ownGoals: stats.ownGoals,
          fixture: stats.fixture
        } : null
      };
    });

    // Enriquecer bench con datos completos
    const enrichedBench = roundHistory.bench.map(p => {
      const player = playersMap[p.playerId];
      const stats = statsMap[p.playerId];
      
      return {
        playerId: p.playerId,
        points: stats ? stats.points : 0,
        player: player ? {
          id: player.id,
          name: player.name,
          position: player.position,
          photo: player.photo,
          price: player.price,
          team: player.team
        } : null,
        stats: stats ? {
          minutesPlayed: stats.minutesPlayed,
          goals: stats.goals,
          assists: stats.assists,
          yellowCards: stats.yellowCards,
          redCards: stats.redCards,
          cleanSheet: stats.cleanSheet,
          saves: stats.saves,
          penaltiesSaved: stats.penaltiesSaved,
          penaltiesMissed: stats.penaltiesMissed,
          ownGoals: stats.ownGoals,
          fixture: stats.fixture
        } : null
      };
    });

    res.json({
      success: true,
      data: {
        team: {
          id: team.id,
          name: team.name,
          user: team.user
        },
        round: roundHistory.round,
        season: roundHistory.season,
        weekPoints: roundHistory.weekPoints,
        totalPoints: roundHistory.totalPoints,
        teamValue: roundHistory.teamValue,
        formation: roundHistory.formation,
        transfersMade: roundHistory.transfersMade,
        wildcardUsed: roundHistory.wildcardUsed,
        lineup: enrichedLineup,
        bench: enrichedBench,
        summary: {
          lineupPoints: enrichedLineup.reduce((sum, p) => sum + p.finalPoints, 0),
          benchPoints: enrichedBench.reduce((sum, p) => sum + p.points, 0),
          captainPoints: enrichedLineup.find(p => p.isCaptain)?.finalPoints || 0,
          playersPlayed: enrichedLineup.filter(p => p.stats && p.stats.minutesPlayed > 0).length
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching team round history:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener los datos de la ronda',
      error: error.message
    });
  }
});

// GET /api/fantasy/formations - Obtener formaciones disponibles
router.get('/formations', (req, res) => {
  res.json({
    success: true,
    data: Object.keys(FantasyTeamService.FORMATIONS).map(key => ({
      id: key,
      name: key.replace('FORMATION_', '').replace(/_/g, '-'),
      formation: FantasyTeamService.FORMATIONS[key]
    }))
  });
});

module.exports = router;