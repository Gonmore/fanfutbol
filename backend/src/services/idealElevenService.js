const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { logger } = require('../utils/logger');

/**
 * IDEAL ELEVEN SERVICE
 * 
 * Gestiona el 11 ideal de cada jornada
 * 
 * Responsabilidades:
 * 1. Obtener 11 ideal de la última jornada
 * 2. Obtener 11 ideal de cualquier jornada
 * 3. Obtener detalles de puntos de cada jugador
 */
class IdealElevenService {
  
  /**
   * Obtener 11 ideal de la última jornada terminada
   */
  async getLatestIdealEleven() {
    try {
      // Buscar último GameDay completado
      const lastGameDay = await prisma.gameDay.findFirst({
        where: {
          status: 'COMPLETED'
        },
        orderBy: {
          date: 'desc'
        }
      });

      if (!lastGameDay) {
        logger.warn('No completed game days found');
        return null;
      }

      return await this.getIdealElevenByRound(lastGameDay.round);

    } catch (error) {
      logger.error('❌ Error getting latest ideal XI:', error);
      return null;
    }
  }

  /**
   * Obtener 11 ideal de una jornada específica
   */
  async getIdealElevenByRound(round) {
    try {
      const idealEleven = await prisma.idealEleven.findMany({
        where: { round },
        include: {
          player: {
            include: {
              team: {
                select: {
                  name: true,
                  code: true,
                  logo: true
                }
              }
            }
          }
        },
        orderBy: [
          { position: 'asc' },
          { points: 'desc' }
        ]
      });

      if (idealEleven.length === 0) {
        return null;
      }

      // Obtener detalles de puntos para cada jugador
      const playersWithDetails = await Promise.all(
        idealEleven.map(async (item) => {
          const pointsBreakdown = await this.getPlayerPointsBreakdown(item.playerId, round);
          
          return {
            id: item.player.id,
            name: item.player.name,
            photo: item.player.photo,
            position: item.player.position,
            team: {
              name: item.player.team.name,
              code: item.player.team.code,
              logo: item.player.team.logo
            },
            points: item.points,
            pointsBreakdown
          };
        })
      );

      return {
        round,
        formation: '1-4-4-2',
        totalPoints: idealEleven.reduce((sum, p) => sum + (p.points || 0), 0),
        players: playersWithDetails
      };

    } catch (error) {
      logger.error(`❌ Error getting ideal XI for ${round}:`, error);
      return null;
    }
  }

  /**
   * Obtener desglose de puntos de un jugador en una jornada
   * (goles, asistencias, minutos jugados, tarjetas, etc.)
   */
  async getPlayerPointsBreakdown(playerId, round) {
    try {
      // Buscar fixtures de esta jornada donde jugó el jugador
      const fixtures = await prisma.fixture.findMany({
        where: {
          round,
          events: {
            some: {
              playerId
            }
          }
        },
        include: {
          events: {
            where: {
              playerId
            }
          }
        }
      });

      const breakdown = {
        goals: 0,
        assists: 0,
        minutesPlayed: 0,
        yellowCards: 0,
        redCards: 0,
        ownGoals: 0,
        totalEvents: 0
      };

      for (const fixture of fixtures) {
        for (const event of fixture.events) {
          breakdown.totalEvents++;

          switch (event.type) {
            case 'GOAL':
              breakdown.goals++;
              break;
            case 'ASSIST':
              breakdown.assists++;
              break;
            case 'YELLOW_CARD':
              breakdown.yellowCards++;
              break;
            case 'RED_CARD':
              breakdown.redCards++;
              break;
            case 'OWN_GOAL':
              breakdown.ownGoals++;
              break;
            case 'SUBSTITUTION':
              // Si es sustitución de salida, registrar minutos
              if (event.detail && event.detail.includes('out')) {
                breakdown.minutesPlayed = event.elapsed || 90;
              }
              break;
          }
        }

        // Si no hubo sustitución de salida, asumimos 90 minutos
        if (breakdown.totalEvents > 0 && breakdown.minutesPlayed === 0) {
          breakdown.minutesPlayed = 90;
        }
      }

      return breakdown;

    } catch (error) {
      logger.error(`❌ Error getting points breakdown for player ${playerId}:`, error);
      return {
        goals: 0,
        assists: 0,
        minutesPlayed: 0,
        yellowCards: 0,
        redCards: 0,
        ownGoals: 0,
        totalEvents: 0
      };
    }
  }

  /**
   * Obtener todas las jornadas con 11 ideal disponible
   */
  async getAvailableRounds() {
    try {
      const rounds = await prisma.idealEleven.groupBy({
        by: ['round'],
        _count: {
          id: true
        },
        orderBy: {
          round: 'desc'
        }
      });

      return rounds.map(r => r.round);

    } catch (error) {
      logger.error('❌ Error getting available rounds:', error);
      return [];
    }
  }

  /**
   * Verificar si existe 11 ideal para una jornada
   */
  async hasIdealEleven(round) {
    try {
      const count = await prisma.idealEleven.count({
        where: { round }
      });

      return count === 11;

    } catch (error) {
      logger.error(`❌ Error checking ideal XI for ${round}:`, error);
      return false;
    }
  }

  /**
   * Obtener estadísticas del 11 ideal de una jornada
   */
  async getIdealElevenStats(round) {
    try {
      const idealEleven = await prisma.idealEleven.findMany({
        where: { round },
        include: {
          player: true
        }
      });

      if (idealEleven.length === 0) {
        return null;
      }

      const stats = {
        totalPoints: 0,
        averagePoints: 0,
        highestPoints: 0,
        lowestPoints: 0,
        topScorer: null,
        distribution: {
          GOALKEEPER: 0,
          DEFENDER: 0,
          MIDFIELDER: 0,
          FORWARD: 0
        }
      };

      idealEleven.forEach(item => {
        stats.totalPoints += item.points || 0;
        stats.distribution[item.position]++;

        if (!stats.highestPoints || item.points > stats.highestPoints) {
          stats.highestPoints = item.points;
          stats.topScorer = {
            name: item.player.name,
            position: item.player.position,
            points: item.points
          };
        }

        if (!stats.lowestPoints || item.points < stats.lowestPoints) {
          stats.lowestPoints = item.points;
        }
      });

      stats.averagePoints = stats.totalPoints / idealEleven.length;

      return stats;

    } catch (error) {
      logger.error(`❌ Error getting ideal XI stats for ${round}:`, error);
      return null;
    }
  }
}

// Singleton
const idealElevenService = new IdealElevenService();

module.exports = idealElevenService;
