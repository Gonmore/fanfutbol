require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

prisma.fixtureEvent.findMany({
  where: { fixtureId: 'cmgrhxtax00sgq7g43a9s99i8' }
})
.then(events => {
  console.log('\nTotal events saved:', events.length);
  events.forEach(e => console.log(`- [${e.elapsed}'] ${e.type} by ${e.playerName}`));
})
.finally(() => prisma.$disconnect());
