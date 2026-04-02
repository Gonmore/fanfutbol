/**
 * Script para recalcular precios de jugadores al finalizar cada jornada
 * 
 * Lógica de precio:
 * - Precio base: 8.0 millones
 * - Incremento por puntos: +0.1 por cada 10 puntos acumulados
 * - Incremento por form: +0.2 si form > 7, +0.1 si form > 5
 * - Incremento por posición titular: +0.5 si juega >70% de minutos
 * - Decremento por bajo rendimiento: -0.1 si form < 3
 * - Rango: 4.0 a 15.0 millones
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

class PriceCalculator {
  constructor() {
    this.MIN_PRICE = 4.0;
    this.MAX_PRICE = 15.0;
    this.BASE_PRICE = 8.0;
    this.updatedPlayers = 0;
    this.priceChanges = [];
  }

  /**
   * Calcula el nuevo precio de un jugador basado en su rendimiento
   */
  calculateNewPrice(player, roundHistory) {
    let price = this.BASE_PRICE;

    // 1. Puntos totales (0.1 por cada 10 puntos)
    const pointsBonus = (player.totalPoints / 10) * 0.1;
    price += pointsBonus;

    // 2. Form actual (rendimiento reciente)
    if (player.form > 7) {
      price += 0.3;
    } else if (player.form > 5) {
      price += 0.1;
    } else if (player.form < 3 && player.form > 0) {
      price -= 0.2;
    }

    // 3. Minutos jugados (jugadores titulares valen más)
    if (roundHistory.length > 0) {
      const totalMinutes = roundHistory.reduce((sum, h) => sum + h.minutesPlayed, 0);
      const avgMinutes = totalMinutes / roundHistory.length;
      const maxMinutes = 90;
      
      if (avgMinutes > maxMinutes * 0.7) {
        price += 0.5; // Titular indiscutible
      } else if (avgMinutes > maxMinutes * 0.5) {
        price += 0.2; // Rotación frecuente
      }
    }

    // 4. Bonus por goles y asistencias
    const goalsBonus = player.goals * 0.05;
    const assistsBonus = player.assists * 0.03;
    price += goalsBonus + assistsBonus;

    // 5. Penalización por tarjetas rojas
    price -= player.redCards * 0.1;

    // 6. Bonus por posición (delanteros y mediocampistas suelen ser más valiosos)
    if (player.position === 'FORWARD') {
      price += 0.3;
    } else if (player.position === 'MIDFIELDER') {
      price += 0.2;
    } else if (player.position === 'GOALKEEPER') {
      price += 0.1;
    }

    // Limitar al rango permitido
    price = Math.max(this.MIN_PRICE, Math.min(this.MAX_PRICE, price));

    // Redondear a 1 decimal
    return Math.round(price * 10) / 10;
  }

  /**
   * Recalcula precios para una jornada específica
   */
  async recalculatePricesForRound(round, season = 2025) {
    console.log(`\n📊 Recalculando precios para: ${round} (Temporada ${season})\n`);

    // Obtener todos los jugadores con historial en esta jornada
    const playersInRound = await prisma.player.findMany({
      where: {
        roundHistory: {
          some: {
            round,
            season
          }
        }
      },
      include: {
        roundHistory: {
          where: { season },
          orderBy: { calculatedAt: 'desc' }
        }
      }
    });

    console.log(`   Jugadores a evaluar: ${playersInRound.length}\n`);

    for (const player of playersInRound) {
      const oldPrice = player.price;
      const newPrice = this.calculateNewPrice(player, player.roundHistory);
      const change = newPrice - oldPrice;

      if (Math.abs(change) >= 0.1) {
        // Solo actualizar si el cambio es significativo (>=0.1)
        
        await prisma.player.update({
          where: { id: player.id },
          data: { price: newPrice }
        });

        // Guardar en historial
        await prisma.playerPriceHistory.create({
          data: {
            playerId: player.id,
            round,
            season,
            oldPrice,
            newPrice,
            change,
            reason: 'ROUND_PERFORMANCE'
          }
        });

        this.updatedPlayers++;
        this.priceChanges.push({
          player: player.name,
          oldPrice,
          newPrice,
          change
        });

        const arrow = change > 0 ? '📈' : '📉';
        const sign = change > 0 ? '+' : '';
        console.log(`   ${arrow} ${player.name}: $${oldPrice.toFixed(1)}M → $${newPrice.toFixed(1)}M (${sign}${change.toFixed(1)}M)`);
      }
    }
  }

  /**
   * Recalcula precios para todos los rounds disponibles
   */
  async recalculateAllRounds() {
    console.log('\n╔═══════════════════════════════════════════════════════╗');
    console.log('║                                                       ║');
    console.log('║      RECÁLCULO DE PRECIOS DE JUGADORES               ║');
    console.log('║                                                       ║');
    console.log('╚═══════════════════════════════════════════════════════╝\n');

    // Obtener todos los rounds con datos
    const rounds = await prisma.playerRoundHistory.findMany({
      distinct: ['round'],
      select: { round: true, season: true },
      orderBy: { round: 'asc' }
    });

    console.log(`📅 Rounds encontrados: ${rounds.length}\n`);

    for (const { round, season } of rounds) {
      await this.recalculatePricesForRound(round, season);
    }

    console.log('\n╔═══════════════════════════════════════════════════════╗');
    console.log('║                  RESUMEN FINAL                        ║');
    console.log('╚═══════════════════════════════════════════════════════╝\n');

    console.log(`✅ Jugadores actualizados: ${this.updatedPlayers}`);
    console.log(`📊 Cambios de precio registrados: ${this.priceChanges.length}`);

    if (this.priceChanges.length > 0) {
      console.log('\n🏆 TOP 5 MAYORES INCREMENTOS:\n');
      const topIncreases = [...this.priceChanges]
        .filter(p => p.change > 0)
        .sort((a, b) => b.change - a.change)
        .slice(0, 5);
      
      topIncreases.forEach((p, i) => {
        console.log(`   ${i + 1}. ${p.player}: +$${p.change.toFixed(1)}M ($${p.oldPrice.toFixed(1)}M → $${p.newPrice.toFixed(1)}M)`);
      });

      console.log('\n📉 TOP 5 MAYORES DECREMENTOS:\n');
      const topDecreases = [...this.priceChanges]
        .filter(p => p.change < 0)
        .sort((a, b) => a.change - b.change)
        .slice(0, 5);
      
      topDecreases.forEach((p, i) => {
        console.log(`   ${i + 1}. ${p.player}: ${p.change.toFixed(1)}M ($${p.oldPrice.toFixed(1)}M → $${p.newPrice.toFixed(1)}M)`);
      });
    }

    console.log('\n🎉 ¡Recálculo completado!\n');
  }
}

// Ejecutar
const calculator = new PriceCalculator();
calculator.recalculateAllRounds()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
