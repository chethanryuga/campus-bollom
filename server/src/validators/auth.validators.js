import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const userIdParamSchema = z.object({
  userId: z.string().trim().min(1, 'User ID is required.'),
});
