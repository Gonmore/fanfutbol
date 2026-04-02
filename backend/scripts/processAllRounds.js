const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function processAllRounds() {
  try {
    const season = parseInt(process.env.SEASON || '2025');
    console.log(`\n🔄 Procesando todas las rondas de la temporada ${season}...\n`);

    // Obtener todas las rondas de la temporada
    const rounds = await prisma.round.findMany({
      where: { season },
      orderBy: { number: 'asc' }
    });

    if (rounds.length === 0) {
      console.log('❌ No se encontraron rondas para procesar');
      return;
    }

    console.log(`📋 Se encontraron ${rounds.length} rondas\n`);

    // Obtener todos los equipos
    const teams = await prisma.fantasyTeam.findMany({
      include: {
        selections: {
          include: {
            player: true
          }
        }
      }
    });

    console.log(`👥 Se encontraron ${teams.length} equipos\n`);

    let totalProcessed = 0;
    let totalErrors = 0;

    // Procesar cada ronda
    for (const round of rounds) {
      console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`📅 Procesando: ${round.name} (Ronda #${round.number})`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

      let roundProcessed = 0;
      let roundErrors = 0;

      for (const team of teams) {
        try {
          // Preparar lineup y bench
          const lineup = team.selections
            .filter(s => s.isStarting)
            .map(s => ({
              playerId: s.playerId,
              position: s.position || 0,
              isCaptain: s.isCaptain,
              isViceCaptain: s.isViceCaptain
            }));

          const bench = team.selections
            .filter(s => !s.isStarting)
            .map(s => ({
              playerId: s.playerId,
              position: s.position || 0
            }));

          // NOTA: Por ahora guardamos con 0 puntos semanales
          // En producción, esto debería calcular los puntos reales de esa ronda
          const weekPoints = 0;

          // Crear o actualizar el registro
          await prisma.userTeamRoundHistory.upsert({
            where: {
              fantasyTeamId_round_season: {
                fantasyTeamId: team.id,
                round: round.name,
                season
              }
            },
            create: {
              userId: team.userId,
              fantasyTeamId: team.id,
              round: round.name,
              season,
              weekPoints,
              totalPoints: team.totalPoints,
              teamValue: team.totalValue,
              formation: team.formation,
              lineup,
              bench,
              transfersMade: 0,
              wildcardUsed: false
            },
            update: {
              weekPoints,
              totalPoints: team.totalPoints,
              teamValue: team.totalValue,
              formation: team.formation,
              lineup,
              bench
            }
          });

          roundProcessed++;
        } catch (error) {
          console.error(`   ❌ Error en equipo ${team.name}:`, error.message);
          roundErrors++;
        }
      }

      console.log(`   ✅ Procesados: ${roundProcessed}/${teams.length}`);
      if (roundErrors > 0) {
        console.log(`   ⚠️  Errores: ${roundErrors}`);
      }

      totalProcessed += roundProcessed;
      totalErrors += roundErrors;
    }

    // Resumen final
    console.log(`\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`📊 RESUMEN FINAL`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`✅ Total de registros procesados: ${totalProcessed}`);
    console.log(`❌ Total de errores: ${totalErrors}`);
    console.log(`📅 Rondas procesadas: ${rounds.length}`);
    console.log(`👥 Equipos procesados: ${teams.length}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    // Verificar datos creados
    const totalRecords = await prisma.userTeamRoundHistory.count({
      where: { season }
    });
    console.log(`📦 Total de registros en UserTeamRoundHistory: ${totalRecords}\n`);

  } catch (error) {
    console.error('\n❌ Error fatal:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Ejecutar
processAllRounds()
  .then(() => {
    console.log('✨ Proceso completado\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Error fatal:', error);
    process.exit(1);
  });
