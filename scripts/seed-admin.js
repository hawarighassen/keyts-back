import { config } from 'dotenv';
import { resolve } from 'path';
import { existsSync } from 'fs';

const dotenvPath = resolve(process.cwd(), '.env');
if (existsSync(dotenvPath)) {
  config({ path: dotenvPath });
}

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL not set');
    process.exit(1);
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const existing = await prisma.user.findFirst({
      where: { role: 'SUPER_ADMIN' },
      select: { id: true },
    });

    if (existing) {
      console.log(`Super admin already exists (id: ${existing.id}). Skipping seed.`);
      return;
    }

    const hashed = await bcrypt.hash('Admin123!', 12);
    const user = await prisma.user.create({
      data: {
        email: 'super@yubokits.com',
        password: hashed,
        name: 'Super Admin',
        role: 'SUPER_ADMIN',
      },
    });

    console.log(`✅ Super admin created: ${user.email} (id: ${user.id})`);
    console.log('   Login with: super@yubokits.com / Admin123!');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e) => {
  console.error('Seed failed:', e.message);
  process.exit(1);
});
