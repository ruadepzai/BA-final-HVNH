import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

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
 * Kiểm tra chuỗi ngày nhập tay theo đúng định dạng dd/mm/yyyy và có tồn tại trên lịch không.
 */
export function parseStrictVietnameseDate(input: string): dayjs.Dayjs | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return null;
  const parsed = dayjs(trimmed, DATE_DISPLAY_FORMAT, true);
  return parsed.isValid() ? parsed : null;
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
