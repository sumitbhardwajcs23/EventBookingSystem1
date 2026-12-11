import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { ConflictError, UnauthorizedError } from '../../src/domain/errors';
import type { CreateUserInput, UserRecord, UserRepository } from '../../src/modules/auth/auth.repository';
import { AuthService } from '../../src/modules/auth/auth.service';

class InMemoryUserRepository implements UserRepository {
  public readonly users: UserRecord[] = [];

  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.toLowerCase();
    return this.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    const record: UserRecord = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date(),
    };
    this.users.push(record);
    return record;
  }
}

describe('AuthService', () => {
  const jwtSecret = 'unit-test-secret-at-least-32-chars-long';
  let userRepo: InMemoryUserRepository;
  let authService: AuthService;

  beforeEach(() => {
    userRepo = new InMemoryUserRepository();
    authService = new AuthService(userRepo, jwtSecret, '1h', 10);
  });

  describe('register', () => {
    it('hashes the password with bcrypt, normalizes email to lowercase, forces USER role, and omits passwordHash', async () => {
      const result = await authService.register({
        name: 'Asha Rao',
        email: 'Asha.Rao@Example.COM',
        password: 'Password1',
      });

      expect(result.user).toEqual({
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha.rao@example.com',
        role: 'USER',
      });
      expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();

      const stored = await userRepo.findByEmail('asha.rao@example.com');
      expect(stored).not.toBeNull();
      expect(stored!.passwordHash).not.toBe('Password1');
      expect(stored!.passwordHash.startsWith('$2')).toBe(true);
      expect(stored!.role).toBe('USER');
    });

    it('rejects duplicate email regardless of case with 409 EMAIL_EXISTS', async () => {
      await authService.register({
        name: 'Asha Rao',
        email: 'asha@example.com',
        password: 'Password1',
      });

      await expect(
        authService.register({
          name: 'Another Asha',
          email: 'ASHA@example.com',
          password: 'Password2',
        }),
      ).rejects.toThrow(ConflictError);

      try {
        await authService.register({
          name: 'Another Asha',
          email: 'ASHA@example.com',
          password: 'Password2',
        });
      } catch (err) {
        expect(err).toBeInstanceOf(ConflictError);
        expect((err as ConflictError).code).toBe('EMAIL_EXISTS');
      }
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await authService.register({
        name: 'Asha Rao',
        email: 'asha@example.com',
        password: 'Password1',
      });
    });

    it('returns HS256 JWT with sub and role, expiresIn seconds, and sanitized user', async () => {
      const result = await authService.login({
        email: 'ASHA@example.com',
        password: 'Password1',
      });

      expect(result.expiresIn).toBe(3600);
      expect(result.user).toEqual({
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'USER',
      });
      expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();

      const decoded = jwt.verify(result.token, jwtSecret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
      expect(decoded.sub).toBe(result.user.id);
      expect(decoded.role).toBe('USER');
    });

    it('throws the same generic UnauthorizedError for unknown email and wrong password', async () => {
      let unknownEmailErr: unknown;
      let wrongPasswordErr: unknown;

      try {
        await authService.login({ email: 'nobody@example.com', password: 'Password1' });
      } catch (err) {
        unknownEmailErr = err;
      }

      try {
        await authService.login({ email: 'asha@example.com', password: 'WrongPassword1' });
      } catch (err) {
        wrongPasswordErr = err;
      }

      expect(unknownEmailErr).toBeInstanceOf(UnauthorizedError);
      expect(wrongPasswordErr).toBeInstanceOf(UnauthorizedError);
      expect((unknownEmailErr as UnauthorizedError).code).toBe('INVALID_CREDENTIALS');
      expect((wrongPasswordErr as UnauthorizedError).code).toBe('INVALID_CREDENTIALS');
      expect((unknownEmailErr as UnauthorizedError).message).toBe(
        (wrongPasswordErr as UnauthorizedError).message,
      );
    });

    it('supports numeric/minute expiry strings and defaults invalid expiry strings to 3600s', async () => {
      const secService = new AuthService(userRepo, jwtSecret, '120', 10);
      const secRes = await secService.login({ email: 'asha@example.com', password: 'Password1' });
      expect(secRes.expiresIn).toBe(120);

      const minuteService = new AuthService(userRepo, jwtSecret, '30m', 10);
      const minRes = await minuteService.login({ email: 'asha@example.com', password: 'Password1' });
      expect(minRes.expiresIn).toBe(1800);

      const fallbackService = new AuthService(userRepo, jwtSecret, 'invalid', 10);
      const fbRes = await fallbackService.login({ email: 'asha@example.com', password: 'Password1' });
      expect(fbRes.expiresIn).toBe(3600);
    });
  });
});
