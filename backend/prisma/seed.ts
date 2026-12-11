import { PrismaClient, type Category } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

interface SeedEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  eventDate: Date;
  priceCents: number;
  totalSeats: number;
  seatsAvailable: number;
}

async function main(): Promise<void> {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@example.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'ChangeMe123';
  const bcryptCost = Number(process.env.BCRYPT_COST ?? '10');
  const passwordHash = await bcrypt.hash(adminPassword, bcryptCost);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN' },
    create: {
      name: 'Event Admin',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    },
  });

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const sampleEvents: SeedEventInput[] = [
    {
      eventCode: 'CON-001',
      name: 'Indie Rock Night',
      venue: 'JLN Stadium, Delhi',
      category: 'concert',
      eventDate: new Date(now + 14 * day),
      priceCents: 149900,
      totalSeats: 200,
      seatsAvailable: 200,
    },
    {
      eventCode: 'CNF-001',
      name: 'DevSummit 2027',
      venue: 'Bharat Mandapam, Delhi',
      category: 'conference',
      eventDate: new Date(now + 21 * day),
      priceCents: 499900,
      totalSeats: 500,
      seatsAvailable: 500,
    },
    {
      eventCode: 'SPT-001',
      name: 'Premier Cricket Derby',
      venue: 'Eden Gardens, Kolkata',
      category: 'sports',
      eventDate: new Date(now + 30 * day),
      priceCents: 250000,
      totalSeats: 1000,
      seatsAvailable: 1000,
    },
    {
      eventCode: 'THR-001',
      name: 'The Last Act',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      eventDate: new Date(now + 10 * day),
      priceCents: 80000,
      totalSeats: 120,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CON-002',
      name: 'Sufi Evening',
      venue: 'Kamani Auditorium, Delhi',
      category: 'concert',
      eventDate: new Date(now + 7 * day),
      priceCents: 99900,
      totalSeats: 10,
      seatsAvailable: 8,
    },
  ];

  if (process.env.NODE_ENV !== 'production') {
    sampleEvents.push(
      {
        eventCode: 'SOL-001',
        name: 'Midnight Jazz Session',
        venue: 'Blue Frog, Mumbai',
        category: 'concert',
        eventDate: new Date(now + 12 * day),
        priceCents: 120000,
        totalSeats: 50,
        seatsAvailable: 0,
      },
      {
        eventCode: 'SOON-001',
        name: 'Express Tech Meetup',
        venue: 'Cyber Hub, Gurugram',
        category: 'conference',
        eventDate: new Date(now + 3 * 60 * 1000),
        priceCents: 49900,
        totalSeats: 40,
        seatsAvailable: 40,
      },
    );
  }

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: {
        ...event,
        createdBy: admin.id,
      },
    });
  }

  console.log(`Seeded admin (${admin.email}) and ${sampleEvents.length} events.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
