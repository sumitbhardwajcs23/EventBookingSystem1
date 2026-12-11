import { ConflictError, ForbiddenError, NotFoundError } from '../../domain/errors';
import type { UserRole } from '../../domain/types';
import type { CategoryRecord, CategoryRepository } from './categories.repository';

export class CategoryService {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async listCategories(
    includeInactive: boolean,
    callerRole?: UserRole,
  ): Promise<{ data: CategoryRecord[] }> {
    if (includeInactive && callerRole !== 'ADMIN') {
      throw new ForbiddenError('Only admins can view inactive categories.', 'FORBIDDEN');
    }
    const items = await this.categoryRepository.findAll(includeInactive);
    return { data: items };
  }

  async createCategory(input: {
    slug: string;
    name: string;
    sortOrder?: number;
  }): Promise<CategoryRecord> {
    const slug = input.slug.trim().toLowerCase();
    const existing = await this.categoryRepository.findBySlug(slug);
    if (existing) {
      throw new ConflictError(`Category "${slug}" already exists.`, 'CATEGORY_EXISTS');
    }
    return this.categoryRepository.create({
      slug,
      name: input.name.trim(),
      sortOrder: input.sortOrder ?? 100,
    });
  }

  async updateCategory(
    slug: string,
    input: { name?: string; isActive?: boolean; sortOrder?: number },
  ): Promise<CategoryRecord> {
    const existing = await this.categoryRepository.findBySlug(slug);
    if (!existing) {
      throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND');
    }
    return this.categoryRepository.update(slug, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    });
  }
}
