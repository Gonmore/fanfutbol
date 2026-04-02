const express = require('express');
const ApiStatusService = require('../services/apiStatusService');
const { protect: auth } = require('../middleware/auth');

const router = express.Router();
const apiStatusService = new ApiStatusService();

// GET /api/admin/api-status - Obtener estado de la API (solo admin)
router.get('/api-status', auth, async (req, res) => {
  try {
    // Verificar que el usuario sea admin
    if (!req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Admin privileges required.'
      });
    }

    const status = await apiStatusService.getApiStatus();
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/admin/api-stats - Obtener estadísticas actuales (solo admin)
router.get('/api-stats', auth, async (req, res) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Admin privileges required.'
      });
    }

    const stats = apiStatusService.getCurrentStats();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;