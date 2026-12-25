import { z } from 'zod'

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Enter your email address.')
  .email('Enter a valid email address, like you@example.com.')
  .max(254, 'That email address is too long.')

export const signUpSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(8, 'Use at least 8 characters for your password.')
      .max(72, 'Use 72 characters or fewer.'),
    confirmPassword: z.string().min(1, 'Type your password again.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The two passwords do not match.',
  })

export const logInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.'),
})

export type SignUpInput = z.input<typeof signUpSchema>
export type LogInInput = z.input<typeof logInSchema>
