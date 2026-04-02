const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createSampleSponsors() {
  try {
    console.log('Creating sample sponsors...');

    // Crear algunos patrocinadores de ejemplo
    const sponsors = [
      {
        name: 'Coca-Cola',
        logo: 'https://logos-world.net/wp-content/uploads/2020/09/Coca-Cola-Logo.png',
        url: 'https://www.coca-cola.com',
        position: 1,
        isActive: true,
        createdBy: 'system' // En producción sería el ID de un admin real
      },
      {
        name: 'Nike',
        logo: 'https://logos-world.net/wp-content/uploads/2020/04/Nike-Logo.png',
        url: 'https://www.nike.com',
        position: 2,
        isActive: true,
        createdBy: 'system'
      },
      {
        name: 'Samsung',
        logo: 'https://logos-world.net/wp-content/uploads/2020/04/Samsung-Logo.png',
        url: 'https://www.samsung.com',
        position: 3,
        isActive: true,
        createdBy: 'system'
      },
      {
        name: 'McDonald\'s',
        logo: 'https://logos-world.net/wp-content/uploads/2020/04/McDonalds-Logo.png',
        url: 'https://www.mcdonalds.com',
        position: 4,
        isActive: true,
        createdBy: 'system'
      }
    ];

    // Verificar si ya existen patrocinadores
    const existingSponsors = await prisma.sponsor.findMany();
    
    if (existingSponsors.length > 0) {
      console.log('Sponsors already exist, skipping creation');
      return;
    }

    // Crear patrocinadores
    for (const sponsor of sponsors) {
      await prisma.sponsor.create({
        data: sponsor
      });
      console.log(`Created sponsor: ${sponsor.name}`);
    }

    console.log('Sample sponsors created successfully!');
  } catch (error) {
    console.error('Error creating sample sponsors:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  createSampleSponsors();
}

module.exports = { createSampleSponsors };