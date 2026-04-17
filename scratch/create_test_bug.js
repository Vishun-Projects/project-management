const { PrismaClient } = require('../prisma/client-v3')
const prisma = new PrismaClient()

async function main() {
  const bug = await prisma.defect.create({
    data: {
      shortId: 'DEF-TEST-001',
      title: 'Manual Test Bug',
      severity: 'Critical',
      status: 'New',
      description: 'Test description'
    }
  })
  console.log('Created Bug:', bug)
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
