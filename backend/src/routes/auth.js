const express = require('express');
const { body } = require('express-validator');
const { prisma } = require('../utils/database');
const { hashPassword, comparePassword, generateToken } = require('../utils/helpers');
const { asyncHandler } = require('../middleware/errorHandler');
const { logger } = require('../utils/logger');

const router = express.Router();

// Validaciones
const registerValidation = [
  body('email').isEmail().withMessage('Email debe ser válido'),
  body('password').isLength({ min: 6 }).withMessage('Password debe tener al menos 6 caracteres'),
  body('firstName').notEmpty().withMessage('Nombre es requerido').isLength({ max: 50 }).withMessage('Nombre muy largo'),
  body('lastName').notEmpty().withMessage('Apellido es requerido').isLength({ max: 50 }).withMessage('Apellido muy largo'),
  body('country').notEmpty().withMessage('País es requerido').isLength({ max: 50 }).withMessage('País muy largo')
];

const loginValidation = [
  body('email').isEmail().withMessage('Email debe ser válido'),
  body('password').notEmpty().withMessage('Password requerido')
];

// @desc    Registrar usuario
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { validationResult } = require('express-validator');
  
  // Verificar errores de validación
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: errors.array()[0].msg
    });
  }

  const { email, password, firstName, lastName, country } = req.body;

  // Verificar si el usuario ya existe
  const existingUser = await prisma.user.findUnique({
    where: { email: email.toLowerCase() }
  });

  if (existingUser) {
    return res.status(400).json({
      success: false,
      error: 'Ya existe un usuario con ese email'
    });
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Crear username único basado en el nombre y email
  const baseUsername = `${firstName.toLowerCase()}${lastName.toLowerCase()}`.replace(/\s+/g, '');
  let username = baseUsername;
  let counter = 1;
  
  // Verificar si el username ya existe y generar uno único
  while (await prisma.user.findUnique({ where: { username } })) {
    username = `${baseUsername}${counter}`;
    counter++;
  }

  // Crear usuario
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      username,
      password: hashedPassword,
      firstName,
      lastName,
      country
    },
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

  // Generar token
  const token = generateToken({ id: user.id });

  logger.info(`New user registered: ${user.username} (${user.email})`);

  res.status(201).json({
    success: true,
    data: {
      user,
      token
    }
  });
});

// @desc    Login usuario
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { validationResult } = require('express-validator');
  
  // Verificar errores de validación
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: errors.array()[0].msg
    });
  }

  const { email, password } = req.body;

  // Buscar usuario por email
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() }
  });

  if (!user) {
    return res.status(401).json({
      success: false,
      error: 'Credenciales inválidas'
    });
  }

  // Verificar password
  const isPasswordValid = await comparePassword(password, user.password);

  if (!isPasswordValid) {
    return res.status(401).json({
      success: false,
      error: 'Credenciales inválidas'
    });
  }

  // Generar token
  const token = generateToken({ id: user.id });

  // Excluir password de la respuesta
  const { password: _, ...userWithoutPassword } = user;

  logger.info(`User logged in: ${user.username}`);

  res.json({
    success: true,
    data: {
      user: userWithoutPassword,
      token
    }
  });
});

// @desc    Obtener usuario actual
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      email: true,
      username: true,
      firstName: true,
      lastName: true,
      avatar: true,
      isAdmin: true,
      createdAt: true,
      fantasyTeams: {
        select: {
          id: true,
          name: true,
          totalPoints: true,
          budget: true
        }
      },
      leagueMemberships: {
        select: {
          fantasyLeague: {
            select: {
              id: true,
              name: true,
              isPublic: true
            }
          }
        }
      }
    }
  });

  res.json({
    success: true,
    data: user
  });
});

router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.get('/profile', require('../middleware/auth').protect, getMe);

module.exports = router;