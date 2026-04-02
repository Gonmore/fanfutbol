-- CreateEnum
CREATE TYPE "RoundStatus" AS ENUM ('PENDING', 'ACTIVE', 'COMPLETED', 'PROCESSING');

-- CreateTable
CREATE TABLE "player_round_history" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "fixtureId" TEXT NOT NULL,
    "round" TEXT NOT NULL,
    "season" INTEGER NOT NULL,
    "minutesPlayed" INTEGER NOT NULL DEFAULT 0,
    "goals" INTEGER NOT NULL DEFAULT 0,
    "assists" INTEGER NOT NULL DEFAULT 0,
    "yellowCards" INTEGER NOT NULL DEFAULT 0,
    "redCards" INTEGER NOT NULL DEFAULT 0,
    "ownGoals" INTEGER NOT NULL DEFAULT 0,
    "saves" INTEGER NOT NULL DEFAULT 0,
    "cleanSheet" BOOLEAN NOT NULL DEFAULT false,
    "points" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "calculatedFrom" TEXT NOT NULL,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "player_round_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_team_round_history" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fantasyTeamId" TEXT NOT NULL,
    "round" TEXT NOT NULL,
    "season" INTEGER NOT NULL,
    "weekPoints" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "totalPoints" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "teamValue" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "formation" "Formation" NOT NULL DEFAULT 'FORMATION_4_4_2',
    "lineup" JSONB NOT NULL,
    "bench" JSONB NOT NULL,
    "transfersMade" INTEGER NOT NULL DEFAULT 0,
    "wildcardUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_team_round_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "league_round_history" (
    "id" TEXT NOT NULL,
    "fantasyLeagueId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "round" TEXT NOT NULL,
    "season" INTEGER NOT NULL,
    "weekPoints" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "totalPoints" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "position" INTEGER NOT NULL,
    "positionChange" INTEGER NOT NULL DEFAULT 0,
    "teamValue" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "league_round_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rounds" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "season" INTEGER NOT NULL,
    "number" INTEGER NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "deadline" TIMESTAMP(3) NOT NULL,
    "status" "RoundStatus" NOT NULL DEFAULT 'PENDING',
    "isProcessed" BOOLEAN NOT NULL DEFAULT false,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rounds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "player_round_history_playerId_round_season_idx" ON "player_round_history"("playerId", "round", "season");

-- CreateIndex
CREATE INDEX "player_round_history_round_season_idx" ON "player_round_history"("round", "season");

-- CreateIndex
CREATE UNIQUE INDEX "player_round_history_playerId_fixtureId_key" ON "player_round_history"("playerId", "fixtureId");

-- CreateIndex
CREATE INDEX "user_team_round_history_userId_round_season_idx" ON "user_team_round_history"("userId", "round", "season");

-- CreateIndex
CREATE INDEX "user_team_round_history_round_season_idx" ON "user_team_round_history"("round", "season");

-- CreateIndex
CREATE UNIQUE INDEX "user_team_round_history_fantasyTeamId_round_season_key" ON "user_team_round_history"("fantasyTeamId", "round", "season");

-- CreateIndex
CREATE INDEX "league_round_history_fantasyLeagueId_round_season_idx" ON "league_round_history"("fantasyLeagueId", "round", "season");

-- CreateIndex
CREATE INDEX "league_round_history_userId_round_season_idx" ON "league_round_history"("userId", "round", "season");

-- CreateIndex
CREATE UNIQUE INDEX "league_round_history_fantasyLeagueId_userId_round_season_key" ON "league_round_history"("fantasyLeagueId", "userId", "round", "season");

-- CreateIndex
CREATE INDEX "rounds_season_number_idx" ON "rounds"("season", "number");

-- CreateIndex
CREATE INDEX "rounds_status_idx" ON "rounds"("status");

-- CreateIndex
CREATE UNIQUE INDEX "rounds_name_season_key" ON "rounds"("name", "season");

-- AddForeignKey
ALTER TABLE "player_round_history" ADD CONSTRAINT "player_round_history_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_round_history" ADD CONSTRAINT "player_round_history_fixtureId_fkey" FOREIGN KEY ("fixtureId") REFERENCES "fixtures"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_team_round_history" ADD CONSTRAINT "user_team_round_history_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_team_round_history" ADD CONSTRAINT "user_team_round_history_fantasyTeamId_fkey" FOREIGN KEY ("fantasyTeamId") REFERENCES "fantasy_teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "league_round_history" ADD CONSTRAINT "league_round_history_fantasyLeagueId_fkey" FOREIGN KEY ("fantasyLeagueId") REFERENCES "fantasy_leagues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "league_round_history" ADD CONSTRAINT "league_round_history_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
