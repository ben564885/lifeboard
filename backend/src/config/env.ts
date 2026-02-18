import { config } from 'dotenv';
import { z } from 'zod';

config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8080),

  FRONTEND_ORIGINS: z.string().default('http://localhost:5173'),

  AWS_REGION: z.string().min(1),
  S3_BUCKET_NAME: z.string().min(1),
  PRESIGNED_URL_EXPIRES_SECONDS: z.coerce.number().int().positive().max(3600).default(900),

  // DynamoDB table names
  BOARDS_TABLE_NAME: z.string().min(1),
  CARDS_TABLE_NAME: z.string().min(1),

  // Cognito (allow placeholder during initial deploy so container starts)
  COGNITO_USER_POOL_ID: z.string().optional(),
  COGNITO_APP_CLIENT_ID: z.string().optional(),

  // Firebase Admin SDK (optional — only needed when Firebase auth is used)
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),

  // AWS credentials (optional — on ECS/Fargate the IAM role is used instead)
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional()
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');

  throw new Error(`Invalid environment configuration: ${issues}`);
}

export const env = {
  ...parsed.data,
  FRONTEND_ORIGIN_LIST: parsed.data.FRONTEND_ORIGINS.split(',').map((origin) => origin.trim())
};
