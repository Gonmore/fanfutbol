require('dotenv').config();

const { runLeagueOps } = require('./leagueOps');

runLeagueOps('bootstrap')
  .then((summary) => {
    console.log(JSON.stringify(summary, null, 2));
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error fatal:', error.message || error);
    process.exit(1);
  });