import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding demo data...')

  // Platform
  const platform = await prisma.platform.upsert({
    where: { id: 'demo-platform' },
    update: {},
    create: { id: 'demo-platform', name: 'PayrollOS Demo' },
  })

  // Reseller
  const reseller = await prisma.reseller.upsert({
    where: { id: 'demo-reseller' },
    update: {},
    create: { id: 'demo-reseller', platformId: platform.id, name: 'Demo Reseller' },
  })

  // Company
  const company = await prisma.company.upsert({
    where: { id: 'demo-company' },
    update: {},
    create: {
      id: 'demo-company',
      resellerId: reseller.id,
      name: 'Demo Company',
      countryCode: 'PH',
      timezone: 'Asia/Manila',
      currency: 'PHP',
    },
  })

  // Super Admin
  const superAdminPassword = await bcrypt.hash('Admin123!', 10)
  await prisma.user.upsert({
    where: { email: 'superadmin@demo.com' },
    update: {},
    create: {
      email: 'superadmin@demo.com',
      hashedPassword: superAdminPassword,
      role: 'SUPER_ADMIN',
    },
  })

  // Company Admin
  const adminPassword = await bcrypt.hash('Admin123!', 10)
  await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      email: 'admin@demo.com',
      hashedPassword: adminPassword,
      role: 'COMPANY_ADMIN',
      companyId: company.id,
    },
  })

  console.log('✅ Demo seeding complete!')
  console.log('   Super Admin: superadmin@demo.com / Admin123!')
  console.log('   Company Admin: admin@demo.com / Admin123!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
