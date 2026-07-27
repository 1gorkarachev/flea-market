export const Role = {
  Admin: 'admin',
  Customer: 'customer',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export interface CategorySummary {
  _id: string;
  name: string;
}

export interface Category {
  _id: string;
  name: string;
  parent: CategorySummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface Brand {
  _id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export const ProductGender = {
  Male: 'male',
  Female: 'female',
  Unisex: 'unisex',
} as const;
export type ProductGender = (typeof ProductGender)[keyof typeof ProductGender];

export interface ProductVariant {
  size: string;
  stock: number;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  category: Category;
  gender: ProductGender;
  brand: Brand | null;
  color?: string;
  price: number;
  discountPercent: number;
  images: string[];
  variants: ProductVariant[];
  isActive: boolean;
  isRecommended: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface CurrentUser {
  userId: string;
  email: string;
  role: Role;
}
