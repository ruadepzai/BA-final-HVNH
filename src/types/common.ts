export type OrderStatus =
  | 'PENDING_DEPOSIT'
  | 'PENDING_CONFIRMATION'
  | 'BOOKED'
  | 'RENTING'
  | 'RETURNED'
  | 'CANCELLED';

export type StockStatus = 'AVAILABLE' | 'OUT_OF_STOCK';

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CostumeCardItem {
  id: string;
  code: string;
  name: string;
  imageUrl?: string;
  pricePerDay: number;
  stockStatus: StockStatus;
  availableSizes?: string[];
}

export interface CostumeLineData {
  id: string;
  code: string;
  name: string;
  size: string;
  quantity: number;
  imageUrl?: string;
}
