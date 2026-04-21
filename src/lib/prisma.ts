import { PrismaClient } from '@prisma/client'

const prismaClientSingleton = () => {
  return new PrismaClient()
}

// FORCE FRESH INSTANCE TO PICK UP SCHEMA CHANGES
const prisma = prismaClientSingleton()

export default prisma
