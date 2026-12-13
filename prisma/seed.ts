import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedState } from "../src/lib/catalog";

async function main() {
  const connectionString = process.env.DIRECT_URL;
  if (!connectionString) throw new Error("DIRECT_URL is not configured");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    if (await prisma.product.count()) {
      console.log("Catalogul contine deja produse; seed omis.");
      return;
    }
    const products = seedState().products.map((p) => ({
      name: p.name, category: p.cat, image: p.img, description: p.desc,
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