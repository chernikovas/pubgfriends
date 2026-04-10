-- CreateTable
CREATE TABLE "PlayerStat" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "playerName" TEXT NOT NULL,
    "kd" REAL NOT NULL DEFAULT 1.0,
    "winRate" REAL NOT NULL DEFAULT 10.0,
    "rank" TEXT NOT NULL DEFAULT 'Unranked',
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "PlayerStat_playerName_key" ON "PlayerStat"("playerName");
