const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, profilePicture: true, avatarInitials: true }
  });
  console.log(users);
  await prisma.$disconnect();
}
main();
