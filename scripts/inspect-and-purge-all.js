const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('--- Checking current database state ---');
  const tables = await prisma.$queryRawUnsafe(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename != '_prisma_migrations';`
  );

  const beforeCounts = {};
  for (const t of tables) {
    const res = await prisma.$queryRawUnsafe(`SELECT count(*)::int as count FROM "${t.tablename}";`);
    if (res[0].count > 0) {
      beforeCounts[t.tablename] = res[0].count;
    }
  }
  console.log('Tables with rows before purge:', beforeCounts);

  console.log('--- Purging ALL tables ---');
  const allTableNames = tables.map((t) => `"${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${allTableNames} CASCADE;`);
  console.log('All tables truncated successfully.');

  console.log('--- Inserting clean Admin user ---');
  const passwordHash = await bcrypt.hash('Admin@123', 10);

  // Single admin with only essential credentials
  const admin = await prisma.user.create({
    data: {
      email: 'admin@gmail.com',
      passwordHash: passwordHash,
      name: 'Admin',
      role: 'SUPER_ADMIN',
      accountStatus: 'ACTIVE',
      avatarInitials: 'AD',
    },
  });

  console.log('Admin user recreated:', {
    id: admin.id,
    email: admin.email,
    role: admin.role,
  });

  console.log('--- Verifying counts across all tables ---');
  let nonZeroCount = 0;
  for (const t of tables) {
    const res = await prisma.$queryRawUnsafe(`SELECT count(*)::int as count FROM "${t.tablename}";`);
    const count = res[0].count;
    if (t.tablename === 'User') {
      if (count !== 1) {
        console.error(`User table has ${count} rows (expected 1)!`);
        nonZeroCount++;
      } else {
        console.log(`User: 1 (admin@gmail.com)`);
      }
    } else {
      if (count > 0) {
        console.error(`Table ${t.tablename} has ${count} rows (expected 0)!`);
        nonZeroCount++;
      }
    }
  }

  if (nonZeroCount === 0) {
    console.log('✅ ALL TABLES ARE 100% EMPTY EXCEPT ADMIN CREDENTIALS.');
  } else {
    console.error(`❌ Found ${nonZeroCount} tables with unexpected row counts.`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
