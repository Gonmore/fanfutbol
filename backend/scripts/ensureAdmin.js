require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../src/utils/helpers');

const prisma = new PrismaClient();

function slugifyUsername(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 24);
}

async function buildUniqueUsername(baseUsername, email) {
  const emailPrefix = String(email).split('@')[0];
  const base = slugifyUsername(baseUsername) || slugifyUsername(emailPrefix) || 'admin';

  let candidate = base;
  let sequence = 1;

  while (true) {
    const existing = await prisma.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    });

    if (!existing) {
      return candidate;
    }

    sequence += 1;
    candidate = `${base}${sequence}`.slice(0, 30);
  }
}

async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@fanfutbol.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const firstName = process.env.ADMIN_FIRST_NAME || 'Admin';
  const lastName = process.env.ADMIN_LAST_NAME || 'FanFutBol';
  const country = process.env.ADMIN_COUNTRY || 'Bolivia';
  const requestedUsername = process.env.ADMIN_USERNAME || 'admin';

  const existingByEmail = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, username: true, isAdmin: true },
  });

  if (existingByEmail) {
    await prisma.user.update({
      where: { id: existingByEmail.id },
      data: {
        isAdmin: true,
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        country: country || undefined,
      },
    });

    return {
      action: existingByEmail.isAdmin ? 'unchanged' : 'promoted',
      email: existingByEmail.email,
      username: existingByEmail.username,
    };
  }

  const username = await buildUniqueUsername(requestedUsername, email);
  const hashedPassword = await hashPassword(password);

  const created = await prisma.user.create({
    data: {
      email,
      username,
      password: hashedPassword,
      firstName,
      lastName,
      country,
      isAdmin: true,
    },
    select: {
      email: true,
      username: true,
      isAdmin: true,
    },
  });

  return {
    action: 'created',
    email: created.email,
    username: created.username,
  };
}

if (require.main === module) {
  ensureAdmin()
    .then(async (result) => {
      console.log(JSON.stringify(result, null, 2));
      await prisma.$disconnect();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('Ensure admin failed:', error.message || error);
      await prisma.$disconnect();
      process.exit(1);
    });
}

module.exports = {
  ensureAdmin,
};