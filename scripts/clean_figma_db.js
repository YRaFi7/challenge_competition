const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const subs = await prisma.submission.findMany({
    where: {
      OR: [
        { demoUrl: { contains: 'figma', mode: 'insensitive' } },
        { detailedWriteup: { contains: 'figma', mode: 'insensitive' } },
        { shortDescription: { contains: 'figma', mode: 'insensitive' } },
      ]
    }
  });
  console.log('Submissions with figma:', subs.length);
  for (const s of subs) {
    console.log(s.id, s.title, s.demoUrl);
    await prisma.submission.update({
      where: { id: s.id },
      data: {
        demoUrl: s.demoUrl?.replace(/https:\/\/figma\.com\/proto\//g, 'https://prototype.dev/preview/'),
        detailedWriteup: s.detailedWriteup?.replace(/figma/gi, 'interactive prototype'),
        shortDescription: s.shortDescription?.replace(/figma/gi, 'prototype'),
      }
    });
  }

  const noms = await prisma.nomination.findMany({
    where: {
      OR: [
        { description: { contains: 'figma', mode: 'insensitive' } },
        { recommendNotes: { contains: 'figma', mode: 'insensitive' } },
      ]
    }
  });
  console.log('Nominations with figma:', noms.length);
  for (const n of noms) {
    await prisma.nomination.update({
      where: { id: n.id },
      data: {
        description: n.description?.replace(/figma/gi, 'interactive prototype'),
        recommendNotes: n.recommendNotes?.replace(/figma/gi, 'prototype'),
      }
    });
  }

  console.log('Cleaned database Figma references successfully!');
}

main().finally(() => prisma.$disconnect());
