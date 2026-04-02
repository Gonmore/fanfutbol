-- AlterTable
ALTER TABLE "fantasy_teams" ADD COLUMN     "currentGameWeek" TEXT,
ADD COLUMN     "transfersUsedThisWeek" INTEGER NOT NULL DEFAULT 0;
