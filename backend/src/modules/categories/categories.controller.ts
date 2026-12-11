import type { NextFunction, Request, Response } from 'express';
import type { CategoryService } from './categories.service';

export class CategoriesController {
  constructor(private readonly categoryService: CategoryService) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { includeInactive } = req.query as { includeInactive?: boolean };
      const result = await this.categoryService.listCategories(
        Boolean(includeInactive),
        req.user?.role,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body as { slug: string; name: string; sortOrder?: number };
      const created = await this.categoryService.createCategory(body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body as { name?: string; isActive?: boolean; sortOrder?: number };
      const updated = await this.categoryService.updateCategory(req.params.slug!, body);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };
}
