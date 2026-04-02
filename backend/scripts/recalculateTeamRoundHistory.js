const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function recalculateTeamRoundHistory() {
  console.log('\n🔄 Iniciando recálculo de historial de equipos por ronda...\n');

  try {
    const season = parseInt(process.env.SEASON) || 2025;

    // 1. Obtener todas las rondas de la temporada
    const rounds = await prisma.round.findMany({
      where: { season },
      orderBy: { number: 'asc' }
    });

    console.log(`📅 Encontradas ${rounds.length} rondas en la temporada ${season}`);

    // 2. Obtener todos los equipos con sus selecciones
    const teams = await prisma.fantasyTeam.findMany({
      include: {
        selections: {
          include: {
            player: true
          }
        }
      }
    });

    console.log(`👥 Encontrados ${teams.length} equipos\n`);

    let totalProcessed = 0;
    let totalErrors = 0;

    // 3. Procesar cada ronda
    for (const round of rounds) {
      console.log(`📅 Procesando: ${round.name} (Ronda #${round.number})`);
      let roundProcessed = 0;
      let roundErrors = 0;

      // 4. Procesar cada equipo en esta ronda
      for (const team of teams) {
        try {
          // Obtener las selecciones del equipo (lineup y bench)
          const lineup = team.selections
            .filter(s => s.isStarting)
            .map(s => ({
              playerId: s.playerId,
              isCaptain: s.isCaptain,
              isViceCaptain: s.isViceCaptain,
              position: s.position
            }));

          const bench = team.selections
            .filter(s => !s.isStarting)
            .map(s => ({
              playerId: s.playerId,
              position: s.position
            }));

          // 5. Calcular los puntos de la ronda para este equipo
          let weekPoints = 0;
          
          for (const selection of team.selections) {
            if (!selection.isStarting) continue; // Solo contar los jugadores titulares

            // Buscar el historial del jugador en esta ronda
            const playerRoundHistory = await prisma.playerRoundHistory.findFirst({
              where: {
                playerId: selection.playerId,
                round: round.name, // Usar el nombre de la ronda
                season: season
              }
            });

            if (playerRoundHistory) {
              const playerPoints = playerRoundHistory.points || 0;
              // Aplicar multiplicador de capitán (x2)
              const multiplier = selection.isCaptain ? 2 : 1;
              weekPoints += playerPoints * multiplier;
            }
          }

          // 6. Calcular total acumulado (puntos de rondas anteriores + esta ronda)
          // Obtener el historial previo para saber el total anterior
          const previousRounds = rounds.filter(r => r.number < round.number);
          let previousTotal = 0;

          for (const prevRound of previousRounds) {
            const prevHistory = await prisma.userTeamRoundHistory.findUnique({
              where: {
                fantasyTeamId_round_season: {
                  fantasyTeamId: team.id,
                  round: prevRound.name,
                  season: season
                }
              }
            });

            if (prevHistory) {
              previousTotal += prevHistory.weekPoints || 0;
            }
          }

          const totalPoints = previousTotal + weekPoints;

          // 7. Crear o actualizar el registro de UserTeamRoundHistory
          await prisma.userTeamRoundHistory.upsert({
            where: {
              fantasyTeamId_round_season: {
                fantasyTeamId: team.id,
                round: round.name,
                season: season
              }
            },
            update: {
              weekPoints: weekPoints,
              totalPoints: totalPoints,
              lineup: lineup,
              bench: bench
            },
            create: {
              fantasyTeamId: team.id,
              userId: team.userId,
              round: round.name,
              season: season,
              weekPoints: weekPoints,
              totalPoints: totalPoints,
              lineup: lineup,
              bench: bench,
              formation: team.formation
            }
          });

          roundProcessed++;
          totalProcessed++;

        } catch (error) {
          console.error(`   ❌ Error procesando equipo ${team.id}:`, error.message);
          roundErrors++;
          totalErrors++;
        }
      }

      console.log(`   ✅ Procesados: ${roundProcessed}/${teams.length} equipos (${roundErrors} errores)\n`);
    }

    // 8. Resumen final
    console.log('\n' + '='.repeat(60));
    console.log('📊 RESUMEN DEL RECÁLCULO');
    console.log('='.repeat(60));
    console.log(`✅ Total de registros procesados: ${totalProcessed}`);
    console.log(`❌ Total de errores: ${totalErrors}`);
    console.log(`📅 Rondas procesadas: ${rounds.length}`);
    console.log(`👥 Equipos procesados: ${teams.length}`);
    console.log('='.repeat(60) + '\n');

    console.log('✅ Recálculo completado exitosamente!');

  } catch (error) {
    console.error('\n❌ Error en el recálculo:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Ejecutar el script
recalculateTeamRoundHistory()
  .then(() => {
    console.log('\n✅ Script finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });
