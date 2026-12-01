const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const cats = await prisma.awardCategory.findMany({
    include: { nominations: true }
  });
  console.log('Categories:', cats.map(c => ({ id: c.id, name: c.name, nomCount: c.nominations.length })));
}

main().finally(() => prisma.$disconnect());
