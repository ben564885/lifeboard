import { z } from 'zod';

const optionalDescription = z
  .string()
  .trim()
  .max(1000)
  .optional()
  .transform((value) => {
    if (!value) {
      return undefined;
    }

    return value;
  });

export const createBoardSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: optionalDescription
});

const baseCardSchema = {
  title: z.string().trim().min(1).max(120),
  description: optionalDescription
};

export const createCardSchema = z.discriminatedUnion('type', [
  z.object({
    ...baseCardSchema,
    type: z.literal('media'),
    imageKey: z.string().trim().min(1).max(1024)
  }),
  z.object({
    ...baseCardSchema,
    type: z.literal('website'),
    websiteUrl: z.string().trim().url().max(2048)
  }),
  z.object({
    ...baseCardSchema,
    type: z.literal('text'),
    textContent: z.string().trim().min(1).max(5000)
  })
]);

export const presignUploadSchema = z.object({
  boardId: z.string().trim().min(1).max(128),
  mimeType: z.string().trim().min(1).max(128)
});

export const presignDownloadSchema = z.object({
  key: z.string().trim().min(1).max(1024)
});

export const updateCardPositionSchema = z.object({
  position: z.object({
    x: z.number().finite().min(0).max(10000),
    y: z.number().finite().min(0).max(10000)
  })
});
