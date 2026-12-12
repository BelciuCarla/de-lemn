import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedState } from "../src/lib/catalog";

async function main() {
  const connectionString = process.env.DIRECT_URL;
  if (!connectionString) throw new Error("DIRECT_URL is not configured");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const existing = new Set((await prisma.product.findMany({ select: { name: true } })).map((p) => p.name));
    const prices: Record<string, string> = {
      "Iesle din lemn": "75 lei · placaj fag 8 mm / 95 lei · placaj molid 15 mm",
      "Hangboard pentru escaladă": "500 lei",
      "Inele din lemn": "50 lei",
      "Turn de învățare pentru copii": "400 lei",
      "Căluț balansoar": "450 lei",
    };
    const descriptions: Record<string, string> = {
      "Turn de învățare pentru copii": "Turn de învățare din lemn de molid, cu gravură CNC pe lateral.",
      "Căluț balansoar": "Căluț balansoar din placaj de lemn, cu grosimea de 18 mm.",
    };
    const products = seedState().products.filter((p) => !existing.has(p.name)).map((p) => ({
      name: p.name, category: p.cat, image: p.img, description: descriptions[p.name] ?? p.desc, priceLabel: prices[p.name] ?? null,
    }));
    const result = await prisma.product.createMany({ data: products });
    console.log(`Produse demo adaugate: ${result.count}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error("Seed esuat. Verifica conexiunea si migrarile.");
  process.exitCode = 1;
});