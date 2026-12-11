import type { PrismaClient } from '@prisma/client';

export interface NewsletterSubscriptionResult {
  id: string;
  email: string;
  subscribedAt: string;
  alreadySubscribed: boolean;
}

export interface NewsletterRepository {
  subscribe(email: string): Promise<NewsletterSubscriptionResult>;
}

export class PrismaNewsletterRepository implements NewsletterRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async subscribe(email: string): Promise<NewsletterSubscriptionResult> {
    const existing = await this.prisma.newsletterSubscription.findUnique({
      where: { email },
    });
    if (existing) {
      return {
        id: existing.id,
        email: existing.email,
        subscribedAt: existing.createdAt.toISOString(),
        alreadySubscribed: true,
      };
    }

    const created = await this.prisma.newsletterSubscription.create({
      data: { email },
    });

    return {
      id: created.id,
      email: created.email,
      subscribedAt: created.createdAt.toISOString(),
      alreadySubscribed: false,
    };
  }
}
