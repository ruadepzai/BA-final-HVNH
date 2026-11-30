/**
 * Bỏ dấu tiếng Việt và chuyển chữ thường để tìm kiếm không phân biệt hoa/thường và dấu.
 */
export function normalizeVietnameseText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

/**
 * Định dạng số tiền VNĐ dùng dấu chấm ngăn nghìn (vd: 300.000).
 * Đối chiếu: docs/04 STT 1 & docs/01_design-system.md
 */
export function formatVndNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatPricePerDay(amount: number): string {
  return `${formatVndNumber(amount)} đ/ngày`;
}
