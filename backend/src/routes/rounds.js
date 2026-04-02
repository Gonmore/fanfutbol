const express = require('express');
const { PrismaClient } = require('@prisma/client');
const idealElevenService = require('../services/idealElevenService');

const router = express.Router();
const prisma = new PrismaClient();

/**
 * GET /api/rounds/latest/ideal-eleven
 * Obtiene el 11 ideal de la última jornada jugada
 */
router.get('/latest/ideal-eleven', async (req, res) => {
  try {
    // Obtener la jornada actual desde fixtures (en vivo o última jugada)
    const now = new Date();
    const currentFixture = await prisma.fixture.findFirst({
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

    // Si no hay fixture actual, buscar la última jornada con datos
    const latestRound = currentFixture || await prisma.playerRoundHistory.findFirst({
      orderBy: { calculatedAt: 'desc' },
      select: { round: true }
    });

    if (!latestRound) {
      return res.status(404).json({
        success: false,
        message: 'No hay datos de jornadas disponibles'
      });
    }

    console.log('\n=== LATEST IDEAL ELEVEN - ROUND:', latestRound.round, '===');

    // Obtener el mejor portero de la jornada (1)
    let bestGoalkeeper = await prisma.playerRoundHistory.findFirst({
      where: {
        round: latestRound.round,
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
            }
          }
        }
      }
    });
    console.log('Goalkeeper found in current round:', bestGoalkeeper ? bestGoalkeeper.player.name : 'NONE');

    // Fallback: Si no hay portero en esta ronda, buscar el mejor portero de cualquier ronda
    if (!bestGoalkeeper) {
      console.log('No goalkeeper in current round, searching for fallback...');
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
              }
            }
          }
        }
      });
      console.log('Fallback goalkeeper found:', bestGoalkeeper ? `${bestGoalkeeper.player.name} (from round ${bestGoalkeeper.round})` : 'NONE');
    }

    // Obtener los mejores defensores (4)
    const bestDefenders = await prisma.playerRoundHistory.findMany({
      where: {
        round: latestRound.round,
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
