export type Board = {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  ownerId: string;
};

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
  imageUrl: string;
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
      type: 'media';
      title: string;
      description?: string;
      imageKey: string;
    }
  | {
      type: 'website';
      title: string;
      description?: string;
      websiteUrl: string;
    }
  | {
      type: 'text';
      title: string;
      description?: string;
      textContent: string;
    };
