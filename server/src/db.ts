import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';

const connectionString = process.env['DATABASE_URL'];
if (!connectionString) {
  throw new Error('DATABASE_URL is missing. Copy server/.env.example to server/.env and fill it in.');
}

export const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
