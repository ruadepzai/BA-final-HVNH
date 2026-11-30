import type { OrderStatus } from '@/types/common';

export interface OrderStatusStyle {
  label: string;
  backgroundColor: string;
  textColor: string;
}

/**
 * Map duy nhất quy định màu nhãn 6 trạng thái đơn thuê.
 * Đối chiếu: docs/01_design-system.md (Nhãn trạng thái đơn)
 */
export const ORDER_STATUS_MAP: Record<OrderStatus, OrderStatusStyle> = {
  PENDING_DEPOSIT: {
    label: 'Chờ cọc',
    backgroundColor: '#E0A800',
    textColor: '#333333',
  },
  PENDING_CONFIRMATION: {
    label: 'Chờ xác nhận',
    backgroundColor: '#2474BF',
    textColor: '#FFFFFF',
  },
  BOOKED: {
    label: 'Đã đặt',
    backgroundColor: '#7B5EA7',
    textColor: '#FFFFFF',
  },
  RENTING: {
    label: 'Đang thuê',
    backgroundColor: '#2E8B57',
    textColor: '#FFFFFF',
  },
  RETURNED: {
    label: 'Đã trả',
    backgroundColor: '#666666',
    textColor: '#FFFFFF',
  },
  CANCELLED: {
    label: 'Đã hủy',
    backgroundColor: '#C0392B',
    textColor: '#FFFFFF',
  },
};
