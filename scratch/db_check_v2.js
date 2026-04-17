const { PrismaClient } = require('../prisma/client-v3')
const prisma = new PrismaClient()

async function main() {
  console.log('Available models:', Object.keys(prisma).filter(k => !k.startsWith('_') && !k.startsWith('$')))
  try {
    const count = await prisma.defect.count()
    console.log('Defect Count:', count)
  } catch (e) {
    console.error('Defect access failed:', e.message)
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
