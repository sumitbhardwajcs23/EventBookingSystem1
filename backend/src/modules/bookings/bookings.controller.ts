import type { NextFunction, Request, Response } from 'express';
import type { BookingService, GetMyBookingsInput } from './bookings.service';

export class BookingsController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { tickets, ticketTierId, promoCode } = req.body as {
        tickets: number;
        ticketTierId?: string;
        promoCode?: string;
      };
      const booking = await this.bookingService.bookTickets(
        req.user!.userId,
        req.params.id!,
        tickets,
        ticketTierId || promoCode
          ? {
              ...(ticketTierId ? { ticketTierId } : {}),
              ...(promoCode ? { promoCode } : {}),
            }
          : undefined,
      );
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  };

  getMyBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.bookingService.getMyBookings(
        req.user!.userId,
        req.query as unknown as GetMyBookingsInput,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const booking = await this.bookingService.cancelBooking(req.user!.userId, req.params.id!);
      res.status(200).json(booking);
    } catch (err) {
      next(err);
    }
  };
}
