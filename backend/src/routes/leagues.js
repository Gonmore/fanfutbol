const express = require('express');
const { protect } = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const LeagueAutoService = require('../services/leagueAutoService');
const PointsCalculationService = require('../services/pointsCalculationService');

const router = express.Router();
const prisma = new PrismaClient();
const leagueAutoService = new LeagueAutoService();

// POST /api/leagues/auto-enroll - Inscribir automáticamente en liga general
router.post('/auto-enroll', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const userCountry = req.user.country || 'default';

    logger.info(`Auto-enrolling user ${userId} from ${userCountry}`);

    const membership = await leagueAutoService.enrollUserInGeneralLeague(userId, userCountry);

    res.json({
      success: true,
      data: {
        membership: membership,
        message: `Te has inscrito automáticamente en la liga general de ${userCountry}`
      }
    });
  } catch (error) {
    logger.error('Error in auto-enroll:', error);
    res.status(500).json({
      success: false,
      error: 'Error al inscribirte en la liga general'
    });
  }
});

// GET /api/leagues/user - Obtener ligas del usuario
router.get('/user', protect, async (req, res) => {
  try {
    const userId = req.user.id;

    const leagues = await leagueAutoService.getUserLeagues(userId);

    res.json({
      success: true,
      data: leagues
    });
  } catch (error) {
    logger.error('Error getting user leagues:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener tus ligas'
    });
  }
});

// GET /api/leagues/general/:country - Obtener liga general de un país
router.get('/general/:country', protect, async (req, res) => {
  try {
    const { country } = req.params;

    const league = await leagueAutoService.getOrCreateGeneralLeague(country);

    res.json({
      success: true,
      data: league
    });
  } catch (error) {
    logger.error('Error getting general league:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener la liga general'
    });
  }
});

// GET /api/leagues - Listar ligas públicas y privadas donde el usuario es miembro
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const season = parseInt(process.env.SEASON || '2025');

    // Obtener ligas públicas activas Y ligas privadas donde el usuario es miembro
    const leagues = await prisma.fantasyLeague.findMany({
      where: {
        AND: [
          { status: 'ACTIVE' },
          {
            OR: [
              { isPublic: true },
              {
                isPublic: false,
                members: {
                  some: {
                    userId: userId
                  }
                }
              }
            ]
          }
        ]
      },
      include: {
        members: {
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
          },
          orderBy: {
            totalPoints: 'desc'
          }
        }
      }
    });

    // Para cada liga, obtener datos adicionales
    const leaguesWithRanking = await Promise.all(leagues.map(async (league) => {
      const members = league.members;

      // Encontrar la posición del usuario actual
      const userPosition = members.findIndex(m => m.userId === userId) + 1;
      const userMembership = members.find(m => m.userId === userId);

      // Obtener top 1
      const topUser = members[0];

      // Obtener usuarios adyacentes al usuario actual
      let previousUser = null;
      let nextUser = null;

      if (userPosition > 1) {
        previousUser = members[userPosition - 2]; // -2 porque arrays empiezan en 0 y userPosition en 1
      }

      if (userPosition < members.length) {
        nextUser = members[userPosition]; // userPosition ya está en base 1, así que userPosition es el siguiente
      }

      // Obtener puntos de la última ronda para cada usuario
      const lastRound = await prisma.round.findFirst({
        where: {
          season,
          isProcessed: true
        },
        orderBy: {
          number: 'desc'
        }
      });

      const lastRoundPoints = new Map();

      if (lastRound) {
        const lastRoundHistory = await prisma.leagueRoundHistory.findMany({
          where: {
            fantasyLeagueId: league.id,
            round: lastRound.name,
            season
          }
        });

        lastRoundHistory.forEach(entry => {
          lastRoundPoints.set(entry.userId, entry.weekPoints);
        });
      }

      // Obtener presupuesto de equipos
      const teamBudgets = new Map();
      const userTeams = await prisma.fantasyTeam.findMany({
        where: {
          userId: {
            in: members.map(m => m.userId)
          }
        },
        select: {
          userId: true,
          budget: true
        }
      });

      userTeams.forEach(team => {
        teamBudgets.set(team.userId, team.budget);
      });

      return {
        id: league.id,
        name: league.name,
        description: league.description,
        type: league.type,
        maxMembers: league.maxMembers,
        memberCount: members.length,
        country: league.country,
        createdAt: league.createdAt,
        isMember: !!userMembership,
        userPosition: userPosition || null,
        topUser: topUser ? {
          id: topUser.user.id,
          username: topUser.user.username,
          firstName: topUser.user.firstName,
          lastName: topUser.user.lastName,
          avatar: topUser.user.avatar,
          totalPoints: topUser.totalPoints,
          lastRoundPoints: lastRoundPoints.get(topUser.userId) || 0,
          budget: teamBudgets.get(topUser.userId) || 0
        } : null,
        previousUser: previousUser ? {
          id: previousUser.user.id,
          username: previousUser.user.username,
          firstName: previousUser.user.firstName,
          lastName: previousUser.user.lastName,
          avatar: previousUser.user.avatar,
          totalPoints: previousUser.totalPoints,
          lastRoundPoints: lastRoundPoints.get(previousUser.userId) || 0,
          budget: teamBudgets.get(previousUser.userId) || 0
        } : null,
        nextUser: nextUser ? {
          id: nextUser.user.id,
          username: nextUser.user.username,
          firstName: nextUser.user.firstName,
          lastName: nextUser.user.lastName,
          avatar: nextUser.user.avatar,
          totalPoints: nextUser.totalPoints,
          lastRoundPoints: lastRoundPoints.get(nextUser.userId) || 0,
          budget: teamBudgets.get(nextUser.userId) || 0
        } : null,
        userData: userMembership ? {
          totalPoints: userMembership.totalPoints,
          lastRoundPoints: lastRoundPoints.get(userId) || 0,
          budget: teamBudgets.get(userId) || 0
        } : null
      };
    }));

    res.json({
      success: true,
      data: leaguesWithRanking
    });
  } catch (error) {
    logger.error('Error getting leagues:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener las ligas'
    });
  }
});

// GET /api/leagues/:id - Obtener detalles de una liga
router.get('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const season = parseInt(process.env.SEASON || '2025');

    const league = await prisma.fantasyLeague.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true,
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
          },
          orderBy: {
            totalPoints: 'desc'
          }
        }
      }
    });

    if (!league) {
      return res.status(404).json({
        success: false,
        error: 'Liga no encontrada'
      });
    }

    // Verificar si el usuario es miembro de esta liga
    const isMember = league.members.some(m => m.userId === req.user.id);

    // Si es liga privada y no es miembro, no permitir acceso
    if (!league.isPublic && !isMember) {
      return res.status(403).json({
        success: false,
        error: 'No tienes acceso a esta liga privada'
      });
    }

    // Obtener la fecha actual
    const currentRound = await prisma.round.findFirst({
      where: {
        season,
        status: 'ACTIVE'
      },
      orderBy: {
        number: 'desc'
      }
    });

    res.json({
      success: true,
      data: {
        ...league,
        currentRound: currentRound?.name || null,
        isMember
      }
    });
  } catch (error) {
    logger.error('Error getting league details:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener detalles de la liga'
    });
  }
});

// GET /api/leagues/:id/history - Obtener historial de la liga por fecha
router.get('/:id/history', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { round, limit = 10 } = req.query;
    const season = parseInt(process.env.SEASON || '2025');

    // Verificar que el usuario es miembro de la liga
    const membership = await prisma.leagueMembership.findFirst({
      where: {
        fantasyLeagueId: id,
        userId: req.user.id
      }
    });

    const league = await prisma.fantasyLeague.findUnique({
      where: { id }
    });

    if (!league) {
      return res.status(404).json({
        success: false,
        error: 'Liga no encontrada'
      });
    }

    // Si es liga privada, verificar que sea miembro
    if (!league.isPublic && !membership) {
      return res.status(403).json({
        success: false,
        error: 'No tienes acceso a esta liga privada'
      });
    }

    // Si se especifica una fecha, obtener ranking de esa fecha específica
    if (round) {
      const roundHistory = await prisma.leagueRoundHistory.findMany({
        where: {
          fantasyLeagueId: id,
          round,
          season
        },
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
        },
        orderBy: {
          position: 'asc'
        }
      });

      return res.json({
        success: true,
        data: {
          round,
          season,
          results: roundHistory.map(entry => ({
            position: entry.position,
            positionChange: entry.positionChange,
            userId: entry.user.id,
            username: entry.user.username,
            firstName: entry.user.firstName,
            lastName: entry.user.lastName,
            avatar: entry.user.avatar,
            weekPoints: entry.weekPoints,
            totalPoints: entry.totalPoints,
            teamValue: entry.teamValue
          }))
        }
      });
    }

    // Si no se especifica fecha, obtener historial de las últimas fechas
    const allRounds = await prisma.round.findMany({
      where: {
        season,
        isProcessed: true
      },
      orderBy: {
        number: 'desc'
      },
      take: parseInt(limit)
    });

    const historyByRound = {};

    for (const round of allRounds) {
      const roundHistory = await prisma.leagueRoundHistory.findMany({
        where: {
          fantasyLeagueId: id,
          round: round.name,
          season
        },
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
        },
        orderBy: {
          position: 'asc'
        }
      });

      historyByRound[round.name] = {
        roundNumber: round.number,
        roundName: round.name,
        date: round.endDate,
        results: roundHistory.map(entry => ({
          position: entry.position,
          positionChange: entry.positionChange,
          userId: entry.user.id,
          username: entry.user.username,
          firstName: entry.user.firstName,
          lastName: entry.user.lastName,
          avatar: entry.user.avatar,
          weekPoints: entry.weekPoints,
          totalPoints: entry.totalPoints,
          teamValue: entry.teamValue
        }))
      };
    }

    res.json({
      success: true,
      data: {
        season,
        history: historyByRound
      }
    });
  } catch (error) {
    logger.error('Error getting league history:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener historial de la liga'
    });
  }
});

// GET /api/leagues/:id/rounds - Obtener lista de fechas disponibles de la liga
router.get('/:id/rounds', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const season = parseInt(process.env.SEASON || '2025');

    // Obtener todas las fechas procesadas
    const rounds = await prisma.round.findMany({
      where: {
        season,
        isProcessed: true
      },
      orderBy: {
        number: 'asc'
      },
      select: {
        name: true,
        number: true,
        startDate: true,
        endDate: true,
        status: true
      }
    });

    res.json({
      success: true,
      data: {
        season,
        rounds: rounds.map(round => ({
          name: round.name,
          number: round.number,
          startDate: round.startDate,
          endDate: round.endDate,
          status: round.status
        }))
      }
    });
  } catch (error) {
    logger.error('Error getting league rounds:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener fechas de la liga'
    });
  }
});

// POST /api/leagues/:id/join - Unirse a una liga
router.post('/:id/join', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { password, inviteCode } = req.body;
    const userId = req.user.id;

    const league = await prisma.fantasyLeague.findUnique({
      where: { id },
      include: {
        members: true
      }
    });

    if (!league) {
      return res.status(404).json({
        success: false,
        error: 'Liga no encontrada'
      });
    }

    // Verificar si ya es miembro
    const existingMembership = league.members.find(m => m.userId === userId);
    if (existingMembership) {
      return res.status(400).json({
        success: false,
        error: 'Ya eres miembro de esta liga'
      });
    }

    // Verificar capacidad
    if (league.members.length >= league.maxMembers) {
      return res.status(400).json({
        success: false,
        error: 'La liga ha alcanzado su capacidad máxima'
      });
    }

    // Verificar acceso a la liga
    let hasAccess = false;

    if (league.isPublic) {
      // Ligas públicas: acceso libre
      hasAccess = true;
    } else {
      // Ligas privadas: verificar contraseña o código de invitación
      if (inviteCode) {
        // Verificar código de invitación en la base de datos
        const invite = await prisma.leagueInvite.findFirst({
          where: {
            code: inviteCode,
            fantasyLeagueId: id,
            isActive: true,
            expiresAt: {
              gt: new Date()
            }
          }
        });

        if (invite && (invite.maxUses === null || invite.usesCount < invite.maxUses)) {
          hasAccess = true;
          // Incrementar contador de usos
          await prisma.leagueInvite.update({
            where: { id: invite.id },
            data: { usesCount: invite.usesCount + 1 }
          });
          logger.info(`User ${userId} joined private league ${league.name} using invite code`);
        } else {
          return res.status(403).json({
            success: false,
            error: 'Código de invitación inválido, expirado o agotado'
          });
        }
      } else if (password && league.password === password) {
        // Verificar contraseña
        hasAccess = true;
        logger.info(`User ${userId} joined private league ${league.name} using password`);
      } else {
        return res.status(403).json({
          success: false,
          error: 'Se requiere contraseña o código de invitación válido para unirse a esta liga privada'
        });
      }
    }

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: 'No tienes acceso a esta liga'
      });
    }

    // Crear membresía
    const membership = await prisma.leagueMembership.create({
      data: {
        userId,
        fantasyLeagueId: id,
        totalPoints: 0,
        currentRank: league.members.length + 1
      },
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

    res.json({
      success: true,
      data: membership,
      message: `Te has unido a la liga ${league.name}`
    });
  } catch (error) {
    logger.error('Error joining league:', error);
    res.status(500).json({
      success: false,
      error: 'Error al unirse a la liga'
    });
  }
});

// POST /api/leagues - Crear una nueva liga
router.post('/', protect, async (req, res) => {
  try {
    const { name, description, type = 'CUSTOM', maxMembers = 50, password, entryFee = 0, isPublic = true } = req.body;
    const userId = req.user.id;

    // Validaciones básicas
    if (!name || name.trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: 'El nombre de la liga debe tener al menos 3 caracteres'
      });
    }

    if (type === 'PRIVATE' && !password) {
      return res.status(400).json({
        success: false,
        error: 'Las ligas privadas requieren una contraseña'
      });
    }

    // Crear la liga
    const league = await prisma.fantasyLeague.create({
      data: {
        name: name.trim(),
        description: description?.trim(),
        type,
        maxMembers,
        password: type === 'PRIVATE' ? password : null,
        isPublic,
        entryFee,
        createdBy: userId,
        country: req.user.country || 'default'
      }
    });

    // El creador se une automáticamente a la liga
    await prisma.leagueMembership.create({
      data: {
        userId,
        fantasyLeagueId: league.id,
        totalPoints: 0,
        currentRank: 1
      }
    });

    // Si es liga privada, generar código de invitación automáticamente
    let inviteCode = null;
    let inviteLink = null;
    if (type === 'PRIVATE') {
      const code = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 días

      await prisma.leagueInvite.create({
        data: {
          code,
          fantasyLeagueId: league.id,
          createdBy: userId,
          expiresAt,
          maxUses: null, // Sin límite de usos
          usesCount: 0,
          isActive: true
        }
      });

      inviteCode = code;
      inviteLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/leagues/join/${league.id}?code=${code}`;
    }

    res.status(201).json({
      success: true,
      data: {
        ...league,
        inviteCode,
        inviteLink
      },
      message: 'Liga creada exitosamente'
    });
  } catch (error) {
    logger.error('Error creating league:', error);
    res.status(500).json({
      success: false,
      error: 'Error al crear la liga'
    });
  }
});

// GET /api/leagues/:leagueId/invite - Generar código de invitación para liga propia
router.get('/:leagueId/invite', protect, async (req, res) => {
  try {
    const { leagueId } = req.params;
    const userId = req.user.id;

    // Verificar que la liga existe
    const league = await prisma.fantasyLeague.findUnique({
      where: { id: leagueId }
    });

    if (!league) {
      return res.status(404).json({
        success: false,
        error: 'Liga no encontrada'
      });
    }

    // Verificar que el usuario es miembro de la liga
    const membership = await prisma.leagueMembership.findFirst({
      where: {
        fantasyLeagueId: leagueId,
        userId: userId
      }
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        error: 'Solo los miembros de la liga pueden generar códigos de invitación'
      });
    }

    // Buscar invitación existente activa
    let invite = await prisma.leagueInvite.findFirst({
      where: {
        fantasyLeagueId: leagueId,
        isActive: true,
        expiresAt: {
          gt: new Date()
        }
      }
    });

    // Si no existe, crear una nueva
    if (!invite) {
      const code = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 días

      invite = await prisma.leagueInvite.create({
        data: {
          code,
          fantasyLeagueId: leagueId,
          createdBy: userId,
          expiresAt,
          maxUses: null, // Sin límite de usos
          usesCount: 0,
          isActive: true
        }
      });
    }

    const inviteLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/leagues/join/${leagueId}?code=${invite.code}`;

    res.json({
      success: true,
      data: {
        leagueId,
        leagueName: league.name,
        inviteCode: invite.code,
        inviteLink,
        expiresAt: invite.expiresAt,
        usesCount: invite.usesCount,
        maxUses: invite.maxUses
      }
    });
  } catch (error) {
    logger.error('Error generating invite code:', error);
    res.status(500).json({
      success: false,
      error: 'Error al generar código de invitación'
    });
  }
});

// POST /api/leagues/join/:leagueId/:inviteCode - Unirse a liga usando link de invitación (sin autenticación adicional)
router.post('/join/:leagueId/:inviteCode', protect, async (req, res) => {
  try {
    const { leagueId, inviteCode } = req.params;
    const userId = req.user.id;

    const league = await prisma.fantasyLeague.findUnique({
      where: { id: leagueId },
      include: {
        members: true
      }
    });

    if (!league) {
      return res.status(404).json({
        success: false,
        error: 'Liga no encontrada'
      });
    }

    // Verificar si ya es miembro
    const existingMembership = league.members.find(m => m.userId === userId);
    if (existingMembership) {
      return res.status(400).json({
        success: false,
        error: 'Ya eres miembro de esta liga'
      });
    }

    // Verificar capacidad
    if (league.members.length >= league.maxMembers) {
      return res.status(400).json({
        success: false,
        error: 'La liga ha alcanzado su capacidad máxima'
      });
    }

    // Verificar código de invitación
    const invite = await prisma.leagueInvite.findFirst({
      where: {
        code: inviteCode,
        fantasyLeagueId: leagueId,
        isActive: true,
        expiresAt: {
          gt: new Date()
        }
      }
    });

    if (!invite || (invite.maxUses !== null && invite.usesCount >= invite.maxUses)) {
      return res.status(403).json({
        success: false,
        error: 'Código de invitación inválido, expirado o agotado'
      });
    }

    // Incrementar contador de usos
    await prisma.leagueInvite.update({
      where: { id: invite.id },
      data: { usesCount: invite.usesCount + 1 }
    });

    // Crear membresía
    const membership = await prisma.leagueMembership.create({
      data: {
        userId,
        fantasyLeagueId: leagueId,
        totalPoints: 0,
        currentRank: league.members.length + 1
      },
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

    logger.info(`User ${userId} joined league ${league.name} using invite link`);

    res.json({
      success: true,
      data: membership,
      message: `Te has unido a la liga ${league.name}`
    });
  } catch (error) {
    logger.error('Error joining league via invite link:', error);
    res.status(500).json({
      success: false,
      error: 'Error al unirse a la liga'
    });
  }
});

// GET /api/leagues/user/:userId/team - Obtener equipo de un usuario en la ronda actual/última
router.get('/user/:userId/team', protect, async (req, res) => {
  try {
    const { userId } = req.params;
    const season = parseInt(process.env.SEASON || '2025');

    // Verificar que el usuario existe
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        avatar: true
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuario no encontrado'
      });
    }

    // Obtener el equipo del usuario
    const userTeam = await prisma.fantasyTeam.findFirst({
      where: { userId },
      include: {
        selections: {
          include: {
            player: {
              include: {
                team: {
                  select: {
                    name: true,
                    logo: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!userTeam) {
      return res.status(404).json({
        success: false,
        error: 'El usuario no tiene equipo'
      });
    }

    // Obtener la ronda actual o la última procesada
    const currentRound = await prisma.round.findFirst({
      where: {
        season,
        status: 'ACTIVE'
      },
      orderBy: {
        number: 'desc'
      }
    });

    let roundData = null;
    let roundName = null;

    if (currentRound) {
      // Intentar obtener datos de la ronda actual
      roundData = await prisma.userTeamRoundHistory.findUnique({
        where: {
          fantasyTeamId_round_season: {
            fantasyTeamId: userTeam.id,
            round: currentRound.name,
            season
          }
        }
      });
      roundName = currentRound.name;
    }

    if (!roundData) {
      // Si no hay datos de la ronda actual, obtener la última ronda procesada
      const lastRound = await prisma.round.findFirst({
        where: {
          season,
          isProcessed: true
        },
        orderBy: {
          number: 'desc'
        }
      });

      if (lastRound) {
        roundData = await prisma.userTeamRoundHistory.findUnique({
          where: {
            fantasyTeamId_round_season: {
              fantasyTeamId: userTeam.id,
              round: lastRound.name,
              season
            }
          }
        });
        roundName = lastRound.name;
      }
    }

    // Si no hay datos históricos, usar la selección actual del equipo
    let lineup = [];
    let bench = [];
    let formation = userTeam.formation;

    if (roundData) {
      // Usar datos históricos
      lineup = roundData.lineup || [];
      bench = roundData.bench || [];
      formation = roundData.formation || userTeam.formation;
    } else {
      // Usar selección actual
      const starters = userTeam.selections.filter(s => s.isStarting);
      const substitutes = userTeam.selections.filter(s => !s.isStarting);

      lineup = starters.map(s => ({
        playerId: s.playerId,
        isCaptain: s.isCaptain,
        isViceCaptain: s.isViceCaptain,
        position: s.position
      }));

      bench = substitutes.map(s => ({
        playerId: s.playerId,
        position: s.position
      }));
    }

    // Enriquecer con datos de jugadores
    const allPlayerIds = [...lineup.map(p => p.playerId), ...bench.map(p => p.playerId)];

    const players = await prisma.player.findMany({
      where: {
        id: { in: allPlayerIds }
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

    // Obtener estadísticas de la ronda si existe
    let playerStats = {};
    if (roundName) {
      const stats = await prisma.playerRoundHistory.findMany({
        where: {
          playerId: { in: allPlayerIds },
          round: roundName,
          season
        },
        include: {
          fixture: {
            select: {
              homeTeam: true,
              awayTeam: true,
              homeScore: true,
              awayScore: true,
              date: true
            }
          }
        }
      });

      playerStats = stats.reduce((acc, stat) => {
        acc[stat.playerId] = stat;
        return acc;
      }, {});
    }

    // Enriquecer lineup y bench
    const enrichedLineup = lineup.map(p => {
      const player = playersMap[p.playerId];
      const stats = playerStats[p.playerId];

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
          fixture: stats.fixture
        } : null
      };
    });

    const enrichedBench = bench.map(p => {
      const player = playersMap[p.playerId];
      const stats = playerStats[p.playerId];

      return {
        playerId: p.playerId,
        points: stats ? stats.points : 0,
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
          fixture: stats.fixture
        } : null
      };
    });

    res.json({
      success: true,
      data: {
        user,
        team: {
          id: userTeam.id,
          name: userTeam.name,
          formation,
          budget: userTeam.budget,
          totalValue: userTeam.totalValue,
          totalPoints: userTeam.totalPoints
        },
        round: roundName,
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
    logger.error('Error getting user team:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener el equipo del usuario'
    });
  }
});

// POST /api/leagues/process-round - Procesar puntos de una ronda (solo admin)
router.post('/process-round', protect, async (req, res) => {
  try {
    // Verificar que el usuario es admin
    if (!req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Solo administradores pueden procesar rondas'
      });
    }

    const { round, season = parseInt(process.env.SEASON || '2025') } = req.body;

    if (!round) {
      return res.status(400).json({
        success: false,
        error: 'Se requiere especificar la ronda'
      });
    }

    const pointsService = new PointsCalculationService();
    const result = await pointsService.processRound(round, season);

    res.json({
      success: true,
      data: result,
      message: `Ronda ${round} procesada exitosamente`
    });
  } catch (error) {
    logger.error('Error processing round:', error);
    res.status(500).json({
      success: false,
      error: 'Error al procesar la ronda'
    });
  }
});

// POST /api/leagues/:id/recalculate - Recalcular puntos de una liga
router.post('/:id/recalculate', protect, async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar que el usuario es admin o creador de la liga
    const league = await prisma.fantasyLeague.findUnique({
      where: { id }
    });

    if (!league) {
      return res.status(404).json({
        success: false,
        error: 'Liga no encontrada'
      });
    }

    if (!req.user.isAdmin && league.createdBy !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'No tienes permisos para recalcular esta liga'
      });
    }

    const pointsService = new PointsCalculationService();
    const result = await pointsService.recalculateLeaguePoints(id);

    res.json({
      success: true,
      data: result,
      message: 'Puntos de la liga recalculados exitosamente'
    });
  } catch (error) {
    logger.error('Error recalculating league points:', error);
    res.status(500).json({
      success: false,
      error: 'Error al recalcular puntos de la liga'
    });
  }
});

module.exports = router;