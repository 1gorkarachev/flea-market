import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Product } from '../types';

export interface CartLine {
  product: Product;
  size: string;
  qty: number;
}

interface CartContextValue {
  lines: CartLine[];
  totalCount: number;
  totalPrice: number;
  addItem: (product: Product, size: string, qty: number) => void;
  updateQty: (productId: string, size: string, qty: number) => void;
  removeItem: (productId: string, size: string) => void;
  clear: () => void;
}

const STORAGE_KEY = 'cart';

const CartContext = createContext<CartContextValue | undefined>(undefined);

function readStoredLines(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function unitPrice(product: Product): number {
  if (!product.discountPercent) return product.price;
  return Math.round(product.price * (1 - product.discountPercent / 100));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => readStoredLines());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  function addItem(product: Product, size: string, qty: number) {
    setLines((prev) => {
      const existing = prev.find((l) => l.product._id === product._id && l.size === size);
      if (existing) {
        return prev.map((l) =>
          l.product._id === product._id && l.size === size ? { ...l, qty: l.qty + qty } : l,
        );
      }
      return [...prev, { product, size, qty }];
    });
  }

  function updateQty(productId: string, size: string, qty: number) {
    setLines((prev) =>
      prev.map((l) => (l.product._id === productId && l.size === size ? { ...l, qty } : l)),
    );
  }

  function removeItem(productId: string, size: string) {
    setLines((prev) => prev.filter((l) => !(l.product._id === productId && l.size === size)));
  }

  function clear() {
    setLines([]);
  }

  const totalCount = lines.reduce((sum, l) => sum + l.qty, 0);
  const totalPrice = lines.reduce((sum, l) => sum + unitPrice(l.product) * l.qty, 0);

  return (
    <CartContext.Provider
      value={{ lines, totalCount, totalPrice, addItem, updateQty, removeItem, clear }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
