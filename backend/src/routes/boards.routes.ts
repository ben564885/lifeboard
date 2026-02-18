import { Router } from 'express';

import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import {
  createBoard,
  getBoardById,
  listBoardsByOwner,
  type Board
} from '../services/boards.service';
import {
  createCard,
  deleteCard,
  getCardById,
  listCards,
  updateCardPosition,
  type Card as VisionCard
} from '../services/cards.service';
import { deleteObjectByKey, generateDownloadPresignedUrl, keyBelongsToUser } from '../services/storage.service';
import { createBoardSchema, createCardSchema, updateCardPositionSchema } from '../validators/schemas';

const router = Router();

const assertBoardOwnership = async (boardId: string, uid: string): Promise<Board> => {
  const board = await getBoardById(boardId);

  if (!board || board.ownerId !== uid) {
    throw new HttpError(404, 'Board not found.');
  }

  return board;
};

const decorateCard = async (card: VisionCard) => {
  if (card.type !== 'media') {
    return card;
  }

  const { downloadUrl } = await generateDownloadPresignedUrl(card.imageKey);

  return {
    ...card,
    imageUrl: downloadUrl
  };
};

router.post(
  '/boards',
  asyncHandler(async (req, res) => {
    const parsed = createBoardSchema.parse(req.body);
    const ownerId = req.user?.uid;

    if (!ownerId) {
      throw new HttpError(401, 'Unauthorized.');
    }

    const board = await createBoard({
      title: parsed.title,
      description: parsed.description,
      ownerId
    });

    res.status(201).json({ board });
  })
);

router.get(
  '/boards',
  asyncHandler(async (req, res) => {
    const ownerId = req.user?.uid;

    if (!ownerId) {
      throw new HttpError(401, 'Unauthorized.');
    }

    const boards = await listBoardsByOwner(ownerId);

    res.json({ boards });
  })
);

router.get(
  '/boards/:id',
  asyncHandler(async (req, res) => {
    const ownerId = req.user?.uid;

    if (!ownerId) {
      throw new HttpError(401, 'Unauthorized.');
    }

    const board = await assertBoardOwnership(req.params.id, ownerId);

    res.json({ board });
  })
);

router.post(
  '/boards/:id/cards',
  asyncHandler(async (req, res) => {
    const ownerId = req.user?.uid;

    if (!ownerId) {
      throw new HttpError(401, 'Unauthorized.');
    }

    const boardId = req.params.id;
    await assertBoardOwnership(boardId, ownerId);

    const parsed = createCardSchema.parse(req.body);

    if (parsed.type === 'media') {
      const keyPrefix = `users/${ownerId}/boards/${boardId}/`;

      if (!keyBelongsToUser(parsed.imageKey, ownerId) || !parsed.imageKey.startsWith(keyPrefix)) {
        throw new HttpError(400, 'Invalid imageKey for this user/board context.');
      }
    }

    const card = await createCard(boardId, parsed);
    const decorated = await decorateCard(card);

    res.status(201).json({
      card: decorated
    });
  })
);

router.get(
  '/boards/:id/cards',
  asyncHandler(async (req, res) => {
    const ownerId = req.user?.uid;

    if (!ownerId) {
      throw new HttpError(401, 'Unauthorized.');
    }

    const boardId = req.params.id;
    await assertBoardOwnership(boardId, ownerId);

    const cards = await listCards(boardId);
    const cardsWithUrls = await Promise.all(cards.map((card) => decorateCard(card)));

    res.json({ cards: cardsWithUrls });
  })
);

router.delete(
  '/boards/:id/cards/:cardId',
  asyncHandler(async (req, res) => {
    const ownerId = req.user?.uid;

    if (!ownerId) {
      throw new HttpError(401, 'Unauthorized.');
    }

    const boardId = req.params.id;
    const cardId = req.params.cardId;
    await assertBoardOwnership(boardId, ownerId);

    const card = await getCardById(boardId, cardId);

    if (!card) {
      throw new HttpError(404, 'Card not found.');
    }

    await deleteCard(boardId, cardId);

    if (card.type === 'media') {
      try {
        await deleteObjectByKey(card.imageKey);
      } catch (storageError) {
        console.warn('Failed to delete media object from storage.', storageError);
      }
    }

    res.status(204).send();
  })
);

router.patch(
  '/boards/:id/cards/:cardId/position',
  asyncHandler(async (req, res) => {
    const ownerId = req.user?.uid;

    if (!ownerId) {
      throw new HttpError(401, 'Unauthorized.');
    }

    const boardId = req.params.id;
    const cardId = req.params.cardId;
    await assertBoardOwnership(boardId, ownerId);

    const parsed = updateCardPositionSchema.parse(req.body);
    const updatedCard = await updateCardPosition(boardId, cardId, parsed.position);

    if (!updatedCard) {
      throw new HttpError(404, 'Card not found.');
    }

    const decorated = await decorateCard(updatedCard);
    res.json({ card: decorated });
  })
);

export const boardsRouter = router;
