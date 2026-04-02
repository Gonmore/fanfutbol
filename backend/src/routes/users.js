const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { protect: auth } = require('../middleware/auth');

const prisma = new PrismaClient();
const router = express.Router();

// GET /api/users/me - Obtener información del usuario autenticado
router.get('/me', auth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    res.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Error fetching current user:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener información del usuario',
      error: error.message
    });
  }
});

// Placeholder routes - implementar según necesidad
router.get('/', (req, res) => {
  res.json({ success: true, data: [], message: 'Users endpoint' });
});

module.exports = router;