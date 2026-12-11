import type { NextFunction, Request, Response } from 'express';
import type {
  CreateEventInput,
  EventService,
  ListEventsInput,
  SearchEventsInput,
  UpdateEventInput,
} from './events.service';

export class EventsController {
  constructor(private readonly eventService: EventService) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.eventService.listUpcomingEvents(
        req.query as unknown as ListEventsInput,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.eventService.searchEvents(
        req.query as unknown as SearchEventsInput,
        req.user?.role,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  cities = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.eventService.listCities();
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventService.getEventById(req.params.id!);
      res.status(200).json(event);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const created = await this.eventService.createEvent(
        req.user!.userId,
        req.body as CreateEventInput,
      );
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await this.eventService.updateEvent(
        req.params.id!,
        req.body as UpdateEventInput,
      );
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.eventService.deleteEvent(req.params.id!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { seats } = req.body as { seats: number };
      const updated = await this.eventService.addSeats(req.params.id!, seats);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };
}
