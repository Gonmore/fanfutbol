/**
 * Notifications Routes
 * 
 * Endpoints para gestión de notificaciones de usuarios
 */

const express = require('express');
const router = express.Router();
const { logger } = require('../utils/logger');
const { prisma } = require('../utils/database');
// const notificationService = require('../services/notificationService'); // TODO: Implementar notificationService

/**
 * @swagger
 * /api/notifications/{userId}:
 *   get:
 *     summary: Obtener notificaciones de un usuario
 *     description: Retorna lista de notificaciones con opciones de filtrado por estado y tipo
 *     tags: [Notifications]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del usuario
 *       - in: query
 *         name: unreadOnly
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Solo notificaciones no leídas
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *           maximum: 100
 *         description: Número máximo de notificaciones
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [TRANSFER_DEADLINE, MATCH_STARTED, MATCH_FINISHED, IDEAL_ELEVEN, PRICE_CHANGE, RANKING_UPDATE, ROUND_COMPLETED]
 *         description: Filtrar por tipo de notificación
 *     responses:
 *       200:
 *         description: Notificaciones obtenidas correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 notifications:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Notification'
 *                 count:
 *                   type: integer
 *       500:
 *         description: Error del servidor
 */
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const {
      unreadOnly = 'false',
      limit = 20,
      type
    } = req.query;

    const queryLimit = Math.min(parseInt(limit) || 20, 100);

    // Construir filtros
    const where = { userId };
    
    if (unreadOnly === 'true') {
      where.read = false;
    }

    if (type) {
      where.type = type;
    }

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: {
        createdAt: 'desc'
      },
      take: queryLimit
    });

    logger.info(`✅ Notifications fetched for user ${userId}: ${notifications.length}`);

    res.json({
      notifications,
      count: notifications.length
    });

  } catch (error) {
    logger.error('❌ Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

/**
 * @swagger
 * /api/notifications/{userId}/summary:
 *   get:
 *     summary: Obtener resumen de notificaciones
 *     description: Retorna estadísticas y contadores de notificaciones del usuario
 *     tags: [Notifications]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del usuario
 *     responses:
 *       200:
 *         description: Resumen obtenido correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalCount:
 *                   type: integer
 *                 unreadCount:
 *                   type: integer
 *                 byType:
 *                   type: object
 *                   description: Contador de notificaciones por tipo
 *       500:
 *         description: Error del servidor
 */
router.get('/:userId/summary', async (req, res) => {
  try {
    const { userId } = req.params;

    // Implementación básica sin servicio externo
    const total = await prisma.notification.count({
      where: { userId }
    });

    const unreadCount = await prisma.notification.count({
      where: { userId, read: false }
    });

    const notifications = await prisma.notification.groupBy({
      by: ['type'],
      where: { userId },
      _count: { id: true }
    });

    const byType = {};
    notifications.forEach(n => {
      byType[n.type] = n._count.id;
    });

    const summary = {
      total,
      unreadCount,
      byType
    };

    logger.info(`✅ Notification summary for user ${userId}`);

    res.json(summary);

  } catch (error) {
    logger.error('❌ Error fetching notification summary:', error);
    res.status(500).json({ error: 'Failed to fetch notification summary' });
  }
});

/**
 * @swagger
 * /api/notifications/{notificationId}/read:
 *   patch:
 *     summary: Marcar notificación como leída
 *     description: Actualiza el estado de una notificación específica a leída
 *     tags: [Notifications]
 *     parameters:
 *       - in: path
 *         name: notificationId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la notificación
 *     responses:
 *       200:
 *         description: Notificación marcada como leída
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 notification:
 *                   $ref: '#/components/schemas/Notification'
 *       500:
 *         description: Error del servidor
 */
router.patch('/:notificationId/read', async (req, res) => {
  try {
    const { notificationId } = req.params;

    // Implementación directa
    const notification = await prisma.notification.update({
      where: { id: notificationId },
      data: { read: true }
    });

    logger.info(`✅ Notification marked as read: ${notificationId}`);

    res.json({
      success: true,
      notification
    });

  } catch (error) {
    logger.error('❌ Error marking notification as read:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

/**
 * @swagger
 * /api/notifications/{userId}/mark-all-read:
 *   post:
 *     summary: Marcar todas las notificaciones como leídas
 *     description: Actualiza el estado de todas las notificaciones del usuario a leídas
 *     tags: [Notifications]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del usuario
 *     responses:
 *       200:
 *         description: Todas las notificaciones marcadas como leídas
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 count:
 *                   type: integer
 *                   description: Número de notificaciones actualizadas
 *       500:
 *         description: Error del servidor
 */
router.post('/:userId/mark-all-read', async (req, res) => {
  try {
    const { userId } = req.params;

    // Implementación directa
    const result = await prisma.notification.updateMany({
      where: {
        userId,
        read: false
      },
      data: { read: true }
    });

    logger.info(`✅ All notifications marked as read for user ${userId}`);

    res.json({
      success: true,
      count: result.count
    });

  } catch (error) {
    logger.error('❌ Error marking all notifications as read:', error);
    res.status(500).json({ error: 'Failed to mark all notifications as read' });
  }
});

/**
 * @swagger
 * /api/notifications/{notificationId}:
 *   delete:
 *     summary: Eliminar notificación
 *     description: Elimina una notificación específica de forma permanente
 *     tags: [Notifications]
 *     parameters:
 *       - in: path
 *         name: notificationId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la notificación
 *     responses:
 *       200:
 *         description: Notificación eliminada correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       500:
 *         description: Error del servidor
 */
router.delete('/:notificationId', async (req, res) => {
  try {
    const { notificationId } = req.params;

    // Implementación directa
    await prisma.notification.delete({
      where: { id: notificationId }
    });

    logger.info(`✅ Notification deleted: ${notificationId}`);

    res.json({
      success: true,
      message: 'Notification deleted'
    });

  } catch (error) {
    logger.error('❌ Error deleting notification:', error);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
});

/**
 * @swagger
 * /api/notifications/{userId}/clear-all:
 *   delete:
 *     summary: Eliminar todas las notificaciones leídas
 *     description: Elimina todas las notificaciones marcadas como leídas del usuario
 *     tags: [Notifications]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del usuario
 *     responses:
 *       200:
 *         description: Notificaciones eliminadas correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 count:
 *                   type: integer
 *                   description: Número de notificaciones eliminadas
 *       500:
 *         description: Error del servidor
 */
router.delete('/:userId/clear-all', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await prisma.notification.deleteMany({
      where: {
        userId,
        read: true
      }
    });

    logger.info(`✅ Cleared notifications for user ${userId}: ${result.count}`);

    res.json({
      success: true,
      count: result.count
    });

  } catch (error) {
    logger.error('❌ Error clearing notifications:', error);
    res.status(500).json({ error: 'Failed to clear notifications' });
  }
});

module.exports = router;
