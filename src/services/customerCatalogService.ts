import type { CustomerPriceRangeKey } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import type { PaginatedResult } from '@/types/common';
import type {
  CostumeCategory,
  CostumeListItemView,
  CostumeModel,
} from '@/types/costume';
import { sortSizesForDisplay } from '@/utils/pricing';
import { normalizeVietnameseText } from '@/utils/string';
import { MAX_SEARCH_KEYWORD_LENGTH } from '@/utils/validation';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';

export type CustomerCatalogMenuKey = 'ALL' | 'ALL_CLOTHING' | CostumeCategory;

export const CUSTOMER_CATALOG_PAGE_SIZE = 10; // AC 4.1.1 AC9: 10 thẻ/trang, 5 thẻ/hàng

export interface CustomerCatalogFilter {
  categoryMenu?: CustomerCatalogMenuKey;
  keyword?: string;
  size?: string | 'ALL';
  priceRange?: CustomerPriceRangeKey;
  page?: number;
}

export interface CustomerCatalogItemView extends CostumeListItemView {
  availableSizesSorted: string[];
  isAccessory: boolean;
}

export interface CustomerCatalogResult extends PaginatedResult<CustomerCatalogItemView> {
  totalInCategory: number;
}

function matchesPriceRange(price: number, range: CustomerPriceRangeKey): boolean {
  switch (range) {
    case 'UNDER_150K':
      return price < 150_000;
    case 'FROM_150K_TO_250K':
      return price >= 150_000 && price <= 250_000;
    case 'FROM_250K_TO_350K':
      return price > 250_000 && price <= 350_000;
    case 'OVER_350K':
      return price > 350_000;
    default:
      return true;
  }
}

function buildCustomerItemView(model: CostumeModel): CustomerCatalogItemView {
  const sizes = mockDb.inventories
    .filter((inv) => inv.costumeId === model.id)
    .map((inv) => ({ ...inv }));
  const totalQuantity = sizes.reduce((sum, s) => sum + s.total, 0);
  const totalAvailable = sizes.reduce((sum, s) => sum + s.available, 0);
  const totalProcessing = sizes.reduce((sum, s) => sum + s.processing, 0);
  const availableSizes = sortSizesForDisplay(
    sizes.filter((s) => s.available > 0).map((s) => s.size),
  );

  return {
    ...model,
    images: model.images.map((img) => ({ ...img })),
    sizes,
    totalQuantity,
    totalAvailable,
    totalProcessing,
    stockStatus: totalAvailable > 0 ? 'AVAILABLE' : 'OUT_OF_STOCK',
    availableSizesSorted: availableSizes,
    isAccessory: model.category === 'ACCESSORY',
  };
}

/**
 * 4.1.1 & 4.1.3 – Danh sách, tìm kiếm và lọc mẫu trang phục phía Khách (không cần đăng nhập).
 */
export async function getCustomerCatalog(
  filter: CustomerCatalogFilter = {},
): Promise<CustomerCatalogResult> {
  await simulateNetworkDelay(160);

  const rawKeyword = filter.keyword ?? '';
  if (rawKeyword.length > MAX_SEARCH_KEYWORD_LENGTH) {
    throw new ServiceError('VALIDATION', MESSAGES.customerPortal.keywordMaxError, {
      keyword: MESSAGES.customerPortal.keywordMaxError,
    });
  }

  const menuKey = filter.categoryMenu ?? 'ALL';

  const scopedModels = mockDb.costumeModels.filter((model) => {
    if (menuKey === 'ALL') return true;
    if (menuKey === 'ALL_CLOTHING') {
      // "Tất cả trang phục" gồm 5 loại trang phục, không gồm Phụ kiện
      return model.category !== 'ACCESSORY';
    }
    return model.category === menuKey;
  });

  const allScopedViews = scopedModels.map(buildCustomerItemView);
  const totalInCategory = allScopedViews.length;
  const normalizedKw = normalizeVietnameseText(rawKeyword);

  const filtered = allScopedViews
    .filter((item) => {
      if (normalizedKw) {
        if (!normalizeVietnameseText(item.name).includes(normalizedKw)) {
          return false;
        }
      }
      if (filter.size && filter.size !== 'ALL') {
        const targetSize = filter.size.trim().toLowerCase();
        // Chỉ hiện mẫu có size đã chọn đang Còn (hỗ trợ cả quần áo lẫn phụ kiện: số giày / Freesize)
        const hasSelectedSizeAvailable = item.sizes.some((s) => {
          const sNorm = s.size.trim().toLowerCase();
          const matched =
            sNorm === targetSize ||
            (targetSize === 'freesize' && sNorm === 'free') ||
            (targetSize === 'free' && sNorm === 'freesize');
          return matched && s.available > 0;
        });
        if (!hasSelectedSizeAvailable) return false;
      }
      if (filter.priceRange && filter.priceRange !== 'ALL') {
        if (!matchesPriceRange(item.pricePerDay, filter.priceRange)) return false;
      }
      return true;
    })
    // AC 4.1.1 AC6: Mẫu Còn hiển thị trước, Hết xuống cuối; cùng tình trạng xếp A → Z theo tên mẫu
    .sort((a, b) => {
      if (a.stockStatus !== b.stockStatus) {
        return a.stockStatus === 'AVAILABLE' ? -1 : 1;
      }
      return a.name.localeCompare(b.name, 'vi');
    });

  const pageSize = CUSTOMER_CATALOG_PAGE_SIZE;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, filter.page ?? 1), totalPages);
  const startIndex = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(startIndex, startIndex + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
    totalInCategory,
  };
}

/**
 * 4.1.2 – Chi tiết mẫu trang phục phía Khách (không cần đăng nhập).
 */
export async function getCustomerCostumeDetail(
  costumeId: string,
): Promise<CustomerCatalogItemView> {
  await simulateNetworkDelay(140);
  const model = mockDb.costumeModels.find((c) => c.id === costumeId);
  if (!model) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy mẫu trang phục.');
  }
  const view = buildCustomerItemView(model);
  // Sắp xếp lại danh sách size để hiển thị chip chuẩn thứ tự XS..XL hoặc số giày tăng dần
  const sortedNames = sortSizesForDisplay(view.sizes.map((s) => s.size));
  view.sizes = sortedNames
    .map((name) => view.sizes.find((s) => s.size === name))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  return view;
}

/**
 * 4.1.4 – Lấy số lượng còn cho thuê hiện tại của 1 cặp Mẫu + Size.
 */
export function getAvailableStockSync(costumeId: string, size: string): number {
  const row = mockDb.inventories.find(
    (inv) =>
      inv.costumeId === costumeId &&
      inv.size.toLowerCase() === size.toLowerCase(),
  );
  return row ? row.available : 0;
}

/**
 * 4.1.4 AC4 – Kiểm tra lại số còn cho thuê của nhiều dòng ngay tại thời điểm đặt/tạo đơn.
 * Trả về map lỗi theo key `${costumeId}__${size}` nếu có dòng thiếu.
 */
export function checkMultipleLinesStock(
  lines: { costumeId: string; size: string; quantity: number }[],
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const line of lines) {
    const available = getAvailableStockSync(line.costumeId, line.size);
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > available) {
      errors[`${line.costumeId}__${line.size}`] =
        MESSAGES.customerPortal.outOfStockSizeError(available);
    }
  }
  return errors;
}
