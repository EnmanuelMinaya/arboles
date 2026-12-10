import { z } from 'zod';

export const envSchema = z.looseObject({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z
    .string()
    .refine((value) => Buffer.byteLength(value, 'utf8') >= 32, {
      message: 'JWT_SECRET must be at least 32 bytes',
    }),
  GOOGLE_CLIENT_IDS: z
    .string()
    .refine((value) => value.split(',').some((id) => id.trim().length > 0), {
      message: 'GOOGLE_CLIENT_IDS needs at least one client id',
    }),
  AUTH_ACCESS_TTL: z.string().min(1).default('15m'),
  AUTH_REFRESH_TTL: z.string().min(1).default('60d'),
  AUTH_THROTTLE_LIMIT: z.coerce.number().int().positive().default(10),
  AUTH_THROTTLE_TTL: z.string().min(1).default('1m'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
});

export type Env = z.infer<typeof envSchema>;

/** Validation hook for ConfigModule.forRoot. */
export function validateEnv(config: Record<string, unknown>): Env {
  return envSchema.parse(config);
}
