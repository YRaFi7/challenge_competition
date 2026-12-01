const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const hks = await prisma.hackathon.findMany();
  console.log('Hackathons:', hks.map(h => ({ id: h.id, title: h.title })));
  const teams = await prisma.team.findMany({ include: { leader: true } });
  console.log('Teams:', teams.map(t => ({ id: t.id, name: t.name, code: t.code, leader: t.leader?.name })));
}

main().finally(() => prisma.$disconnect());
