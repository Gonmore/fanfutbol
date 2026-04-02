-- CreateTable
CREATE TABLE "league_invites" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "fantasyLeagueId" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "maxUses" INTEGER DEFAULT 1,
    "usesCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "league_invites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "league_invites_code_key" ON "league_invites"("code");

-- CreateIndex
CREATE INDEX "league_invites_code_idx" ON "league_invites"("code");

-- CreateIndex
CREATE INDEX "league_invites_fantasyLeagueId_idx" ON "league_invites"("fantasyLeagueId");

-- AddForeignKey
ALTER TABLE "league_invites" ADD CONSTRAINT "league_invites_fantasyLeagueId_fkey" FOREIGN KEY ("fantasyLeagueId") REFERENCES "fantasy_leagues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
