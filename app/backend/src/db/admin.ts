import { randomUUID } from 'crypto';
import { sql } from 'drizzle-orm';
import { hashPassword } from '../lib/password.js';
import { nowIso } from '../lib/time.js';
import { db } from './index.js';
import { users } from './schema.js';
import env from '../config/env.js';

export async function createAdminUser() {
  const email = env.ADMIN_EMAIL;
  const password = env.ADMIN_PASSWORD;

  if (env.NODE_ENV !== 'production' && password === 'ChangeMe1234!') {
    console.warn('[seed] using the default ADMIN_PASSWORD; set ADMIN_EMAIL/ADMIN_PASSWORD before deploying');
  }

  // const parsed = PasswordSchema.safeParse(password);
  // if (!parsed.success) {
  //   throw new Error(
  //     `ADMIN_PASSWORD does not satisfy the password policy: ${parsed.error.issues[0]?.message}`,
  //   );
  // }

  console.log('[seed] creating admin user');

  const now = nowIso();
  const [row] = await db
    .insert(users)
    .values({
      id: randomUUID(),
      firstName: 'Juan',
      lastName: 'Admin',
      email,
      passwordHash: await hashPassword(password),
      role: 'admin',
      isActive: true,
      tokenVersion: 0,
      phoneNumber: '+15550100000',
      birthDate: '1990-01-01',
      createdAt: new Date(now),
      lastUpdated: new Date(now),
    })
    .onConflictDoUpdate({
      target: users.email,
      set: {
        passwordHash: sql`excluded.password_hash`,
        role: sql`excluded.role`,
        isActive: true,
        lastUpdated: sql`excluded.last_updated`,
      },
    })
    .returning();

  console.log('[seed] admin user successfully created');
}