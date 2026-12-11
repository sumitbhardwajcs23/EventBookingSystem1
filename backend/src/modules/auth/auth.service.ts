import type { UserRole } from '../../domain/types';
import type { UserRepository } from './auth.repository';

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

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn: string,
    private readonly bcryptCost: number,
  ) {}

  async register(_input: RegisterInput): Promise<{ user: PublicUser }> {
    throw new Error('Not implemented');
  }

  async login(_input: LoginInput): Promise<AuthTokenResult> {
    throw new Error('Not implemented');
  }
}
