const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
  const noms = await p.nomination.findMany({ include: { category: true, submission: true } });
  console.log('Nominations count:', noms.length);
  for (const n of noms) {
    console.log({ id: n.id, status: n.status, recommendedAs: n.recommendedAs, nomineeName: n.nomineeName, subTitle: n.submission?.title });
  }
}
main().catch(console.error).finally(() => p.$disconnect());
