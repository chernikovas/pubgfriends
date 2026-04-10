-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Post" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nickname" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "perspective" TEXT NOT NULL DEFAULT 'TPP',
    "playstyle" TEXT NOT NULL,
    "tags" JSONB NOT NULL,
    "kd" REAL NOT NULL,
    "micRequired" BOOLEAN NOT NULL,
    "note" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Post" ("createdAt", "id", "kd", "micRequired", "mode", "nickname", "note", "playstyle", "region", "tags") SELECT "createdAt", "id", "kd", "micRequired", "mode", "nickname", "note", "playstyle", "region", "tags" FROM "Post";
DROP TABLE "Post";
ALTER TABLE "new_Post" RENAME TO "Post";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
