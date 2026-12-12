import type { NextFunction, Request, Response } from 'express';
import type { AuthService, LoginInput, RegisterInput } from './auth.service';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = req.body as RegisterInput;
      const result = await this.authService.register(input);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = req.body as LoginInput;
      const result = await this.authService.login(input);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.getProfile(req.user!.userId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  changePassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body as { currentPassword: string; newPassword: string };
      const result = await this.authService.changePassword(req.user!.userId, body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}
