import dayjs from 'dayjs';
import { MESSAGES } from '@/constants/messages';
import { hasPermission } from '@/constants/permissions';
import type { AuditEventType, AuditLogEntry, AuditLogFilter } from '@/types/auditLog';
import type { PaginatedResult } from '@/types/common';
import { parseStrictVietnameseDate } from '@/utils/date';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';

// TODO(open-question): Page size mặc định chưa chốt trong tài liệu (docs/OPEN_QUESTIONS.md mục 6).
export const DEFAULT_AUDIT_PAGE_SIZE = 10;

export interface RecordAuditParams {
  actorId: string;
  actorName: string;
  actorCode: string;
  eventType: AuditEventType;
  target: string;
  content: string;
}

/**
 * 2.1.2 – Ghi nhật ký thao tác tự động.
 * Không có chức năng sửa/xóa; tuyệt đối không ghi mật khẩu hoặc chuỗi băm.
 */
export function recordAuditLog(params: RecordAuditParams): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: `log-${mockDb.nextAuditSequence}`,
    timestamp: new Date().toISOString(),
    actorId: params.actorId,
    actorName: params.actorName,
    actorCode: params.actorCode,
    eventType: params.eventType,
    target: params.target,
    content: params.content,
  };
  mockDb.nextAuditSequence += 1;
  mockDb.auditLogs.unshift(entry);
  return entry;
}

export interface AuditActorOption {
  id: string;
  label: string;
}

export async function getAuditActorOptions(callerId: string): Promise<AuditActorOption[]> {
  await simulateNetworkDelay(120);
  const caller = mockDb.staffAccounts.find((s) => s.id === callerId);
  if (!caller) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (caller.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }
  if (!hasPermission(caller.department, caller.role, 'VIEW_AUDIT_LOGS')) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }

  const staffOptions: AuditActorOption[] = mockDb.staffAccounts.map((staff) => ({
    id: staff.id,
    label: `${staff.fullName} (${staff.employeeCode})`,
  }));

  return [
    ...staffOptions,
    { id: 'SYSTEM', label: MESSAGES.common.systemActor },
  ];
}

export interface GetAuditLogsOptions {
  simulateError?: boolean;
}

/**
 * 2.1.3 – Xem và lọc nhật ký thao tác (chỉ Chủ cửa hàng).
 */
export async function getAuditLogs(
  callerId: string,
  filter: AuditLogFilter = {},
  options: GetAuditLogsOptions = {},
): Promise<PaginatedResult<AuditLogEntry>> {
  await simulateNetworkDelay();

  const caller = mockDb.staffAccounts.find((s) => s.id === callerId);
  if (!caller) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (caller.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }
  if (!hasPermission(caller.department, caller.role, 'VIEW_AUDIT_LOGS')) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }

  if (options.simulateError) {
    throw new ServiceError('LOAD_ERROR', MESSAGES.common.loadError);
  }

  let parsedFrom: dayjs.Dayjs | null = null;
  let parsedTo: dayjs.Dayjs | null = null;

  if (filter.fromDate && filter.fromDate.trim() !== '') {
    parsedFrom = parseStrictVietnameseDate(filter.fromDate);
    if (!parsedFrom) {
      throw new ServiceError('VALIDATION', MESSAGES.validation.invalidDate, {
        fromDate: MESSAGES.validation.invalidDate,
      });
    }
  }

  if (filter.toDate && filter.toDate.trim() !== '') {
    parsedTo = parseStrictVietnameseDate(filter.toDate);
    if (!parsedTo) {
      throw new ServiceError('VALIDATION', MESSAGES.validation.invalidDate, {
        toDate: MESSAGES.validation.invalidDate,
      });
    }
  }

  if (parsedFrom && parsedTo && parsedTo.isBefore(parsedFrom, 'day')) {
    throw new ServiceError('VALIDATION', MESSAGES.validation.toDateBeforeFromDate, {
      toDate: MESSAGES.validation.toDateBeforeFromDate,
    });
  }

  const fromMs = parsedFrom ? parsedFrom.startOf('day').valueOf() : null;
  const toMs = parsedTo ? parsedTo.endOf('day').valueOf() : null;

  const filtered = mockDb.auditLogs
    .filter((entry) => {
      const entryMs = dayjs(entry.timestamp).valueOf();
      if (fromMs !== null && entryMs < fromMs) return false;
      if (toMs !== null && entryMs > toMs) return false;
      if (filter.actorId && filter.actorId !== 'ALL' && entry.actorId !== filter.actorId) {
        return false;
      }
      if (filter.eventType && filter.eventType !== 'ALL' && entry.eventType !== filter.eventType) {
        return false;
      }
      return true;
    })
    .sort((a, b) => dayjs(b.timestamp).valueOf() - dayjs(a.timestamp).valueOf());

  const pageSize = filter.pageSize ?? DEFAULT_AUDIT_PAGE_SIZE;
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
  };
}
