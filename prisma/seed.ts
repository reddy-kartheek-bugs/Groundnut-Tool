import { PrismaClient, ContactType, TenantStatus, Role, MembershipStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
    throw new Error(
      'Refusing to run demo database seed in production without ALLOW_PROD_SEED=true.'
    )
  }

  console.log('Seeding Groundnut SaaS database...')

  // 0. Ensure Primary Tenant Workspace
  const tenantId = process.env.SEED_TENANT_ID || 'tenant-primary-001'
  const tenant = await prisma.tenant.upsert({
    where: { id: tenantId },
    update: {
      status: TenantStatus.ACTIVE,
    },
    create: {
      id: tenantId,
      name: process.env.SEED_TENANT_NAME || 'Groundnut Demo Traders',
      slug: process.env.SEED_TENANT_SLUG || 'groundnut-demo',
      status: TenantStatus.ACTIVE,
      rawBagWeightKg: 43,
      processedBagWeightKg: 50,
    },
  })

  // Ensure a default storage room for the seeded tenant
  let mainGodown = await prisma.storageLocation.findFirst({
    where: { tenantId: tenant.id, name: 'Main Godown' },
  })
  if (!mainGodown) {
    mainGodown = await prisma.storageLocation.create({
      data: {
        tenantId: tenant.id,
        name: 'Main Godown',
        description: 'Primary business warehouse',
      },
    })
  }

  // 1. Seed Default Admin User & Workspace Membership
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@groundnut.com').toLowerCase()
  let adminUser = await prisma.user.findUnique({
    where: { email: adminEmail },
  })

  if (!adminUser) {
    const seedPassword = process.env.SEED_ADMIN_PASSWORD
    if (!seedPassword || seedPassword.length < 12) {
      throw new Error(
        'SEED_ADMIN_PASSWORD environment variable (min 12 characters) is required to seed an admin user.'
      )
    }
    const passwordHash = await bcrypt.hash(seedPassword, 12)
    adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        name: 'Business Owner',
        passwordHash,
        role: Role.ADMIN,
        isActive: true,
      },
    })
    console.log(`Created admin user: ${adminUser.email}`)
  } else {
    console.log(`Admin user already exists: ${adminEmail}`)
  }

  await prisma.tenantMember.upsert({
    where: {
      tenantId_userId: {
        tenantId: tenant.id,
        userId: adminUser.id,
      },
    },
    update: {
      role: Role.ADMIN,
      status: MembershipStatus.ACTIVE,
    },
    create: {
      tenantId: tenant.id,
      userId: adminUser.id,
      role: Role.ADMIN,
      status: MembershipStatus.ACTIVE,
    },
  })

  // 2. Seed Initial Demo Contacts scoped to tenant
  const sampleContacts: {
    name: string
    phone: string
    location: string
    contactType: ContactType
    notes: string
  }[] = [
    {
      name: 'Farmer Ramu',
      phone: '9876543210',
      location: 'Anantapur Village',
      contactType: 'FARMER',
      notes: 'Supplies raw groundnuts TMV-2 variety',
    },
    {
      name: 'Broker Suresh',
      phone: '9876543211',
      location: 'Kadiri Town',
      contactType: 'BROKER',
      notes: 'Key broker for surrounding village farmers',
    },
    {
      name: 'Trader Lakshmi Mills',
      phone: '9876543212',
      location: 'Hindupur',
      contactType: 'TRADER',
      notes: 'Buys processed kernels and sells raw stock',
    },
    {
      name: 'Customer Ravi Traders',
      phone: '9876543213',
      location: 'Bengaluru Market',
      contactType: 'CUSTOMER',
      notes: 'B2B credit customer for Grade A groundnut kernels',
    },
    {
      name: 'Venkatesh Groundnuts',
      phone: '9876543214',
      location: 'Dharmavaram',
      contactType: 'BOTH',
      notes: 'Both supplies raw stock and purchases processed grades',
    },
  ]

  for (const c of sampleContacts) {
    const existing = await prisma.contact.findFirst({
      where: { tenantId: tenant.id, name: c.name },
    })
    if (!existing) {
      await prisma.contact.create({
        data: {
          ...c,
          tenantId: tenant.id,
        },
      })
      console.log(`Created contact: ${c.name} (${c.contactType})`)
    }
  }

  // 3. Seed Demo Purchases scoped to tenant
  const farmerRamu = await prisma.contact.findFirst({ where: { tenantId: tenant.id, name: 'Farmer Ramu' } })
  const brokerSuresh = await prisma.contact.findFirst({ where: { tenantId: tenant.id, name: 'Broker Suresh' } })
  const traderLakshmi = await prisma.contact.findFirst({ where: { tenantId: tenant.id, name: 'Trader Lakshmi Mills' } })

  if (farmerRamu && brokerSuresh && traderLakshmi) {
    const purchaseCount = await prisma.purchase.count({ where: { tenantId: tenant.id } })
    if (purchaseCount === 0) {
      // Purchase 1: Direct from Farmer Ramu (Partial payment, auto-creates task)
      // 4,300 kg / 43 kg = 100 bags @ ₹5,000/bag = ₹5,00,000. Paid ₹2,00,000, Due ₹3,00,000.
      const p1 = await prisma.purchase.create({
        data: {
          tenantId: tenant.id,
          purchaseNumber: 'P-00001',
          supplierId: farmerRamu.id,
          sourceType: 'DIRECT_FARMER',
          variety: 'TMV-2',
          stockState: 'RAW',
          storageLocationId: mainGodown.id,
          totalWeightKg: 4300,
          referenceBagWeightKg: 43,
          equivalentBags: 100,
          ratePerBag: 5000,
          totalAmount: 500000,
          amountPaid: 200000,
          amountDue: 300000,
          paymentStatus: 'PARTIAL',
          notes: 'Patti Ref #104 - Direct purchase from Ramu field',
          payments: {
            create: [
              {
                tenantId: tenant.id,
                amount: 200000,
                paymentMethod: 'CASH',
                notes: 'Advance cash payment at weighment',
              },
            ],
          },
          tasks: {
            create: [
              {
                tenantId: tenant.id,
                title: `Pay balance ₹3,00,000 to ${farmerRamu.name}`,
                description: 'Remaining payment for Purchase P-00001 (100 bags TMV-2)',
                taskType: 'PAY_SUPPLIER',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                priority: 'HIGH',
                status: 'PENDING',
                relatedContactId: farmerRamu.id,
              },
            ],
          },
        },
      })
      await prisma.stock.create({
        data: {
          tenantId: tenant.id,
          storageLocationId: mainGodown.id,
          variety: 'TMV-2',
          quantityKg: 4300,
          equivalentBags: 100,
          referenceBagWeightKg: 43,
          status: 'RAW',
          sourcePurchaseId: p1.id,
        },
      })
      console.log(`Created sample purchase P-00001: ₹${p1.totalAmount} (Due: ₹${p1.amountDue})`)

      // Purchase 2: Via Broker Suresh
      // 2,150 kg / 43 kg = 50 bags @ ₹4,800/bag = ₹2,40,000. Fully paid.
      const p2 = await prisma.purchase.create({
        data: {
          tenantId: tenant.id,
          purchaseNumber: 'P-00002',
          supplierId: farmerRamu.id,
          sourceType: 'BROKER',
          brokerId: brokerSuresh.id,
          variety: 'K6 (Kadiri-6)',
          stockState: 'RAW',
          storageLocationId: mainGodown.id,
          totalWeightKg: 2150,
          referenceBagWeightKg: 43,
          equivalentBags: 50,
          ratePerBag: 4800,
          totalAmount: 240000,
          amountPaid: 240000,
          amountDue: 0,
          paymentStatus: 'PAID',
          notes: 'Patti Ref #108 - Brokered deal by Suresh',
          payments: {
            create: [
              {
                tenantId: tenant.id,
                amount: 240000,
                paymentMethod: 'BANK_TRANSFER',
                notes: 'Full payment settled via UPI/Bank transfer',
              },
            ],
          },
        },
      })
      await prisma.stock.create({
        data: {
          tenantId: tenant.id,
          storageLocationId: mainGodown.id,
          variety: 'K6 (Kadiri-6)',
          quantityKg: 2150,
          equivalentBags: 50,
          referenceBagWeightKg: 43,
          status: 'RAW',
          sourcePurchaseId: p2.id,
        },
      })
      console.log(`Created sample purchase P-00002: ₹${p2.totalAmount} (PAID)`)
    }
  }

  console.log('Seeding completed successfully!')
}

main()
  .catch((e) => {
    console.error('Seeding error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

