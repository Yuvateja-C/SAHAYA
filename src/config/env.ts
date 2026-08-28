import { z } from 'zod';

/**
 * ============================================================================
 * Environment Variable Validation & Configuration
 * ============================================================================
 * PostgreSQL + Prisma + Server-Side Session Auth Configuration
 */

const envSchema = z.object({
  // No hardcoded fallback: a missing DATABASE_URL should fail clearly, not
  // silently point at a nonexistent local database.
  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),
  // No hardcoded fallback: a missing AUTH_SECRET should fail clearly, not
  // silently sign sessions with a secret visible in the source code.
  AUTH_SECRET: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  // llama-3.1-8b-instant / llama-3.3-70b-versatile were deprecated by Groq
  // for free/developer-tier keys on 2026-08-16.
  GROQ_MODEL: z.string().optional().default('openai/gpt-oss-120b'),
  GEMINI_API_KEY: z.string().optional(),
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

  // Fail loudly in production if a required secret is missing, rather than
  // silently running with no database connection or a forgeable session key.
  if (result.data.NODE_ENV === 'production') {
    const missing: string[] = [];
    if (!result.data.AUTH_SECRET) missing.push('AUTH_SECRET');
    if (!result.data.DATABASE_URL) missing.push('DATABASE_URL');
    if (missing.length > 0) {
      throw new Error(
        `Missing required production environment variable(s): ${missing.join(', ')}. Refusing to start with insecure defaults.`
      );
    }
  }

  return result.data;
}

export const env: EnvConfig = validateEnv();
