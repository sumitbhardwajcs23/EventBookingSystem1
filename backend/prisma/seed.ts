import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@example.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'ChangeMe123';
  const bcryptCost = Number(process.env.BCRYPT_COST ?? '10');
  const passwordHash = await bcrypt.hash(adminPassword, bcryptCost);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN' },
    create: {
      name: 'StagePass Admin',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    },
  });

  const categories = [
    { slug: 'concert', name: 'Music & Concerts', isActive: true, sortOrder: 1 },
    { slug: 'sports', name: 'Sports', isActive: true, sortOrder: 2 },
    { slug: 'theatre', name: 'Theatre', isActive: true, sortOrder: 3 },
    { slug: 'comedy', name: 'Comedy', isActive: true, sortOrder: 4 },
    { slug: 'conference', name: 'Conferences', isActive: true, sortOrder: 5 },
    { slug: 'festivals', name: 'Festivals', isActive: true, sortOrder: 6 },
    { slug: 'workshops', name: 'Workshops', isActive: true, sortOrder: 7 },
    { slug: 'arts', name: 'Arts & Culture', isActive: true, sortOrder: 8 },
  ];

  for (const cat of categories) {
    await prisma.eventCategoryConfig.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, isActive: cat.isActive, sortOrder: cat.sortOrder },
      create: cat,
    });
  }

  console.log(
    `Seeded admin (${admin.email}) and ${categories.length} categories cleanly with zero demo events or promotions.`,
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
