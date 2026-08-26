import { z } from 'zod';

/**
 * ============================================================================
 * Environment Variable Validation & Configuration
 * ============================================================================
 * PostgreSQL + Prisma + Server-Side Session Auth Configuration
 */

const envSchema = z.object({
  DATABASE_URL: z.string().optional().default('postgresql://user:password@localhost:5432/sahaya?schema=public'),
  DIRECT_URL: z.string().optional(),
  AUTH_SECRET: z.string().optional().default('sahaya-default-dev-secret-at-least-32-chars-long-mvp'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().optional().default('llama-3.3-70b-versatile'),
  GEMINI_API_KEY: z.string().optional().default('development_key_placeholder'),
  GEMINI_MODEL: z.string().optional().default('gemini-2.0-flash'),
  NEXT_PUBLIC_APP_URL: z.string().optional().default('http://localhost:3000'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export type EnvConfig = z.infer<typeof envSchema>;

function validateEnv(): EnvConfig {
  const result = envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    DIRECT_URL: process.env.DIRECT_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    GROQ_MODEL: process.env.GROQ_MODEL,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NODE_ENV: process.env.NODE_ENV,
  });

  if (!result.success) {
    console.warn('⚠️ Environment Variable Notice:', result.error.format());
    return envSchema.parse({});
  }

  return result.data;
}

export const env: EnvConfig = validateEnv();
