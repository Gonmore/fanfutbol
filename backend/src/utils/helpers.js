const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

/**
 * Genera un token JWT
 * @param {Object} payload - Datos a incluir en el token
 * @returns {string} Token JWT
 */
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

/**
 * Verifica un token JWT
 * @param {string} token - Token a verificar
 * @returns {Object} Payload decodificado
 */
const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * Hash de password
 * @param {string} password - Password en texto plano
 * @returns {string} Password hasheado
 */
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

/**
 * Compara password
 * @param {string} password - Password en texto plano
 * @param {string} hashedPassword - Password hasheado
 * @returns {boolean} True si coinciden
 */
const comparePassword = async (password, hashedPassword) => {
  return bcrypt.compare(password, hashedPassword);
};

/**
 * Genera un código aleatorio
 * @param {number} length - Longitud del código
 * @returns {string} Código aleatorio
 */
const generateRandomCode = (length = 6) => {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/**
 * Formatea fecha para API Football
 * @param {Date} date - Fecha a formatear
 * @returns {string} Fecha en formato YYYY-MM-DD
 */
const formatDateForAPI = (date) => {
  return date.toISOString().split('T')[0];
};

/**
 * Calcula días entre dos fechas
 * @param {Date} date1 - Primera fecha
 * @param {Date} date2 - Segunda fecha
 * @returns {number} Días de diferencia
 */
const daysBetween = (date1, date2) => {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round(Math.abs((date1 - date2) / oneDay));
};

/**
 * Valida email
 * @param {string} email - Email a validar
 * @returns {boolean} True si es válido
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Slugifica un string
 * @param {string} text - Texto a slugificar
 * @returns {string} Slug generado
 */
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remover acentos
    .replace(/[^a-z0-9 -]/g, '') // Remover caracteres especiales
    .replace(/\s+/g, '-') // Reemplazar espacios con guiones
    .replace(/-+/g, '-') // Remover guiones múltiples
    .trim('-'); // Remover guiones al inicio/final
};

/**
 * Pagina resultados
 * @param {number} page - Página actual (1-indexed)
 * @param {number} limit - Elementos por página
 * @returns {Object} Objeto con skip y take para Prisma
 */
const paginate = (page = 1, limit = 10) => {
  const skip = (page - 1) * limit;
  const take = Math.min(limit, 100); // Máximo 100 elementos por página
  
  return { skip, take };
};

/**
 * Crea respuesta paginada
 * @param {Array} data - Datos
 * @param {number} total - Total de elementos
 * @param {number} page - Página actual
 * @param {number} limit - Elementos por página
 * @returns {Object} Respuesta paginada
 */
const createPaginatedResponse = (data, total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  
  return {
    data,
    pagination: {
      current: page,
      pages: totalPages,
      total,
      limit,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  };
};

module.exports = {
  generateToken,
  verifyToken,
  hashPassword,
  comparePassword,
  generateRandomCode,
  formatDateForAPI,
  daysBetween,
  isValidEmail,
  slugify,
  paginate,
  createPaginatedResponse
};