-- CreateEnum
CREATE TYPE "Formation" AS ENUM ('FORMATION_3_4_3', 'FORMATION_3_5_2', 'FORMATION_4_3_3', 'FORMATION_4_4_2', 'FORMATION_4_5_1', 'FORMATION_5_3_2', 'FORMATION_5_4_1');

-- AlterTable
ALTER TABLE "fantasy_selections" ADD COLUMN     "position" INTEGER,
ALTER COLUMN "isStarting" SET DEFAULT false;

-- AlterTable
ALTER TABLE "fantasy_teams" ADD COLUMN     "defenders" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN     "formation" "Formation" NOT NULL DEFAULT 'FORMATION_4_4_2',
ADD COLUMN     "forwards" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "goalkeepers" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN     "midfielders" INTEGER NOT NULL DEFAULT 5;
