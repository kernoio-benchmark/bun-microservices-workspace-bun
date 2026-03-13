export interface User {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  stock: number;
  createdAt: string;
}

export interface ServiceResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface AuthTokenPayload {
  userId: string;
  email: string;
  expiresAt: number;
}
