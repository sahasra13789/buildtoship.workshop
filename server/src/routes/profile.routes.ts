import { Router } from 'express';
import { updateProfileSchema } from '../../../shared/schemas.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';

export const profileRouter = Router();

profileRouter.get('/profile', async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const userId = req.user!.id;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'User profile not found.');
    }

    res.json({ data });
  } catch (err) {
    next(err);
  }
});

profileRouter.patch(
  '/profile',
  validate({ body: updateProfileSchema }),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const userId = req.user!.id;

      const { data, error } = await supabase
        .from('profiles')
        .update(req.body)
        .eq('id', userId)
        .select('*')
        .single();

      if (error || !data) {
        throw new AppError(400, 'PROFILE_UPDATE_FAILED', error?.message ?? 'Failed to update profile.');
      }

      res.json({ data });
    } catch (err) {
      next(err);
    }
  }
);

