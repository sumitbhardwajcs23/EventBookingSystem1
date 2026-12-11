import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { UserRole } from '../../src/domain/types';

export interface TestActor {
  id: string;
  email: string;
  role: UserRole;
  token: string;
}

export async function createTestActor(
  prisma: PrismaClient,
  options: { name?: string; email: string; password?: string; role?: UserRole },
): Promise<TestActor> {
  const passwordHash = await bcrypt.hash(options.password ?? 'Password1', 10);
  const role: UserRole = options.role ?? 'USER';
  const user = await prisma.user.create({
    data: {
      name: options.name ?? (role === 'ADMIN' ? 'Admin User' : 'Test User'),
      email: options.email.toLowerCase(),
      passwordHash,
      role,
    },
  });

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET!,
    { algorithm: 'HS256', expiresIn: '1h' },
  );

  return {
    id: user.id,
    email: user.email,
    role: user.role,
    token,
  };
}
