import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

interface SeedEventInput {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  address: string;
  city: string;
  category: string;
  imageUrl: string;
  isFeatured: boolean;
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
      name: 'StagePass Admin',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    },
  });

  const categories = [
    { slug: 'concert', name: 'Concerts', sortOrder: 1 },
    { slug: 'sports', name: 'Sports', sortOrder: 2 },
    { slug: 'theatre', name: 'Theatre', sortOrder: 3 },
    { slug: 'conference', name: 'Conferences', sortOrder: 4 },
    { slug: 'movies', name: 'Movies & Shows', sortOrder: 5 },
    { slug: 'arts', name: 'Arts & Culture', sortOrder: 6 },
    { slug: 'others', name: 'Others', sortOrder: 7 },
  ];

  for (const cat of categories) {
    await prisma.eventCategoryConfig.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: { ...cat, isActive: true },
    });
  }

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const sampleEvents: SeedEventInput[] = [
    {
      eventCode: 'CON-001',
      name: 'Indie Rock Night',
      description:
        'An electric open-air indie rock showcase featuring top touring bands, festival acoustics, and panoramic stadium lighting.',
      venue: 'Jawaharlal Nehru Stadium',
      address: 'Bhishma Pitamah Marg, Pragati Vihar, New Delhi 110003',
      city: 'Delhi',
      category: 'concert',
      imageUrl: '/images/event-concert.jpg',
      isFeatured: true,
      eventDate: new Date(now + 9 * day),
      priceCents: 99900,
      totalSeats: 200,
      seatsAvailable: 10,
    },
    {
      eventCode: 'CNF-001',
      name: 'DevSummit 2027',
      description:
        'India’s premier full-stack & AI engineering summit with keynote sessions, live architecture workshops, and networking.',
      venue: 'Bharat Mandapam',
      address: 'Pragati Maidan, New Delhi 110001',
      city: 'Delhi',
      category: 'conference',
      imageUrl: '/images/event-conference.jpg',
      isFeatured: true,
      eventDate: new Date(now + 21 * day),
      priceCents: 149900,
      totalSeats: 500,
      seatsAvailable: 340,
    },
    {
      eventCode: 'SPT-001',
      name: 'Premier Cricket Derby',
      description:
        'High-stakes floodlit T20 derby clash under the iconic Eden Gardens skyline with fan zones and hospitality.',
      venue: 'Eden Gardens',
      address: 'Maidan, B.B.D. Bagh, Kolkata 700021',
      city: 'Kolkata',
      category: 'sports',
      imageUrl: '/images/event-sports.jpg',
      isFeatured: true,
      eventDate: new Date(now + 30 * day),
      priceCents: 79900,
      totalSeats: 1000,
      seatsAvailable: 680,
    },
    {
      eventCode: 'THR-001',
      name: 'The Last Act',
      description:
        'An acclaimed contemporary stage drama exploring memory, ambition, and family in an intimate heritage theatre setting.',
      venue: 'Prithvi Theatre',
      address: '20 Janki Kutir, Juhu Church Road, Mumbai 400049',
      city: 'Mumbai',
      category: 'theatre',
      imageUrl: '/images/event-theatre.jpg',
      isFeatured: true,
      eventDate: new Date(now + 15 * day),
      priceCents: 59900,
      totalSeats: 120,
      seatsAvailable: 88,
    },
    {
      eventCode: 'CON-002',
      name: 'Sufi Evening',
      description:
        'A soulful acoustic night of Sufi poetry, classical vocals, harmonium, and tabla in warm golden stage ambiance.',
      venue: 'Kamani Auditorium',
      address: '1 Copernicus Marg, Mandi House, New Delhi 110001',
      city: 'Delhi',
      category: 'concert',
      imageUrl: '/images/event-sufi.jpg',
      isFeatured: true,
      eventDate: new Date(now + 18 * day),
      priceCents: 74900,
      totalSeats: 100,
      seatsAvailable: 42,
    },
    {
      eventCode: 'MOV-001',
      name: 'Symphonic Cinema Live',
      description:
        'Iconic film scores performed live with synchronized wide-screen visuals and surround concert sound.',
      venue: 'NCPA Tata Theatre',
      address: 'Nariman Point, Mumbai 400021',
      city: 'Mumbai',
      category: 'movies',
      imageUrl: '/images/event-theatre.jpg',
      isFeatured: false,
      eventDate: new Date(now + 25 * day),
      priceCents: 119900,
      totalSeats: 180,
      seatsAvailable: 145,
    },
    {
      eventCode: 'ART-001',
      name: 'Modern Light & Culture Expo',
      description:
        'Curated contemporary art installations, interactive projection galleries, and live cultural showcases.',
      venue: 'Bangalore International Centre',
      address: 'Domlur II Stage, Bengaluru 560071',
      city: 'Bengaluru',
      category: 'arts',
      imageUrl: '/images/event-conference.jpg',
      isFeatured: false,
      eventDate: new Date(now + 28 * day),
      priceCents: 64900,
      totalSeats: 150,
      seatsAvailable: 112,
    },
  ];

  if (process.env.NODE_ENV !== 'production') {
    sampleEvents.push(
      {
        eventCode: 'SOL-001',
        name: 'Midnight Jazz Session',
        description: 'Sold-out intimate late-night jazz quartet performance.',
        venue: 'Blue Frog Lounge',
        address: 'Lower Parel, Mumbai 400013',
        city: 'Mumbai',
        category: 'concert',
        imageUrl: '/images/event-sufi.jpg',
        isFeatured: false,
        eventDate: new Date(now + 12 * day),
        priceCents: 120000,
        totalSeats: 50,
        seatsAvailable: 0,
      },
      {
        eventCode: 'SOON-001',
        name: 'Express Tech Meetup',
        description: 'Quick developer lightning talks starting shortly.',
        venue: 'Cyber Hub Amphitheatre',
        address: 'DLF Phase 2, Gurugram 122002',
        city: 'Gurugram',
        category: 'conference',
        imageUrl: '/images/event-conference.jpg',
        isFeatured: false,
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
      update: {
        description: event.description,
        address: event.address,
        city: event.city,
        imageUrl: event.imageUrl,
        isFeatured: event.isFeatured,
      },
      create: {
        ...event,
        createdBy: admin.id,
      },
    });
  }

  console.log(`Seeded admin (${admin.email}), ${categories.length} categories, and ${sampleEvents.length} events.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
