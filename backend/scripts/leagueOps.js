require('dotenv').config();

const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

const dataSyncService = require('../src/services/dataSyncService');

const prisma = new PrismaClient();

const FINAL_FIXTURE_STATUSES = new Set(['FT', 'AET', 'PEN', 'CANC', 'PST', 'ABD', 'AWD', 'WO']);
const LIVE_FIXTURE_STATUSES = new Set(['LIVE', '1H', 'HT', '2H', 'ET', 'P']);
const PREMATCH_FIXTURE_STATUSES = new Set(['NS', 'TBD']);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function safeNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function startOfDay(date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

function endOfDay(date) {
  const value = startOfDay(date);
  value.setDate(value.getDate() + 1);
  return value;
}

class LeagueOps {
  constructor() {
    this.leagueId = safeNumber(process.env.LEAGUE_ID, 344);
    this.season = safeNumber(process.env.SEASON, new Date().getFullYear());
    this.apiHost = process.env.API_FOOTBALL_HOST || 'v3.football.api-sports.io';
    this.apiBaseUrl = process.env.API_FOOTBALL_BASE_URL || `https://${this.apiHost}`;
    this.apiKey = process.env.API_FOOTBALL_KEY;
    this.maxApiCallsPerDay = safeNumber(process.env.DAILY_CALLS_LIMIT || process.env.API_DAILY_LIMIT, 100);
    this.maxApiCallsPerMinute = safeNumber(process.env.API_MINUTE_LIMIT, 10);
    this.lookaheadDays = safeNumber(process.env.SYNC_LOOKAHEAD_DAYS, 21);
    this.lineupWindowMinutes = safeNumber(process.env.LINEUP_SYNC_WINDOW_MINUTES, 75);
    this.syncLogId = null;
    this.runStartedAt = null;
    this.apiCalls = 0;
    this.lastApiCallAt = 0;
  }

  buildHeaders() {
    return {
      'x-rapidapi-key': this.apiKey,
      'x-rapidapi-host': this.apiHost,
      'x-apisports-key': this.apiKey,
    };
  }

  async callApi(endpoint, params = {}) {
    if (!this.apiKey) {
      throw new Error('API_FOOTBALL_KEY no esta configurada');
    }

    if (this.apiCalls >= this.maxApiCallsPerDay) {
      throw new Error(`API daily limit reached (${this.maxApiCallsPerDay}/day)`);
    }

    const elapsed = Date.now() - this.lastApiCallAt;
    const minimumSpacingMs = Math.ceil(60000 / Math.max(this.maxApiCallsPerMinute - 0.5, 1));
    if (this.apiCalls > 0 && elapsed < minimumSpacingMs) {
      await sleep(minimumSpacingMs - elapsed);
    }

    this.lastApiCallAt = Date.now();

    const response = await axios.get(`${this.apiBaseUrl}${endpoint}`, {
      headers: this.buildHeaders(),
      params,
      timeout: 30000,
    });

    this.apiCalls += 1;

    return response.data.response || [];
  }

  async startSyncLog(type, metadata = {}) {
    this.runStartedAt = Date.now();

    const entry = await prisma.syncLog.create({
      data: {
        type,
        status: 'IN_PROGRESS',
        startedAt: new Date(),
        metadata,
      },
    });

    this.syncLogId = entry.id;
  }

  async finishSyncLog(status, metadata = {}, error) {
    if (!this.syncLogId) {
      return;
    }

    await prisma.syncLog.update({
      where: { id: this.syncLogId },
      data: {
        status,
        completedAt: new Date(),
        duration: this.runStartedAt ? Math.floor((Date.now() - this.runStartedAt) / 1000) : null,
        error: error ? String(error.message || error) : null,
        metadata,
      },
    });
  }

  async upsertCache(key, type, data) {
    await prisma.apiCache.upsert({
      where: { key },
      update: {
        data: JSON.stringify(data),
        type,
      },
      create: {
        key,
        type,
        data: JSON.stringify(data),
      },
    });
  }

  mapPosition(rawPosition) {
    const normalized = String(rawPosition || '').trim().toUpperCase();

    if (['G', 'GK', 'GOALKEEPER'].includes(normalized)) {
      return 'GOALKEEPER';
    }
    if (['D', 'DEF', 'DEFENDER', 'CB', 'RB', 'LB'].includes(normalized)) {
      return 'DEFENDER';
    }
    if (['M', 'MID', 'MIDFIELDER', 'CM', 'CDM', 'CAM', 'LM', 'RM'].includes(normalized)) {
      return 'MIDFIELDER';
    }
    if (['F', 'FW', 'ATT', 'FORWARD', 'ST', 'CF', 'LW', 'RW'].includes(normalized)) {
      return 'FORWARD';
    }

    return null;
  }

  calculateInitialPrice(statistics, position) {
    const rating = parseFloat(statistics.games?.rating || 0) || 0;
    const appearances = safeNumber(statistics.games?.appearences || statistics.games?.appearances, 0);
    const goals = safeNumber(statistics.goals?.total, 0);
    const assists = safeNumber(statistics.goals?.assists, 0);

    const baseByPosition = {
      GOALKEEPER: 4.5,
      DEFENDER: 4.8,
      MIDFIELDER: 6.2,
      FORWARD: 6.8,
    };

    let price = baseByPosition[position] || 5.0;
    price += Math.min(rating / 10, 1.2);
    price += Math.min(appearances / 20, 0.8);
    price += Math.min(goals * 0.15, 1.5);
    price += Math.min(assists * 0.08, 0.8);

    if (position === 'GOALKEEPER' || position === 'DEFENDER') {
      price = Math.min(price, 7.0);
    } else {
      price = Math.min(price, 11.0);
    }

    return Math.max(4.0, Math.round(price * 10) / 10);
  }

  extractRoundNumber(roundName, fallbackNumber) {
    const match = String(roundName || '').match(/(\d+)(?!.*\d)/);
    return match ? Number(match[1]) : fallbackNumber;
  }

  deriveRoundStatus(fixtures) {
    if (fixtures.length === 0) {
      return 'PENDING';
    }

    if (fixtures.every((fixture) => FINAL_FIXTURE_STATUSES.has(fixture.status))) {
      return 'COMPLETED';
    }

    if (fixtures.some((fixture) => LIVE_FIXTURE_STATUSES.has(fixture.status))) {
      return 'ACTIVE';
    }

    const now = new Date();
    if (fixtures.some((fixture) => fixture.date <= now)) {
      return 'ACTIVE';
    }

    return 'PENDING';
  }

  async syncLeagueMetadata() {
    const response = await this.callApi('/leagues', {
      id: this.leagueId,
      season: this.season,
    });

    if (response.length === 0) {
      throw new Error(`No se encontro informacion de la liga ${this.leagueId} para la temporada ${this.season}`);
    }

    const leagueInfo = response[0];
    const payload = {
      leagueId: this.leagueId,
      season: this.season,
      league: leagueInfo.league,
      country: leagueInfo.country,
      seasons: leagueInfo.seasons,
      syncedAt: new Date().toISOString(),
    };

    await this.upsertCache(`league_metadata_${this.leagueId}_${this.season}`, 'LEAGUE_METADATA', payload);

    return payload;
  }

  async syncTeamsAndStadiums() {
    const response = await this.callApi('/teams', {
      league: this.leagueId,
      season: this.season,
    });

    let teamsUpserted = 0;
    const stadiums = [];

    for (const item of response) {
      const team = item.team;
      const venue = item.venue || {};

      await prisma.team.upsert({
        where: { apiId: team.id },
        update: {
          name: team.name,
          code: team.code || null,
          country: team.country || null,
          founded: team.founded || null,
          logo: team.logo || null,
          national: Boolean(team.national),
        },
        create: {
          apiId: team.id,
          name: team.name,
          code: team.code || null,
          country: team.country || null,
          founded: team.founded || null,
          logo: team.logo || null,
          national: Boolean(team.national),
        },
      });

      teamsUpserted += 1;
      stadiums.push({
        teamApiId: team.id,
        teamName: team.name,
        stadiumName: venue.name || null,
        city: venue.city || null,
        address: venue.address || null,
        capacity: venue.capacity || null,
        surface: venue.surface || null,
        image: venue.image || null,
      });
    }

    await this.upsertCache(`stadiums_${this.leagueId}_${this.season}`, 'STADIUMS', stadiums);

    return {
      teamsUpserted,
      stadiumsCached: stadiums.length,
    };
  }

  async syncFixtures() {
    const response = await this.callApi('/fixtures', {
      league: this.leagueId,
      season: this.season,
    });

    let fixturesUpserted = 0;
    let fixturesSkipped = 0;

    for (const item of response) {
      const homeTeam = await prisma.team.findUnique({ where: { apiId: item.teams.home.id } });
      const awayTeam = await prisma.team.findUnique({ where: { apiId: item.teams.away.id } });

      if (!homeTeam || !awayTeam) {
        fixturesSkipped += 1;
        continue;
      }

      await prisma.fixture.upsert({
        where: { apiId: item.fixture.id },
        update: {
          date: new Date(item.fixture.date),
          status: item.fixture.status.short,
          round: item.league.round || null,
          venue: item.fixture.venue?.name || null,
          referee: item.fixture.referee || null,
          homeScore: item.goals.home,
          awayScore: item.goals.away,
          homeTeamId: homeTeam.id,
          awayTeamId: awayTeam.id,
        },
        create: {
          apiId: item.fixture.id,
          date: new Date(item.fixture.date),
          status: item.fixture.status.short,
          round: item.league.round || null,
          venue: item.fixture.venue?.name || null,
          referee: item.fixture.referee || null,
          homeScore: item.goals.home,
          awayScore: item.goals.away,
          homeTeamId: homeTeam.id,
          awayTeamId: awayTeam.id,
        },
      });

      fixturesUpserted += 1;
    }

    return {
      fixturesUpserted,
      fixturesSkipped,
    };
  }

  async syncPlayers({ missingOnly }) {
    const teams = await prisma.team.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { players: true },
        },
      },
    });

    let processedTeams = 0;
    let skippedTeams = 0;
    let playersUpserted = 0;

    for (const team of teams) {
      if (missingOnly && team._count.players >= 15) {
        skippedTeams += 1;
        continue;
      }

      const response = await this.callApi('/players', {
        league: this.leagueId,
        season: this.season,
        team: team.apiId,
      });

      for (const item of response) {
        const player = item.player;
        const statistics = Array.isArray(item.statistics) && item.statistics.length > 0 ? item.statistics[0] : {};
        const position = this.mapPosition(statistics.games?.position);

        if (!position) {
          continue;
        }

        const birthDate = player.birth?.date ? new Date(player.birth.date) : null;
        const initialPrice = this.calculateInitialPrice(statistics, position);

        await prisma.player.upsert({
          where: { apiId: player.id },
          update: {
            name: player.name,
            firstname: player.firstname || null,
            lastname: player.lastname || null,
            age: player.age || null,
            birth: birthDate,
            nationality: player.nationality || null,
            height: player.height || null,
            weight: player.weight || null,
            photo: player.photo || null,
            position,
            teamId: team.id,
            appearances: safeNumber(statistics.games?.appearences || statistics.games?.appearances, 0),
            goals: safeNumber(statistics.goals?.total, 0),
            assists: safeNumber(statistics.goals?.assists, 0),
            yellowCards: safeNumber(statistics.cards?.yellow, 0),
            redCards: safeNumber(statistics.cards?.red, 0),
            form: parseFloat(statistics.games?.rating || 0) || 0,
          },
          create: {
            apiId: player.id,
            name: player.name,
            firstname: player.firstname || null,
            lastname: player.lastname || null,
            age: player.age || null,
            birth: birthDate,
            nationality: player.nationality || null,
            height: player.height || null,
            weight: player.weight || null,
            photo: player.photo || null,
            position,
            teamId: team.id,
            appearances: safeNumber(statistics.games?.appearences || statistics.games?.appearances, 0),
            goals: safeNumber(statistics.goals?.total, 0),
            assists: safeNumber(statistics.goals?.assists, 0),
            yellowCards: safeNumber(statistics.cards?.yellow, 0),
            redCards: safeNumber(statistics.cards?.red, 0),
            price: initialPrice,
            totalPoints: 0,
            form: parseFloat(statistics.games?.rating || 0) || 0,
          },
        });

        playersUpserted += 1;
      }

      processedTeams += 1;
    }

    return {
      processedTeams,
      skippedTeams,
      playersUpserted,
    };
  }

  async rebuildRounds() {
    const fixtures = await prisma.fixture.findMany({
      where: {
        round: {
          not: null,
        },
      },
      orderBy: [
        { date: 'asc' },
        { round: 'asc' },
      ],
    });

    const grouped = new Map();

    for (const fixture of fixtures) {
      if (!grouped.has(fixture.round)) {
        grouped.set(fixture.round, []);
      }
      grouped.get(fixture.round).push(fixture);
    }

    const orderedRounds = Array.from(grouped.entries()).sort((left, right) => {
      const leftNumber = this.extractRoundNumber(left[0], Number.MAX_SAFE_INTEGER);
      const rightNumber = this.extractRoundNumber(right[0], Number.MAX_SAFE_INTEGER);

      if (leftNumber !== rightNumber) {
        return leftNumber - rightNumber;
      }

      return String(left[0]).localeCompare(String(right[0]));
    });

    let roundsUpserted = 0;

    for (const [index, entry] of orderedRounds.entries()) {
      const roundName = entry[0];
      const roundFixtures = entry[1];
      const orderedFixtures = [...roundFixtures].sort((left, right) => left.date - right.date);
      const roundNumber = this.extractRoundNumber(roundName, index + 1);
      const startDate = orderedFixtures[0].date;
      const endDateValue = orderedFixtures[orderedFixtures.length - 1].date;
      const deadline = new Date(startDate);
      deadline.setHours(deadline.getHours() - 1);
      const status = this.deriveRoundStatus(roundFixtures);

      await prisma.round.upsert({
        where: {
          name_season: {
            name: roundName,
            season: this.season,
          },
        },
        update: {
          number: roundNumber,
          startDate,
          endDate: endDateValue,
          deadline,
          status,
        },
        create: {
          name: roundName,
          season: this.season,
          number: roundNumber,
          startDate,
          endDate: endDateValue,
          deadline,
          status,
        },
      });

      roundsUpserted += 1;
    }

    return { roundsUpserted };
  }

  async upsertGameDay(roundName, fixtures) {
    const orderedFixtures = [...fixtures].sort((left, right) => left.date - right.date);
    const firstKickoff = orderedFixtures[0].date;
    const lastKickoff = orderedFixtures[orderedFixtures.length - 1].date;
    const gameDate = startOfDay(firstKickoff);
    const now = new Date();
    const allFinished = fixtures.every((fixture) => FINAL_FIXTURE_STATUSES.has(fixture.status));
    const hasLive = fixtures.some((fixture) => LIVE_FIXTURE_STATUSES.has(fixture.status));
    const closeThreshold = new Date(firstKickoff);
    closeThreshold.setMinutes(closeThreshold.getMinutes() - 10);
    const openThreshold = new Date(firstKickoff);
    openThreshold.setHours(openThreshold.getHours() - 1);

    let status = 'PENDING';
    let transfersClosed = false;

    if (allFinished) {
      status = 'COMPLETED';
      transfersClosed = false;
    } else if (hasLive) {
      status = 'IN_PROGRESS';
      transfersClosed = true;
    } else if (now >= closeThreshold) {
      status = 'TRANSFERS_CLOSED';
      transfersClosed = true;
    } else if (now >= openThreshold) {
      status = 'TRANSFERS_OPEN';
    }

    const gameDay = await prisma.gameDay.upsert({
      where: {
        date_round_season: {
          date: gameDate,
          round: roundName,
          season: this.season,
        },
      },
      update: {
        firstKickoff,
        lastKickoff,
        status,
        transfersClosed,
        closedAt: transfersClosed ? new Date() : null,
        processedAt: allFinished ? new Date() : null,
      },
      create: {
        date: gameDate,
        round: roundName,
        season: this.season,
        firstKickoff,
        lastKickoff,
        status,
        transfersClosed,
        closedAt: transfersClosed ? new Date() : null,
        processedAt: allFinished ? new Date() : null,
      },
    });

    await prisma.fixture.updateMany({
      where: {
        id: { in: fixtures.map((fixture) => fixture.id) },
      },
      data: {
        gameDayId: gameDay.id,
      },
    });

    if (transfersClosed) {
      await prisma.fantasyTeam.updateMany({
        where: {
          isLocked: false,
        },
        data: {
          isLocked: true,
          lockedAt: new Date(),
          lockedRound: roundName,
        },
      });
    }

    if (allFinished) {
      await prisma.fantasyTeam.updateMany({
        where: {
          lockedRound: roundName,
        },
        data: {
          isLocked: false,
          lockedAt: null,
          lockedRound: null,
        },
      });
    }

    return gameDay;
  }

  async processTodayRounds() {
    dataSyncService.apiCallsToday = this.apiCalls;
    dataSyncService.maxApiCallsPerDay = this.maxApiCallsPerDay;
    dataSyncService.maxApiCallsPerMinute = this.maxApiCallsPerMinute;

    const now = new Date();
    const today = startOfDay(now);
    const tomorrow = endOfDay(now);

    const todayFixtures = await prisma.fixture.findMany({
      where: {
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
      orderBy: { date: 'asc' },
    });

    if (todayFixtures.length === 0) {
      await dataSyncService.ensurePlayerPoints();
      await dataSyncService.syncMissingFixtureData();

      return {
        gameDaysProcessed: 0,
        lineupsSynced: 0,
        eventsSynced: 0,
        roundsClosed: 0,
      };
    }

    const fixturesByRound = new Map();
    for (const fixture of todayFixtures) {
      const roundName = fixture.round || 'Sin round';
      if (!fixturesByRound.has(roundName)) {
        fixturesByRound.set(roundName, []);
      }
      fixturesByRound.get(roundName).push(fixture);
    }

    let gameDaysProcessed = 0;
    let lineupsSynced = 0;
    let eventsSynced = 0;
    let roundsClosed = 0;

    for (const [roundName, fixtures] of fixturesByRound.entries()) {
      const gameDay = await this.upsertGameDay(roundName, fixtures);
      const affectedRounds = new Set([roundName]);

      for (const fixture of fixtures) {
        const diffMinutes = Math.round((fixture.date.getTime() - now.getTime()) / 60000);
        const shouldSyncLineup =
          LIVE_FIXTURE_STATUSES.has(fixture.status) ||
          (PREMATCH_FIXTURE_STATUSES.has(fixture.status) && diffMinutes <= this.lineupWindowMinutes && diffMinutes >= -180);

        if (shouldSyncLineup) {
          await dataSyncService.syncFixtureLineup(fixture.apiId, fixture.id);
          lineupsSynced += 1;
        }

        if (LIVE_FIXTURE_STATUSES.has(fixture.status) || FINAL_FIXTURE_STATUSES.has(fixture.status)) {
          await dataSyncService.syncFixtureEvents(fixture.apiId);
          eventsSynced += 1;
        }
      }

      for (const affectedRound of affectedRounds) {
        await dataSyncService.recalculateRoundPoints(affectedRound);

        const roundFixtures = await prisma.fixture.findMany({
          where: { round: affectedRound },
        });

        const roundRecord = await prisma.round.findUnique({
          where: {
            name_season: {
              name: affectedRound,
              season: this.season,
            },
          },
        });

        const roundCompleted =
          roundFixtures.length > 0 &&
          roundFixtures.every((fixture) => FINAL_FIXTURE_STATUSES.has(fixture.status));

        if (roundCompleted && roundRecord && !roundRecord.isProcessed) {
          await dataSyncService.calculateIdealEleven(affectedRound);
          await dataSyncService.updatePrices(affectedRound);

          await prisma.round.update({
            where: { id: roundRecord.id },
            data: {
              status: 'COMPLETED',
              isProcessed: true,
              processedAt: new Date(),
            },
          });

          await prisma.gameDay.update({
            where: { id: gameDay.id },
            data: {
              status: 'COMPLETED',
              transfersClosed: false,
              processedAt: new Date(),
            },
          });

          await prisma.fantasyTeam.updateMany({
            where: { lockedRound: affectedRound },
            data: {
              isLocked: false,
              lockedAt: null,
              lockedRound: null,
            },
          });

          roundsClosed += 1;
        }
      }

      gameDaysProcessed += 1;
    }

    return {
      gameDaysProcessed,
      lineupsSynced,
      eventsSynced,
      roundsClosed,
    };
  }

  async getStatusReport() {
    const [teamCount, playerCount, fixtureCount, roundCount, upcomingFixtures, todayFixtures, stadiumCache] = await Promise.all([
      prisma.team.count(),
      prisma.player.count(),
      prisma.fixture.count(),
      prisma.round.count(),
      prisma.fixture.count({
        where: {
          date: { gte: new Date() },
          status: { in: ['NS', 'TBD'] },
        },
      }),
      prisma.fixture.count({
        where: {
          date: {
            gte: startOfDay(new Date()),
            lt: endOfDay(new Date()),
          },
        },
      }),
      prisma.apiCache.findUnique({
        where: { key: `stadiums_${this.leagueId}_${this.season}` },
      }),
    ]);

    const stadiums = stadiumCache ? JSON.parse(stadiumCache.data) : [];

    return {
      leagueId: this.leagueId,
      season: this.season,
      apiCallsUsed: this.apiCalls,
      apiDailyLimit: this.maxApiCallsPerDay,
      apiMinuteLimit: this.maxApiCallsPerMinute,
      teams: teamCount,
      players: playerCount,
      fixtures: fixtureCount,
      rounds: roundCount,
      upcomingFixtures,
      todayFixtures,
      stadiumsCached: stadiums.length,
    };
  }

  async run(mode) {
    const normalizedMode = mode || 'daily';
    await this.startSyncLog(`LEAGUE_${normalizedMode.toUpperCase()}`, {
      leagueId: this.leagueId,
      season: this.season,
      mode: normalizedMode,
    });

    try {
      const summary = {};

      if (normalizedMode === 'status') {
        summary.status = await this.getStatusReport();
        summary.apiCallsUsed = this.apiCalls;
        await this.finishSyncLog('COMPLETED', summary);
        return summary;
      }

      summary.league = await this.syncLeagueMetadata();
      summary.teams = await this.syncTeamsAndStadiums();
      summary.fixtures = await this.syncFixtures();
      summary.rounds = await this.rebuildRounds();

      if (normalizedMode === 'bootstrap') {
        summary.players = await this.syncPlayers({ missingOnly: false });
      } else if (normalizedMode === 'daily') {
        summary.players = await this.syncPlayers({ missingOnly: true });
        summary.today = await this.processTodayRounds();
        this.apiCalls = Math.max(this.apiCalls, dataSyncService.apiCallsToday || 0);
      } else {
        throw new Error(`Modo no soportado: ${normalizedMode}`);
      }

      summary.status = await this.getStatusReport();
      summary.apiCallsUsed = this.apiCalls;

      await this.finishSyncLog('COMPLETED', summary);

      return summary;
    } catch (error) {
      const failureSummary = {
        apiCallsUsed: this.apiCalls,
        mode: normalizedMode,
      };
      await this.finishSyncLog('FAILED', failureSummary, error);
      throw error;
    }
  }
}

async function runLeagueOps(mode) {
  const workflow = new LeagueOps();
  return workflow.run(mode);
}

if (require.main === module) {
  const mode = process.argv[2] || 'daily';

  runLeagueOps(mode)
    .then((summary) => {
      console.log(JSON.stringify(summary, null, 2));
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('League ops failed:', error.message || error);
      await prisma.$disconnect();
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = {
  runLeagueOps,
};