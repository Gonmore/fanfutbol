const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    // Marcar todos los IN_PROGRESS como INTERRUPTED
    const result = await prisma.syncLog.updateMany({
      where: {
        status: 'IN_PROGRESS'
      },
      data: {
        status: 'INTERRUPTED',
        completedAt: new Date()
      }
    });
    
    console.log(`✅ Actualizados ${result.count} registros de IN_PROGRESS a INTERRUPTED`);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
