-- AlterTable
ALTER TABLE "api_call_logs" ADD COLUMN     "priority" INTEGER DEFAULT 2;

-- CreateTable
CREATE TABLE "api_cache" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "data" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "api_cache_key_key" ON "api_cache"("key");
