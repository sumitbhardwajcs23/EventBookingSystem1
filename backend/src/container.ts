import { PrismaClient } from '@prisma/client';
import { config } from './config';
import { SystemClock, type Clock } from './domain/clock';
import { AuthController } from './modules/auth/auth.controller';
import { PrismaUserRepository, type UserRepository } from './modules/auth/auth.repository';
import { AuthService } from './modules/auth/auth.service';

export interface Container {
  prisma: PrismaClient;
  clock: Clock;
  userRepository: UserRepository;
  authService: AuthService;
  authController: AuthController;
}

export function createContainer(clock: Clock = new SystemClock()): Container {
  const prisma = new PrismaClient();
  const userRepository = new PrismaUserRepository(prisma);
  const authService = new AuthService(
    userRepository,
    config.JWT_SECRET,
    config.JWT_EXPIRES_IN,
    config.BCRYPT_COST,
  );
  const authController = new AuthController(authService);

  return {
    prisma,
    clock,
    userRepository,
    authService,
    authController,
  };
}
