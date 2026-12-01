const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const challenges = await prisma.challenge.findMany({
    select: { id: true, title: true, participationType: true, minTeamSize: true, maxTeamSize: true }
  });
  console.log(challenges);
  await prisma.$disconnect();
}
main();
