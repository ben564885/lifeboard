import {
  type CSSProperties,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User
} from 'firebase/auth';
import Snowfall from 'react-snowfall';

import { auth, googleProvider } from './lib/firebase';
import {
  createBoard,
  createCard,
  deleteCard,
  fetchBoard,
  fetchBoards,
  fetchCards,
  requestUploadUrl,
  updateCardPosition
} from './lib/api';
import type { Board, Card, CardPosition, CardType } from './types';

type MediaDraft = {
  file: File | null;
};

type WebsiteDraft = {
  title: string;
  websiteUrl: string;
};

type TextDraft = {
  title: string;
  textContent: string;
};

const initialMediaDraft: MediaDraft = {
  file: null
};

const initialWebsiteDraft: WebsiteDraft = {
  title: '',
  websiteUrl: ''
};

const initialTextDraft: TextDraft = {
  title: '',
  textContent: ''
};

type ThemeStyle = CSSProperties & Record<`--${string}`, string>;

type BoardThemePreset = {
  id: string;
  name: string;
  swatch: string;
  style: ThemeStyle;
};

const boardThemePresets: BoardThemePreset[] = [
  {
    id: 'frost',
    name: 'Frost',
    swatch: '#c8d8ff',
    style: {
      '--canvas-radial-a': 'rgba(255, 255, 255, 0.72)',
      '--canvas-radial-b': 'rgba(223, 230, 251, 0.42)',
      '--canvas-linear-a': 'rgba(255, 255, 255, 0.5)',
      '--canvas-linear-b': 'rgba(245, 248, 255, 0.46)',
      '--grid-line-fine': 'rgba(116, 129, 165, 0.2)',
      '--grid-line-bold': 'rgba(101, 115, 152, 0.34)',
      '--cta-bg-start': '#5d86ff',
      '--cta-bg-end': '#3d67e3',
      '--cta-border': 'rgba(60, 95, 201, 0.45)',
      '--cta-shadow': '0 12px 26px rgba(63, 101, 217, 0.32)'
    }
  },
  {
    id: 'mint',
    name: 'Mint',
    swatch: '#a7e8cf',
    style: {
      '--canvas-radial-a': 'rgba(241, 255, 249, 0.8)',
      '--canvas-radial-b': 'rgba(181, 237, 215, 0.46)',
      '--canvas-linear-a': 'rgba(245, 255, 252, 0.55)',
      '--canvas-linear-b': 'rgba(228, 247, 239, 0.5)',
      '--grid-line-fine': 'rgba(88, 148, 130, 0.22)',
      '--grid-line-bold': 'rgba(66, 126, 108, 0.34)',
      '--cta-bg-start': '#36b68c',
      '--cta-bg-end': '#279978',
      '--cta-border': 'rgba(31, 132, 102, 0.45)',
      '--cta-shadow': '0 12px 26px rgba(34, 150, 113, 0.3)'
    }
  },
  {
    id: 'sunset',
    name: 'Sunset',
    swatch: '#ffc3a0',
    style: {
      '--canvas-radial-a': 'rgba(255, 246, 240, 0.8)',
      '--canvas-radial-b': 'rgba(255, 209, 180, 0.42)',
      '--canvas-linear-a': 'rgba(255, 250, 245, 0.52)',
      '--canvas-linear-b': 'rgba(250, 229, 218, 0.5)',
      '--grid-line-fine': 'rgba(165, 118, 98, 0.2)',
      '--grid-line-bold': 'rgba(148, 100, 80, 0.32)',
      '--cta-bg-start': '#ff9d6b',
      '--cta-bg-end': '#f67b4a',
      '--cta-border': 'rgba(200, 105, 68, 0.45)',
      '--cta-shadow': '0 12px 24px rgba(212, 112, 76, 0.3)'
    }
  },
  {
    id: 'lavender',
    name: 'Lavender',
    swatch: '#c7b6ff',
    style: {
      '--canvas-radial-a': 'rgba(250, 246, 255, 0.82)',
      '--canvas-radial-b': 'rgba(208, 189, 255, 0.44)',
      '--canvas-linear-a': 'rgba(250, 246, 255, 0.56)',
      '--canvas-linear-b': 'rgba(236, 227, 255, 0.5)',
      '--grid-line-fine': 'rgba(128, 105, 173, 0.2)',
      '--grid-line-bold': 'rgba(108, 86, 150, 0.32)',
      '--cta-bg-start': '#8c78ff',
      '--cta-bg-end': '#6c58dc',
      '--cta-border': 'rgba(93, 74, 176, 0.45)',
      '--cta-shadow': '0 12px 26px rgba(103, 81, 178, 0.33)'
    }
  },
  {
    id: 'slate',
    name: 'Slate',
    swatch: '#a6bdd8',
    style: {
      '--canvas-radial-a': 'rgba(240, 246, 255, 0.78)',
      '--canvas-radial-b': 'rgba(182, 204, 228, 0.46)',
      '--canvas-linear-a': 'rgba(238, 246, 255, 0.54)',
      '--canvas-linear-b': 'rgba(220, 233, 248, 0.5)',
      '--grid-line-fine': 'rgba(91, 117, 146, 0.21)',
      '--grid-line-bold': 'rgba(72, 97, 126, 0.33)',
      '--cta-bg-start': '#5f8cb8',
      '--cta-bg-end': '#3f6f9f',
      '--cta-border': 'rgba(57, 95, 132, 0.45)',
      '--cta-shadow': '0 12px 24px rgba(63, 107, 152, 0.32)'
    }
  }
];

const clampText = (value: string, maxLength: number): string => {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1).trim()}…`;
};

const websiteHost = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const cardTransform = (index: number): string => {
  const rotate = ((index % 5) - 2) * 0.6;
  return `rotate(${rotate}deg)`;
};

const createMediaTitle = (file: File): string => {
  const rawTitle = file.name.replace(/\.[^.]+$/, '').trim();

  if (!rawTitle) {
    return 'Image';
  }

  return rawTitle.slice(0, 120);
};

type DragState = {
  boardId: string;
  cardId: string;
  positionKey: string;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  cardWidth: number;
  cardHeight: number;
};

const getCardDimensions = (cardType: CardType): { width: number; height: number } => {
  if (cardType === 'media') {
    return { width: 240, height: 255 };
  }

  return { width: 230, height: 230 };
};

const getCardPositionKey = (boardId: string, cardId: string): string => `${boardId}:${cardId}`;

const getInitialCardPosition = (
  index: number,
  cardType: CardType,
  canvasWidth: number
): CardPosition => {
  const { width } = getCardDimensions(cardType);
  const rowHeight = 248;
  const horizontalGap = 22;
  const useableWidth = Math.max(width + 48, canvasWidth - 48);
  const columnCount = Math.max(1, Math.floor((useableWidth + horizontalGap) / (width + horizontalGap)));
  const row = Math.floor(index / columnCount);
  const column = index % columnCount;

  return {
    x: 24 + column * (width + horizontalGap),
    y: 98 + row * rowHeight
  };
};

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [selectedBoard, setSelectedBoard] = useState<Board | null>(null);
  const [cards, setCards] = useState<Card[]>([]);

  const [boardTitle, setBoardTitle] = useState('');
  const [boardDescription, setBoardDescription] = useState('');
  const [isCreateBoardModalOpen, setIsCreateBoardModalOpen] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addCardType, setAddCardType] = useState<CardType | null>(null);
  const [mediaDraft, setMediaDraft] = useState<MediaDraft>(initialMediaDraft);
  const [websiteDraft, setWebsiteDraft] = useState<WebsiteDraft>(initialWebsiteDraft);
  const [textDraft, setTextDraft] = useState<TextDraft>(initialTextDraft);

  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingBoards, setIsLoadingBoards] = useState(false);
  const [isLoadingCards, setIsLoadingCards] = useState(false);
  const [isSubmittingBoard, setIsSubmittingBoard] = useState(false);
  const [isSubmittingCard, setIsSubmittingCard] = useState(false);
  const [isDeletingCardId, setIsDeletingCardId] = useState<string | null>(null);
  const [boardThemeId, setBoardThemeId] = useState<string>(boardThemePresets[0].id);

  const [error, setError] = useState<string | null>(null);
  const [cardPositions, setCardPositions] = useState<Record<string, CardPosition>>({});
  const [draggingPositionKey, setDraggingPositionKey] = useState<string | null>(null);
  const boardCanvasRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const userRef = useRef<User | null>(null);
  const cardPositionsRef = useRef<Record<string, CardPosition>>({});

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setIsLoadingAuth(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    cardPositionsRef.current = cardPositions;
  }, [cardPositions]);

  useEffect(() => {
    if (!user) {
      setBoards([]);
      setSelectedBoard(null);
      setSelectedBoardId(null);
      setCards([]);
      setCardPositions({});
      setDraggingPositionKey(null);
      setIsDeletingCardId(null);
      dragStateRef.current = null;
      return;
    }

    const loadBoards = async () => {
      setIsLoadingBoards(true);
      setError(null);
      try {
        const response = await fetchBoards(user);
        setBoards(response.boards);
        setSelectedBoardId(null);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load boards.');
      } finally {
        setIsLoadingBoards(false);
      }
    };

    void loadBoards();
  }, [user]);

  useEffect(() => {
    if (!user || !selectedBoardId) {
      setSelectedBoard(null);
      setCards([]);
      setIsDeletingCardId(null);
      return;
    }

    const loadBoardContent = async () => {
      setIsLoadingCards(true);
      setError(null);
      try {
        const [boardResponse, cardsResponse] = await Promise.all([
          fetchBoard(user, selectedBoardId),
          fetchCards(user, selectedBoardId)
        ]);

        setSelectedBoard(boardResponse.board);
        setCards(cardsResponse.cards);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load board.');
      } finally {
        setIsLoadingCards(false);
      }
    };

    void loadBoardContent();
  }, [selectedBoardId, user]);

  useEffect(() => {
    if (!selectedBoardId || cards.length === 0) {
      return;
    }

    const canvasWidth = boardCanvasRef.current?.clientWidth ?? 1200;

    setCardPositions((current) => {
      let changed = false;
      const nextPositions = { ...current };

      cards.forEach((card, index) => {
        const positionKey = getCardPositionKey(selectedBoardId, card.id);

        if (!nextPositions[positionKey]) {
          nextPositions[positionKey] =
            card.position ?? getInitialCardPosition(index, card.type, canvasWidth);
          changed = true;
        }
      });

      return changed ? nextPositions : current;
    });
  }, [cards, selectedBoardId]);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const activeDrag = dragStateRef.current;
      const canvas = boardCanvasRef.current;

      if (!activeDrag || !canvas) {
        return;
      }

      const nextX = activeDrag.originX + (event.clientX - activeDrag.startX);
      const nextY = activeDrag.originY + (event.clientY - activeDrag.startY);
      const furthestPlacedX = Object.values(cardPositionsRef.current).reduce(
        (maxX, position) => Math.max(maxX, position.x),
        0
      );
      const furthestPlacedY = Object.values(cardPositionsRef.current).reduce(
        (maxY, position) => Math.max(maxY, position.y),
        0
      );
      const minY = 12 - canvas.offsetTop;
      const maxX = Math.max(
        12,
        canvas.clientWidth - activeDrag.cardWidth - 12,
        canvas.scrollWidth - activeDrag.cardWidth - 12,
        furthestPlacedX + 320
      );
      const maxY = Math.max(
        minY,
        canvas.clientHeight - activeDrag.cardHeight - 20,
        canvas.scrollHeight - activeDrag.cardHeight - 20,
        furthestPlacedY + 320
      );

      const clampedPosition = {
        x: Math.round(Math.min(Math.max(12, nextX), maxX)),
        y: Math.round(Math.min(Math.max(minY, nextY), maxY))
      };

      setCardPositions((current) => {
        const previous = current[activeDrag.positionKey];

        if (previous && previous.x === clampedPosition.x && previous.y === clampedPosition.y) {
          return current;
        }

        return {
          ...current,
          [activeDrag.positionKey]: clampedPosition
        };
      });
    };

    const stopDragging = () => {
      const activeDrag = dragStateRef.current;
      dragStateRef.current = null;
      setDraggingPositionKey(null);

      if (!activeDrag) {
        return;
      }

      const activeUser = userRef.current;

      if (!activeUser) {
        return;
      }

      const finalPosition = cardPositionsRef.current[activeDrag.positionKey];

      if (!finalPosition) {
        return;
      }

      const persistedPosition: CardPosition = {
        x: Math.max(0, Math.min(10000, Math.round(finalPosition.x))),
        y: Math.max(0, Math.min(10000, Math.round(finalPosition.y)))
      };

      if (
        persistedPosition.x === Math.round(activeDrag.originX) &&
        persistedPosition.y === Math.round(activeDrag.originY)
      ) {
        return;
      }

      void updateCardPosition(
        activeUser,
        activeDrag.boardId,
        activeDrag.cardId,
        persistedPosition
      )
        .then((response) => {
          const savedPosition = response.card.position;

          if (!savedPosition) {
            return;
          }

          setCardPositions((current) => ({
            ...current,
            [activeDrag.positionKey]: savedPosition
          }));
        })
        .catch((saveError: unknown) => {
          setError(
            saveError instanceof Error
              ? saveError.message
              : 'Failed to save card position.'
          );
        });
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
    };
  }, []);

  const resetAddModalState = () => {
    setAddCardType(null);
    setMediaDraft(initialMediaDraft);
    setWebsiteDraft(initialWebsiteDraft);
    setTextDraft(initialTextDraft);
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    resetAddModalState();
  };

  const handleSignIn = async () => {
    setError(null);

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Google sign in failed.');
    }
  };

  const handleSignOut = async () => {
    setError(null);

    try {
      await signOut(auth);
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : 'Sign out failed.');
    }
  };

  const handleCreateBoard = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user) {
      return;
    }

    setIsSubmittingBoard(true);
    setError(null);

    try {
      const response = await createBoard(user, {
        title: boardTitle,
        description: boardDescription || undefined
      });

      setBoards((current) => [response.board, ...current]);
      setSelectedBoardId(response.board.id);
      setBoardTitle('');
      setBoardDescription('');
      setIsCreateBoardModalOpen(false);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Failed to create board.');
    } finally {
      setIsSubmittingBoard(false);
    }
  };

  const handleCreateCard = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user || !selectedBoardId || !addCardType) {
      setError('Select a board first.');
      return;
    }

    setIsSubmittingCard(true);
    setError(null);

    try {
      let createdCard: Card;

      if (addCardType === 'media') {
        if (!mediaDraft.file) {
          throw new Error('Please select an image file.');
        }

        const { key, uploadUrl } = await requestUploadUrl(user, selectedBoardId, mediaDraft.file.type);

        const uploadResponse = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': mediaDraft.file.type
          },
          body: mediaDraft.file
        });

        if (!uploadResponse.ok) {
          throw new Error('S3 upload failed.');
        }

        const cardResponse = await createCard(user, selectedBoardId, {
          type: 'media',
          title: createMediaTitle(mediaDraft.file),
          imageKey: key
        });

        createdCard = cardResponse.card;
      } else if (addCardType === 'website') {
        const normalizedUrl = new URL(websiteDraft.websiteUrl);

        if (!['http:', 'https:'].includes(normalizedUrl.protocol)) {
          throw new Error('Website URL must start with http:// or https://');
        }

        const cardResponse = await createCard(user, selectedBoardId, {
          type: 'website',
          title: websiteDraft.title,
          websiteUrl: normalizedUrl.toString()
        });

        createdCard = cardResponse.card;
      } else {
        const cardResponse = await createCard(user, selectedBoardId, {
          type: 'text',
          title: textDraft.title,
          textContent: textDraft.textContent
        });

        createdCard = cardResponse.card;
      }

      setCards((current) => [createdCard, ...current]);
      closeAddModal();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Failed to create card.');
    } finally {
      setIsSubmittingCard(false);
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!user || !selectedBoardId) {
      return;
    }

    const boardId = selectedBoardId;
    setIsDeletingCardId(cardId);
    setError(null);

    try {
      await deleteCard(user, boardId, cardId);
      setCards((current) => current.filter((card) => card.id !== cardId));
      setCardPositions((current) => {
        const positionKey = getCardPositionKey(boardId, cardId);

        if (!current[positionKey]) {
          return current;
        }

        const nextPositions = { ...current };
        delete nextPositions[positionKey];
        return nextPositions;
      });
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Failed to delete card.');
    } finally {
      setIsDeletingCardId((current) => (current === cardId ? null : current));
    }
  };

  const handleCardPointerDown = (
    event: ReactPointerEvent<HTMLElement>,
    card: Card,
    index: number
  ) => {
    if (!selectedBoardId) {
      return;
    }

    const positionKey = getCardPositionKey(selectedBoardId, card.id);
    const canvasWidth = boardCanvasRef.current?.clientWidth ?? 1200;
    const basePosition = cardPositions[positionKey] ?? getInitialCardPosition(index, card.type, canvasWidth);
    const { width, height } = getCardDimensions(card.type);
    event.preventDefault();

    dragStateRef.current = {
      boardId: selectedBoardId,
      cardId: card.id,
      positionKey,
      startX: event.clientX,
      startY: event.clientY,
      originX: basePosition.x,
      originY: basePosition.y,
      cardWidth: width,
      cardHeight: height
    };

    setCardPositions((current) => {
      if (current[positionKey]) {
        return current;
      }

      return {
        ...current,
        [positionKey]: basePosition
      };
    });

    setDraggingPositionKey(positionKey);
    setError(null);
  };

  const activeBoardTheme =
    boardThemePresets.find((theme) => theme.id === boardThemeId) ?? boardThemePresets[0];
  const boardCanvasMinHeight = Math.max(
    720,
    cards.reduce((maxBottom, card, index) => {
      const boardId = selectedBoardId ?? '';
      const positionKey = boardId ? getCardPositionKey(boardId, card.id) : card.id;
      const fallbackCanvasWidth = boardCanvasRef.current?.clientWidth ?? 1200;
      const position =
        cardPositions[positionKey] ?? getInitialCardPosition(index, card.type, fallbackCanvasWidth);
      const { height } = getCardDimensions(card.type);

      return Math.max(maxBottom, position.y + height + 160);
    }, 0)
  );

  if (isLoadingAuth) {
    return <div className="min-h-screen bg-[#eef1f7]" />;
  }

  if (!user) {
    return (
      <main className="glass-screen min-h-screen px-6 py-20">
        <section className="mx-auto w-full max-w-lg rounded-[2rem] border border-white/70 bg-white/52 p-8 shadow-glass backdrop-blur-2xl">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[#676f86]">Vision Board</p>
          <h1 className="mt-4 text-3xl font-semibold leading-tight text-[#20273a]">
            Build your board with a clean glass canvas.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5d6478]">
            Sign in with Google, open a board, and add media, website links, or text from one corner action.
          </p>

          <button
            type="button"
            onClick={() => void handleSignIn()}
            className="pill-soft mt-8 inline-flex px-6 py-3 text-sm font-semibold text-[#334059]"
          >
            Continue with Google
          </button>

          {error ? <p className="mt-4 text-sm text-rose-700">{error}</p> : null}
        </section>
      </main>
    );
  }

  return (
    <main className="glass-screen min-h-screen">
      <Snowfall
        color="rgba(255, 255, 255, 0.9)"
        snowflakeCount={85}
        speed={[0.2, 0.75]}
        radius={[0.5, 2.2]}
        wind={[-0.2, 0.15]}
        style={{ position: 'fixed', width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 5 }}
      />

      {!selectedBoardId ? (
        <section className="glass-canvas relative min-h-screen overflow-y-auto p-4 md:p-5">
          <div className="glass-grid-overlay absolute inset-0" />

          <div className="relative z-10 space-y-4">
            {error ? <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p> : null}

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-[#242b3d] md:text-2xl">All boards</h2>
                <p className="mt-1 text-xs text-[#67708a]">Choose a board to open your canvas.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateBoardModalOpen(true)}
                  className="pill-soft px-4 py-2 text-xs font-semibold text-[#33435f]"
                >
                  New Board
                </button>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="rounded-full border border-white/75 bg-white/65 px-4 py-2 text-xs font-semibold text-[#4a5064] shadow-soft transition hover:bg-white/80"
                >
                  Sign out
                </button>
              </div>
            </div>

            {isLoadingBoards ? (
              <p className="text-xs text-[#6b738d]">Loading boards...</p>
            ) : boards.length === 0 ? (
              <div className="flex min-h-[72vh] items-center justify-center">
                <div className="rounded-2xl border border-white/75 bg-white/70 px-7 py-8 text-center shadow-soft">
                  <p className="text-lg font-semibold text-[#2f3650]">No boards yet</p>
                  <p className="mt-2 text-xs text-[#6a728a]">Create your first board to get started.</p>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {boards.map((board) => (
                  <button
                    key={board.id}
                    type="button"
                    onClick={() => setSelectedBoardId(board.id)}
                    className="rounded-2xl border border-[#d9e1f1] bg-white p-4 text-left shadow-soft transition hover:bg-[#f7faff]"
                  >
                    <p className="text-sm font-semibold text-[#283049]">{clampText(board.title, 58)}</p>
                    <p className="mt-2 text-xs text-[#67708a]">{clampText(board.description || 'Open board', 110)}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        <section
          className="glass-canvas relative min-h-screen overflow-auto p-4 md:p-5"
          style={activeBoardTheme.style}
        >
          <div className="glass-grid-overlay absolute inset-0" />

          {error ? <p className="relative z-20 mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p> : null}

          <div className="relative z-10 mb-4 flex flex-wrap items-end justify-between gap-3 pt-1 md:pt-0">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[#242b3d] md:text-2xl">
                {selectedBoard?.title ?? 'Board'}
              </h2>
              {selectedBoard?.description ? (
                <p className="mt-1 text-xs text-[#67708a]">{selectedBoard.description}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <div
                className="pill-soft inline-flex items-center gap-1 px-2 py-1"
                role="group"
                aria-label="Board color presets"
              >
                {boardThemePresets.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setBoardThemeId(theme.id)}
                    className={`h-4 w-4 rounded-full border border-white/90 transition ${
                      boardThemeId === theme.id
                        ? 'ring-2 ring-[#2e3b57] ring-offset-1 ring-offset-white/40'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: theme.swatch }}
                    aria-label={`Set ${theme.name} theme`}
                    title={theme.name}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setSelectedBoardId(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/75 bg-white/72 px-3 py-1 text-[11px] font-medium text-[#687089] shadow-soft transition hover:bg-white/82"
                aria-label="View all boards"
                title="All boards"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m3 11 9-8 9 8" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 10.5V21h12V10.5" />
                </svg>
                <span>
                  {cards.length} item{cards.length === 1 ? '' : 's'}
                </span>
              </button>
            </div>
          </div>

          {isLoadingCards ? (
            <p className="relative z-10 text-xs text-[#6b738d]">Loading cards...</p>
          ) : cards.length === 0 ? (
            <div className="relative z-10 flex min-h-[72vh] items-center justify-center">
              <div className="rounded-2xl border border-white/75 bg-white/70 px-7 py-8 text-center shadow-soft">
                <p className="text-lg font-semibold text-[#2f3650]">Your canvas is empty</p>
                <p className="mt-2 text-xs text-[#6a728a]">Click + to add your first item.</p>
              </div>
            </div>
          ) : (
            <div
              ref={boardCanvasRef}
              className="relative z-10 min-h-[72vh] pb-24"
              style={{ minHeight: `${boardCanvasMinHeight}px` }}
            >
              {cards.map((card, index) => {
                const positionKey = selectedBoardId ? getCardPositionKey(selectedBoardId, card.id) : card.id;
                const canvasWidth = boardCanvasRef.current?.clientWidth ?? 1200;
                const position = cardPositions[positionKey] ?? getInitialCardPosition(index, card.type, canvasWidth);
                const isDragging = draggingPositionKey === positionKey;

                return (
                  <article
                    key={card.id}
                    onPointerDown={(event) => handleCardPointerDown(event, card, index)}
                    className={`group glass-card absolute ${card.type === 'media' ? 'w-[240px]' : 'w-[230px]'} rounded-2xl border border-white/75 bg-white/70 p-2 backdrop-blur-xl ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                    style={{
                      left: `${position.x}px`,
                      top: `${position.y}px`,
                      transform: cardTransform(index),
                      zIndex: isDragging ? 30 : 12,
                      touchAction: 'none'
                    }}
                  >
                    {card.type === 'media' ? (
                      <>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleDeleteCard(card.id);
                          }}
                          onPointerDown={(event) => event.stopPropagation()}
                          className="absolute right-4 top-4 z-30 text-white opacity-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] transition group-hover:opacity-100 group-focus-within:opacity-100 hover:text-white/85 disabled:cursor-not-allowed disabled:opacity-60"
                          aria-label="Delete image"
                          disabled={isDeletingCardId === card.id}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 7h14" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 7V5h6v2" />
                            <rect x="8" y="7.5" width="8" height="11" rx="1.5" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.75 10.5v5" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.25 10.5v5" />
                          </svg>
                        </button>
                        <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#e8edf9]">
                          <img src={card.imageUrl} alt={card.title} className="h-full w-full object-cover" loading="lazy" />
                        </div>
                      </>
                    ) : null}

                    {card.type === 'website' ? (
                      <div className="space-y-2 px-1 py-1">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleDeleteCard(card.id);
                          }}
                          onPointerDown={(event) => event.stopPropagation()}
                          className="absolute right-4 top-4 z-30 text-black opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 hover:text-black/75 disabled:cursor-not-allowed disabled:opacity-60"
                          aria-label="Delete website"
                          disabled={isDeletingCardId === card.id}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 7h14" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 7V5h6v2" />
                            <rect x="8" y="7.5" width="8" height="11" rx="1.5" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.75 10.5v5" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.25 10.5v5" />
                          </svg>
                        </button>
                        <h3 className="text-sm font-semibold text-[#283049]">{clampText(card.title, 42)}</h3>
                        <a
                          href={card.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex rounded-full border border-white/80 bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#3f4660]"
                        >
                          {websiteHost(card.websiteUrl)}
                        </a>
                      </div>
                    ) : null}

                    {card.type === 'text' ? (
                      <div className="space-y-2 px-1 py-1">
                        <h3 className="text-sm font-semibold text-[#283049]">{clampText(card.title, 42)}</h3>
                        <p className="whitespace-pre-wrap text-sm leading-snug text-[#313954]">{clampText(card.textContent, 130)}</p>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setError(null);
              setIsAddModalOpen(true);
            }}
            className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border text-3xl font-semibold leading-none text-white transition hover:-translate-y-0.5 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              borderColor: 'var(--cta-border, rgba(60, 95, 201, 0.45))',
              backgroundImage:
                'linear-gradient(140deg, var(--cta-bg-start, #5d86ff), var(--cta-bg-end, #3d67e3))',
              boxShadow: 'var(--cta-shadow, 0 12px 26px rgba(63, 101, 217, 0.32))'
            }}
            aria-label="Add new card"
            disabled={!selectedBoard}
          >
            +
          </button>
        </section>
      )}

      {isCreateBoardModalOpen ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/18 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[1.6rem] border border-white/75 bg-white/85 p-5 shadow-glass backdrop-blur-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#2b3248]">New board</h3>
              <button
                type="button"
                onClick={() => setIsCreateBoardModalOpen(false)}
                className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#5f6780]"
              >
                Close
              </button>
            </div>

            <form className="space-y-3" onSubmit={(event) => void handleCreateBoard(event)}>
              <input
                value={boardTitle}
                onChange={(event) => setBoardTitle(event.target.value)}
                placeholder="Board title"
                className="w-full rounded-xl border border-white/80 bg-white/90 px-3 py-2.5 text-sm text-[#394056] outline-none ring-[#8f9fc7]/40 transition focus:ring"
                required
                maxLength={120}
              />
              <textarea
                value={boardDescription}
                onChange={(event) => setBoardDescription(event.target.value)}
                placeholder="Description (optional)"
                className="h-24 w-full resize-none rounded-xl border border-white/80 bg-white/90 px-3 py-2.5 text-sm text-[#394056] outline-none ring-[#8f9fc7]/40 transition focus:ring"
                maxLength={1000}
              />
              <button
                type="submit"
                disabled={isSubmittingBoard}
                className="pill-soft w-full py-2.5 text-sm font-semibold text-[#33405a] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmittingBoard ? 'Creating...' : 'Create board'}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {isAddModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/18 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[1.6rem] border border-white/75 bg-white/85 p-5 shadow-glass backdrop-blur-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#2b3248]">
                {addCardType ? `Add ${addCardType}` : 'Add to board'}
              </h3>
              <button
                type="button"
                onClick={closeAddModal}
                className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#5f6780]"
              >
                Close
              </button>
            </div>

            {!addCardType ? (
              <div className="grid gap-2.5">
                <button
                  type="button"
                  onClick={() => setAddCardType('media')}
                  className="rounded-xl border border-white/80 bg-white/78 px-4 py-2.5 text-left text-xs font-semibold text-[#374059] shadow-soft"
                >
                  Media
                </button>
                <button
                  type="button"
                  onClick={() => setAddCardType('website')}
                  className="rounded-xl border border-white/80 bg-white/78 px-4 py-2.5 text-left text-xs font-semibold text-[#374059] shadow-soft"
                >
                  Website
                </button>
                <button
                  type="button"
                  onClick={() => setAddCardType('text')}
                  className="rounded-xl border border-white/80 bg-white/78 px-4 py-2.5 text-left text-xs font-semibold text-[#374059] shadow-soft"
                >
                  Text
                </button>
              </div>
            ) : (
              <form className="space-y-3" onSubmit={(event) => void handleCreateCard(event)}>
                {addCardType !== 'media' ? (
                  <button
                    type="button"
                    onClick={() => setAddCardType(null)}
                    className="rounded-full border border-white/80 bg-white/70 px-3 py-1 text-[11px] font-semibold text-[#5f6780]"
                  >
                    Back
                  </button>
                ) : null}

                {addCardType === 'media' ? (
                  <>
                    <label
                      htmlFor="media-file-input"
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/80 bg-white/90 px-3 py-3 text-sm font-semibold text-[#394763] shadow-soft transition hover:bg-white"
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="m7 9 5-5 5 5" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 20h14" />
                      </svg>
                      Choose file
                    </label>
                    <input
                      id="media-file-input"
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                      onChange={(event) =>
                        setMediaDraft((current) => ({
                          ...current,
                          file: event.target.files?.[0] ?? null
                        }))
                      }
                      className="sr-only"
                      required
                    />
                    <p className="text-center text-[11px] text-[#66708a]">
                      {mediaDraft.file ? clampText(mediaDraft.file.name, 64) : 'No file chosen'}
                    </p>
                  </>
                ) : null}

                {addCardType === 'website' ? (
                  <>
                    <input
                      value={websiteDraft.title}
                      onChange={(event) =>
                        setWebsiteDraft((current) => ({
                          ...current,
                          title: event.target.value
                        }))
                      }
                      placeholder="Title"
                      className="w-full rounded-xl border border-white/80 bg-white/90 px-3 py-2.5 text-sm text-[#394056] outline-none ring-[#8f9fc7]/40 transition focus:ring"
                      required
                      maxLength={120}
                    />
                    <input
                      type="url"
                      value={websiteDraft.websiteUrl}
                      onChange={(event) =>
                        setWebsiteDraft((current) => ({
                          ...current,
                          websiteUrl: event.target.value
                        }))
                      }
                      placeholder="https://example.com"
                      className="w-full rounded-xl border border-white/80 bg-white/90 px-3 py-2.5 text-sm text-[#394056] outline-none ring-[#8f9fc7]/40 transition focus:ring"
                      required
                      maxLength={2048}
                    />
                  </>
                ) : null}

                {addCardType === 'text' ? (
                  <>
                    <input
                      value={textDraft.title}
                      onChange={(event) =>
                        setTextDraft((current) => ({
                          ...current,
                          title: event.target.value
                        }))
                      }
                      placeholder="Title"
                      className="w-full rounded-xl border border-white/80 bg-white/90 px-3 py-2.5 text-sm text-[#394056] outline-none ring-[#8f9fc7]/40 transition focus:ring"
                      required
                      maxLength={120}
                    />
                    <textarea
                      value={textDraft.textContent}
                      onChange={(event) =>
                        setTextDraft((current) => ({
                          ...current,
                          textContent: event.target.value
                        }))
                      }
                      placeholder="Write your text"
                      className="h-32 w-full resize-none rounded-xl border border-white/80 bg-white/90 px-3 py-2.5 text-sm text-[#394056] outline-none ring-[#8f9fc7]/40 transition focus:ring"
                      required
                      maxLength={5000}
                    />
                  </>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmittingCard}
                  className="pill-soft w-full py-2.5 text-sm font-semibold text-[#33405a] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmittingCard ? 'Saving...' : 'Add to board'}
                </button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
};

export default App;
