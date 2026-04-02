const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const ApiCallManagerService = require('../services/apiCallManagerService');
const { PrismaClient } = require('@prisma/client');
const { logger } = require('../utils/logger');

const router = express.Router();
const prisma = new PrismaClient();
const apiManager = new ApiCallManagerService();

// GET /api/admin/api-monitor - Dashboard completo de monitoreo
router.get('/api-monitor', protect, authorize('admin'), async (req, res) => {
  try {
    // Estado detallado de la API
    const apiStatus = await apiManager.getDetailedApiStatus();
    
    // Estadísticas por período de tiempo
    const periodStats = await getPeriodStatistics();
    
    // Top endpoints más utilizados
    const topEndpoints = await getTopEndpoints();
    
    // Proyección de uso
    const usageProjection = await calculateUsageProjection();
    
    // Alertas activas
    const alerts = await generateAlerts(apiStatus);

    res.json({
      success: true,
      data: {
        apiStatus,
        periodStats,
        topEndpoints,
        usageProjection,
        alerts,
        recommendations: generateRecommendations(apiStatus, periodStats)
      }
    });
  } catch (error) {
    logger.error('Error getting API monitor dashboard:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener el dashboard de monitoreo'
    });
  }
});

// GET /api/admin/api-monitor/real-time - Estado en tiempo real
router.get('/api-monitor/real-time', protect, authorize('admin'), async (req, res) => {
  try {
    const apiStatus = await apiManager.getDetailedApiStatus();
    
    // Obtener estado real directo de la API (gratis)
    const ApiStatusService = require('../services/apiStatusService');
    const statusService = new ApiStatusService();
    const realApiStatus = await statusService.getHybridStatus();
    
    // Últimas llamadas (últimos 30 minutos)
    const recentCalls = await prisma.apiCallLog.findMany({
      where: {
        date: {
          gte: new Date(Date.now() - 30 * 60 * 1000)
        }
      },
      orderBy: {
        date: 'desc'
      },
      take: 50,
      select: {
        endpoint: true,
        method: true,
        status: true,
        priority: true,
        date: true
      }
    });

    // Rate de llamadas por minuto (última hora)
    const callsPerMinute = await getCallsPerMinute();

    // Estadísticas de calibración
    const calibrationStats = await getCalibrationStats();

    res.json({
      success: true,
      data: {
        currentStatus: {
          remainingCalls: apiStatus.remainingCalls,
          usedCalls: apiStatus.usedCalls,
          percentageUsed: apiStatus.percentageUsed,
          currentPeriod: apiStatus.currentPeriod,
          canMakeCall: apiStatus.remainingCalls > 0,
          dataSource: apiStatus.dataSource,
          confidence: apiStatus.confidence,
          lastRealCheck: apiStatus.lastRealCheck
        },
        realApiData: realApiStatus.success ? {
          current: realApiStatus.data.current,
          remaining: realApiStatus.data.remaining,
          source: realApiStatus.dataSource,
          confidence: realApiStatus.confidence
        } : null,
        calibrationStats,
        recentCalls,
        callsPerMinute,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Error getting real-time API status:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener el estado en tiempo real'
    });
  }
});

// POST /api/admin/api-monitor/test-call - Hacer llamada de prueba
router.post('/api-monitor/test-call', protect, authorize('admin'), async (req, res) => {
  try {
    const { endpoint, priority = 2 } = req.body;

    if (!endpoint) {
      return res.status(400).json({
        success: false,
        error: 'Endpoint es requerido'
      });
    }

    const result = await apiManager.makeControlledCall(
      endpoint,
      priority,
      null, // No cache for test calls
      'TEST'
    );

    res.json({
      success: true,
      data: {
        result,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Error making test API call:', error);
    res.status(500).json({
      success: false,
      error: 'Error al realizar la llamada de prueba'
    });
  }
});

// GET /api/admin/api-monitor/cache-stats - Estadísticas del cache
router.get('/api-monitor/cache-stats', protect, authorize('admin'), async (req, res) => {
  try {
    const cacheStats = await prisma.apiCache.groupBy({
      by: ['type'],
      _count: {
        id: true
      },
      _avg: {
        createdAt: true
      }
    });

    const totalCacheEntries = await prisma.apiCache.count();
    
    const cacheByAge = await prisma.$queryRaw`
      SELECT 
        CASE 
          WHEN age_in_hours < 1 THEN 'fresh'
          WHEN age_in_hours < 6 THEN 'recent'
          WHEN age_in_hours < 24 THEN 'old'
          ELSE 'expired'
        END as age_category,
        COUNT(*) as count
      FROM (
        SELECT 
          EXTRACT(EPOCH FROM (NOW() - created_at)) / 3600 as age_in_hours
        FROM api_cache
      ) as cache_ages
      GROUP BY age_category
    `;

    res.json({
      success: true,
      data: {
        totalEntries: totalCacheEntries,
        byType: cacheStats,
        byAge: cacheByAge
      }
    });
  } catch (error) {
    logger.error('Error getting cache stats:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas del cache'
    });
  }
});

// DELETE /api/admin/api-monitor/cache/clear - Limpiar cache
router.delete('/api-monitor/cache/clear', protect, authorize('admin'), async (req, res) => {
  try {
    const { type, olderThan } = req.body;
    
    let whereClause = {};
    
    if (type) {
      whereClause.type = type;
    }
    
    if (olderThan) {
      const cutoffDate = new Date(Date.now() - olderThan * 60 * 1000); // olderThan in minutes
      whereClause.createdAt = {
        lt: cutoffDate
      };
    }

    const deleted = await prisma.apiCache.deleteMany({
      where: whereClause
    });

    logger.info(`Cache cleared: ${deleted.count} entries`, { type, olderThan });

    res.json({
      success: true,
      data: {
        deletedEntries: deleted.count,
        filter: { type, olderThan }
      }
    });
  } catch (error) {
    logger.error('Error clearing cache:', error);
    res.status(500).json({
      success: false,
      error: 'Error al limpiar el cache'
    });
  }
});

// Funciones auxiliares

async function getPeriodStatistics() {
  const now = new Date();
  const periods = [];

  // Estadísticas de los últimos 7 días por período del día
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const dayStats = await prisma.apiCallLog.groupBy({
      by: ['method'],
      where: {
        date: {
          gte: startOfDay,
          lt: endOfDay
        }
      },
      _sum: {
        callsUsed: true
      },
      _count: {
        id: true
      }
    });

    const totalCalls = dayStats.reduce((sum, stat) => sum + (stat._sum.callsUsed || 0), 0);
    
    periods.push({
      date: startOfDay.toISOString().split('T')[0],
      totalCalls,
      requests: dayStats.reduce((sum, stat) => sum + stat._count.id, 0),
      byMethod: dayStats
    });
  }

  return periods;
}

async function getTopEndpoints() {
  const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  const topEndpoints = await prisma.apiCallLog.groupBy({
    by: ['endpoint'],
    where: {
      date: {
        gte: last24Hours
      }
    },
    _sum: {
      callsUsed: true
    },
    _count: {
      id: true
    },
    _avg: {
      priority: true
    },
    orderBy: {
      _sum: {
        callsUsed: 'desc'
      }
    },
    take: 10
  });

  return topEndpoints.map(endpoint => ({
    endpoint: endpoint.endpoint,
    totalCalls: endpoint._sum.callsUsed || 0,
    requests: endpoint._count.id,
    avgPriority: endpoint._avg.priority || 0
  }));
}

async function calculateUsageProjection() {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  // Uso actual del día
  const todayUsage = await prisma.apiCallLog.aggregate({
    where: {
      date: {
        gte: startOfDay
      }
    },
    _sum: {
      callsUsed: true
    }
  });

  const currentUsage = todayUsage._sum.callsUsed || 0;
  const hoursElapsed = (now - startOfDay) / (1000 * 60 * 60);
  const hoursRemaining = 24 - hoursElapsed;
  
  // Proyección lineal simple
  const projectedTotal = Math.round((currentUsage / hoursElapsed) * 24);
  
  // Proyección considerando patrones históricos
  const last7DaysAvg = await getAverageUsagePattern();
  const intelligentProjection = Math.round(currentUsage + (last7DaysAvg.remainingHoursAvg * (hoursRemaining / 24)));

  return {
    current: currentUsage,
    projectedLinear: projectedTotal,
    projectedIntelligent: intelligentProjection,
    hoursRemaining,
    dailyLimit: 100,
    projectedOverage: Math.max(0, intelligentProjection - 100)
  };
}

async function getAverageUsagePattern() {
  // Implementación simplificada - calcular patrón promedio de los últimos 7 días
  const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  
  const weeklyUsage = await prisma.apiCallLog.aggregate({
    where: {
      date: {
        gte: last7Days
      }
    },
    _avg: {
      callsUsed: true
    }
  });

  return {
    remainingHoursAvg: (weeklyUsage._avg.callsUsed || 0) * 0.6 // Estimación simplificada
  };
}

async function getCallsPerMinute() {
  const last60Minutes = new Date(Date.now() - 60 * 60 * 1000);
  
  const callsPerMinute = await prisma.$queryRaw`
    SELECT 
      DATE_TRUNC('minute', date) as minute,
      SUM(calls_used) as calls,
      COUNT(*) as requests
    FROM api_call_logs 
    WHERE date >= ${last60Minutes}
    GROUP BY DATE_TRUNC('minute', date)
    ORDER BY minute DESC
    LIMIT 60
  `;

  return callsPerMinute;
}

async function generateAlerts(apiStatus) {
  const alerts = [];
  
  // Alerta de uso alto
  if (apiStatus.percentageUsed > 80) {
    alerts.push({
      type: 'warning',
      title: 'Uso Alto de API',
      message: `Has usado ${apiStatus.percentageUsed.toFixed(1)}% del límite diario`,
      severity: apiStatus.percentageUsed > 90 ? 'critical' : 'warning'
    });
  }

  // Alerta de período crítico
  if (apiStatus.currentPeriod === 'EVENING' && apiStatus.percentageUsed > 70) {
    alerts.push({
      type: 'info',
      title: 'Horario Prime',
      message: 'Estamos en horario de partidos. Priorizar llamadas de alta importancia.',
      severity: 'info'
    });
  }

  // Verificar uso por período
  for (const [period, usage] of Object.entries(apiStatus.periodUsage)) {
    if (usage.percentage > 100) {
      alerts.push({
        type: 'error',
        title: `Límite de Período Excedido: ${period}`,
        message: `El período ${period} ha excedido su límite asignado (${usage.percentage.toFixed(1)}%)`,
        severity: 'critical'
      });
    }
  }

  return alerts;
}

async function getCalibrationStats() {
  try {
    // Últimas calibraciones (últimos 7 días)
    const recentCalibrations = await prisma.apiCalibration.findMany({
      orderBy: {
        lastCheck: 'desc'
      },
      take: 7
    });

    // Estadísticas de precisión
    const avgAccuracy = recentCalibrations.length > 0
      ? recentCalibrations.reduce((sum, cal) => sum + cal.accuracy, 0) / recentCalibrations.length
      : 0;

    const lastCalibration = recentCalibrations[0];

    return {
      lastCalibration: lastCalibration ? {
        date: lastCalibration.date,
        realUsage: lastCalibration.realUsage,
        localUsage: lastCalibration.localUsage,
        difference: lastCalibration.difference,
        accuracy: lastCalibration.accuracy,
        lastCheck: lastCalibration.lastCheck
      } : null,
      avgAccuracy: avgAccuracy.toFixed(2),
      calibrationsCount: recentCalibrations.length,
      trend: recentCalibrations.length >= 2 
        ? (recentCalibrations[0].accuracy - recentCalibrations[1].accuracy > 0 ? 'improving' : 'declining')
        : 'stable'
    };
  } catch (error) {
    logger.error('Error getting calibration stats:', error);
    return null;
  }
}

function generateRecommendations(apiStatus, periodStats) {
  const recommendations = [];
  
  // Recomendaciones basadas en fuente de datos
  if (apiStatus.dataSource === 'LOCAL_LOGS' && apiStatus.confidence < 80) {
    recommendations.push({
      type: 'warning',
      text: `Usando estimación local (${apiStatus.confidence}% confianza). Verificar conectividad con API.`
    });
  } else if (apiStatus.dataSource === 'API_STATUS_ENDPOINT') {
    recommendations.push({
      type: 'success',
      text: '✅ Datos en tiempo real desde API oficial (100% precisión)'
    });
  }

  if (apiStatus.percentageUsed > 85) {
    recommendations.push({
      type: 'urgent',
      text: '🚨 Restringir llamadas a solo partidos en vivo y datos críticos'
    });
  } else if (apiStatus.percentageUsed > 70) {
    recommendations.push({
      type: 'warning', 
      text: '⚠️ Aumentar uso de cache y reducir sincronizaciones no esenciales'
    });
  }

  if (apiStatus.currentPeriod === 'EVENING') {
    recommendations.push({
      type: 'info',
      text: '🏆 Horario óptimo para sincronización de partidos en vivo'
    });
  } else if (apiStatus.currentPeriod === 'MORNING') {
    recommendations.push({
      type: 'info',
      text: '🌅 Horario ideal para llenado de datos iniciales'
    });
  }

  // Analizar tendencias de los últimos días
  const recentDays = periodStats.slice(-3);
  const avgUsage = recentDays.reduce((sum, day) => sum + day.totalCalls, 0) / recentDays.length;
  
  if (avgUsage > 90) {
    recommendations.push({
      type: 'suggestion',
      text: '💡 Considerar optimizar endpoints más utilizados o aumentar cache TTL'
    });
  }

  return recommendations;
}

module.exports = router;