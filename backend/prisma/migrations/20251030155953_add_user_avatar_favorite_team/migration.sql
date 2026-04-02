-- AlterTable
ALTER TABLE "league_memberships" ADD COLUMN     "teamName" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "favoriteTeamId" TEXT;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_favoriteTeamId_fkey" FOREIGN KEY ("favoriteTeamId") REFERENCES "teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;
