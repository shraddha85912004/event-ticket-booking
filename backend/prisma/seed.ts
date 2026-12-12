import 'dotenv/config';
import { Prisma, PrismaClient, Role } from '@prisma/client';
import { imageUrlSchema } from '../src/modules/events/imageUrl';
import { hashPassword } from '../src/utils/password';

const prisma = new PrismaClient();
const WITH_IMAGES = process.env.SEED_DEMO_IMAGES !== 'false';
const posterImage = (file: string) => (WITH_IMAGES ? imageUrlSchema.parse(`/events/${file}`) : null);

// Demo credentials for local development only.
const DEMO_USERS = [
  { name: 'Eventora Admin', email: 'admin@eventora.dev', password: 'Admin@12345', role: Role.ADMIN },
  { name: 'Demo User', email: 'user@eventora.dev', password: 'User@12345', role: Role.USER },
];

const at = (daysAhead: number, hourUtc: number, minuteUtc = 0): Date => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(hourUtc, minuteUtc, 0, 0);
  return date;
};

const DEMO_EVENTS: Prisma.EventCreateInput[] = [
  {
    code: 'MONSOON-LIVE',
    name: 'Monsoon Sessions: Indie Live',
    venue: 'Jio World Garden, Mumbai',
    category: 'concert',
    startsAt: at(12, 13, 30),
    price: 149_900,
    seatsAvailable: 500,
    imageUrl: posterImage('indie-concert.jpg'),
  },
  {
    code: 'JAZZ-STARS',
    name: 'Jazz Under the Stars',
    venue: 'NCPA Garden, Mumbai',
    category: 'concert',
    startsAt: at(26, 14, 0),
    price: 99_900,
    seatsAvailable: 250,
    imageUrl: posterImage('jazz-night.jpg'),
  },
  {
    code: 'DEVSUMMIT-27',
    name: 'Eventora DevSummit 2027',
    venue: 'Bangalore International Centre, Bengaluru',
    category: 'conference',
    startsAt: at(35, 3, 30),
    price: 499_900,
    seatsAvailable: 300,
    imageUrl: posterImage('dev-summit.jpg'),
  },
  {
    code: 'CRICKET-FINAL',
    name: 'Premier Cricket League Final',
    venue: 'Wankhede Stadium, Mumbai',
    category: 'sports',
    startsAt: at(20, 13, 30),
    price: 250_000,
    seatsAvailable: 800,
    imageUrl: posterImage('cricket-final.jpg'),
  },
  {
    code: 'SUNRISE-10K',
    name: 'Sunrise 10K Run',
    venue: 'Marine Drive, Mumbai',
    category: 'sports',
    startsAt: at(15, 0, 30),
    price: 80_000,
    seatsAvailable: 1_000,
    imageUrl: posterImage('sunrise-run.jpg'),
  },
  {
    code: 'CURTAIN-CALL',
    name: 'The Last Curtain Call',
    venue: 'Prithvi Theatre, Mumbai',
    category: 'theatre',
    startsAt: at(9, 14, 0),
    price: 60_000,
    seatsAvailable: 40,
    imageUrl: posterImage('curtain-call.jpg'),
  },
];

async function seedUsers() {
  for (const { password, ...user } of DEMO_USERS) {
    const passwordHash = await hashPassword(password);
    await prisma.user.upsert({
      where: { email: user.email },
      create: { ...user, passwordHash },
      update: { ...user, passwordHash },
    });
  }
}

async function seedEvents() {
  const codes = DEMO_EVENTS.map((event) => event.code);
  await prisma.$transaction([
    prisma.booking.deleteMany({ where: { event: { code: { in: codes } } } }),
    ...DEMO_EVENTS.map((event) =>
      prisma.event.upsert({ where: { code: event.code }, create: event, update: event }),
    ),
  ]);
}

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to seed well-known demo credentials in production');
  }

  await seedUsers();
  await seedEvents();

  console.log(
    `Seeded ${DEMO_USERS.length} users and ${DEMO_EVENTS.length} events (${WITH_IMAGES ? 'with' : 'without'} demo images).`,
  );
  for (const { role, email, password } of DEMO_USERS) {
    console.log(`  ${role.padEnd(5)} ${email} / ${password}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
