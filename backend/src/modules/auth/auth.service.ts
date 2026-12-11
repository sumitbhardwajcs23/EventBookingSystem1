import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { ConflictError, UnauthorizedError } from '../../domain/errors';
import type { UserRole } from '../../domain/types';
import type { UserRecord, UserRepository } from './auth.repository';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthTokenResult {
  token: string;
  expiresIn: number;
  user: PublicUser;
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function parseExpiresInSeconds(expiresIn: string): number {
  const trimmed = expiresIn.trim();
  const match = /^(\d+)([smhd])?$/i.exec(trimmed);
  if (!match || !match[1]) {
    return 3600;
  }
  const value = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };
  return value * (multipliers[unit] ?? 1);
}

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn: string,
    private readonly bcryptCost: number,
  ) {}

  async register(input: RegisterInput): Promise<{ user: PublicUser }> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists.', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, this.bcryptCost);
    const created = await this.userRepository.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: 'USER',
    });

    return { user: toPublicUser(created) };
  }

  async login(input: LoginInput): Promise<AuthTokenResult> {
    const email = input.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const expiresInSeconds = parseExpiresInSeconds(this.jwtExpiresIn);
    const token = jwt.sign(
      { sub: user.id, role: user.role },
      this.jwtSecret,
      { algorithm: 'HS256', expiresIn: expiresInSeconds },
    );

    return {
      token,
      expiresIn: expiresInSeconds,
      user: toPublicUser(user),
    };
  }
}
