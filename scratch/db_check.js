const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const count = await prisma.defect.count()
  console.log('Defect Count:', count)
  const bugs = await prisma.defect.findMany()
  console.log('Bugs:', JSON.stringify(bugs, null, 2))
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
