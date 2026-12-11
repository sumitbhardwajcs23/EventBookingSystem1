import type { NextFunction, Request, Response } from 'express';
import type { NewsletterService } from './newsletter.service';

export class NewsletterController {
  constructor(private readonly newsletterService: NewsletterService) {}

  subscribe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email } = req.body as { email: string };
      const result = await this.newsletterService.subscribe(email);
      res.status(result.alreadySubscribed ? 200 : 201).json(result);
    } catch (err) {
      next(err);
    }
  };
}
