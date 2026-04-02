const express = require('express');const express = require('express');

const idealElevenService = require('../services/core/idealElevenService');const { PrismaClient } = require('@prisma/client');

const logger = require('../../config/logger');

const router = express.Router();

const router = express.Router();const prisma = new PrismaClient();



/**/**

 * GET /api/rounds/latest/ideal-eleven * GET /api/rounds/latest/ideal-eleven

 * Obtiene el 11 ideal de la última jornada jugada * Obtiene el 11 ideal de la última jornada jugada

 */ */

router.get('/latest/ideal-eleven', async (req, res) => {router.get('/latest/ideal-eleven', async (req, res) => {

  try {  try {

    const idealEleven = await idealElevenService.getLatestIdealEleven();    // Obtener la última jornada con datos

    const latestRound = await prisma.playerRoundHistory.findFirst({

    if (!idealEleven) {      orderBy: { calculatedAt: 'desc' },

      return res.status(404).json({      select: { round: true }

        success: false,    });

        message: 'No hay 11 ideal disponible'

      });    if (!latestRound) {

    }      return res.status(404).json({

        success: false,

    res.json({        message: 'No hay datos de jornadas disponibles'

      success: true,      });

      data: idealEleven    }

    });

    console.log('\n=== LATEST IDEAL ELEVEN - ROUND:', latestRound.round, '===');

  } catch (error) {

    logger.error('Error getting latest ideal XI:', error);    // Obtener el mejor portero de la jornada (1)

    res.status(500).json({    let bestGoalkeeper = await prisma.playerRoundHistory.findFirst({

      success: false,      where: {

      message: 'Error al obtener el 11 ideal',        round: latestRound.round,

      error: error.message        player: {

    });          position: 'GOALKEEPER'

  }        }

});      },

      orderBy: {

/**        points: 'desc'

 * GET /api/rounds/:round/ideal-eleven      },

 * Obtiene el 11 ideal de una jornada específica      include: {

 */        player: {

router.get('/:round/ideal-eleven', async (req, res) => {          include: {

  try {            team: {

    const { round } = req.params;              select: {

                    name: true,

    const idealEleven = await idealElevenService.getIdealElevenByRound(round);                logo: true

              }

    if (!idealEleven) {            }

      return res.status(404).json({          }

        success: false,        },

        message: `No hay 11 ideal para la jornada ${round}`        fixture: {

      });          select: {

    }            id: true,

            date: true,

    res.json({            round: true,

      success: true,            homeTeam: {

      data: idealEleven              select: { name: true, logo: true }

    });            },

            awayTeam: {

  } catch (error) {              select: { name: true, logo: true }

    logger.error(`Error getting ideal XI for round ${req.params.round}:`, error);            }

    res.status(500).json({          }

      success: false,        }

      message: 'Error al obtener el 11 ideal',      }

      error: error.message    });

    });    console.log('Goalkeeper found in current round:', bestGoalkeeper ? bestGoalkeeper.player.name : 'NONE');

  }

});    // Fallback: Si no hay portero en esta ronda, buscar el mejor portero de cualquier ronda

    if (!bestGoalkeeper) {

/**      console.log('No goalkeeper in current round, searching for fallback...');

 * GET /api/rounds/available      bestGoalkeeper = await prisma.playerRoundHistory.findFirst({

 * Obtiene todas las jornadas con 11 ideal disponible        where: {

 */          player: {

router.get('/available', async (req, res) => {            position: 'GOALKEEPER'

  try {          }

    const rounds = await idealElevenService.getAvailableRounds();        },

        orderBy: {

    res.json({          points: 'desc'

      success: true,        },

      data: rounds        include: {

    });          player: {

            include: {

  } catch (error) {              team: {

    logger.error('Error getting available rounds:', error);                select: {

    res.status(500).json({                  name: true,

      success: false,                  logo: true

      message: 'Error al obtener jornadas disponibles',                }

      error: error.message              }

    });            }

  }          },

});          fixture: {

            select: {

/**              id: true,

 * GET /api/rounds/:round/stats              date: true,

 * Obtiene estadísticas del 11 ideal de una jornada              round: true,

 */              homeTeam: {

router.get('/:round/stats', async (req, res) => {                select: { name: true, logo: true }

  try {              },

    const { round } = req.params;              awayTeam: {

                    select: { name: true, logo: true }

    const stats = await idealElevenService.getIdealElevenStats(round);              }

            }

    if (!stats) {          }

      return res.status(404).json({        }

        success: false,      });

        message: `No hay estadísticas para la jornada ${round}`      console.log('Fallback goalkeeper found:', bestGoalkeeper ? `${bestGoalkeeper.player.name} (from round ${bestGoalkeeper.round})` : 'NONE');

      });    }

    }

    // Obtener los mejores defensores (4)

    res.json({    const bestDefenders = await prisma.playerRoundHistory.findMany({

      success: true,      where: {

      data: stats        round: latestRound.round,

    });        player: {

          position: 'DEFENDER'

  } catch (error) {        }

    logger.error(`Error getting stats for round ${req.params.round}:`, error);      },

    res.status(500).json({      orderBy: {

      success: false,        points: 'desc'

      message: 'Error al obtener estadísticas',      },

      error: error.message      take: 4,

    });      include: {

  }        player: {

});          include: {

            team: {

module.exports = router;              select: {

                name: true,
                logo: true
              }
            }
          }
        },
        fixture: {
          select: {
            id: true,
            date: true,
            round: true,
            homeTeam: {
              select: { name: true, logo: true }
            },
            awayTeam: {
              select: { name: true, logo: true }
            }
          }
        }
      }
    });

    // Obtener los mejores mediocampistas (3)
    const bestMidfielders = await prisma.playerRoundHistory.findMany({
      where: {
        round: latestRound.round,
        player: {
          position: 'MIDFIELDER'
        }
      },
      orderBy: {
        points: 'desc'
      },
      take: 3,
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
        },
        fixture: {
          select: {
            id: true,
            date: true,
            round: true,
            homeTeam: {
              select: { name: true, logo: true }
            },
            awayTeam: {
              select: { name: true, logo: true }
            }
          }
        }
      }
    });

    // Obtener los mejores delanteros (3)
    const bestForwards = await prisma.playerRoundHistory.findMany({
      where: {
        round: latestRound.round,
        player: {
          position: 'FORWARD'
        }
      },
      orderBy: {
        points: 'desc'
      },
      take: 3,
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
        },
        fixture: {
          select: {
            id: true,
            date: true,
            round: true,
            homeTeam: {
              select: { name: true, logo: true }
            },
            awayTeam: {
              select: { name: true, logo: true }
            }
          }
        }
      }
    });

    // Combinar: 1 Portero + 4 Defensores + 3 Mediocampistas + 3 Delanteros = 11 (Formación 4-3-3)
    let idealEleven = [
      ...(bestGoalkeeper ? [bestGoalkeeper] : []),
      ...bestDefenders,
      ...bestMidfielders,
      ...bestForwards
    ];

    // Si faltan jugadores para completar 11, agregar los mejores de cualquier posición
    if (idealEleven.length < 11) {
      console.log(`⚠️ Solo ${idealEleven.length} jugadores encontrados en ${latestRound.round}, completando hasta 11...`);
      
      const playersAlreadyIncluded = new Set(idealEleven.map(p => p.playerId));
      const needed = 11 - idealEleven.length;

      // Buscar más jugadores ordenados por puntos, excluyendo los ya incluidos
      const additionalPlayers = await prisma.playerRoundHistory.findMany({
        where: {
          round: latestRound.round,
          playerId: {
            notIn: Array.from(playersAlreadyIncluded)
          }
        },
        orderBy: {
          points: 'desc'
        },
        take: needed,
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
          },
          fixture: {
            select: {
              id: true,
              date: true,
              round: true,
              homeTeam: {
                select: { name: true, logo: true }
              },
              awayTeam: {
                select: { name: true, logo: true }
              }
            }
          }
        }
      });

      idealEleven = [...idealEleven, ...additionalPlayers];
      console.log(`✅ 11 Ideal completado con ${additionalPlayers.length} jugadores adicionales`);
    }

    // Formatear respuesta
    const formattedEleven = idealEleven.map((record, index) => ({
      position: index + 1,
      playerId: record.player.id,
      playerName: record.player.name,
      playerPhoto: record.player.photo,
      playerPosition: record.player.position,
      teamName: record.player.team.name,
      teamLogo: record.player.team.logo,
      points: record.points,
      stats: {
        minutesPlayed: record.minutesPlayed,
        goals: record.goals,
        assists: record.assists,
        yellowCards: record.yellowCards,
        redCards: record.redCards,
        cleanSheet: record.cleanSheet,
        saves: record.saves
      },
      fixture: {
        id: record.fixture.id,
        date: record.fixture.date,
        homeTeam: record.fixture.homeTeam.name,
        awayTeam: record.fixture.awayTeam.name
      }
    }));

    res.json({
      success: true,
      data: {
        round: latestRound.round,
        idealEleven: formattedEleven
      }
    });

  } catch (error) {
    console.error('Error obteniendo 11 ideal de última jornada:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener el 11 ideal',
      error: error.message
    });
  }
});

/**
 * GET /api/rounds/:round/ideal-eleven
 * Obtiene el 11 ideal de una jornada específica
 */
router.get('/:round/ideal-eleven', async (req, res) => {
  try {
    const { round } = req.params;

    // Verificar que la jornada exista
    const roundExists = await prisma.playerRoundHistory.findFirst({
      where: { round }
    });

    if (!roundExists) {
      return res.status(404).json({
        success: false,
        message: `No hay datos disponibles para la jornada: ${round}`
      });
    }

    // Obtener el mejor portero de la jornada (1)
    let bestGoalkeeper = await prisma.playerRoundHistory.findFirst({
      where: {
        round,
        player: {
          position: 'GOALKEEPER'
        }
      },
      orderBy: {
        points: 'desc'
      },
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
        },
        fixture: {
          select: {
            id: true,
            date: true,
            round: true,
            homeTeam: {
              select: { name: true, logo: true }
            },
            awayTeam: {
              select: { name: true, logo: true }
            },
            homeScore: true,
            awayScore: true
          }
        }
      }
    });

    // Fallback: Si no hay portero en esta ronda, buscar el mejor portero de cualquier ronda
    if (!bestGoalkeeper) {
      bestGoalkeeper = await prisma.playerRoundHistory.findFirst({
        where: {
          player: {
            position: 'GOALKEEPER'
          }
        },
        orderBy: {
          points: 'desc'
        },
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
          },
          fixture: {
            select: {
              id: true,
              date: true,
              round: true,
              homeTeam: {
                select: { name: true, logo: true }
              },
              awayTeam: {
                select: { name: true, logo: true }
              },
              homeScore: true,
              awayScore: true
            }
          }
        }
      });
    }

    // Obtener los mejores defensores (4)
    const bestDefenders = await prisma.playerRoundHistory.findMany({
      where: {
        round,
        player: {
          position: 'DEFENDER'
        }
      },
      orderBy: {
        points: 'desc'
      },
      take: 4,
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
        },
        fixture: {
          select: {
            id: true,
            date: true,
            round: true,
            homeTeam: {
              select: { name: true, logo: true }
            },
            awayTeam: {
              select: { name: true, logo: true }
            },
            homeScore: true,
            awayScore: true
          }
        }
      }
    });

    // Obtener los mejores mediocampistas (3)
    const bestMidfielders = await prisma.playerRoundHistory.findMany({
      where: {
        round,
        player: {
          position: 'MIDFIELDER'
        }
      },
      orderBy: {
        points: 'desc'
      },
      take: 3,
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
        },
        fixture: {
          select: {
            id: true,
            date: true,
            round: true,
            homeTeam: {
              select: { name: true, logo: true }
            },
            awayTeam: {
              select: { name: true, logo: true }
            },
            homeScore: true,
            awayScore: true
          }
        }
      }
    });

    // Obtener los mejores delanteros (3)
    const bestForwards = await prisma.playerRoundHistory.findMany({
      where: {
        round,
        player: {
          position: 'FORWARD'
        }
      },
      orderBy: {
        points: 'desc'
      },
      take: 3,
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
        },
        fixture: {
          select: {
            id: true,
            date: true,
            round: true,
            homeTeam: {
              select: { name: true, logo: true }
            },
            awayTeam: {
              select: { name: true, logo: true }
            },
            homeScore: true,
            awayScore: true
          }
        }
      }
    });

    // Combinar: 1 Portero + 4 Defensores + 3 Mediocampistas + 3 Delanteros = 11 (Formación 4-3-3)
    let idealEleven = [
      ...(bestGoalkeeper ? [bestGoalkeeper] : []),
      ...bestDefenders,
      ...bestMidfielders,
      ...bestForwards
    ];

    // Si faltan jugadores para completar 11, agregar los mejores de cualquier posición
    if (idealEleven.length < 11) {
      console.log(`⚠️ Solo ${idealEleven.length} jugadores encontrados en la jornada ${round}, completando hasta 11...`);
      
      const playersAlreadyIncluded = new Set(idealEleven.map(p => p.playerId));
      const needed = 11 - idealEleven.length;

      // Buscar más jugadores ordenados por puntos, excluyendo los ya incluidos
      const additionalPlayers = await prisma.playerRoundHistory.findMany({
        where: {
          round,
          playerId: {
            notIn: Array.from(playersAlreadyIncluded)
          }
        },
        orderBy: {
          points: 'desc'
        },
        take: needed,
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
          },
          fixture: {
            select: {
              id: true,
              date: true,
              round: true,
              homeTeam: {
                select: { name: true, logo: true }
              },
              awayTeam: {
                select: { name: true, logo: true }
              },
              homeScore: true,
              awayScore: true
            }
          }
        }
      });

      idealEleven = [...idealEleven, ...additionalPlayers];
      console.log(`✅ 11 Ideal completado con ${additionalPlayers.length} jugadores adicionales`);
    }

    // Formatear respuesta
    const formattedEleven = idealEleven.map((record, index) => ({
      position: index + 1,
      playerId: record.player.id,
      playerName: record.player.name,
      playerPhoto: record.player.photo,
      playerPosition: record.player.position,
      teamName: record.player.team.name,
      teamLogo: record.player.team.logo,
      points: record.points,
      stats: {
        minutesPlayed: record.minutesPlayed,
        goals: record.goals,
        assists: record.assists,
        yellowCards: record.yellowCards,
        redCards: record.redCards,
        cleanSheet: record.cleanSheet,
        saves: record.saves,
        ownGoals: record.ownGoals
      },
      fixture: {
        id: record.fixture.id,
        date: record.fixture.date,
        homeTeam: record.fixture.homeTeam.name,
        awayTeam: record.fixture.awayTeam.name,
        score: `${record.fixture.homeScore ?? 0} - ${record.fixture.awayScore ?? 0}`
      }
    }));

    res.json({
      success: true,
      data: {
        round,
        idealEleven: formattedEleven
      }
    });

  } catch (error) {
    console.error('Error obteniendo 11 ideal:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener el 11 ideal',
      error: error.message
    });
  }
});

/**
 * GET /api/rounds
 * Obtiene lista de todas las jornadas desde la tabla Round
 */
router.get('/', async (req, res) => {
  try {
    const season = parseInt(process.env.SEASON || '2025');
    
    const rounds = await prisma.round.findMany({
      where: {
        season
      },
      orderBy: {
        number: 'asc'
      },
      select: {
        id: true,
        name: true,
        number: true,
        season: true,
        startDate: true,
        endDate: true,
        deadline: true,
        status: true,
        isProcessed: true
      }
    });

    res.json({
      success: true,
      data: {
        rounds: rounds.map(r => ({
          id: r.id,
          name: r.name,
          number: r.number,
          season: r.season,
          startDate: r.startDate,
          endDate: r.endDate,
          deadline: r.deadline,
          status: r.status,
          isProcessed: r.isProcessed,
          isCurrent: r.status === 'IN_PROGRESS' || r.status === 'ACTIVE'
        }))
      }
    });

  } catch (error) {
    console.error('Error obteniendo jornadas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener las jornadas',
      error: error.message
    });
  }
});

module.exports = router;
