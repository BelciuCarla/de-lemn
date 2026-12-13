ALTER TABLE "Order" ADD COLUMN "date" TEXT NOT NULL DEFAULT '';
UPDATE "Order" SET "date" = to_char("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Bucharest', 'YYYY-MM-DD') WHERE "date" = '';