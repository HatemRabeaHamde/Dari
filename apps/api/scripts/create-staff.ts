/**
 * Creates or updates a staff account.
 *   STAFF_PASSWORD='…' pnpm staff:create someone@dari.com "Samira"
 * The password comes from the environment, not argv, so it stays out of shell history and `ps`.
 */
import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const [email, name] = process.argv.slice(2);
const password = process.env.STAFF_PASSWORD;
if (!email || !password) {
  console.error('Usage: STAFF_PASSWORD=… pnpm staff:create <email> [name]');
  process.exit(1);
}
if (password.length < 12) {
  console.error('Use a password of at least 12 characters.');
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const passwordHash = await new PasswordHasher().hash(password);
const user = await prisma.user.upsert({
  where: { email: email.toLowerCase() },
  update: { passwordHash, role: 'staff', ...(name && { name }) },
  create: { email: email.toLowerCase(), name, passwordHash, role: 'staff' },
});
console.log(`Staff account ready: ${user.email} (${user.id})`);
await prisma.$disconnect();
