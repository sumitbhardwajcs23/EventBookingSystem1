import type { PrismaClient } from '@prisma/client';

export interface CategoryRecord {
  slug: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
}

export interface CategoryRepository {
  findAll(includeInactive: boolean): Promise<CategoryRecord[]>;
  findBySlug(slug: string): Promise<CategoryRecord | null>;
  create(input: { slug: string; name: string; sortOrder: number }): Promise<CategoryRecord>;
  update(
    slug: string,
    input: { name?: string; isActive?: boolean; sortOrder?: number },
  ): Promise<CategoryRecord>;
}

export class PrismaCategoryRepository implements CategoryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findAll(includeInactive: boolean): Promise<CategoryRecord[]> {
    return this.prisma.eventCategoryConfig.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async findBySlug(slug: string): Promise<CategoryRecord | null> {
    return this.prisma.eventCategoryConfig.findUnique({
      where: { slug: slug.toLowerCase() },
    });
  }

  async create(input: { slug: string; name: string; sortOrder: number }): Promise<CategoryRecord> {
    return this.prisma.eventCategoryConfig.create({
      data: {
        slug: input.slug.toLowerCase(),
        name: input.name,
        sortOrder: input.sortOrder,
        isActive: true,
      },
    });
  }

  async update(
    slug: string,
    input: { name?: string; isActive?: boolean; sortOrder?: number },
  ): Promise<CategoryRecord> {
    return this.prisma.eventCategoryConfig.update({
      where: { slug: slug.toLowerCase() },
      data: input,
    });
  }
}
