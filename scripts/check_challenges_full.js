const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const challenges = await prisma.challenge.findMany({
    include: { rubric: { include: { criteria: true } } },
    orderBy: { createdAt: 'desc' }
  });
  for (const c of challenges) {
    console.log('ID:', c.id, 'Title:', c.title);
    console.log('  objectives:', typeof c.objectives, c.objectives);
    console.log('  eligibility:', typeof c.eligibility, c.eligibility);
    console.log('  rules:', typeof c.rules, c.rules);
    console.log('  status:', c.status);
    console.log('  submissionDeadline:', c.submissionDeadline);
  }
  await prisma.$disconnect();
}
main();
