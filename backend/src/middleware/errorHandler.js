const { logger } = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log del error
  logger.error(err.message, {
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Errores específicos de Prisma
  if (err.code === 'P2002') {
    const message = 'Recurso duplicado. Ya existe un registro con estos datos';
    error = { message, statusCode: 400 };
  }

  if (err.code === 'P2025') {
    const message = 'Recurso no encontrado';
    error = { message, statusCode: 404 };
  }

  // Error de validación de Joi
  if (err.name === 'ValidationError') {
    const message = err.details ? err.details.map(x => x.message).join(', ') : err.message;
    error = { message, statusCode: 400 };
  }

  // Error de JWT
  if (err.name === 'JsonWebTokenError') {
    const message = 'Token inválido';
    error = { message, statusCode: 401 };
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expirado';
    error = { message, statusCode: 401 };
  }

  // Error de cast (MongoDB ObjectId inválido, etc)
  if (err.name === 'CastError') {
    const message = 'Recurso no encontrado';
    error = { message, statusCode: 404 };
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Error interno del servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

const notFound = (req, res, next) => {
  const message = `Ruta no encontrada - ${req.originalUrl}`;
  logger.warn(message, { url: req.originalUrl, method: req.method, ip: req.ip });
  
  res.status(404).json({
    success: false,
    error: message
  });
};

// Middleware para capturar errores async
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  errorHandler,
  notFound,
  asyncHandler
};