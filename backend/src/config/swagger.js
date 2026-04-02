/**
 * Swagger/OpenAPI Configuration
 * 
 * Documentación automática de la API REST del backend
 * Accesible en: http://localhost:3000/api-docs
 */

const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'FanFutBol API',
      version: '1.0.0',
      description: 'API REST para Fantasy Football de la Liga Boliviana',
      contact: {
        name: 'FanFutBol Team',
        email: 'support@fanfutbol.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor de desarrollo'
      },
      {
        url: 'https://api.fanfutbol.com',
        description: 'Servidor de producción'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtenido del endpoint /api/auth/login'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            error: {
              type: 'string',
              example: 'Mensaje de error'
            }
          }
        },
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'clxyz123abc'
            },
            username: {
              type: 'string',
              example: 'demouser'
            },
            email: {
              type: 'string',
              example: 'user@example.com'
            },
            firstName: {
              type: 'string',
              example: 'Juan'
            },
            lastName: {
              type: 'string',
              example: 'Pérez'
            }
          }
        },
        Player: {
          type: 'object',
          properties: {
            id: {
              type: 'string'
            },
            firstname: {
              type: 'string',
              example: 'Carlos'
            },
            lastname: {
              type: 'string',
              example: 'Lampe'
            },
            position: {
              type: 'string',
              enum: ['GK', 'DEF', 'MID', 'FWD'],
              example: 'GK'
            },
            price: {
              type: 'number',
              example: 5500000
            },
            totalPoints: {
              type: 'integer',
              example: 85
            },
            team: {
              type: 'object',
              properties: {
                name: {
                  type: 'string',
                  example: 'Bolívar'
                }
              }
            }
          }
        },
        FantasyTeam: {
          type: 'object',
          properties: {
            id: {
              type: 'string'
            },
            name: {
              type: 'string',
              example: 'Los Invencibles'
            },
            budget: {
              type: 'number',
              example: 95000000
            },
            totalPoints: {
              type: 'integer',
              example: 245
            },
            isLocked: {
              type: 'boolean',
              example: false
            },
            selections: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/FantasySelection'
              }
            }
          }
        },
        FantasySelection: {
          type: 'object',
          properties: {
            id: {
              type: 'string'
            },
            playerId: {
              type: 'string'
            },
            isCaptain: {
              type: 'boolean',
              example: false
            },
            isViceCaptain: {
              type: 'boolean',
              example: false
            },
            purchasePrice: {
              type: 'number',
              example: 5500000
            },
            player: {
              $ref: '#/components/schemas/Player'
            }
          }
        },
        Fixture: {
          type: 'object',
          properties: {
            id: {
              type: 'string'
            },
            homeTeam: {
              type: 'string',
              example: 'Bolívar'
            },
            awayTeam: {
              type: 'string',
              example: 'The Strongest'
            },
            homeScore: {
              type: 'integer',
              example: 2
            },
            awayScore: {
              type: 'integer',
              example: 1
            },
            status: {
              type: 'string',
              example: 'FT'
            },
            date: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        Notification: {
          type: 'object',
          properties: {
            id: {
              type: 'string'
            },
            type: {
              type: 'string',
              enum: ['TRANSFER_DEADLINE', 'MATCH_STARTED', 'MATCH_FINISHED', 'IDEAL_ELEVEN', 'PRICE_CHANGE', 'RANKING_UPDATE', 'ROUND_COMPLETED']
            },
            title: {
              type: 'string',
              example: '⚽ ¡Partidos en vivo!'
            },
            message: {
              type: 'string',
              example: 'Han iniciado 2 partidos de Apertura - 23'
            },
            read: {
              type: 'boolean',
              example: false
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        }
      }
    },
    tags: [
      {
        name: 'Players',
        description: 'Gestión de jugadores'
      },
      {
        name: 'Transfers',
        description: 'Sistema de transferencias'
      },
      {
        name: 'Live',
        description: 'Seguimiento en vivo'
      },
      {
        name: 'Rankings',
        description: 'Clasificaciones y rankings'
      },
      {
        name: 'Notifications',
        description: 'Sistema de notificaciones'
      }
    ]
  },
  apis: ['./src/routes/*.js'] // Archivos con anotaciones JSDoc
};

const specs = swaggerJsdoc(options);

module.exports = specs;
