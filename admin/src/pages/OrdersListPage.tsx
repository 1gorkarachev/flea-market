import { useEffect, useState } from 'react';
import { fetchOrders, updateOrderStatus } from '../api/orders';
import { PageLoader } from '../components/Spinner';
import { DeliveryMethod, OrderStatus, type Order } from '../types';

const statusLabels: Record<OrderStatus, string> = {
  [OrderStatus.New]: 'Новый',
  [OrderStatus.Confirmed]: 'Подтверждён',
  [OrderStatus.Processing]: 'В работе',
  [OrderStatus.Completed]: 'Выполнен',
  [OrderStatus.Cancelled]: 'Отменён',
};

const statusColors: Record<OrderStatus, string> = {
  [OrderStatus.New]: 'bg-blue-100 text-blue-700',
  [OrderStatus.Confirmed]: 'bg-indigo-100 text-indigo-700',
  [OrderStatus.Processing]: 'bg-amber-100 text-amber-700',
  [OrderStatus.Completed]: 'bg-green-100 text-green-700',
  [OrderStatus.Cancelled]: 'bg-red-100 text-red-700',
};

const deliveryLabels: Record<DeliveryMethod, string> = {
  [DeliveryMethod.Pickup]: 'Самовывоз',
  [DeliveryMethod.Courier]: 'Доставка курьером',
};

function orderNumber(id: string): string {
  return id.slice(-6).toUpperCase();
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrdersListPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  function load() {
    setIsLoading(true);
    fetchOrders()
      .then(setOrders)
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleStatusChange(id: string, status: OrderStatus) {
    setError(null);
    setUpdatingId(id);
    try {
      const updated = await updateOrderStatus(id, status);
      setOrders((prev) => prev.map((o) => (o._id === id ? updated : o)));
    } catch {
      setError('Не удалось обновить статус заказа');
    } finally {
      setUpdatingId(null);
    }
  }

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Заказы</h1>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {orders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
          Заказов пока нет
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-sm font-semibold text-slate-900">
                    №{orderNumber(order._id)}
                  </span>
                  <span className="ml-2 text-xs text-slate-500">{formatDate(order.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[order.status]}`}
                  >
                    {statusLabels[order.status]}
                  </span>
                  <select
                    value={order.status}
                    disabled={updatingId === order._id}
                    onChange={(e) => handleStatusChange(order._id, e.target.value as OrderStatus)}
                    className="rounded-lg border border-slate-300 px-2 py-1 text-xs focus:border-slate-500 focus:outline-none disabled:opacity-50"
                  >
                    {Object.values(OrderStatus).map((s) => (
                      <option key={s} value={s}>
                        {statusLabels[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ul className="mb-3 space-y-1 text-sm text-slate-700">
                {order.items.map((item, i) => (
                  <li key={i} className="flex justify-between">
                    <span>
                      {item.productName} ({item.size}) × {item.qty}
                    </span>
                    <span>{item.price * item.qty} ₽</span>
                  </li>
                ))}
              </ul>

              <div className="grid grid-cols-1 gap-1 border-t border-slate-100 pt-3 text-xs text-slate-600 sm:grid-cols-2">
                <div>
                  <span className="font-medium text-slate-900">Получение:</span>{' '}
                  {deliveryLabels[order.deliveryMethod]}
                </div>
                {order.deliveryAddress && (
                  <div>
                    <span className="font-medium text-slate-900">Адрес:</span>{' '}
                    {order.deliveryAddress}
                  </div>
                )}
                <div>
                  <span className="font-medium text-slate-900">Телефон:</span> {order.contactPhone}
                </div>
                <div>
                  <span className="font-medium text-slate-900">Telegram:</span>{' '}
                  {[order.telegramFirstName, order.telegramLastName].filter(Boolean).join(' ') ||
                    '—'}
                  {order.telegramUsername && ` (@${order.telegramUsername})`}
                </div>
              </div>

              <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                <span className="text-base font-semibold text-slate-900">
                  Итого: {order.totalPrice} ₽
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
