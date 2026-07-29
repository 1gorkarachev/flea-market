import { apiClient } from './client';

export interface CartItemInput {
  product: string;
  size: string;
  qty: number;
}

export function createCart(items: CartItemInput[]) {
  return apiClient.post<{ id: string }>('/carts', { items }).then((r) => r.data.id);
}
