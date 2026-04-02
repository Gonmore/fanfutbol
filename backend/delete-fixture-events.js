require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

prisma.fixtureEvent.deleteMany({
  where: { fixtureId: 'cmgrhxtax00sgq7g43a9s99i8' }
})
.then(r => console.log('Deleted:', r.count))
.finally(() => prisma.$disconnect());
