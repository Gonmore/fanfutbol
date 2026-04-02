const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { logger } = require('../utils/logger');

const router = express.Router();
const prisma = new PrismaClient();

/**
 * TRANSFER ROUTES
 * 
 * Gestiona las transferencias de jugadores en equipos fantasy.
 * Incluye validaciones de:
 * - Bloqueo de transferencias (isLocked)
 * - Formación válida (2-5-5-3: 2 GK, 5 DEF, 5 MID, 3 FWD)
 * - Presupuesto disponible (100M total)
 * - Jugadores únicos (no duplicados)
 */

/**
 * @swagger
 * /api/transfers/status:
 *   get:
 *     summary: Obtener estado de transferencias
 *     description: Verifica si las transferencias están abiertas o cerradas según el estado de los GameDays activos
 *     tags: [Transfers]
 *     responses:
 *       200:
 *         description: Estado de transferencias obtenido correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 transfersOpen:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Transfers are open"
 *                 activeGameDays:
 *                   type: array
 *                   items:
 *                     type: object
 *                 nextDeadline:
 *                   type: string
 *                   format: date-time
 *                   nullable: true
 *       500:
 *         description: Error del servidor
 */
router.get('/status', async (req, res) => {
  try {
    // Verificar si hay GameDays activos que bloqueen transferencias
    const activeGameDays = await prisma.gameDay.findMany({
      where: {
        status: {
          in: ['TRANSFERS_CLOSED', 'IN_PROGRESS', 'CALCULATING']
        }
      },
      include: {
        fixtures: {
          select: {
            homeTeam: { select: { name: true } },
            awayTeam: { select: { name: true } },
            date: true
          },
          orderBy: {
            date: 'asc'
          },
          take: 1
        }
      }
    });

    const transfersOpen = activeGameDays.length === 0;
    const nextDeadline = activeGameDays.length > 0 && activeGameDays[0].fixtures.length > 0
      ? activeGameDays[0].fixtures[0].date
      : null;

    res.json({
      transfersOpen,
      message: transfersOpen 
        ? 'Transfers are open' 
        : 'Transfers are closed - matches in progress',
      activeGameDays: activeGameDays.map(gd => ({
        id: gd.id,
        round: gd.round,
        status: gd.status,
        nextFixture: gd.fixtures[0]
      })),
      nextDeadline
    });

  } catch (error) {
    logger.error('❌ Error getting transfer status:', error);
    res.status(500).json({ 
      error: 'Failed to get transfer status',
      message: error.message 
    });
  }
});

/**
 * @swagger
 * /api/transfers/my-team/{teamId}:
 *   get:
 *     summary: Obtener equipo fantasy del usuario
 *     description: Retorna el equipo completo con jugadores, presupuesto, puntos y distribución por posición
 *     tags: [Transfers]
 *     parameters:
 *       - in: path
 *         name: teamId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del equipo fantasy
 *     responses:
 *       200:
 *         description: Equipo obtenido correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 team:
 *                   $ref: '#/components/schemas/FantasyTeam'
 *                 squad:
 *                   type: object
 *                   properties:
 *                     players:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Player'
 *                     distribution:
 *                       type: object
 *                       properties:
 *                         GOALKEEPER:
 *                           type: integer
 *                         DEFENDER:
 *                           type: integer
 *                         MIDFIELDER:
 *                           type: integer
 *                         FORWARD:
 *                           type: integer
 *                     totalPlayers:
 *                       type: integer
 *                     teamValue:
 *                       type: string
 *                     availableBudget:
 *                       type: string
 *                 validation:
 *                   type: object
 *                   properties:
 *                     isValid:
 *                       type: boolean
 *                     requiredFormation:
 *                       type: string
 *                       example: "2-5-5-3"
 *                     currentFormation:
 *                       type: string
 *                     transfersAllowed:
 *                       type: boolean
 *       404:
 *         description: Equipo no encontrado
 *       500:
 *         description: Error del servidor
 */
router.get('/my-team/:teamId', async (req, res) => {
  try {
    const { teamId } = req.params;

    const team = await prisma.fantasyTeam.findUnique({
      where: { id: teamId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true
          }
        },
        selections: {
          include: {
            player: {
              include: {
                team: {
                  select: {
                    id: true,
                    name: true,
                    code: true,
                    logo: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Auto-assign starters if none are set (1-4-4-2 formation)
    const currentStarters = team.selections.filter(s => s.isStarting);
    if (currentStarters.length === 0 && team.selections.length >= 11) {
      logger.info(`Auto-assigning starters for team ${teamId} in 1-4-4-2 formation`);
      
      // Get players by position
      const goalkeepers = team.selections.filter(s => s.player.position === 'GOALKEEPER').slice(0, 1);
      const defenders = team.selections.filter(s => s.player.position === 'DEFENDER').slice(0, 4);
      const midfielders = team.selections.filter(s => s.player.position === 'MIDFIELDER').slice(0, 4);
      const forwards = team.selections.filter(s => s.player.position === 'FORWARD').slice(0, 2);
      
      const startersToSet = [...goalkeepers, ...defenders, ...midfielders, ...forwards];
      
      // Update all to be starters
      for (const selection of startersToSet) {
        await prisma.fantasySelection.update({
          where: {
            fantasyTeamId_playerId: {
              fantasyTeamId: teamId,
              playerId: selection.playerId
            }
          },
          data: { isStarting: true }
        });
      }
      
      // Reload team with updated starters
      const updatedTeam = await prisma.fantasyTeam.findUnique({
        where: { id: teamId },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true
            }
          },
          selections: {
            include: {
              player: {
                include: {
                  team: {
                    select: {
                      id: true,
                      name: true,
                      code: true,
                      logo: true
                    }
                  }
                }
              }
            }
          }
        }
      });
      
      // Replace team with updated data
      Object.assign(team, updatedTeam);
    }

    // Obtener jornada actual para fixtures próximos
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
    
    // Get unique team IDs from the players
    const teamIds = [...new Set(team.selections.map(s => s.player.team.id))];
    
    // Fetch next fixtures for these teams
    const fixtures = await prisma.fixture.findMany({
      where: {
        round: currentRound?.round || '',
        OR: [
          { homeTeamId: { in: teamIds } },
          { awayTeamId: { in: teamIds } }
        ]
      },
      include: {
        homeTeam: {
          select: {
            id: true,
            name: true,
            code: true,
            logo: true
          }
        },
        awayTeam: {
          select: {
            id: true,
            name: true,
            code: true,
            logo: true
          }
        }
      }
    });

    // Create a map of teamId -> fixture info
    const fixtureMap = {};
    fixtures.forEach(fixture => {
      // For home team
      fixtureMap[fixture.homeTeamId] = {
        opponent: fixture.awayTeam,
        isHome: true,
        date: fixture.date,
        venue: fixture.venue
      };
      // For away team
      fixtureMap[fixture.awayTeamId] = {
        opponent: fixture.homeTeam,
        isHome: false,
        date: fixture.date,
        venue: fixture.venue
      };
    });

    // Calcular distribución por posición
    const distribution = {
      GOALKEEPER: team.selections.filter(s => s.player.position === 'GOALKEEPER').length,
      DEFENDER: team.selections.filter(s => s.player.position === 'DEFENDER').length,
      MIDFIELDER: team.selections.filter(s => s.player.position === 'MIDFIELDER').length,
      FORWARD: team.selections.filter(s => s.player.position === 'FORWARD').length
    };

    // Calcular valor total del equipo
    const teamValue = team.selections.reduce((sum, s) => sum + s.player.price, 0);

    res.json({
      team: {
        id: team.id,
        name: team.name,
        user: team.user,
        budget: team.budget,
        totalPoints: team.totalPoints,
        isLocked: team.isLocked,
        lockedRound: team.lockedRound,
        lockedAt: team.lockedAt
      },
      currentRound: currentRound?.round || null,
      squad: {
        players: team.selections.map(s => ({
          playerId: s.player.id,
          name: s.player.name,
          photo: s.player.photo,
          position: s.player.position,
          team: {
            name: s.player.team.name,
            code: s.player.team.code,
            logo: s.player.team.logo
          },
          price: s.player.price,
          totalPoints: s.player.totalPoints,
          isCaptain: s.isCaptain,
          isViceCaptain: s.isViceCaptain,
          isStarting: s.isStarting,
          nextFixture: fixtureMap[s.player.team.id] || null
        })),
        distribution,
        totalPlayers: team.selections.length,
        teamValue: teamValue.toFixed(1),
        availableBudget: team.budget.toFixed(1),
        transfersUsedThisWeek: team.transfersUsedThisWeek || 0
      },
      validation: {
        isValid: distribution.GOALKEEPER >= 1 && distribution.GOALKEEPER <= 2 &&
                 distribution.DEFENDER >= 3 && distribution.DEFENDER <= 5 &&
                 distribution.MIDFIELDER >= 3 && distribution.MIDFIELDER <= 5 &&
                 distribution.FORWARD >= 1 && distribution.FORWARD <= 3 &&
                 team.selections.filter(s => s.isStarting).length === 11,
        requiredFormation: '1-3-3-1 to 2-5-5-3 (11 players)',
        currentFormation: `${distribution.GOALKEEPER}-${distribution.DEFENDER}-${distribution.MIDFIELDER}-${distribution.FORWARD}`,
        transfersAllowed: !team.isLocked
      }
    });

  } catch (error) {
    logger.error('❌ Error getting team:', error);
    res.status(500).json({ 
      error: 'Failed to get team',
      message: error.message 
    });
  }
});

/**
 * @swagger
 * /api/transfers/add-player:
 *   post:
 *     summary: Agregar jugador al equipo
 *     description: Agrega un jugador al equipo fantasy validando presupuesto, formación y límites
 *     tags: [Transfers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - teamId
 *               - playerId
 *             properties:
 *               teamId:
 *                 type: string
 *                 description: ID del equipo fantasy
 *               playerId:
 *                 type: string
 *                 description: ID del jugador a agregar
 *     responses:
 *       200:
 *         description: Jugador agregado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 selection:
 *                   type: object
 *                 updatedSquad:
 *                   type: object
 *       400:
 *         description: Validación fallida (presupuesto, formación, límites)
 *       403:
 *         description: Equipo bloqueado
 *       404:
 *         description: Equipo o jugador no encontrado
 *       500:
 *         description: Error del servidor
 */
router.post('/add-player', async (req, res) => {
  try {
    const { teamId, playerId } = req.body;

    if (!teamId || !playerId) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['teamId', 'playerId']
      });
    }

    // 1. Obtener equipo
    const team = await prisma.fantasyTeam.findUnique({
      where: { id: teamId },
      include: {
        selections: {
          include: {
            player: true
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // 2. Validar que no esté bloqueado
    if (team.isLocked) {
      return res.status(403).json({ 
        error: 'Team is locked',
        message: `Team is locked for round: ${team.lockedRound}`,
        lockedAt: team.lockedAt
      });
    }

    // 3. Obtener jugador
    const player = await prisma.player.findUnique({
      where: { id: playerId }
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    // 4. Validar que no esté ya en el equipo
    const alreadySelected = team.selections.some(s => s.playerId === playerId);
    if (alreadySelected) {
      return res.status(400).json({ 
        error: 'Player already in team',
        player: player.name
      });
    }

    // 5. Validar presupuesto
    const teamValue = team.selections.reduce((sum, s) => sum + s.player.price, 0);
    const newTeamValue = teamValue + player.price;
    const availableBudget = 100.0 - newTeamValue;

    if (availableBudget < 0) {
      return res.status(400).json({ 
        error: 'Insufficient budget',
        currentValue: teamValue.toFixed(1),
        playerPrice: player.price.toFixed(1),
        newValue: newTeamValue.toFixed(1),
        budget: (100.0).toFixed(1),
        exceeds: Math.abs(availableBudget).toFixed(1)
      });
    }

    // 6. Validar formación (después de agregar)
    const currentDistribution = {
      GOALKEEPER: team.selections.filter(s => s.player.position === 'GOALKEEPER').length,
      DEFENDER: team.selections.filter(s => s.player.position === 'DEFENDER').length,
      MIDFIELDER: team.selections.filter(s => s.player.position === 'MIDFIELDER').length,
      FORWARD: team.selections.filter(s => s.player.position === 'FORWARD').length
    };

    const newDistribution = { ...currentDistribution };
    newDistribution[player.position]++;

    // Validar límites por posición
    if (newDistribution.GOALKEEPER > 2) {
      return res.status(400).json({ 
        error: 'Formation limit exceeded',
        position: 'GOALKEEPER',
        limit: 2,
        current: currentDistribution.GOALKEEPER,
        message: 'Maximum 2 goalkeepers allowed'
      });
    }
    if (newDistribution.DEFENDER > 5) {
      return res.status(400).json({ 
        error: 'Formation limit exceeded',
        position: 'DEFENDER',
        limit: 5,
        current: currentDistribution.DEFENDER,
        message: 'Maximum 5 defenders allowed'
      });
    }
    if (newDistribution.MIDFIELDER > 5) {
      return res.status(400).json({ 
        error: 'Formation limit exceeded',
        position: 'MIDFIELDER',
        limit: 5,
        current: currentDistribution.MIDFIELDER,
        message: 'Maximum 5 midfielders allowed'
      });
    }
    if (newDistribution.FORWARD > 3) {
      return res.status(400).json({ 
        error: 'Formation limit exceeded',
        position: 'FORWARD',
        limit: 3,
        current: currentDistribution.FORWARD,
        message: 'Maximum 3 forwards allowed'
      });
    }

    // Validar máximo 15 jugadores
    if (team.selections.length >= 15) {
      return res.status(400).json({ 
        error: 'Squad is full',
        message: 'Maximum 15 players allowed',
        current: team.selections.length
      });
    }

    // 7. Agregar jugador
    const selection = await prisma.fantasySelection.create({
      data: {
        fantasyTeamId: teamId,
        playerId: playerId,
        purchasePrice: player.price, // Precio al momento de compra
        isCaptain: false,
        isViceCaptain: false
      }
    });

    // 8. Actualizar presupuesto e incrementar contador de transferencias
    await prisma.fantasyTeam.update({
      where: { id: teamId },
      data: {
        budget: availableBudget,
        transfersUsedThisWeek: {
          increment: 1
        }
      }
    });

    logger.info(`✅ Player added to team: ${player.name} → ${team.name}`);

    res.json({
      success: true,
      message: 'Player added successfully',
      selection: {
        id: selection.id,
        player: {
          id: player.id,
          name: player.name,
          position: player.position,
          price: player.price
        }
      },
      updatedSquad: {
        totalPlayers: team.selections.length + 1,
        distribution: newDistribution,
        teamValue: newTeamValue.toFixed(1),
        availableBudget: availableBudget.toFixed(1)
      }
    });

  } catch (error) {
    logger.error('❌ Error adding player:', error);
    res.status(500).json({ 
      error: 'Failed to add player',
      message: error.message 
    });
  }
});

/**
 * @swagger
 * /api/transfers/remove-player:
 *   post:
 *     summary: Remover jugador del equipo
 *     description: Elimina un jugador del equipo fantasy y actualiza el presupuesto disponible
 *     tags: [Transfers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - teamId
 *               - playerId
 *             properties:
 *               teamId:
 *                 type: string
 *               playerId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Jugador removido correctamente
 *       403:
 *         description: Equipo bloqueado
 *       404:
 *         description: Equipo o jugador no encontrado
 *       500:
 *         description: Error del servidor
 */
router.post('/remove-player', async (req, res) => {
  try {
    const { teamId, playerId } = req.body;

    if (!teamId || !playerId) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['teamId', 'playerId']
      });
    }

    // 1. Obtener equipo
    const team = await prisma.fantasyTeam.findUnique({
      where: { id: teamId },
      include: {
        selections: {
          include: {
            player: true
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // 2. Validar que no esté bloqueado
    if (team.isLocked) {
      return res.status(403).json({ 
        error: 'Team is locked',
        message: `Team is locked for round: ${team.lockedRound}`,
        lockedAt: team.lockedAt
      });
    }

    // 3. Buscar selección
    const selection = team.selections.find(s => s.playerId === playerId);
    if (!selection) {
      return res.status(404).json({ 
        error: 'Player not in team',
        playerId
      });
    }

    // 4. Validar que el equipo no quede con menos de 15 jugadores
    if (team.selections.length <= 15) {
      return res.status(400).json({ 
        error: 'Cannot remove player',
        message: 'Team must have at least 15 players. Remove this player only if you are adding another one.',
        currentPlayers: team.selections.length
      });
    }

    // 5. Eliminar selección
    await prisma.fantasySelection.delete({
      where: { id: selection.id }
    });

    // 6. Actualizar presupuesto e incrementar contador de transferencias
    const teamValue = team.selections
      .filter(s => s.playerId !== playerId)
      .reduce((sum, s) => sum + s.player.price, 0);
    const availableBudget = 100.0 - teamValue;

    await prisma.fantasyTeam.update({
      where: { id: teamId },
      data: {
        budget: availableBudget,
        transfersUsedThisWeek: {
          increment: 1
        }
      }
    });

    // 7. Calcular nueva distribución
    const newDistribution = {
      GOALKEEPER: team.selections.filter(s => s.playerId !== playerId && s.player.position === 'GOALKEEPER').length,
      DEFENDER: team.selections.filter(s => s.playerId !== playerId && s.player.position === 'DEFENDER').length,
      MIDFIELDER: team.selections.filter(s => s.playerId !== playerId && s.player.position === 'MIDFIELDER').length,
      FORWARD: team.selections.filter(s => s.playerId !== playerId && s.player.position === 'FORWARD').length
    };

    logger.info(`✅ Player removed from team: ${selection.player.name} ← ${team.name}`);

    res.json({
      success: true,
      message: 'Player removed successfully',
      removedPlayer: {
        id: selection.player.id,
        name: selection.player.name,
        position: selection.player.position,
        price: selection.player.price
      },
      updatedSquad: {
        totalPlayers: team.selections.length - 1,
        distribution: newDistribution,
        teamValue: teamValue.toFixed(1),
        availableBudget: availableBudget.toFixed(1)
      }
    });

  } catch (error) {
    logger.error('❌ Error removing player:', error);
    res.status(500).json({ 
      error: 'Failed to remove player',
      message: error.message 
    });
  }
});

/**
 * @swagger
 * /api/transfers/swap-players:
 *   post:
 *     summary: Intercambiar jugadores
 *     description: Operación atómica que reemplaza un jugador por otro de la misma posición
 *     tags: [Transfers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - teamId
 *               - removePlayerId
 *               - addPlayerId
 *             properties:
 *               teamId:
 *                 type: string
 *               removePlayerId:
 *                 type: string
 *                 description: ID del jugador a remover
 *               addPlayerId:
 *                 type: string
 *                 description: ID del jugador a agregar
 *     responses:
 *       200:
 *         description: Intercambio exitoso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 swap:
 *                   type: object
 *                   properties:
 *                     removed:
 *                       $ref: '#/components/schemas/Player'
 *                     added:
 *                       $ref: '#/components/schemas/Player'
 *                     priceDifference:
 *                       type: string
 *                 updatedSquad:
 *                   type: object
 *       400:
 *         description: Validación fallida (presupuesto, posición diferente)
 *       403:
 *         description: Equipo bloqueado
 *       404:
 *         description: Equipo o jugadores no encontrados
 *       500:
 *         description: Error del servidor
 */
router.post('/swap-players', async (req, res) => {
  try {
    const { teamId, removePlayerId, addPlayerId } = req.body;

    if (!teamId || !removePlayerId || !addPlayerId) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['teamId', 'removePlayerId', 'addPlayerId']
      });
    }

    // Usar transacción para operación atómica
    const result = await prisma.$transaction(async (tx) => {
      // 1. Obtener equipo
      const team = await tx.fantasyTeam.findUnique({
        where: { id: teamId },
        include: {
          selections: {
            include: {
              player: true
            }
          }
        }
      });

      if (!team) {
        throw new Error('Team not found');
      }

      // 2. Validar que no esté bloqueado
      if (team.isLocked) {
        throw new Error(`Team is locked for round: ${team.lockedRound}`);
      }

      // 3. Verificar que removePlayer esté en el equipo
      const removeSelection = team.selections.find(s => s.playerId === removePlayerId);
      if (!removeSelection) {
        throw new Error('Player to remove is not in team');
      }

      // 4. Verificar que addPlayer no esté en el equipo
      const alreadySelected = team.selections.some(s => s.playerId === addPlayerId);
      if (alreadySelected) {
        throw new Error('Player to add is already in team');
      }

      // 5. Obtener nuevo jugador
      const newPlayer = await tx.player.findUnique({
        where: { id: addPlayerId }
      });

      if (!newPlayer) {
        throw new Error('Player to add not found');
      }

      // 6. Validar presupuesto
      const currentTeamValue = team.selections.reduce((sum, s) => sum + s.player.price, 0);
      const newTeamValue = currentTeamValue - removeSelection.player.price + newPlayer.price;
      const availableBudget = 100.0 - newTeamValue;

      if (availableBudget < 0) {
        throw new Error(`Insufficient budget. Exceeds by ${Math.abs(availableBudget).toFixed(1)}M`);
      }

      // 7. Validar que sean de la misma posición
      if (removeSelection.player.position !== newPlayer.position) {
        throw new Error(`Position mismatch: cannot swap ${removeSelection.player.position} for ${newPlayer.position}`);
      }

      // 8. Eliminar jugador antiguo
      await tx.fantasySelection.delete({
        where: { id: removeSelection.id }
      });

      // 9. Agregar nuevo jugador
      const newSelection = await tx.fantasySelection.create({
        data: {
          fantasyTeamId: teamId,
          playerId: addPlayerId,
          purchasePrice: newPlayer.price, // Precio al momento de compra
          isCaptain: removeSelection.isCaptain && removeSelection.isStarting, // Solo mantener rol si era titular
          isViceCaptain: removeSelection.isViceCaptain && removeSelection.isStarting
        }
      });

      // 10. Actualizar presupuesto
      await tx.fantasyTeam.update({
        where: { id: teamId },
        data: {
          budget: availableBudget
        }
      });

      return {
        removedPlayer: removeSelection.player,
        addedPlayer: newPlayer,
        newTeamValue,
        availableBudget
      };
    });

    logger.info(`✅ Players swapped: ${result.removedPlayer.name} → ${result.addedPlayer.name} (${team.name})`);

    res.json({
      success: true,
      message: 'Players swapped successfully',
      swap: {
        removed: {
          id: result.removedPlayer.id,
          name: result.removedPlayer.name,
          position: result.removedPlayer.position,
          price: result.removedPlayer.price
        },
        added: {
          id: result.addedPlayer.id,
          name: result.addedPlayer.name,
          position: result.addedPlayer.position,
          price: result.addedPlayer.price
        },
        priceDifference: (result.addedPlayer.price - result.removedPlayer.price).toFixed(1)
      },
      updatedSquad: {
        teamValue: result.newTeamValue.toFixed(1),
        availableBudget: result.availableBudget.toFixed(1)
      }
    });

  } catch (error) {
    logger.error('❌ Error swapping players:', error);
    res.status(500).json({ 
      error: 'Failed to swap players',
      message: error.message 
    });
  }
});

/**
 * @swagger
 * /api/transfers/set-captain:
 *   post:
 *     summary: Establecer capitán del equipo
 *     tags: [Transfers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - teamId
 *               - playerId
 *             properties:
 *               teamId:
 *                 type: string
 *               playerId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Capitán establecido correctamente
 *       400:
 *         description: Jugador no está en el equipo
 *       500:
 *         description: Error del servidor
 */
router.post('/set-captain', async (req, res) => {
  try {
    const { teamId, playerId } = req.body;

    // Get team with player selection
    const team = await prisma.fantasyTeam.findUnique({
      where: { id: teamId },
      include: {
        selections: {
          where: { playerId: playerId },
          include: { player: true }
        }
      }
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const playerSelection = team.selections[0];
    if (!playerSelection) {
      return res.status(400).json({ error: 'Player not found in team' });
    }

    // Validate that player is a starter
    if (!playerSelection.isStarting) {
      return res.status(400).json({ 
        error: 'Player must be a starter to be captain',
        message: 'Only starting players can be named captain'
      });
    }

    // Remove captain from all players in the team
    await prisma.fantasySelection.updateMany({
      where: { fantasyTeamId: teamId },
      data: { isCaptain: false }
    });

    // Set new captain
    const updated = await prisma.fantasySelection.updateMany({
      where: {
        fantasyTeamId: teamId,
        playerId: playerId
      },
      data: { isCaptain: true }
    });

    logger.info(`✅ Captain set for team ${teamId}: player ${playerId} (${playerSelection.player.name})`);

    res.json({
      success: true,
      message: 'Captain set successfully'
    });

  } catch (error) {
    logger.error('❌ Error setting captain:', error);
    res.status(500).json({ 
      error: 'Failed to set captain',
      message: error.message 
    });
  }
});

/**
 * @swagger
 * /api/transfers/set-vice-captain:
 *   post:
 *     summary: Establecer vice capitán del equipo
 *     tags: [Transfers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - teamId
 *               - playerId
 *             properties:
 *               teamId:
 *                 type: string
 *               playerId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Vice capitán establecido correctamente
 *       400:
 *         description: Jugador no está en el equipo
 *       500:
 *         description: Error del servidor
 */
router.post('/set-vice-captain', async (req, res) => {
  try {
    const { teamId, playerId } = req.body;

    // Get team with player selection
    const team = await prisma.fantasyTeam.findUnique({
      where: { id: teamId },
      include: {
        selections: {
          where: { playerId: playerId },
          include: { player: true }
        }
      }
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const playerSelection = team.selections[0];
    if (!playerSelection) {
      return res.status(400).json({ error: 'Player not found in team' });
    }

    // Validate that player is a starter
    if (!playerSelection.isStarting) {
      return res.status(400).json({ 
        error: 'Player must be a starter to be vice captain',
        message: 'Only starting players can be named vice captain'
      });
    }

    // Remove vice captain from all players in the team
    await prisma.fantasySelection.updateMany({
      where: { fantasyTeamId: teamId },
      data: { isViceCaptain: false }
    });

    // Set new vice captain
    const updated = await prisma.fantasySelection.updateMany({
      where: {
        fantasyTeamId: teamId,
        playerId: playerId
      },
      data: { isViceCaptain: true }
    });

    logger.info(`✅ Vice captain set for team ${teamId}: player ${playerId} (${playerSelection.player.name})`);

    res.json({
      success: true,
      message: 'Vice captain set successfully'
    });

  } catch (error) {
    logger.error('❌ Error setting vice captain:', error);
    res.status(500).json({ 
      error: 'Failed to set vice captain',
      message: error.message 
    });
  }
});

/**
 * @swagger
 * /api/transfers/toggle-starter:
 *   post:
 *     summary: Cambiar jugador entre titular y suplente
 *     tags: [Transfers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - teamId
 *               - playerId
 *               - isStarting
 *             properties:
 *               teamId:
 *                 type: string
 *               playerId:
 *                 type: string
 *               isStarting:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Estado actualizado correctamente
 *       400:
 *         description: Validación fallida
 *       500:
 *         description: Error del servidor
 */
router.post('/toggle-starter', async (req, res) => {
  try {
    const { teamId, playerId, isStarting } = req.body;

    // Get current team lineup
    const team = await prisma.fantasyTeam.findUnique({
      where: { id: teamId },
      include: {
        selections: {
          include: {
            player: true
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const player = team.selections.find(s => s.playerId === playerId);
    if (!player) {
      return res.status(400).json({ error: 'Player not found in team' });
    }

    // If setting as starter, validate formation (1-4-4-2: 1 GK, 4 DEF, 4 MID, 2 FWD)
    if (isStarting) {
      const currentStarters = team.selections.filter(s => s.isStarting && s.playerId !== playerId);
      const startersByPosition = {
        GOALKEEPER: currentStarters.filter(s => s.player.position === 'GOALKEEPER').length,
        DEFENDER: currentStarters.filter(s => s.player.position === 'DEFENDER').length,
        MIDFIELDER: currentStarters.filter(s => s.player.position === 'MIDFIELDER').length,
        FORWARD: currentStarters.filter(s => s.player.position === 'FORWARD').length
      };

      const maxByPosition = {
        GOALKEEPER: 1,
        DEFENDER: 5,
        MIDFIELDER: 5,
        FORWARD: 3
      };

      if (startersByPosition[player.player.position] >= maxByPosition[player.player.position]) {
        return res.status(400).json({ 
          error: `Formation limit reached for ${player.player.position}. Max: ${maxByPosition[player.player.position]}` 
        });
      }

      // Validate total starters doesn't exceed 11
      if (currentStarters.length >= 11) {
        return res.status(400).json({ 
          error: 'Maximum 11 starters allowed' 
        });
      }
    }

    // Update player status
    await prisma.fantasySelection.updateMany({
      where: {
        fantasyTeamId: teamId,
        playerId: playerId
      },
      data: { 
        isStarting,
        // If removing from starters, also remove captain/vice captain roles
        ...(isStarting ? {} : { isCaptain: false, isViceCaptain: false })
      }
    });

    logger.info(`✅ Player ${playerId} set as ${isStarting ? 'starter' : 'bench'} for team ${teamId}`);

    res.json({
      success: true,
      message: `Player ${isStarting ? 'added to' : 'removed from'} starting lineup`
    });

  } catch (error) {
    logger.error('❌ Error toggling starter:', error);
    res.status(500).json({ 
      error: 'Failed to toggle starter',
      message: error.message 
    });
  }
});

module.exports = router;
