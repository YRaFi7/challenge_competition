const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('=== STEP 1: Inspecting current database state ===');
  const tables = await prisma.$queryRawUnsafe(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename != '_prisma_migrations' ORDER BY tablename;"
  );

  const beforeCounts = {};
  for (const t of tables) {
    const res = await prisma.$queryRawUnsafe(`SELECT count(*)::int as count FROM "${t.tablename}";`);
    beforeCounts[t.tablename] = res[0].count;
  }
  console.log('Row counts before purge:');
  console.table(beforeCounts);

  const adminUsers = await prisma.user.findMany({
    where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] } },
    select: { id: true, email: true, name: true, role: true, accountStatus: true }
  });
  console.log(`Found ${adminUsers.length} admin user(s) to preserve:`, adminUsers);

  if (adminUsers.length === 0) {
    throw new Error('CRITICAL: No admin user found in database! Aborting to avoid removing all users.');
  }

  console.log('\n=== STEP 2: Truncating all non-User tables ===');
  const nonUserTables = tables
    .map(t => t.tablename)
    .filter(name => name !== 'User')
    .map(name => `"${name}"`);

  if (nonUserTables.length > 0) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${nonUserTables.join(', ')} CASCADE;`);
    console.log(`Successfully truncated ${nonUserTables.length} tables with CASCADE.`);
  }

  console.log('\n=== STEP 3: Removing non-admin users from User table ===');
  const deleteResult = await prisma.user.deleteMany({
    where: {
      role: { notIn: ['SUPER_ADMIN', 'ADMIN'] }
    }
  });
  console.log(`Removed ${deleteResult.count} non-admin user(s).`);

  console.log('\n=== STEP 4: Verifying final database state ===');
  const afterCounts = {};
  let unexpectedData = false;

  for (const t of tables) {
    const res = await prisma.$queryRawUnsafe(`SELECT count(*)::int as count FROM "${t.tablename}";`);
    const count = res[0].count;
    afterCounts[t.tablename] = count;

    if (t.tablename === 'User') {
      if (count !== adminUsers.length) {
        console.error(`❌ User table has ${count} rows (expected ${adminUsers.length})!`);
        unexpectedData = true;
      }
    } else {
      if (count > 0) {
        console.error(`❌ Table "${t.tablename}" has ${count} rows (expected 0)!`);
        unexpectedData = true;
      }
    }
  }

  console.log('Row counts after purge:');
  console.table(afterCounts);

  const remainingUsers = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, accountStatus: true, createdAt: true }
  });
  console.log('Remaining User(s) in database:', remainingUsers);

  if (!unexpectedData) {
    console.log('\n✅ SUCCESS: All data removed from database except admin login details.');
  } else {
    console.error('\n⚠️ WARNING: Some tables still contain unexpected data.');
    process.exitCode = 1;
  }
}

main()
  .catch((e) => {
    console.error('Error during cleanup:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
