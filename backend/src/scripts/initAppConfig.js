const { PrismaClient } = require('@prisma/client');
const { logger } = require('../utils/logger');

const prisma = new PrismaClient();

async function initializeAppConfig() {
  try {
    logger.info('📋 Verificando configuración de aplicación...');
    
    // Verificar si ya existe configuración básica
    const existingSettings = await prisma.appSettings.count();
    
    if (existingSettings === 0) {
      logger.info('⚙️  Creando configuración por defecto...');
      
      // Crear configuración mínima por defecto
      await prisma.appSettings.create({
        data: {
          transfersEnabled: true,
          transferDeadlineHours: 1,
          maxTransfersPerWeek: 3,
          budgetPerTeam: 100.0,
          minTeamSize: 15,
          maxTeamSize: 15,
          season: parseInt(process.env.SEASON || '2025')
        }
      });
      
      logger.info('✅ Configuración por defecto creada');
    } else {
      logger.info(`✅ Configuración existente: ${existingSettings} registros`);
    }
    
  } catch (error) {
    logger.error('❌ Error inicializando configuración:', error);
    // No lanzar error para no bloquear el servidor
  }
}

module.exports = { initializeAppConfig };
