import { Router } from 'express';

import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { getBoardById } from '../services/boards.service';
import {
  generateDownloadPresignedUrl,
  generateUploadPresignedUrl,
  isSupportedImageMimeType,
  keyBelongsToUser
} from '../services/storage.service';
import { presignDownloadSchema, presignUploadSchema } from '../validators/schemas';

const router = Router();

router.post(
  '/presign-upload',
  asyncHandler(async (req, res) => {
    const uid = req.user?.uid;

    if (!uid) {
      throw new HttpError(401, 'Unauthorized.');
    }

    const parsed = presignUploadSchema.parse(req.body);

    if (!isSupportedImageMimeType(parsed.mimeType)) {
      throw new HttpError(400, 'Unsupported image MIME type.');
    }

    const board = await getBoardById(parsed.boardId);

    if (!board || board.ownerId !== uid) {
      throw new HttpError(404, 'Board not found.');
    }

    const payload = await generateUploadPresignedUrl({
      uid,
      boardId: parsed.boardId,
      mimeType: parsed.mimeType
    });

    res.status(201).json(payload);
  })
);

router.get(
  '/presign-download',
  asyncHandler(async (req, res) => {
    const uid = req.user?.uid;

    if (!uid) {
      throw new HttpError(401, 'Unauthorized.');
    }

    const parsed = presignDownloadSchema.parse(req.query);

    if (!keyBelongsToUser(parsed.key, uid)) {
      throw new HttpError(403, 'Forbidden key access.');
    }

    const payload = await generateDownloadPresignedUrl(parsed.key);

    res.json(payload);
  })
);

export const storageRouter = router;
