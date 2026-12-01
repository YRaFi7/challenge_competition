const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const submissions = await prisma.submission.findMany({
    include: { challenge: true, hackathon: true, team: true, user: true }
  });
  console.log('Submissions count:', submissions.length);
  for (const s of submissions) {
    console.log({
      id: s.id,
      title: s.title,
      code: s.code,
      challenge: s.challenge?.title,
      hackathon: s.hackathon?.title,
      team: s.team?.name,
      user: s.user?.name
    });
  }
}

main().finally(() => prisma.$disconnect());
