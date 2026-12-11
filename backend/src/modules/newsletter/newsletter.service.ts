import type {
  NewsletterRepository,
  NewsletterSubscriptionResult,
} from './newsletter.repository';

export class NewsletterService {
  constructor(private readonly newsletterRepository: NewsletterRepository) {}

  async subscribe(email: string): Promise<NewsletterSubscriptionResult> {
    const normalized = email.trim().toLowerCase();
    return this.newsletterRepository.subscribe(normalized);
  }
}
