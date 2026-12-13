import { PrismaClient } from '@prisma/client';
import { config } from './config';
import { SystemClock, type Clock } from './domain/clock';
import { AdminController } from './modules/admin/admin.controller';
import { PrismaAdminRepository, type AdminRepository } from './modules/admin/admin.repository';
import { AdminService } from './modules/admin/admin.service';
import { AuthController } from './modules/auth/auth.controller';
import { PrismaUserRepository, type UserRepository } from './modules/auth/auth.repository';
import { AuthService } from './modules/auth/auth.service';
import { BookingsController } from './modules/bookings/bookings.controller';
import {
  PrismaBookingRepository,
  type BookingRepository,
} from './modules/bookings/bookings.repository';
import { BookingService } from './modules/bookings/bookings.service';
import { CategoriesController } from './modules/categories/categories.controller';
import {
  PrismaCategoryRepository,
  type CategoryRepository,
} from './modules/categories/categories.repository';
import { CategoryService } from './modules/categories/categories.service';
import { EventsController } from './modules/events/events.controller';
import { PrismaEventRepository, type EventRepository } from './modules/events/events.repository';
import { EventService } from './modules/events/events.service';
import { InventoryController } from './modules/inventory/inventory.controller';
import {
  PrismaInventoryRepository,
  type InventoryRepository,
} from './modules/inventory/inventory.repository';
import { InventoryService } from './modules/inventory/inventory.service';
import { NewsletterController } from './modules/newsletter/newsletter.controller';
import {
  PrismaNewsletterRepository,
  type NewsletterRepository,
} from './modules/newsletter/newsletter.repository';
import { NewsletterService } from './modules/newsletter/newsletter.service';
import { PromotionsController } from './modules/promotions/promotions.controller';
import {
  PrismaPromotionsRepository,
  type PromotionsRepository,
} from './modules/promotions/promotions.repository';
import { PromotionsService } from './modules/promotions/promotions.service';

export interface Container {
  prisma: PrismaClient;
  clock: Clock;
  userRepository: UserRepository;
  authService: AuthService;
  authController: AuthController;
  categoryRepository: CategoryRepository;
  categoryService: CategoryService;
  categoriesController: CategoriesController;
  eventRepository: EventRepository;
  eventService: EventService;
  eventsController: EventsController;
  bookingRepository: BookingRepository;
  bookingService: BookingService;
  bookingsController: BookingsController;
  adminRepository: AdminRepository;
  adminService: AdminService;
  adminController: AdminController;
  promotionsRepository: PromotionsRepository;
  promotionsService: PromotionsService;
  promotionsController: PromotionsController;
  inventoryRepository: InventoryRepository;
  inventoryService: InventoryService;
  inventoryController: InventoryController;
  newsletterRepository: NewsletterRepository;
  newsletterService: NewsletterService;
  newsletterController: NewsletterController;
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

  const categoryRepository = new PrismaCategoryRepository(prisma);
  const categoryService = new CategoryService(categoryRepository);
  const categoriesController = new CategoriesController(categoryService);

  const eventRepository = new PrismaEventRepository(prisma);
  const eventService = new EventService(eventRepository, clock, categoryRepository);
  const eventsController = new EventsController(eventService);

  const bookingRepository = new PrismaBookingRepository(prisma);
  const bookingService = new BookingService(bookingRepository, clock);
  const bookingsController = new BookingsController(bookingService);

  const adminRepository = new PrismaAdminRepository(prisma);
  const adminService = new AdminService(adminRepository, clock);
  const adminController = new AdminController(adminService);

  const promotionsRepository = new PrismaPromotionsRepository(prisma);
  const promotionsService = new PromotionsService(promotionsRepository, clock);
  const promotionsController = new PromotionsController(promotionsService);

  const inventoryRepository = new PrismaInventoryRepository(prisma);
  const inventoryService = new InventoryService(inventoryRepository, clock);
  const inventoryController = new InventoryController(inventoryService);

  const newsletterRepository = new PrismaNewsletterRepository(prisma);
  const newsletterService = new NewsletterService(newsletterRepository);
  const newsletterController = new NewsletterController(newsletterService);

  return {
    prisma,
    clock,
    userRepository,
    authService,
    authController,
    categoryRepository,
    categoryService,
    categoriesController,
    eventRepository,
    eventService,
    eventsController,
    bookingRepository,
    bookingService,
    bookingsController,
    adminRepository,
    adminService,
    adminController,
    promotionsRepository,
    promotionsService,
    promotionsController,
    inventoryRepository,
    inventoryService,
    inventoryController,
    newsletterRepository,
    newsletterService,
    newsletterController,
  };
}
