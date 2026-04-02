-- CreateEnum
CREATE TYPE "GameDayStatus" AS ENUM ('PENDING', 'TRANSFERS_OPEN', 'TRANSFERS_CLOSED', 'IN_PROGRESS', 'CALCULATING', 'COMPLETED');

-- AlterTable
ALTER TABLE "fantasy_teams" ADD COLUMN     "isLocked" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lockedAt" TIMESTAMP(3),
ADD COLUMN     "lockedRound" TEXT;

-- AlterTable
ALTER TABLE "fixtures" ADD COLUMN     "gameDayId" TEXT;

-- AlterTable
ALTER TABLE "players" ADD COLUMN     "gamesWithoutPlay" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastPriceUpdate" TIMESTAMP(3),
ADD COLUMN     "priceChangeHistory" JSONB;

-- CreateTable
CREATE TABLE "game_days" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "round" TEXT NOT NULL,
    "season" INTEGER NOT NULL,
    "isGameDay" BOOLEAN NOT NULL DEFAULT true,
    "firstKickoff" TIMESTAMP(3),
    "lastKickoff" TIMESTAMP(3),
    "status" "GameDayStatus" NOT NULL DEFAULT 'PENDING',
    "transfersClosed" BOOLEAN NOT NULL DEFAULT false,
    "closedAt" TIMESTAMP(3),
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_days_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lineups" (
    "id" TEXT NOT NULL,
    "fixtureId" TEXT NOT NULL,
    "teamApiId" INTEGER NOT NULL,
    "playerId" TEXT NOT NULL,
    "position" TEXT,
    "grid" TEXT,
    "isStarter" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lineups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "game_days_date_idx" ON "game_days"("date");

-- CreateIndex
CREATE INDEX "game_days_status_idx" ON "game_days"("status");

-- CreateIndex
CREATE UNIQUE INDEX "game_days_date_round_season_key" ON "game_days"("date", "round", "season");

-- CreateIndex
CREATE INDEX "lineups_fixtureId_idx" ON "lineups"("fixtureId");

-- CreateIndex
CREATE INDEX "lineups_playerId_idx" ON "lineups"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "lineups_fixtureId_playerId_key" ON "lineups"("fixtureId", "playerId");

-- AddForeignKey
ALTER TABLE "fixtures" ADD CONSTRAINT "fixtures_gameDayId_fkey" FOREIGN KEY ("gameDayId") REFERENCES "game_days"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lineups" ADD CONSTRAINT "lineups_fixtureId_fkey" FOREIGN KEY ("fixtureId") REFERENCES "fixtures"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lineups" ADD CONSTRAINT "lineups_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
