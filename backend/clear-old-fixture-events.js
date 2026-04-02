require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function clearOldFixtureEvents() {
  try {
    console.log('\n⚠️  Esta operación eliminará todos los FixtureEvents existentes (1786 registros)');
    console.log('Estos datos serán re-sincronizados automáticamente por el sistema.\n');

    const result = await prisma.fixtureEvent.deleteMany({});
    
    console.log(`✅ Eliminados ${result.count} registros de FixtureEvent`);
    console.log('El sistema volverá a sincronizar estos datos de la API cuando sea necesario.\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

clearOldFixtureEvents();
