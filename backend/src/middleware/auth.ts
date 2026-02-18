import type { RequestHandler } from 'express';

import { firebaseAuth } from '../config/firebase';

export const requireAuth: RequestHandler = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();

  try {
    const decodedToken = await firebaseAuth.verifyIdToken(idToken);

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email ?? null,
      name: decodedToken.name ?? null
    };

    next();
  } catch (error) {
    console.warn('Firebase ID token verification failed.', error);
    res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
  }
};
