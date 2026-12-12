ALTER TABLE "Product" ADD COLUMN "priceLabel" TEXT;
UPDATE "Product" SET "priceLabel" = '75 lei · placaj fag 8 mm / 95 lei · placaj molid 15 mm' WHERE "name" = 'Iesle din lemn';
UPDATE "Product" SET "priceLabel" = '500 lei' WHERE "name" = 'Hangboard pentru escaladă';
UPDATE "Product" SET "priceLabel" = '50 lei' WHERE "name" = 'Inele din lemn';
UPDATE "Product" SET "priceLabel" = '400 lei', "description" = 'Turn de învățare din lemn de molid, cu gravură CNC pe lateral.' WHERE "name" = 'Turn de învățare pentru copii';
UPDATE "Product" SET "priceLabel" = '450 lei', "description" = 'Căluț balansoar din placaj de lemn, cu grosimea de 18 mm.' WHERE "name" = 'Căluț balansoar';
INSERT INTO "Product" ("name", "category", "image", "description", "priceLabel", "createdAt", "updatedAt")
SELECT 'Turn de învățare pentru copii', 'Mobilier', 'turn', 'Turn de învățare din lemn de molid, cu gravură CNC pe lateral.', '400 lei', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Product" WHERE "name" = 'Turn de învățare pentru copii');
INSERT INTO "Product" ("name", "category", "image", "description", "priceLabel", "createdAt", "updatedAt")
SELECT 'Căluț balansoar', 'Personalizate', 'calut', 'Căluț balansoar din placaj de lemn, cu grosimea de 18 mm.', '450 lei', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Product" WHERE "name" = 'Căluț balansoar');