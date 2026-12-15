import type { OrderStatus } from '@/modules/orders/status-machine';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  confirmed: 'To pack',
  packed: 'Packed',
  shipped: 'Posted',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
};

export const BOARD_TABS: OrderStatus[] = ['confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'];

export const PAYMENT_LABEL: Record<string, string> = {
  upi_manual: 'UPI',
  bank_transfer: 'Bank transfer',
  cash: 'Cash',
  razorpay: 'Razorpay',
  cod: 'Cash on delivery',
};
