import {
  ALL_ADMIN_COSTUME_CATEGORIES,
  COSTUME_CATEGORY_LABELS,
  MAX_COSTUME_DESCRIPTION_LENGTH,
  MAX_COSTUME_IMAGES,
  MAX_COSTUME_NAME_LENGTH,
  MAX_DECREASE_REASON_LENGTH,
  MIN_COSTUME_IMAGES,
  isAccessoryCategory,
  isSizeAllowedForCategory,
} from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { hasPermission } from '@/constants/permissions';
import type { AuditLogEntry } from '@/types/auditLog';
import type { PermissionKey } from '@/types/auth';
import type { PaginatedResult } from '@/types/common';
import type {
  CostumeListFilter,
  CostumeListItemView,
  CostumeModel,
  CostumeSizeInventory,
  CreateCostumePayload,
  InventoryAdjustmentChange,
  InventoryListFilter,
  InventoryRowView,
  InventorySetupRowInput,
  InventorySummaryTotals,
  InventoryTransitionEvent,
  SaveInventorySetupResult,
  UpdateCostumePayload,
} from '@/types/costume';
import type { StaffAccount } from '@/types/staff';
import { formatVndNumber, normalizeVietnameseText } from '@/utils/string';
import { validateSearchKeyword } from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';

// TODO(open-question): Page size mặc định chưa chốt trong tài liệu (docs/OPEN_QUESTIONS.md mục 6).
export const DEFAULT_COSTUME_PAGE_SIZE = 10;

function assertCallerWithPermission(
  callerId: string,
  permission: PermissionKey,
): StaffAccount {
  const caller = mockDb.staffAccounts.find((s) => s.id === callerId);
  if (!caller) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (caller.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }
  if (!hasPermission(caller.department, caller.role, permission)) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }
  return caller;
}

/**
 * 3.1.6 AC5 – Kiểm tra và tính lại Sẵn sàng = Tổng - (Đang giữ chỗ + Đã để riêng + Đang cho thuê + Đang xử lý).
 * Đảm bảo toàn vẹn: mọi cột là số nguyên >= 0 và tổng 5 cột bằng đúng Tổng số lượng.
 */
export function recalculateAvailableAndValidate(row: CostumeSizeInventory): void {
  const nextAvailable =
    row.total - (row.held + row.reserved + row.renting + row.processing);
  if (
    row.total < 0 ||
    row.held < 0 ||
    row.reserved < 0 ||
    row.renting < 0 ||
    row.processing < 0 ||
    nextAvailable < 0
  ) {
    throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
  }
  row.available = nextAvailable;
  row.updatedAt = new Date().toISOString();
}

export interface InventoryTransitionItem {
  costumeId: string;
  size: string;
  quantity: number;
  latestReturnNote?: string | null;
}

/**
 * 3.1.6 – Hàm nền tự động chuyển đổi số lượng trang phục giữa 5 trạng thái khi đơn hàng / kho đổi trạng thái.
 * Hoạt động theo cơ chế nguyên tử (snapshot + rollback nếu có lỗi ở bất kỳ dòng nào).
 */
export function applyInventoryTransition(
  event: InventoryTransitionEvent,
  items: InventoryTransitionItem[],
): void {
  const snapshots = mockDb.inventories.map((inv) => ({ ...inv }));

  try {
    for (const item of items) {
      if (item.quantity <= 0) continue;
      const row = mockDb.inventories.find(
        (inv) =>
          inv.costumeId === item.costumeId &&
          inv.size.toLowerCase() === item.size.toLowerCase(),
      );
      if (!row) {
        throw new ServiceError('NOT_FOUND', MESSAGES.handover.atomicFailureError);
      }

      switch (event) {
        case 'HOLD_ONLINE':
          if (row.available < item.quantity) {
            throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
          }
          row.held += item.quantity;
          break;
        case 'RELEASE_HOLD':
          if (row.held < item.quantity) {
            throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
          }
          row.held -= item.quantity;
          break;
        case 'CONFIRM_DEPOSIT':
          if (row.held < item.quantity) {
            throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
          }
          row.held -= item.quantity;
          row.reserved += item.quantity;
          break;
        case 'RESERVE_COUNTER':
          if (row.available < item.quantity) {
            throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
          }
          row.reserved += item.quantity;
          break;
        case 'CANCEL_BOOKED':
          if (row.reserved < item.quantity) {
            throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
          }
          row.reserved -= item.quantity;
          break;
        case 'HANDOVER':
          if (row.reserved < item.quantity) {
            throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
          }
          row.reserved -= item.quantity;
          row.renting += item.quantity;
          break;
        case 'RETURN_TO_PROCESSING':
          if (row.renting < item.quantity) {
            throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
          }
          row.renting -= item.quantity;
          row.processing += item.quantity;
          if (item.latestReturnNote !== undefined && item.latestReturnNote !== null) {
            const trimmed = item.latestReturnNote.trim();
            if (trimmed) {
              row.latestReturnNote = trimmed;
            }
          }
          break;
        case 'RETURN_LOST':
          if (row.renting < item.quantity || row.total < item.quantity) {
            throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
          }
          row.renting -= item.quantity;
          row.total -= item.quantity;
          break;
        case 'COMPLETE_CARE':
          if (row.processing < item.quantity) {
            throw new ServiceError('VALIDATION', MESSAGES.handover.atomicFailureError);
          }
          row.processing -= item.quantity;
          break;
      }

      recalculateAvailableAndValidate(row);
    }
  } catch (err) {
    // Hoàn tác toàn bộ snapshot nếu bất kỳ dòng nào thất bại (AC 6.1.3 AC1.3)
    mockDb.inventories.splice(0, mockDb.inventories.length, ...snapshots);
    throw err;
  }
}

function buildCostumeListItemView(model: CostumeModel): CostumeListItemView {
  const sizes = mockDb.inventories
    .filter((inv) => inv.costumeId === model.id)
    .map((inv) => ({ ...inv }));
  const totalQuantity = sizes.reduce((sum, s) => sum + s.total, 0);
  const totalAvailable = sizes.reduce((sum, s) => sum + s.available, 0);
  const totalProcessing = sizes.reduce((sum, s) => sum + s.processing, 0);

  return {
    ...model,
    images: model.images.map((img) => ({ ...img })),
    sizes,
    totalQuantity,
    totalAvailable,
    totalProcessing,
    stockStatus: totalAvailable > 0 ? 'AVAILABLE' : 'OUT_OF_STOCK',
  };
}

export interface CostumeListResult extends PaginatedResult<CostumeListItemView> {
  totalInSystem: number;
  availableSizesInSystem: string[];
}

/**
 * 3.1.8 – Danh sách & tìm kiếm mẫu trang phục (nội bộ).
 */
export async function getCostumeList(
  callerId: string,
  filter: CostumeListFilter = {},
  options: { simulateError?: boolean } = {},
): Promise<CostumeListResult> {
  await simulateNetworkDelay();
  assertCallerWithPermission(callerId, 'VIEW_COSTUMES');

  if (options.simulateError) {
    throw new ServiceError('LOAD_ERROR', MESSAGES.common.loadError);
  }

  const rawKeyword = filter.keyword ?? '';
  const keywordErr = validateSearchKeyword(rawKeyword);
  if (keywordErr) {
    throw new ServiceError('VALIDATION', keywordErr, { keyword: keywordErr });
  }

  const normalizedKw = normalizeVietnameseText(rawKeyword);
  const allViews = mockDb.costumeModels.map(buildCostumeListItemView);
  const totalInSystem = allViews.length;

  const sizeSet = new Set<string>();
  for (const inv of mockDb.inventories) {
    sizeSet.add(inv.size);
  }

  const filtered = allViews.filter((item) => {
    if (filter.category && filter.category !== 'ALL' && item.category !== filter.category) {
      return false;
    }

    const matchingSizes =
      filter.size && filter.size !== 'ALL'
        ? item.sizes.filter((s) => s.size === filter.size)
        : item.sizes;

    if (filter.size && filter.size !== 'ALL' && matchingSizes.length === 0) {
      return false;
    }

    if (filter.inventoryStatus && filter.inventoryStatus !== 'ALL') {
      const scopedAvailable = matchingSizes.reduce((sum, s) => sum + s.available, 0);
      const scopedProcessing = matchingSizes.reduce((sum, s) => sum + s.processing, 0);

      if (filter.inventoryStatus === 'HAS_AVAILABLE' && scopedAvailable <= 0) {
        return false;
      }
      if (filter.inventoryStatus === 'OUT_OF_AVAILABLE' && scopedAvailable > 0) {
        return false;
      }
      if (filter.inventoryStatus === 'HAS_PROCESSING' && scopedProcessing <= 0) {
        return false;
      }
    }

    if (normalizedKw) {
      const matchName = normalizeVietnameseText(item.name).includes(normalizedKw);
      const matchCode = normalizeVietnameseText(item.code).includes(normalizedKw);
      if (!matchName && !matchCode) return false;
    }

    return true;
  });

  const pageSize = filter.pageSize ?? DEFAULT_COSTUME_PAGE_SIZE;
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
    totalInSystem,
    availableSizesInSystem: Array.from(sizeSet),
  };
}

/**
 * 3.1.8 AC5 / 3.1.2 / 3.1.4 – Lấy chi tiết 1 mẫu trang phục kèm bảng tồn kho theo từng size.
 */
export async function getCostumeDetail(
  callerId: string,
  costumeId: string,
): Promise<CostumeListItemView> {
  await simulateNetworkDelay(150);
  assertCallerWithPermission(callerId, 'VIEW_COSTUMES');

  const model = mockDb.costumeModels.find((c) => c.id === costumeId);
  if (!model) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy mẫu trang phục.');
  }
  return buildCostumeListItemView(model);
}

/**
 * Kiểm tra đồng bộ tên mẫu trang phục đã tồn tại chưa (không phân biệt hoa/thường và dấu)
 * để báo lỗi realtime ngay khi người dùng nhập tên mẫu.
 */
export function isCostumeNameDuplicatedSync(
  name: string,
  excludeCostumeId?: string,
): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  const normalizedNew = normalizeVietnameseText(trimmed);
  return mockDb.costumeModels.some(
    (c) => c.id !== excludeCostumeId && normalizeVietnameseText(c.name) === normalizedNew,
  );
}

function validateCostumePayload(
  payload: CreateCostumePayload,
  excludeCostumeId?: string,
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  const trimmedName = payload.name.trim();

  if (!trimmedName) {
    fieldErrors.name = MESSAGES.costumes.form.nameRequired;
  } else if (trimmedName.length > MAX_COSTUME_NAME_LENGTH) {
    fieldErrors.name = MESSAGES.costumes.form.nameMaxLength;
  } else if (isCostumeNameDuplicatedSync(trimmedName, excludeCostumeId)) {
    fieldErrors.name = MESSAGES.costumes.form.nameDuplicated;
  }

  if (!payload.category || !ALL_ADMIN_COSTUME_CATEGORIES.includes(payload.category)) {
    fieldErrors.category = MESSAGES.costumes.form.categoryRequired;
  }

  if (!Number.isInteger(payload.pricePerDay) || payload.pricePerDay <= 0) {
    fieldErrors.pricePerDay = MESSAGES.costumes.form.priceInvalid;
  }

  if (!Number.isInteger(payload.depositAmount) || payload.depositAmount <= 0) {
    fieldErrors.depositAmount = MESSAGES.costumes.form.depositInvalid;
  }

  if (payload.description.length > MAX_COSTUME_DESCRIPTION_LENGTH) {
    fieldErrors.description = MESSAGES.costumes.form.descriptionMaxLength;
  }

  if (!payload.images || payload.images.length < MIN_COSTUME_IMAGES) {
    fieldErrors.images = MESSAGES.costumes.form.imageRequired;
  } else if (payload.images.length > MAX_COSTUME_IMAGES) {
    fieldErrors.images = MESSAGES.costumes.form.imageMaxCountError;
  }

  return fieldErrors;
}

/**
 * 3.1.1 – Thêm mẫu trang phục mới (NV Kho & Trưởng BP Kho).
 * Tự sinh mã MTPxxxx, ghi nhật ký thao tác; mẫu mới chưa có size (điều hướng sang 3.1.4).
 */
export async function createCostumeModel(
  callerId: string,
  payload: CreateCostumePayload,
): Promise<CostumeModel> {
  await simulateNetworkDelay();
  const caller = assertCallerWithPermission(callerId, 'MANAGE_COSTUMES');

  const fieldErrors = validateCostumePayload(payload);
  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const code = `MTP${String(mockDb.nextCostumeSequence).padStart(4, '0')}`;
  const id = `costume-${mockDb.nextCostumeSequence}`;
  mockDb.nextCostumeSequence += 1;

  const nowIso = new Date().toISOString();
  const created: CostumeModel = {
    id,
    code,
    name: payload.name.trim(),
    category: payload.category,
    description: payload.description.trim(),
    pricePerDay: payload.pricePerDay,
    depositAmount: payload.depositAmount,
    images: payload.images.map((img) => ({ ...img })),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  mockDb.costumeModels.unshift(created);

  recordAuditLog({
    actorId: caller.id,
    actorName: caller.fullName,
    actorCode: caller.employeeCode,
    eventType: 'CREATE_COSTUME',
    target: created.code,
    content: `Thêm mẫu trang phục ${created.code} – ${created.name} (Loại: ${COSTUME_CATEGORY_LABELS[created.category]}, Giá thuê: ${formatVndNumber(created.pricePerDay)} đ/ngày, Mức cọc: ${formatVndNumber(created.depositAmount)} đ).`,
  });

  return { ...created, images: created.images.map((i) => ({ ...i })) };
}

/**
 * 3.1.2 – Chỉnh sửa thông tin mẫu trang phục (Trưởng BP Kho theo AC 3.1.2 AC1).
 * Giữ nguyên đơn giá và mức cọc đã chốt trên các đơn thuê tạo trước đó (AC 3.1.2 AC4).
 */
export async function updateCostumeModel(
  callerId: string,
  payload: UpdateCostumePayload,
): Promise<{ model: CostumeModel; changed: boolean }> {
  await simulateNetworkDelay();
  const caller = assertCallerWithPermission(callerId, 'EDIT_COSTUME_INFO');

  const existing = mockDb.costumeModels.find((c) => c.id === payload.id);
  if (!existing) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy mẫu trang phục.');
  }

  const fieldErrors = validateCostumePayload(payload, existing.id);
  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const nextName = payload.name.trim();
  const nextDescription = payload.description.trim();
  const changes: string[] = [];

  if (existing.name !== nextName) {
    changes.push(`Tên mẫu: ${existing.name} → ${nextName}`);
  }
  if (existing.category !== payload.category) {
    changes.push(
      `Loại: ${COSTUME_CATEGORY_LABELS[existing.category]} → ${COSTUME_CATEGORY_LABELS[payload.category]}`,
    );
  }
  if (existing.pricePerDay !== payload.pricePerDay) {
    changes.push(
      `Giá thuê/ngày: ${formatVndNumber(existing.pricePerDay)} đ → ${formatVndNumber(payload.pricePerDay)} đ`,
    );
  }
  if (existing.depositAmount !== payload.depositAmount) {
    changes.push(
      `Mức cọc bảo đảm: ${formatVndNumber(existing.depositAmount)} đ → ${formatVndNumber(payload.depositAmount)} đ`,
    );
  }
  if (existing.description !== nextDescription) {
    changes.push('Cập nhật mô tả');
  }
  const prevImgIds = existing.images.map((i) => i.id).join(',');
  const nextImgIds = payload.images.map((i) => i.id).join(',');
  if (prevImgIds !== nextImgIds) {
    changes.push(`Ảnh mẫu (${existing.images.length} → ${payload.images.length} ảnh)`);
  }

  if (changes.length === 0) {
    return {
      model: { ...existing, images: existing.images.map((i) => ({ ...i })) },
      changed: false,
    };
  }

  existing.name = nextName;
  existing.category = payload.category;
  existing.pricePerDay = payload.pricePerDay;
  existing.depositAmount = payload.depositAmount;
  existing.description = nextDescription;
  existing.images = payload.images.map((img) => ({ ...img }));
  existing.updatedAt = new Date().toISOString();

  // Ghi chú AC 3.1.2 AC4: KHÔNG đụng vào unitPricePerDay / unitDeposit trên mockDb.orders.
  recordAuditLog({
    actorId: caller.id,
    actorName: caller.fullName,
    actorCode: caller.employeeCode,
    eventType: 'UPDATE_COSTUME',
    target: existing.code,
    content: `Sửa mẫu ${existing.code} – ${existing.name}: ${changes.join('; ')}.`,
  });

  return {
    model: { ...existing, images: existing.images.map((i) => ({ ...i })) },
    changed: true,
  };
}

/**
 * 3.1.3 (AC mới) – Sửa/Thiết lập tổng số lượng theo mẫu và size (CHỈ Trưởng bộ phận Kho).
 * - Khi giảm tổng số lượng ở từng dòng size: bắt buộc Lý do giảm riêng cho từng dòng (<= 500 ký tự),
 *   chặn giảm thấp hơn (Đang giữ chỗ + Đã để riêng + Đang cho thuê).
 * - Trừ phần giảm vào Đang xử lý trước (trường hợp hỏng không sửa được), phần dư trừ vào Sẵn sàng (không âm).
 * - Ghi nhật ký thao tác "Sửa số lượng" (SET_INVENTORY) cho TỪNG size thay đổi (người thực hiện, mẫu, size, số cũ → mới, lý do giảm).
 */
export async function saveCostumeInventorySetup(
  callerId: string,
  costumeId: string,
  rows: InventorySetupRowInput[],
): Promise<SaveInventorySetupResult> {
  await simulateNetworkDelay();
  const caller = assertCallerWithPermission(callerId, 'EDIT_COSTUME_INFO');

  const costume = mockDb.costumeModels.find((c) => c.id === costumeId);
  if (!costume) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy mẫu trang phục.');
  }

  const existingRows = mockDb.inventories.filter((inv) => inv.costumeId === costumeId);
  const existingById = new Map(existingRows.map((r) => [r.id, r]));

  const fieldErrors: Record<string, string> = {};
  const seenSizes = new Set<string>();
  const keptExistingIds = new Set<string>();

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const normalizedSize = row.size.trim();
    const sizeKey = normalizedSize.toLowerCase();

    if (!normalizedSize) {
      fieldErrors[`row_${i}_size`] = MESSAGES.costumes.inventorySetup.sizeRequired;
    } else if (!isSizeAllowedForCategory(costume.category, normalizedSize)) {
      fieldErrors[`row_${i}_size`] = MESSAGES.costumes.inventorySetup.sizeInvalidForCategory(
        isAccessoryCategory(costume.category),
      );
    } else if (seenSizes.has(sizeKey)) {
      fieldErrors[`row_${i}_size`] = MESSAGES.costumes.inventorySetup.sizeDuplicated;
    } else {
      seenSizes.add(sizeKey);
    }

    if (!Number.isInteger(row.total) || row.total < 0) {
      fieldErrors[`row_${i}_total`] = MESSAGES.costumes.inventorySetup.quantityInvalid;
      continue;
    }

    const existing = row.id ? existingById.get(row.id) : undefined;
    if (existing) {
      keptExistingIds.add(existing.id);
      const minCommitted = existing.held + existing.reserved + existing.renting;
      if (row.total < minCommitted) {
        fieldErrors[`row_${i}_total`] =
          MESSAGES.costumes.inventorySetup.quantityBelowCommitted(minCommitted);
      }
      if (row.total < existing.total) {
        const trimmedReason = (row.decreaseReason ?? '').trim();
        if (!trimmedReason) {
          fieldErrors[`row_${i}_reason`] = MESSAGES.costumes.inventorySetup.decreaseReasonRequired;
        } else if (trimmedReason.length > MAX_DECREASE_REASON_LENGTH) {
          fieldErrors[`row_${i}_reason`] = MESSAGES.costumes.inventorySetup.decreaseReasonMaxLength;
        }
      }
    }
  }

  // Kiểm tra các size đã lưu bị Trưởng BP Kho xóa khỏi danh sách
  const removedExistingRows = existingRows.filter((r) => !keptExistingIds.has(r.id));
  for (const removed of removedExistingRows) {
    const busyCount = removed.held + removed.reserved + removed.renting + removed.processing;
    if (busyCount > 0) {
      throw new ServiceError(
        'VALIDATION',
        `${MESSAGES.costumes.inventorySetup.cannotDeleteBusySize} (Size ${removed.size})`,
      );
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const nowIso = new Date().toISOString();
  const changes: InventoryAdjustmentChange[] = [];

  // Xóa các size đã bị loại bỏ (không vướng đơn & không đang xử lý)
  if (removedExistingRows.length > 0) {
    const removedIds = new Set(removedExistingRows.map((r) => r.id));
    for (let idx = mockDb.inventories.length - 1; idx >= 0; idx -= 1) {
      if (removedIds.has(mockDb.inventories[idx].id)) {
        mockDb.inventories.splice(idx, 1);
      }
    }
    for (const rem of removedExistingRows) {
      changes.push({
        size: rem.size,
        action: 'DELETE',
        oldTotal: rem.total,
        newTotal: 0,
      });
      recordAuditLog({
        actorId: caller.id,
        actorName: caller.fullName,
        actorCode: caller.employeeCode,
        eventType: 'SET_INVENTORY',
        target: costume.code,
        content: `Sửa số lượng ${costume.code} – ${costume.name} | Xóa Size ${rem.size} (${rem.total} → 0).`,
      });
    }
  }

  for (const row of rows) {
    const cleanSize = row.size.trim();
    const existing = row.id ? existingById.get(row.id) : undefined;

    if (existing) {
      if (existing.total !== row.total) {
        const oldTotal = existing.total;
        const delta = row.total - oldTotal;
        const trimmedReason = (row.decreaseReason ?? '').trim();
        existing.total = row.total;

        if (delta < 0) {
          // AC 3.1.3 AC4.2: Khi giảm, trừ vào Đang xử lý trước, phần còn lại trừ vào Sẵn sàng
          const reduction = Math.abs(delta);
          const deductedFromProcessing = Math.min(existing.processing, reduction);
          existing.processing -= deductedFromProcessing;
        }
        recalculateAvailableAndValidate(existing);

        changes.push({
          size: existing.size,
          action: delta < 0 ? 'DECREASE' : 'INCREASE',
          oldTotal,
          newTotal: row.total,
          reason: delta < 0 ? trimmedReason : undefined,
        });

        const reasonPart = delta < 0 ? ` · Lý do giảm: ${trimmedReason}` : '';
        recordAuditLog({
          actorId: caller.id,
          actorName: caller.fullName,
          actorCode: caller.employeeCode,
          eventType: 'SET_INVENTORY',
          target: costume.code,
          content: `Sửa số lượng ${costume.code} – ${costume.name} | Size ${existing.size}: ${oldTotal} → ${row.total}${reasonPart}.`,
        });
      }
    } else {
      const createdInv: CostumeSizeInventory = {
        id: `inv-${mockDb.nextInventorySequence}`,
        costumeId,
        size: cleanSize,
        total: row.total,
        available: row.total,
        held: 0,
        reserved: 0,
        renting: 0,
        processing: 0,
        latestReturnNote: null,
        updatedAt: nowIso,
      };
      mockDb.nextInventorySequence += 1;
      mockDb.inventories.push(createdInv);

      changes.push({
        size: cleanSize,
        action: 'ADD',
        oldTotal: 0,
        newTotal: row.total,
      });

      recordAuditLog({
        actorId: caller.id,
        actorName: caller.fullName,
        actorCode: caller.employeeCode,
        eventType: 'SET_INVENTORY',
        target: costume.code,
        content: `Sửa số lượng ${costume.code} – ${costume.name} | Thêm Size ${cleanSize}: 0 → ${row.total}.`,
      });
    }
  }

  return {
    inventories: mockDb.inventories
      .filter((inv) => inv.costumeId === costumeId)
      .map((inv) => ({ ...inv })),
    changes,
  };
}

/**
 * 3.1.3 AC4.7 – Đọc lịch sử điều chỉnh tổng số lượng của một mẫu để hiển thị trong cửa sổ Chi tiết mẫu.
 */
export function getCostumeInventoryHistorySync(costumeCode: string): AuditLogEntry[] {
  return mockDb.auditLogs
    .filter((entry) => entry.eventType === 'SET_INVENTORY' && entry.target === costumeCode)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .map((entry) => ({ ...entry }));
}

export interface InventoryListResult extends PaginatedResult<InventoryRowView> {
  summary: InventorySummaryTotals;
  availableSizesInSystem: string[];
}

/**
 * 3.1.5 – Xem bảng số lượng trang phục theo từng cặp Mẫu + Size và 5 trạng thái (Read-only, mọi NV nội bộ).
 */
export async function getInventoryStatusList(
  callerId: string,
  filter: InventoryListFilter = {},
  options: { simulateError?: boolean } = {},
): Promise<InventoryListResult> {
  await simulateNetworkDelay();
  assertCallerWithPermission(callerId, 'VIEW_COSTUMES');

  if (options.simulateError) {
    throw new ServiceError('LOAD_ERROR', MESSAGES.common.loadError);
  }

  const rawKeyword = filter.keyword ?? '';
  const keywordErr = validateSearchKeyword(rawKeyword);
  if (keywordErr) {
    throw new ServiceError('VALIDATION', keywordErr, { keyword: keywordErr });
  }

  const normalizedKw = normalizeVietnameseText(rawKeyword);
  const costumeMap = new Map(mockDb.costumeModels.map((c) => [c.id, c]));

  const allRows: InventoryRowView[] = [];
  const sizeSet = new Set<string>();
  const summary: InventorySummaryTotals = {
    total: 0,
    available: 0,
    held: 0,
    reserved: 0,
    renting: 0,
    processing: 0,
  };

  for (const inv of mockDb.inventories) {
    const costume = costumeMap.get(inv.costumeId);
    if (!costume) continue;
    sizeSet.add(inv.size);
    summary.total += inv.total;
    summary.available += inv.available;
    summary.held += inv.held;
    summary.reserved += inv.reserved;
    summary.renting += inv.renting;
    summary.processing += inv.processing;

    allRows.push({
      ...inv,
      costumeCode: costume.code,
      costumeName: costume.name,
      category: costume.category,
      thumbnailUrl: costume.images[0]?.url,
    });
  }

  const filtered = allRows.filter((row) => {
    if (filter.category && filter.category !== 'ALL' && row.category !== filter.category) {
      return false;
    }
    if (filter.size && filter.size !== 'ALL' && row.size !== filter.size) {
      return false;
    }
    if (filter.inventoryStatus && filter.inventoryStatus !== 'ALL') {
      if (filter.inventoryStatus === 'HAS_AVAILABLE' && row.available <= 0) return false;
      if (filter.inventoryStatus === 'OUT_OF_AVAILABLE' && row.available > 0) return false;
      if (filter.inventoryStatus === 'HAS_PROCESSING' && row.processing <= 0) return false;
    }
    if (normalizedKw) {
      const matchName = normalizeVietnameseText(row.costumeName).includes(normalizedKw);
      const matchCode = normalizeVietnameseText(row.costumeCode).includes(normalizedKw);
      if (!matchName && !matchCode) return false;
    }
    return true;
  });

  const pageSize = filter.pageSize ?? DEFAULT_COSTUME_PAGE_SIZE;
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
    summary,
    availableSizesInSystem: Array.from(sizeSet),
  };
}
