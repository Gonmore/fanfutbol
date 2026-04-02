-- CreateTable
CREATE TABLE "api_calibration" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "realUsage" INTEGER NOT NULL,
    "localUsage" INTEGER NOT NULL,
    "difference" INTEGER NOT NULL,
    "accuracy" DOUBLE PRECISION NOT NULL,
    "lastCheck" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_calibration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "api_calibration_date_key" ON "api_calibration"("date");
