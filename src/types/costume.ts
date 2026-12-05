import type { StockStatus } from './common';

export type CostumeCategory =
  | 'AO_DAI'
  | 'PARTY_DRESS'
  | 'VEST'
  | 'PERFORMANCE'
  | 'PHOTOSHOOT'
  // TODO(open-question): Bổ sung ACCESSORY theo AC 4.1.1 (menu 7 mục phía Khách); xem docs/OPEN_QUESTIONS.md mục 16.
  | 'ACCESSORY';

export interface CostumeImageItem {
  id: string;
  name: string;
  url: string;
  sizeBytes: number;
  mimeType: string;
}

export interface CostumeModel {
  id: string;
  code: string;
  name: string;
  category: CostumeCategory;
  description: string;
  pricePerDay: number;
  depositAmount: number;
  images: CostumeImageItem[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Bản ghi tồn kho theo từng cặp Mẫu + Size (3.1.4, 3.1.5, 3.1.6).
 * Nguyên tắc bất biến: total = available + held + reserved + renting + processing; mọi cột >= 0.
 */
export interface CostumeSizeInventory {
  id: string;
  costumeId: string;
  size: string;
  total: number;
  available: number;
  held: number; // Đang giữ chỗ (đơn Chờ cọc / Chờ xác nhận)
  reserved: number; // Đã để riêng (đơn Đã đặt)
  renting: number; // Đang cho thuê (đơn Đang thuê)
  processing: number; // Đang xử lý (giặt/sửa sau khi trả)
  latestReturnNote: string | null;
  updatedAt: string;
}

export type InventoryStatusFilter =
  | 'ALL'
  | 'HAS_AVAILABLE'
  | 'OUT_OF_AVAILABLE'
  | 'HAS_PROCESSING';

export interface CostumeListItemView extends CostumeModel {
  sizes: CostumeSizeInventory[];
  totalQuantity: number;
  totalAvailable: number;
  totalProcessing: number;
  stockStatus: StockStatus;
}

export interface InventoryRowView extends CostumeSizeInventory {
  costumeCode: string;
  costumeName: string;
  category: CostumeCategory;
  thumbnailUrl?: string;
}

export interface InventorySummaryTotals {
  total: number;
  available: number;
  held: number;
  reserved: number;
  renting: number;
  processing: number;
}

export interface CostumeListFilter {
  keyword?: string;
  category?: CostumeCategory | 'ALL';
  size?: string | 'ALL';
  inventoryStatus?: InventoryStatusFilter;
  page?: number;
  pageSize?: number;
}

export interface InventoryListFilter {
  keyword?: string;
  category?: CostumeCategory | 'ALL';
  size?: string | 'ALL';
  inventoryStatus?: InventoryStatusFilter;
  page?: number;
  pageSize?: number;
}

export interface CreateCostumePayload {
  name: string;
  category: CostumeCategory;
  pricePerDay: number;
  depositAmount: number;
  description: string;
  images: CostumeImageItem[];
}

export interface UpdateCostumePayload extends CreateCostumePayload {
  id: string;
}

export interface InventorySetupRowInput {
  id?: string;
  size: string;
  total: number;
  decreaseReason?: string;
}

export interface InventoryAdjustmentChange {
  size: string;
  action: 'ADD' | 'INCREASE' | 'DECREASE' | 'DELETE';
  oldTotal: number;
  newTotal: number;
  reason?: string;
}

export interface SaveInventorySetupResult {
  inventories: CostumeSizeInventory[];
  changes: InventoryAdjustmentChange[];
}

export interface ProcessingListFilter {
  keyword?: string;
  size?: string | 'ALL';
  page?: number;
  pageSize?: number;
}

export type InventoryTransitionEvent =
  | 'HOLD_ONLINE'
  | 'RELEASE_HOLD'
  | 'CONFIRM_DEPOSIT'
  | 'RESERVE_COUNTER'
  | 'CANCEL_BOOKED'
  | 'HANDOVER'
  | 'RETURN_TO_PROCESSING'
  | 'RETURN_LOST'
  | 'COMPLETE_CARE';
