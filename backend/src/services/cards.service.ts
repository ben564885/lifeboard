import { FieldValue, type CollectionReference, type DocumentData } from 'firebase-admin/firestore';

import { firestore } from '../config/firebase';
import { toIsoDate } from '../lib/date';

export type CardType = 'media' | 'website' | 'text';

export type CardPosition = {
  x: number;
  y: number;
};

type BaseCard = {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  type: CardType;
  position?: CardPosition;
};

export type MediaCard = BaseCard & {
  type: 'media';
  imageKey: string;
};

export type WebsiteCard = BaseCard & {
  type: 'website';
  websiteUrl: string;
};

export type TextCard = BaseCard & {
  type: 'text';
  textContent: string;
};

export type Card = MediaCard | WebsiteCard | TextCard;

export type CreateCardInput =
  | {
      title: string;
      description?: string;
      type: 'media';
      imageKey: string;
    }
  | {
      title: string;
      description?: string;
      type: 'website';
      websiteUrl: string;
    }
  | {
      title: string;
      description?: string;
      type: 'text';
      textContent: string;
    };

type CardDocument = {
  title: string;
  description?: string;
  type?: CardType;
  imageKey?: string;
  websiteUrl?: string;
  textContent?: string;
  position?: unknown;
  createdAt: unknown;
};

const getCardsCollection = (boardId: string): CollectionReference<DocumentData> =>
  firestore.collection('boards').doc(boardId).collection('cards');

const detectCardType = (card: CardDocument): CardType => {
  if (card.type) {
    return card.type;
  }

  if (card.imageKey) {
    return 'media';
  }

  if (card.websiteUrl) {
    return 'website';
  }

  return 'text';
};

const mapCard = (id: string, card: DocumentData): Card => {
  const typed = card as CardDocument;
  const type = detectCardType(typed);
  const rawPosition = typed.position as Record<string, unknown> | undefined;
  const parsedPosition =
    rawPosition &&
    typeof rawPosition.x === 'number' &&
    Number.isFinite(rawPosition.x) &&
    typeof rawPosition.y === 'number' &&
    Number.isFinite(rawPosition.y)
      ? {
          x: rawPosition.x,
          y: rawPosition.y
        }
      : undefined;

  const base = {
    id,
    title: typed.title,
    description: typed.description,
    createdAt: toIsoDate(typed.createdAt),
    type,
    position: parsedPosition
  };

  if (type === 'media' && typed.imageKey) {
    return {
      ...base,
      type,
      imageKey: typed.imageKey
    };
  }

  if (type === 'website' && typed.websiteUrl) {
    return {
      ...base,
      type,
      websiteUrl: typed.websiteUrl
    };
  }

  return {
    ...base,
    type: 'text',
    textContent: typed.textContent ?? ''
  };
};

export const createCard = async (boardId: string, input: CreateCardInput): Promise<Card> => {
  const cardRef = getCardsCollection(boardId).doc();
  const payload: DocumentData = {
    title: input.title,
    type: input.type,
    createdAt: FieldValue.serverTimestamp()
  };

  if (input.description) {
    payload.description = input.description;
  }

  if (input.type === 'media') {
    payload.imageKey = input.imageKey;
  }

  if (input.type === 'website') {
    payload.websiteUrl = input.websiteUrl;
  }

  if (input.type === 'text') {
    payload.textContent = input.textContent;
  }

  await cardRef.set(payload);

  const snapshot = await cardRef.get();
  return mapCard(snapshot.id, snapshot.data() ?? {});
};

export const listCards = async (boardId: string): Promise<Card[]> => {
  const snapshot = await getCardsCollection(boardId).get();

  return snapshot.docs
    .map((doc) => mapCard(doc.id, doc.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

export const getCardById = async (boardId: string, cardId: string): Promise<Card | null> => {
  const snapshot = await getCardsCollection(boardId).doc(cardId).get();

  if (!snapshot.exists) {
    return null;
  }

  return mapCard(snapshot.id, snapshot.data() ?? {});
};

export const deleteCard = async (boardId: string, cardId: string): Promise<void> => {
  await getCardsCollection(boardId).doc(cardId).delete();
};

export const updateCardPosition = async (
  boardId: string,
  cardId: string,
  position: CardPosition
): Promise<Card | null> => {
  const cardRef = getCardsCollection(boardId).doc(cardId);
  const existingSnapshot = await cardRef.get();

  if (!existingSnapshot.exists) {
    return null;
  }

  await cardRef.update({
    position
  });

  const updatedSnapshot = await cardRef.get();
  return mapCard(updatedSnapshot.id, updatedSnapshot.data() ?? {});
};
