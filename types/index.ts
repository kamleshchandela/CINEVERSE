export interface CastMember {
  actorId: string;
  name: string;
  role: string;
  imageUrl: string;
}

export interface Movie {
  _id: string;
  title: string;
  year: number;
  director: string;
  genre: string[];
  runtime: number;
  rating: number;
  language: string;
  description: string;
  longDescription: string;
  posterUrl: string;
  backdropUrl: string;
  trailerUrl: string;
  cast: CastMember[];
  +
  
  streamingOn: string[];
  isTopTen: boolean;
  topTenRank: number;
  reviewCount: number;
  createdAt: string;
}

export interface Series {
  _id: string;
  title: string;
  year: number;
  creator: string;
  genre: string[];
  seasons: number;
  episodes: number;
  rating: number;
  language: string;
  status: "Ongoing" | "Ended";
  description: string;
  longDescription: string;
  posterUrl: string;
  backdropUrl: string;
  trailerUrl?: string;
  streamingOn: string[];
  isTopTen: boolean;
  topTenRank: number;
  cast: CastMember[];
  reviewCount: number;
}

export interface ReviewReply {
  _id: string;
  userId: string;
  author: string;
  avatarUrl: string;
  body: string;
  createdAt: string;
  likes: number;
  likedBy?: string[];
}

export interface Review {
  _id: string;
  contentId: string;
  contentType: "movie" | "series";
  userId?: string;
  author: string;
  avatarUrl: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  likes: number;
  likedBy?: string[];
  replies?: ReviewReply[];
  isSeeded?: boolean;
}

export interface UserPublic {
  _id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: "member" | "critic";
  createdAt: string;
}

export interface SearchItem {
  id: string;
  title: string;
  type: "movie" | "series";
  year: number;
  genre: string[];
  rating: number;
  posterUrl: string;
}

export interface ContentStats {
  rating: number;
  reviewCount: number;
}

export interface SimilarTitleMatch {
  id: string;
  type: "movie" | "series";
  title: string;
  year: number;
  rating: number;
  posterUrl: string;
  backdropUrl: string;
  genre: string[];
  creatorOrDirector: string;
  language: string;
  score: number;
  reasons: string[];
}
