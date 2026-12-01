const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('--- 1. Querying tables to truncate ---');
  const tables = await prisma.$queryRawUnsafe(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename != '_prisma_migrations';`
  );

  console.log(`Found ${tables.length} tables in database.`);

  if (tables.length > 0) {
    const tableList = tables.map((t) => `"${t.tablename}"`).join(', ');
    console.log('Truncating tables with CASCADE...');
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tableList} CASCADE;`);
    console.log('All tables successfully truncated and cleared!');
  }

  console.log('--- 2. Creating single Admin account ---');
  const passwordHash = await bcrypt.hash('Admin@123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@gmail.com',
      passwordHash: passwordHash,
      name: 'Admin',
      firstName: 'System',
      lastName: 'Administrator',
      role: 'SUPER_ADMIN',
      accountStatus: 'ACTIVE',
      avatarInitials: 'AD',
    },
  });

  console.log('Admin account created successfully:', {
    id: admin.id,
    email: admin.email,
    role: admin.role,
    status: admin.accountStatus,
  });

  console.log('--- 3. Verifying password check ---');
  const match = await bcrypt.compare('Admin@123', admin.passwordHash);
  console.log('Password verification check ("Admin@123"):', match ? 'PASSED ✅' : 'FAILED ❌');

  console.log('--- 4. Checking table row counts ---');
  const counts = {
    users: await prisma.user.count(),
    participantProfiles: await prisma.participantProfile.count(),
    judgeProfiles: await prisma.judgeProfile.count(),
    challenges: await prisma.challenge.count(),
    hackathons: await prisma.hackathon.count(),
    teams: await prisma.team.count(),
    submissions: await prisma.submission.count(),
    evaluations: await prisma.evaluation.count(),
    nominations: await prisma.nomination.count(),
    votes: await prisma.vote.count(),
    winners: await prisma.winner.count(),
    complaints: await prisma.complaint.count(),
    notifications: await prisma.notification.count(),
  };

  console.log('Row counts across database:');
  console.table(counts);

  if (counts.users === 1 && Object.entries(counts).filter(([k]) => k !== 'users').every(([, v]) => v === 0)) {
    console.log('✅ DATABASE IS COMPLETELY CLEAN WITH ONLY THE SINGLE ADMIN USER!');
  } else {
    console.warn('⚠️ Warning: non-zero counts detected in some tables');
  }
}

main()
  .catch((e) => {
    console.error('Error during cleanup and admin setup:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
