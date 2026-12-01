const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const programme = await prisma.awardProgramme.findFirst() || await prisma.awardProgramme.create({
    data: {
      id: 'prog-2026',
      name: 'Design & Engineering Platform Awards',
      year: '2026',
      description: 'Annual platform awards celebrating excellence in digital product design and hackathons.',
      status: 'Live',
    }
  });

  // 1. People’s Choice · UI
  const catUI = await prisma.awardCategory.upsert({
    where: { id: 'cat-pc-ui' },
    update: {
      name: 'People’s Choice · UI',
      description: 'Best interface of the season, chosen by free verified public voting.',
      isPublicVoting: true,
      status: 'Voting open',
      programmeId: programme.id,
    },
    create: {
      id: 'cat-pc-ui',
      name: 'People’s Choice · UI',
      description: 'Best interface of the season, chosen by free verified public voting.',
      isPublicVoting: true,
      status: 'Voting open',
      programmeId: programme.id,
    }
  });

  // 2. Best UX Design
  const catUX = await prisma.awardCategory.upsert({
    where: { id: 'cat-best-ux' },
    update: {
      name: 'Best UX Design',
      description: 'Exceptional user research, problem architecture, and ergonomic flows.',
      isPublicVoting: true,
      status: 'Voting open',
      programmeId: programme.id,
    },
    create: {
      id: 'cat-best-ux',
      name: 'Best UX Design',
      description: 'Exceptional user research, problem architecture, and ergonomic flows.',
      isPublicVoting: true,
      status: 'Voting open',
      programmeId: programme.id,
    }
  });

  // 3. Design Excellence
  const catDE = await prisma.awardCategory.upsert({
    where: { id: 'cat-design-excellence' },
    update: {
      name: 'Design Excellence',
      description: 'Superior craftsmanship, visual refinement, typography, and design systems.',
      isPublicVoting: true,
      status: 'Voting open',
      programmeId: programme.id,
    },
    create: {
      id: 'cat-design-excellence',
      name: 'Design Excellence',
      description: 'Superior craftsmanship, visual refinement, typography, and design systems.',
      isPublicVoting: true,
      status: 'Voting open',
      programmeId: programme.id,
    }
  });

  // Rename or merge old messy category if present
  const oldDE = await prisma.awardCategory.findFirst({
    where: { name: { contains: 'Design Excellence' }, id: { not: 'cat-design-excellence' } },
    include: { nominations: true }
  });
  if (oldDE) {
    for (const nom of oldDE.nominations) {
      await prisma.nomination.update({
        where: { id: nom.id },
        data: { categoryId: 'cat-design-excellence' }
      });
    }
    await prisma.awardCategory.delete({ where: { id: oldDE.id } });
  }

  // 4. Hackathon
  const catHk = await prisma.awardCategory.upsert({
    where: { id: 'cat-hackathon' },
    update: {
      name: 'Hackathon',
      description: 'High-impact collaborative projects built during 48-hour online hackathons.',
      isPublicVoting: true,
      status: 'Voting open',
      programmeId: programme.id,
    },
    create: {
      id: 'cat-hackathon',
      name: 'Hackathon',
      description: 'High-impact collaborative projects built during 48-hour online hackathons.',
      isPublicVoting: true,
      status: 'Voting open',
      programmeId: programme.id,
    }
  });

  console.log('Categories synced:');
  console.log('1.', catUI.name, catUI.id);
  console.log('2.', catUX.name, catUX.id);
  console.log('3.', catDE.name, catDE.id);
  console.log('4.', catHk.name, catHk.id);

  // Add finalists for Best UX Design if none
  const uxNoms = await prisma.nomination.findMany({ where: { categoryId: 'cat-best-ux' } });
  if (uxNoms.length === 0) {
    const subCheckout = await prisma.submission.findFirst({ where: { code: 'SUB-1024' } });
    const subVital = await prisma.submission.findFirst({ where: { code: 'SUB-1031' } });
    if (subCheckout) {
      await prisma.nomination.create({
        data: {
          id: 'nom-ux-checkout',
          categoryId: 'cat-best-ux',
          submissionId: subCheckout.id,
          nomineeTitle: 'Checkout Friction Reducer',
          nomineeName: 'Meera N.',
          description: 'A 3-step checkout flow optimized for cognitive simplicity and mobile payments.',
          status: 'FINALIST',
          recommendedAs: 'Top Score #1 (96/100)',
          voteCount: 42,
        }
      });
    }
    if (subVital) {
      await prisma.nomination.create({
        data: {
          id: 'nom-ux-vital',
          categoryId: 'cat-best-ux',
          submissionId: subVital.id,
          nomineeTitle: 'Telehealth Patient Portal UX',
          nomineeName: 'Anjali R.',
          description: 'Accessible elderly health vitals tracking with emergency assistance UX.',
          status: 'FINALIST',
          recommendedAs: 'Top Score #2 (91/100)',
          voteCount: 38,
        }
      });
    }
  }

  // Add finalists for Design Excellence if none
  const deNoms = await prisma.nomination.findMany({ where: { categoryId: 'cat-design-excellence' } });
  if (deNoms.length === 0) {
    const subWayfinder = await prisma.submission.findFirst({ where: { code: 'SUB-5390' } });
    if (subWayfinder) {
      await prisma.nomination.create({
        data: {
          id: 'nom-de-wayfinder',
          categoryId: 'cat-design-excellence',
          submissionId: subWayfinder.id,
          nomineeTitle: 'Wayfinder Modular Interface',
          nomineeName: 'Meera N.',
          description: 'Pixel-perfect typography, dark-mode design system, and responsive component tokens.',
          status: 'FINALIST',
          recommendedAs: 'Top Score #1 (95/100)',
          voteCount: 56,
        }
      });
    }
    await prisma.nomination.create({
      data: {
        id: 'nom-de-syntax',
        categoryId: 'cat-design-excellence',
        nomineeTitle: 'Syntax Design System',
        nomineeName: 'Aarav S.',
        description: 'Comprehensive tokenized UI system with strict contrast ratios and micro-interactions.',
        status: 'FINALIST',
        recommendedAs: 'Top Score #2 (92/100)',
        voteCount: 44,
      }
    });
  }

  // Add finalists for Hackathon if none
  const hkNoms = await prisma.nomination.findMany({ where: { categoryId: 'cat-hackathon' } });
  if (hkNoms.length === 0) {
    const teamParallel = await prisma.team.findFirst({ where: { name: 'Team Parallel' } });
    const teamPilots = await prisma.team.findFirst({ where: { name: 'Pixel Pilots' } });

    await prisma.nomination.create({
      data: {
        id: 'nom-hk-parallel',
        categoryId: 'cat-hackathon',
        nomineeTitle: 'Kerala AgroTech Marketplace',
        nomineeName: 'Team Parallel',
        description: 'Direct-to-consumer regional agriculture logistics and fair price index built in 48 hours.',
        status: 'FINALIST',
        recommendedAs: 'Top Score #1 (97/100)',
        voteCount: 78,
      }
    });

    await prisma.nomination.create({
      data: {
        id: 'nom-hk-pilots',
        categoryId: 'cat-hackathon',
        nomineeTitle: 'SolarGrid Realtime Monitor',
        nomineeName: 'Pixel Pilots',
        description: 'Community renewable energy micro-grid distribution ledger and IoT monitor.',
        status: 'FINALIST',
        recommendedAs: 'Top Score #2 (93/100)',
        voteCount: 65,
      }
    });
  }

  console.log('Nominees populated for all 4 categories!');
}

main().finally(() => prisma.$disconnect());
