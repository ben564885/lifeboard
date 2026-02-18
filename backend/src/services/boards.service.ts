import { FieldValue, type DocumentData } from 'firebase-admin/firestore';

import { firestore } from '../config/firebase';
import { toIsoDate } from '../lib/date';

export type Board = {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  ownerId: string;
};

type BoardDocument = {
  title: string;
  description?: string;
  ownerId: string;
  createdAt: unknown;
};

const boardsCollection = firestore.collection('boards');

const mapBoard = (id: string, board: DocumentData): Board => {
  const typed = board as BoardDocument;

  return {
    id,
    title: typed.title,
    description: typed.description,
    ownerId: typed.ownerId,
    createdAt: toIsoDate(typed.createdAt)
  };
};

export const createBoard = async (input: {
  title: string;
  description?: string;
  ownerId: string;
}): Promise<Board> => {
  const boardRef = boardsCollection.doc();
  const payload: DocumentData = {
    title: input.title,
    ownerId: input.ownerId,
    createdAt: FieldValue.serverTimestamp()
  };

  if (input.description) {
    payload.description = input.description;
  }

  await boardRef.set(payload);

  const snapshot = await boardRef.get();
  return mapBoard(snapshot.id, snapshot.data() ?? {});
};

export const listBoardsByOwner = async (ownerId: string): Promise<Board[]> => {
  const snapshot = await boardsCollection.where('ownerId', '==', ownerId).get();

  return snapshot.docs
    .map((doc) => mapBoard(doc.id, doc.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

export const getBoardById = async (boardId: string): Promise<Board | null> => {
  const snapshot = await boardsCollection.doc(boardId).get();

  if (!snapshot.exists) {
    return null;
  }

  return mapBoard(snapshot.id, snapshot.data() ?? {});
};
