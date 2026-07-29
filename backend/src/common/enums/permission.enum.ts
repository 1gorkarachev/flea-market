// Разделы админки, доступ к которым можно выдавать ролям по отдельности
export const Permission = {
  Products: 'products',
  Categories: 'categories',
  Brands: 'brands',
  Users: 'users',
  Orders: 'orders',
} as const;
export type Permission = (typeof Permission)[keyof typeof Permission];
