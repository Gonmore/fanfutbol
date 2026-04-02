const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { logger } = require('../utils/logger');

const prisma = new PrismaClient();

// Obtener todos los patrocinadores (público)
router.get('/', async (req, res) => {
  try {
    const sponsors = await prisma.sponsor.findMany({
      where: { isActive: true },
      orderBy: { position: 'asc' }
    });
    
    res.json({
      success: true,
      data: sponsors
    });
  } catch (error) {
    logger.error('Error al obtener patrocinadores:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener patrocinadores'
    });
  }
});

// Crear patrocinador (solo admin)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, logo, url, position } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'El nombre es requerido'
      });
    }

    const sponsor = await prisma.sponsor.create({
      data: {
        name,
        logo,
        url,
        position: position || 1,
        createdBy: req.user.id
      }
    });

    res.status(201).json({
      success: true,
      data: sponsor,
      message: 'Patrocinador creado exitosamente'
    });
  } catch (error) {
    logger.error('Error al crear patrocinador:', error);
    res.status(500).json({
      success: false,
      error: 'Error al crear patrocinador'
    });
  }
});

// Actualizar patrocinador (solo admin)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, logo, url, position, isActive } = req.body;

    const sponsor = await prisma.sponsor.update({
      where: { id },
      data: {
        name,
        logo,
        url,
        position,
        isActive,
        updatedAt: new Date()
      }
    });

    res.json({
      success: true,
      data: sponsor,
      message: 'Patrocinador actualizado exitosamente'
    });
  } catch (error) {
    logger.error('Error al actualizar patrocinador:', error);
    res.status(500).json({
      success: false,
      error: 'Error al actualizar patrocinador'
    });
  }
});

// Eliminar patrocinador (solo admin)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.sponsor.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Patrocinador eliminado exitosamente'
    });
  } catch (error) {
    logger.error('Error al eliminar patrocinador:', error);
    res.status(500).json({
      success: false,
      error: 'Error al eliminar patrocinador'
    });
  }
});

// Reordenar patrocinadores (solo admin)
router.post('/reorder', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { sponsorPositions } = req.body;

    if (!Array.isArray(sponsorPositions)) {
      return res.status(400).json({
        success: false,
        error: 'sponsorPositions debe ser un array'
      });
    }

    const updates = sponsorPositions.map(({ id, position }) =>
      prisma.sponsor.update({
        where: { id },
        data: { position }
      })
    );
    
    await prisma.$transaction(updates);

    res.json({
      success: true,
      message: 'Patrocinadores reordenados exitosamente'
    });
  } catch (error) {
    logger.error('Error al reordenar patrocinadores:', error);
    res.status(500).json({
      success: false,
      error: 'Error al reordenar patrocinadores'
    });
  }
});

// Activar/desactivar patrocinador (solo admin)
router.patch('/:id/toggle', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const sponsor = await prisma.sponsor.update({
      where: { id },
      data: { isActive }
    });

    res.json({
      success: true,
      data: sponsor,
      message: `Patrocinador ${isActive ? 'activado' : 'desactivado'} exitosamente`
    });
  } catch (error) {
    logger.error('Error al cambiar estado del patrocinador:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cambiar estado del patrocinador'
    });
  }
});

module.exports = router;