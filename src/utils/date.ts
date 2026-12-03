import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { MESSAGES } from '@/constants/messages';

dayjs.extend(customParseFormat);

export const DATE_DISPLAY_FORMAT = 'DD/MM/YYYY';
export const AUDIT_TIMESTAMP_FORMAT = 'HH:mm DD/MM/YYYY';
export const STANDARD_DATETIME_FORMAT = 'DD/MM/YYYY HH:mm';

export const TEMP_PASSWORD_TTL_HOURS = 24;

/**
 * Định dạng thời gian cho bảng Nhật ký thao tác theo đúng AC 2.1.3: hh:mm dd/mm/yyyy (giờ Việt Nam).
 */
export function formatAuditTimestamp(isoString: string): string {
  return dayjs(isoString).format(AUDIT_TIMESTAMP_FORMAT);
}

/**
 * Định dạng thời điểm hết hạn mật khẩu tạm / ngày giờ tiêu chuẩn: dd/mm/yyyy hh:mm.
 */
export function formatDateTime(isoString: string): string {
  return dayjs(isoString).format(STANDARD_DATETIME_FORMAT);
}

/**
 * Kiểm tra chuỗi ngày nhập tay theo định dạng dd/mm/yyyy (hỗ trợ 1–2 chữ số cho ngày/tháng, 4 chữ số cho năm)
 * và có tồn tại trên lịch không.
 */
export function parseStrictVietnameseDate(input: string): dayjs.Dayjs | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const parsed = dayjs().year(year).month(month - 1).date(day).startOf('day');
  if (
    !parsed.isValid() ||
    parsed.year() !== year ||
    parsed.month() !== month - 1 ||
    parsed.date() !== day
  ) {
    return null;
  }
  return parsed;
}

/**
 * Kiểm tra chuỗi ngày từ 3 ô Ngày/Tháng/Năm đã được người dùng điền đủ cả 3 ô (năm đủ 4 chữ số) chưa.
 */
export function isCompleteDateInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  const parts = trimmed.split('/');
  if (parts.length !== 3) return false;
  const [d, m, y] = parts.map((p) => p.trim());
  return d.length > 0 && m.length > 0 && y.length === 4;
}

export interface FilterDateValidationOptions {
  minYear?: number;
  maxYear?: number;
  /** true khi bấm Tìm kiếm (bắt lỗi cả ngày điền dở), false khi kiểm tra realtime (đợi điền đủ ngày/tháng/năm) */
  requireComplete?: boolean;
}

export function validateSingleFilterDate(
  raw: string,
  options: FilterDateValidationOptions = {},
): { error: string | null; parsed: dayjs.Dayjs | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { error: null, parsed: null };

  const ready = options.requireComplete ? true : isCompleteDateInput(trimmed);
  if (!ready) return { error: null, parsed: null };

  const parsed = parseStrictVietnameseDate(trimmed);
  if (!parsed) {
    return { error: MESSAGES.validation.invalidDate, parsed: null };
  }
  if (
    options.minYear !== undefined &&
    options.maxYear !== undefined &&
    (parsed.year() < options.minYear || parsed.year() > options.maxYear)
  ) {
    return {
      error: MESSAGES.validation.filterYearRange(options.minYear, options.maxYear),
      parsed: null,
    };
  }
  return { error: null, parsed };
}

export function validateFilterDateRange(
  fromRaw: string,
  toRaw: string,
  options: FilterDateValidationOptions = {},
): { fromError: string | null; toError: string | null } {
  const fromRes = validateSingleFilterDate(fromRaw, options);
  const toRes = validateSingleFilterDate(toRaw, options);

  let toError = toRes.error;
  if (!fromRes.error && !toError && fromRes.parsed && toRes.parsed) {
    if (toRes.parsed.isBefore(fromRes.parsed, 'day')) {
      toError = MESSAGES.validation.toDateBeforeFromDate;
    }
  }
  return { fromError: fromRes.error, toError };
}

/**
 * Tạo mốc thời gian tương đối so với thời điểm hiện tại (Date.now() ± giờ).
 */
export function isoFromNowHours(offsetHours: number): string {
  return new Date(Date.now() + offsetHours * 60 * 60 * 1000).toISOString();
}

export function isoFromNowMinutes(offsetMinutes: number): string {
  return new Date(Date.now() + offsetMinutes * 60 * 1000).toISOString();
}

export function isIsoExpired(isoString: string | null): boolean {
  if (!isoString) return true;
  return new Date(isoString).getTime() < Date.now();
}

/**
 * Khoảng ngày mặc định cho màn Nhật ký thao tác (2.1.3): 7 ngày gần nhất.
 * TODO(open-question): Xem docs/OPEN_QUESTIONS.md mục 4 (AC 2.1.3 dòng 7 để trống).
 */
export function getDefaultAuditDateRange(): { fromDate: string; toDate: string } {
  const today = dayjs();
  const sevenDaysAgo = today.subtract(6, 'day');
  return {
    fromDate: sevenDaysAgo.format(DATE_DISPLAY_FORMAT),
    toDate: today.format(DATE_DISPLAY_FORMAT),
  };
}
