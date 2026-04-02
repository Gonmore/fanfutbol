const PointsCalculationService = require('./src/services/pointsCalculationService');

async function processRound() {
  try {
    const pointsService = new PointsCalculationService();
    console.log('Procesando ronda Apertura - 1...');

    const result = await pointsService.processRound('Apertura - 1', 2025);

    console.log('Resultado del procesamiento:');
    console.log('- Ligas procesadas:', result.leaguesProcessed);
    console.log('- Usuarios actualizados:', result.usersUpdated);
    console.log('- Total de puntos calculados:', result.totalPointsCalculated);

    if (result.errors && result.errors.length > 0) {
      console.log('Errores encontrados:');
      result.errors.forEach(error => console.log('-', error));
    }

  } catch (error) {
    console.error('Error procesando ronda:', error);
  }
}

processRound();