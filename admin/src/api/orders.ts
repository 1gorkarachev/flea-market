import { apiClient } from './client';
import type { Order, OrderStatus } from '../types';

export function fetchOrders() {
  return apiClient.get<Order[]>('/admin/orders').then((r) => r.data);
}

export function fetchOrder(id: string) {
  return apiClient.get<Order>(`/admin/orders/${id}`).then((r) => r.data);
}

export function updateOrderStatus(id: string, status: OrderStatus) {
  return apiClient.patch<Order>(`/admin/orders/${id}/status`, { status }).then((r) => r.data);
}
