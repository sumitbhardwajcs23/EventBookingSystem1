import { PrismaClient } from '@prisma/client';
import { config } from './config';
import { SystemClock, type Clock } from './domain/clock';
import { AuthController } from './modules/auth/auth.controller';
import { PrismaUserRepository, type UserRepository } from './modules/auth/auth.repository';
import { AuthService } from './modules/auth/auth.service';
import { BookingsController } from './modules/bookings/bookings.controller';
import {
  PrismaBookingRepository,
  type BookingRepository,
} from './modules/bookings/bookings.repository';
import { BookingService } from './modules/bookings/bookings.service';
import { EventsController } from './modules/events/events.controller';
import { PrismaEventRepository, type EventRepository } from './modules/events/events.repository';
import { EventService } from './modules/events/events.service';

export interface Container {
  prisma: PrismaClient;
  clock: Clock;
  userRepository: UserRepository;
  authService: AuthService;
  authController: AuthController;
  eventRepository: EventRepository;
  eventService: EventService;
  eventsController: EventsController;
  bookingRepository: BookingRepository;
  bookingService: BookingService;
  bookingsController: BookingsController;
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

  const eventRepository = new PrismaEventRepository(prisma);
  const eventService = new EventService(eventRepository, clock);
  const eventsController = new EventsController(eventService);

  const bookingRepository = new PrismaBookingRepository(prisma);
  const bookingService = new BookingService(bookingRepository, clock);
  const bookingsController = new BookingsController(bookingService);

  return {
    prisma,
    clock,
    userRepository,
    authService,
    authController,
    eventRepository,
    eventService,
    eventsController,
    bookingRepository,
    bookingService,
    bookingsController,
  };
}
