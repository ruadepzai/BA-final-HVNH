import { MESSAGES } from '@/constants/messages';
import { hasPermission } from '@/constants/permissions';
import type { PaginatedResult } from '@/types/common';
import type { InventoryRowView, ProcessingListFilter } from '@/types/costume';
import type { StaffAccount } from '@/types/staff';
import { normalizeVietnameseText } from '@/utils/string';
import { validateSearchKeyword } from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import { applyInventoryTransition, DEFAULT_COSTUME_PAGE_SIZE } from './costumeService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';

function assertProcessingViewer(callerId: string): StaffAccount {
  const caller = mockDb.staffAccounts.find((s) => s.id === callerId);
  if (!caller) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (caller.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }
  if (!hasPermission(caller.department, caller.role, 'VIEW_PROCESSING_COSTUMES')) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }
  return caller;
}

function assertProcessingUpdater(callerId: string): StaffAccount {
  const caller = assertProcessingViewer(callerId);
  if (!hasPermission(caller.department, caller.role, 'UPDATE_PROCESSING_COSTUMES')) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }
  return caller;
}

export interface ProcessingListResult extends PaginatedResult<InventoryRowView> {
  availableSizes: string[];
}

/**
 * 3.2.2 – Xem và lọc danh sách trang phục đang xử lý (SL đang xử lý > 0).
 * Khớp 100% cùng nguồn mockDb.inventories với màn 3.1.5.
 */
export async function getProcessingCostumes(
  callerId: string,
  filter: ProcessingListFilter = {},
  options: { simulateError?: boolean } = {},
): Promise<ProcessingListResult> {
  await simulateNetworkDelay();
  assertProcessingViewer(callerId);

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

  const sizeSet = new Set<string>();
  const processingRows: InventoryRowView[] = [];

  for (const inv of mockDb.inventories) {
    if (inv.processing <= 0) continue;
    const costume = costumeMap.get(inv.costumeId);
    if (!costume) continue;
    sizeSet.add(inv.size);
    processingRows.push({
      ...inv,
      costumeCode: costume.code,
      costumeName: costume.name,
      category: costume.category,
      thumbnailUrl: costume.images[0]?.url,
    });
  }

  const filtered = processingRows.filter((row) => {
    if (filter.size && filter.size !== 'ALL' && row.size !== filter.size) {
      return false;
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
    availableSizes: Array.from(sizeSet),
  };
}

/**
 * 3.2.1 – Cập nhật trạng thái trang phục từ Đang xử lý sang Sẵn sàng (chỉ NV Kho & Trưởng BP Kho).
 */
export async function moveProcessingToReady(
  callerId: string,
  inventoryId: string,
  quantity: number,
): Promise<{ movedQuantity: number; remainingProcessing: number; size: string }> {
  await simulateNetworkDelay();
  const caller = assertProcessingUpdater(callerId);

  const row = mockDb.inventories.find((inv) => inv.id === inventoryId);
  if (!row || row.processing <= 0) {
    throw new ServiceError('NOT_FOUND', 'Dòng trang phục không còn ở trạng thái Đang xử lý.');
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new ServiceError(
      'VALIDATION',
      MESSAGES.care.modal.invalidQuantityError(row.processing),
      { quantity: MESSAGES.care.modal.invalidQuantityError(row.processing) },
    );
  }

  if (quantity > row.processing) {
    throw new ServiceError(
      'VALIDATION',
      MESSAGES.care.modal.exceedError(row.processing),
      { quantity: MESSAGES.care.modal.exceedError(row.processing) },
    );
  }

  const costume = mockDb.costumeModels.find((c) => c.id === row.costumeId);

  applyInventoryTransition('COMPLETE_CARE', [
    {
      costumeId: row.costumeId,
      size: row.size,
      quantity,
    },
  ]);

  recordAuditLog({
    actorId: caller.id,
    actorName: caller.fullName,
    actorCode: caller.employeeCode,
    eventType: 'COMPLETE_CARE',
    target: costume?.code ?? row.costumeId,
    content: `Chuyển ${quantity} bộ ${costume?.name ?? row.costumeId} (Size ${row.size}) từ Đang xử lý sang Sẵn sàng.`,
  });

  return {
    movedQuantity: quantity,
    remainingProcessing: row.processing,
    size: row.size,
  };
}
