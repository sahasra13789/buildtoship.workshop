import type { NextFunction, Request, Response } from 'express';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createUserSupabaseClient, supabaseAdmin } from '../services/supabase.service.js';
import { AppError } from './errorHandler.js';

declare global {
  namespace Express {
    interface Request {
      user?: User;
      accessToken?: string;
      supabase?: SupabaseClient;
    }
  }
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'Missing or malformed Authorization header.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Bearer token is empty.');
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired authentication token.');
    }

    req.user = data.user;
    req.accessToken = token;
    req.supabase = createUserSupabaseClient(token);
    next();
  } catch (err) {
    next(err);
  }
}

