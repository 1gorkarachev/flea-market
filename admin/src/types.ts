export const Permission = {
  Products: 'products',
  Categories: 'categories',
  Brands: 'brands',
  Users: 'users',
  Orders: 'orders',
} as const;
export type Permission = (typeof Permission)[keyof typeof Permission];

export interface Role {
  _id: string;
  name: string;
  permissions: Permission[];
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoleSummary {
  id: string;
  name: string;
  permissions: Permission[];
}

export interface User {
  _id: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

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
  id: string;
  email: string;
  role: RoleSummary;
}

export const OrderStatus = {
  New: 'new',
  Confirmed: 'confirmed',
  Processing: 'processing',
  Completed: 'completed',
  Cancelled: 'cancelled',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const DeliveryMethod = {
  Pickup: 'pickup',
  Courier: 'courier',
} as const;
export type DeliveryMethod = (typeof DeliveryMethod)[keyof typeof DeliveryMethod];

export interface OrderItem {
  product: string;
  productName: string;
  size: string;
  qty: number;
  price: number;
}

export interface Order {
  _id: string;
  items: OrderItem[];
  totalPrice: number;
  telegramChatId: number;
  telegramUserId?: number;
  telegramUsername?: string;
  telegramFirstName?: string;
  telegramLastName?: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  contactPhone: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}
