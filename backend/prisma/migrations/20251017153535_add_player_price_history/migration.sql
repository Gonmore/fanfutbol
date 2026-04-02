-- CreateTable
CREATE TABLE "player_price_history" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "round" TEXT NOT NULL,
    "season" INTEGER NOT NULL,
    "oldPrice" DOUBLE PRECISION NOT NULL,
    "newPrice" DOUBLE PRECISION NOT NULL,
    "change" DOUBLE PRECISION NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "player_price_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "player_price_history_playerId_idx" ON "player_price_history"("playerId");

-- CreateIndex
CREATE INDEX "player_price_history_round_season_idx" ON "player_price_history"("round", "season");

-- CreateIndex
CREATE UNIQUE INDEX "player_price_history_playerId_round_season_key" ON "player_price_history"("playerId", "round", "season");

-- AddForeignKey
ALTER TABLE "player_price_history" ADD CONSTRAINT "player_price_history_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
