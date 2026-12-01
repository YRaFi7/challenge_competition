const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  try {
    const categories = await prisma.awardCategory.findMany({
      include: {
        nominations: {
          where: { status: { in: ['FINALIST', 'SHORTLISTED', 'WINNER'] } },
          include: {
            submission: {
              include: {
                files: true,
                user: { select: { id: true, name: true, avatarInitials: true, profilePicture: true } },
                team: { select: { id: true, name: true, code: true } },
                challenge: true,
              },
            },
          },
        },
        votingCampaigns: true,
      },
    });
    console.log('Categories count:', categories.length);
    for (const cat of categories) {
      console.log(`Cat: ${cat.name} (${cat.id}), nominations: ${cat.nominations.length}`);
    }

    const winners = await prisma.winner.findMany({
      include: {
        nomination: {
          include: { category: true, submission: true },
        },
      },
      orderBy: { publishedAt: 'desc' },
    });
    console.log('Winners count:', winners.length);
  } catch (e) {
    console.error('Error during test:', e);
  } finally {
    await prisma.$disconnect();
  }
}

test();
