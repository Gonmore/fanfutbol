const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Script para completar equipos con menos de 15 jugadores
 * Agrega jugadores aleatorios respetando:
 * - Presupuesto disponible
 * - Límites por posición (2 GK, 5 DEF, 5 MID, 3 FWD)
 * - Jugadores no duplicados
 */

async function completeTeams() {
  try {
    console.log('🔍 Buscando equipos con menos de 15 jugadores...\n');

    // Obtener todos los equipos con sus jugadores
    const teams = await prisma.fantasyTeam.findMany({
      include: {
        selections: {
          include: {
            player: true
          }
        }
      }
    });

    const incompleteTeams = teams.filter(team => team.selections.length < 15);
    
    if (incompleteTeams.length === 0) {
      console.log('✅ Todos los equipos tienen 15 jugadores');
      return;
    }

    console.log(`📊 Encontrados ${incompleteTeams.length} equipos incompletos:\n`);

    for (const team of incompleteTeams) {
      console.log(`\n🏆 Equipo: ${team.name} (${team.selections.length}/15 jugadores)`);
      
      // Calcular distribución actual
      const distribution = {
        GOALKEEPER: team.selections.filter(s => s.player.position === 'GOALKEEPER').length,
        DEFENDER: team.selections.filter(s => s.player.position === 'DEFENDER').length,
        MIDFIELDER: team.selections.filter(s => s.player.position === 'MIDFIELDER').length,
        FORWARD: team.selections.filter(s => s.player.position === 'FORWARD').length
      };

      console.log(`   Distribución actual: GK:${distribution.GOALKEEPER} DEF:${distribution.DEFENDER} MID:${distribution.MIDFIELDER} FWD:${distribution.FORWARD}`);

      // Calcular cuántos jugadores necesita por posición
      const needed = {
        GOALKEEPER: Math.max(0, 2 - distribution.GOALKEEPER),
        DEFENDER: Math.max(0, 5 - distribution.DEFENDER),
        MIDFIELDER: Math.max(0, 5 - distribution.MIDFIELDER),
        FORWARD: Math.max(0, 3 - distribution.FORWARD)
      };

      const totalNeeded = 15 - team.selections.length;
      console.log(`   Necesita: ${totalNeeded} jugadores más`);

      // IDs de jugadores ya seleccionados
      const selectedPlayerIds = team.selections.map(s => s.playerId);

      // Calcular presupuesto disponible
      const teamValue = team.selections.reduce((sum, s) => sum + s.player.price, 0);
      let availableBudget = 100.0 - teamValue;
      console.log(`   Presupuesto disponible: ${availableBudget.toFixed(1)}M`);

      let playersAdded = 0;

      // Agregar jugadores por posición según necesidad
      for (const [position, count] of Object.entries(needed)) {
        if (count > 0) {
          console.log(`\n   🔹 Buscando ${count} ${position}(s)...`);
          
          // Buscar jugadores disponibles de esta posición
          const availablePlayers = await prisma.player.findMany({
            where: {
              position: position,
              id: { notIn: selectedPlayerIds },
              price: { lte: availableBudget / (totalNeeded - playersAdded) } // Precio promedio disponible
            },
            orderBy: {
              price: 'asc' // Empezar por los más baratos para asegurar que alcance
            },
            take: count
          });

          // Agregar cada jugador encontrado
          for (const player of availablePlayers) {
            if (playersAdded >= totalNeeded) break;
            if (availableBudget < player.price) continue;

            try {
              await prisma.fantasySelection.create({
                data: {
                  fantasyTeamId: team.id,
                  playerId: player.id,
                  purchasePrice: player.price,
                  isCaptain: false,
                  isViceCaptain: false,
                  isStarting: false
                }
              });

              selectedPlayerIds.push(player.id);
              availableBudget -= player.price;
              playersAdded++;

              console.log(`      ✓ Agregado: ${player.name} (${player.position}) - ${player.price}M`);
            } catch (error) {
              console.log(`      ✗ Error agregando ${player.name}: ${error.message}`);
            }
          }
        }
      }

      // Si aún faltan jugadores, agregar cualquier jugador disponible que quepa en el presupuesto
      if (playersAdded < totalNeeded) {
        console.log(`\n   🔹 Completando con jugadores adicionales...`);
        
        const remainingPlayers = await prisma.player.findMany({
          where: {
            id: { notIn: selectedPlayerIds },
            price: { lte: availableBudget }
          },
          orderBy: {
            price: 'asc'
          },
          take: totalNeeded - playersAdded
        });

        for (const player of remainingPlayers) {
          if (playersAdded >= totalNeeded) break;
          if (availableBudget < player.price) continue;

          // Verificar límites por posición
          const currentCount = distribution[player.position] + 
            (await prisma.fantasySelection.count({
              where: {
                fantasyTeamId: team.id,
                player: { position: player.position }
              }
            }));

          const limits = { GOALKEEPER: 2, DEFENDER: 5, MIDFIELDER: 5, FORWARD: 3 };
          if (currentCount >= limits[player.position]) continue;

          try {
            await prisma.fantasySelection.create({
              data: {
                fantasyTeamId: team.id,
                playerId: player.id,
                purchasePrice: player.price,
                isCaptain: false,
                isViceCaptain: false,
                isStarting: false
              }
            });

            selectedPlayerIds.push(player.id);
            availableBudget -= player.price;
            playersAdded++;

            console.log(`      ✓ Agregado: ${player.name} (${player.position}) - ${player.price}M`);
          } catch (error) {
            console.log(`      ✗ Error agregando ${player.name}: ${error.message}`);
          }
        }
      }

      // Actualizar presupuesto del equipo
      await prisma.fantasyTeam.update({
        where: { id: team.id },
        data: { budget: availableBudget }
      });

      const finalCount = team.selections.length + playersAdded;
      console.log(`\n   ✅ Equipo completado: ${finalCount}/15 jugadores`);
      console.log(`   💰 Presupuesto final: ${availableBudget.toFixed(1)}M`);
    }

    console.log('\n\n✅ Proceso completado');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Ejecutar script
completeTeams();
