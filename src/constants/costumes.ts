import type { CostumeCategory } from '@/types/costume';
import { MESSAGES } from './messages';

export const COSTUME_CATEGORY_LABELS: Record<CostumeCategory, string> = {
  AO_DAI: 'Áo dài',
  PARTY_DRESS: 'Váy dự tiệc',
  VEST: 'Vest',
  PERFORMANCE: 'Trang phục diễn',
  PHOTOSHOOT: 'Trang phục chụp ảnh',
  ACCESSORY: 'Phụ kiện',
};

/** 5 loại trang phục dùng trong mục "Tất cả trang phục" phía Khách (không gồm Phụ kiện). */
export const ALL_COSTUME_CATEGORIES: CostumeCategory[] = [
  'AO_DAI',
  'PARTY_DRESS',
  'VEST',
  'PERFORMANCE',
  'PHOTOSHOOT',
];

/** Toàn bộ 6 loại trong màn quản trị Mẫu trang phục (gồm cả Phụ kiện theo chốt Lead). */
export const ALL_ADMIN_COSTUME_CATEGORIES: CostumeCategory[] = [
  ...ALL_COSTUME_CATEGORIES,
  'ACCESSORY',
];

/** Size chuẩn cho 5 loại trang phục (không có Freesize và không có size giày số). */
export const CLOTHING_SIZES: string[] = ['XS', 'S', 'M', 'L', 'XL'];

/** Size chuẩn cho loại Phụ kiện (size số giày + Freesize). */
export const ACCESSORY_SIZES: string[] = [
  '35',
  '36',
  '37',
  '38',
  '39',
  '40',
  '41',
  '42',
  'Freesize',
];

/** Toàn bộ danh sách size hiển thị khi chọn "Tất cả loại". */
export const ALL_FILTER_SIZES: string[] = [...CLOTHING_SIZES, ...ACCESSORY_SIZES];

export function isAccessoryCategory(category: CostumeCategory): boolean {
  return category === 'ACCESSORY';
}

/**
 * Đơn vị tính theo loại sản phẩm:
 * - Trang phục: "bộ"
 * - Phụ kiện là giày/guốc/dép: "đôi"
 * - Phụ kiện khác: "món"
 */
export function getCostumeUnitLabel(
  category: CostumeCategory,
  name?: string,
): 'bộ' | 'đôi' | 'món' {
  if (category !== 'ACCESSORY') return 'bộ';
  if (name && /(giày|guốc|dép|boot|sandal)/i.test(name)) {
    return 'đôi';
  }
  return 'món';
}

export function getAllowedSizesForCategory(category: CostumeCategory): string[] {
  return isAccessoryCategory(category) ? ACCESSORY_SIZES : CLOTHING_SIZES;
}

export function isSizeAllowedForCategory(
  category: CostumeCategory | 'ALL',
  size: string,
): boolean {
  if (category === 'ALL') return true;
  const normalized = size.trim().toLowerCase();
  if (isAccessoryCategory(category)) {
    return (
      normalized === 'freesize' ||
      normalized === 'free' ||
      /^\d{2}$/.test(normalized)
    );
  }
  return CLOTHING_SIZES.some((s) => s.toLowerCase() === normalized);
}

export type CustomerPriceRangeKey =
  | 'ALL'
  | 'UNDER_150K'
  | 'FROM_150K_TO_250K'
  | 'FROM_250K_TO_350K'
  | 'OVER_350K';

export const CUSTOMER_PRICE_RANGE_OPTIONS: {
  value: CustomerPriceRangeKey;
  label: string;
}[] = [
  { value: 'ALL', label: 'Tất cả mức giá' },
  { value: 'UNDER_150K', label: 'Dưới 150.000' },
  { value: 'FROM_150K_TO_250K', label: '150.000 đến 250.000' },
  { value: 'FROM_250K_TO_350K', label: 'Trên 250.000 đến 350.000' },
  { value: 'OVER_350K', label: 'Trên 350.000' },
];

export const CUSTOMER_FILTER_SIZES: string[] = [...CLOTHING_SIZES];

export const RENTAL_POLICY_SECTIONS: {
  title: string;
  summary: string;
  fullText: string;
}[] = [
  {
    title: '1. Mốc hủy đơn và hoàn cọc giữ lịch',
    summary:
      'Khách hàng được tự hủy đơn khi đang ở trạng thái Chờ cọc (chưa tải bill). Đơn đã xác nhận cần liên hệ tiệm để xử lý theo mốc thời gian.',
    fullText:
      'Đơn đặt thuê trực tuyến giữ chỗ trong 3 giờ kể từ lúc tạo đơn; quá 3 giờ chưa tải bill chuyển khoản hệ thống sẽ tự động hủy đơn. Khi đơn đã ở trạng thái Chờ xác nhận hoặc Đã đặt, khách hàng vui lòng liên hệ trực tiếp Tiệm Đồng Điệu để nhân viên Kinh doanh tiếp nhận đề xuất hủy và xử lý hoàn cọc theo chính sách của tiệm.',
  },
  {
    title: '2. Cọc giữ lịch và cọc bảo đảm',
    summary:
      'Cọc giữ lịch bằng 50% tiền thuê sau chiết khấu (làm tròn xuống hàng nghìn). Cọc bảo đảm bằng 100% giá trị trang phục/phụ kiện, thu trước khi bàn giao.',
    fullText:
      'Đối với đơn đặt trước, khách hàng thanh toán cọc giữ lịch bằng 50% tiền thuê sau chiết khấu (làm tròn xuống hàng nghìn) để giữ lịch. Phần tiền thuê còn lại cùng tiền cọc bảo đảm (100% giá trị từng bộ trang phục hoặc món phụ kiện) được thu đủ trước khi Kho bàn giao. Tiền cọc bảo đảm sẽ được hoàn lại đầy đủ sau khi khách trả trang phục đúng hạn và nguyên vẹn.',
  },
  {
    title: '3. Thời gian thuê và trả muộn',
    summary:
      'Giờ mở cửa 8h30 – 20h30 hằng ngày; thời gian thuê tối thiểu 1 ngày và tối đa 7 ngày (làm tròn lên theo từng 24 giờ).',
    fullText:
      'Thời điểm nhận và trả trang phục phải nằm trong khung giờ hoạt động từ 08:30 đến 20:30. Số ngày tính tiền được làm tròn lên theo từng mốc 24 giờ kể từ giờ nhận (tối thiểu 1 ngày, tối đa 7 ngày). Trường hợp trả muộn so với thời điểm trả dự kiến, tiệm sẽ đối chiếu giờ nhận lại thực tế trên phiếu giao nhận để áp dụng phụ thu theo quy định hiện hành.',
  },
  {
    title: '4. Hư hỏng hoặc mất trang phục, phụ kiện',
    summary:
      'Khách hàng có trách nhiệm bảo quản trang phục và phụ kiện đi kèm. Chi phí sửa chữa hoặc bồi thường (nếu có) được đối chiếu trên phiếu giao nhận.',
    fullText:
      'Khi nhận và trả trang phục, nhân viên Kho và khách hàng cùng kiểm đếm số lượng, phụ kiện đi kèm và ký xác nhận tình trạng trên Phiếu thuê và giao nhận trang phục. Trường hợp phát sinh vết bẩn khó xử lý, hư hỏng nặng hoặc mất trang phục/phụ kiện, chi phí xử lý hoặc bồi thường sẽ được thỏa thuận minh bạch và khấu trừ vào tiền cọc bảo đảm.',
  },
];

/**
 * Danh sách size gợi ý tổng hợp (phục vụ tương thích ngược; form & bộ lọc lọc theo loại trang phục / phụ kiện).
 */
export const SUGGESTED_COSTUME_SIZES: string[] = [...ALL_FILTER_SIZES];

export const MAX_COSTUME_NAME_LENGTH = 150;
export const MAX_COSTUME_DESCRIPTION_LENGTH = 1000;
export const MAX_COSTUME_IMAGES = 5;
export const MIN_COSTUME_IMAGES = 1;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png'] as const;
export const MAX_DECREASE_REASON_LENGTH = 500;
export const MAX_RETURN_NOTE_LENGTH = 500;

export interface ImageValidationResult {
  valid: boolean;
  reason?: 'FORMAT' | 'SIZE';
  message?: string;
}

export function validateCostumeImageFile(file: File): ImageValidationResult {
  const lowerName = file.name.toLowerCase();
  const validExt =
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png');
  const validMime = ALLOWED_IMAGE_MIME_TYPES.includes(
    file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
  );

  if (!validMime && !validExt) {
    return {
      valid: false,
      reason: 'FORMAT',
      message: MESSAGES.costumes.form.imageInvalidFormat(file.name),
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      reason: 'SIZE',
      message: MESSAGES.costumes.form.imageTooLarge(file.name),
    };
  }

  return { valid: true };
}
