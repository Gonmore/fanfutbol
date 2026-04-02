const jwt = require('jsonwebtoken');
const { prisma } = require('../utils/database');
const { asyncHandler } = require('./errorHandler');

// Proteger rutas - requiere autenticación
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'No autorizado para acceder a esta ruta'
    });
  }

  try {
    // Verificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Obtener usuario actual
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        country: true,
        avatar: true,
        isAdmin: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Usuario no encontrado'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: 'Token inválido'
    });
  }
});

// Autorizar roles específicos
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'No autorizado para acceder a esta ruta'
      });
    }

    if (roles.includes('admin') && req.user.isAdmin) {
      return next();
    }

    if (roles.includes('user')) {
      return next();
    }

    return res.status(403).json({
      success: false,
      error: 'Sin permisos para acceder a esta ruta'
    });
  };
};

// Middleware para verificar propiedad de recursos
const checkResourceOwnership = (resourceType) => {
  return asyncHandler(async (req, res, next) => {
    const resourceId = req.params.id;
    let resource;

    switch (resourceType) {
      case 'fantasyTeam':
        resource = await prisma.fantasyTeam.findUnique({
          where: { id: resourceId },
          select: { userId: true }
        });
        break;
      case 'league':
        // Para ligas, verificar si es creador o miembro
        const league = await prisma.league.findUnique({
          where: { id: resourceId },
          include: {
            members: {
              where: { userId: req.user.id }
            }
          }
        });
        
        if (league && (league.createdBy === req.user.id || league.members.length > 0)) {
          return next();
        }
        break;
      default:
        return res.status(400).json({
          success: false,
          error: 'Tipo de recurso no válido'
        });
    }

    if (!resource) {
      return res.status(404).json({
        success: false,
        error: 'Recurso no encontrado'
      });
    }

    if (resource.userId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'No tienes permisos para acceder a este recurso'
      });
    }

    next();
  });
};

// Middleware opcional de autenticación (no requiere token)
const optionalAuth = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        country: true,
        avatar: true,
        isAdmin: true,
        createdAt: true
      }
    });

    if (user) {
      req.user = user;
    }
  } catch (error) {
    // Si el token es inválido, simplemente continúa sin usuario
  }

  next();
});

// Alias para compatibilidad con rutas existentes
const authenticateToken = protect;

// Middleware específico para requerir permisos de admin
const requireAdmin = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'No autorizado - Se requiere autenticación'
    });
  }

  if (!req.user.isAdmin) {
    return res.status(403).json({
      success: false,
      error: 'Acceso denegado - Se requieren permisos de administrador'
    });
  }

  next();
});

module.exports = {
  protect,
  authorize,
  checkResourceOwnership,
  optionalAuth,
  authenticateToken,
  requireAdmin
};