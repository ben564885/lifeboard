import { S3Client } from '@aws-sdk/client-s3';

import { env } from './env';

// App Runner instance role provides credentials automatically.
// For local dev, use AWS_PROFILE or set credentials via ~/.aws/credentials.
export const s3Client = new S3Client({ region: env.AWS_REGION });
