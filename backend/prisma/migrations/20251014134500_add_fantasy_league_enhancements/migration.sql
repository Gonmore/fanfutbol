-- CreateEnum
CREATE TYPE "FantasyLeagueType" AS ENUM ('GENERAL', 'CUSTOM', 'PRIVATE', 'TOURNAMENT');

-- CreateEnum
CREATE TYPE "FantasyLeagueStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'COMPLETED');

-- AlterTable
ALTER TABLE "fantasy_leagues" ADD COLUMN     "country" TEXT,
ADD COLUMN     "entryFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "prizePool" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "status" "FantasyLeagueStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "type" "FantasyLeagueType" NOT NULL DEFAULT 'CUSTOM';

-- AlterTable
ALTER TABLE "league_memberships" ADD COLUMN     "currentRank" INTEGER,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "totalPoints" DOUBLE PRECISION NOT NULL DEFAULT 0;
