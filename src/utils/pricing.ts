import dayjs from 'dayjs';
import { MESSAGES } from '@/constants/messages';
import type { OrderStatus } from '@/types/common';
import type { OrderType } from '@/types/handover';

export interface PricingLineInput {
  unitPricePerDay: number;
  unitDeposit: number;
  quantity: number;
}

export interface OrderPricingBreakdown {
  rentalDays: number;
  rentalSubtotal: number;
  discount: number;
  rentalAfterDiscount: number;
  scheduleDeposit: number;
  securityDeposit: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
}

export const OPENING_HOUR_MINUTES = 8 * 60 + 30; // 08:30
export const CLOSING_HOUR_MINUTES = 20 * 60 + 30; // 20:30
export const MAX_RENTAL_DAYS = 7;
// TODO(open-question): Giới hạn đặt trước tối đa 90 ngày do người dùng chốt tạm, chưa có trong /docs (docs/OPEN_QUESTIONS.md mục 33).
export const MAX_ADVANCE_BOOKING_DAYS = 90;
export const HOLD_DURATION_HOURS = 3;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Danh sách khung giờ mở cửa bước 30 phút: 08:30 -> 20:30 (Wireframe 4.1.5 mục 3.1).
 */
export const STORE_TIME_SLOTS: string[] = (() => {
  const slots: string[] = [];
  for (let mins = OPENING_HOUR_MINUTES; mins <= CLOSING_HOUR_MINUTES; mins += 30) {
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
})();

export function isWithinStoreHours(isoOrDayjs: string | dayjs.Dayjs): boolean {
  const d = dayjs(isoOrDayjs);
  if (!d.isValid()) return false;
  const totalMinutes = d.hour() * 60 + d.minute();
  return totalMinutes >= OPENING_HOUR_MINUTES && totalMinutes <= CLOSING_HOUR_MINUTES;
}

/**
 * 4.3.3 AC2 – Tính số ngày thuê:
 * Làm tròn lên (giờ trả − giờ nhận) / 24 giờ; tối thiểu 1, tối đa 7.
 */
export function calculateRentalDays(pickupIso: string, returnIso: string): number {
  const pickupMs = dayjs(pickupIso).valueOf();
  const returnMs = dayjs(returnIso).valueOf();
  if (!Number.isFinite(pickupMs) || !Number.isFinite(returnMs) || returnMs <= pickupMs) {
    return 1;
  }
  const rawDays = Math.ceil((returnMs - pickupMs) / DAY_MS);
  return Math.min(MAX_RENTAL_DAYS, Math.max(1, rawDays));
}

/**
 * 4.3.3 – Công thức tính tiền chuẩn trên đơn thuê (dùng chung 4.1.5, 4.1.7, 4.3.1, 4.3.2, 4.3.5).
 */
export function calculateOrderPricing(params: {
  items: PricingLineInput[];
  rentalDays: number;
  orderType: OrderType;
  paidAmount?: number;
  status?: OrderStatus;
}): OrderPricingBreakdown {
  const safeDays = Math.min(MAX_RENTAL_DAYS, Math.max(1, Math.round(params.rentalDays)));
  const rentalSubtotal = params.items.reduce(
    (sum, line) => sum + line.unitPricePerDay * line.quantity * safeDays,
    0,
  );

  // AC 4.3.3 AC4: Dưới 5.000.000đ chiết khấu 0đ; từ 5.000.000đ trở lên chiết khấu 10%, tối đa 500.000đ
  const discount =
    rentalSubtotal >= 5_000_000
      ? Math.min(500_000, Math.floor(rentalSubtotal * 0.1))
      : 0;

  const rentalAfterDiscount = rentalSubtotal - discount;

  // AC 4.3.3 AC5: Cọc giữ lịch = 50% × sau chiết khấu, làm tròn xuống hàng nghìn; Thuê trực tiếp = 0
  const scheduleDeposit =
    params.orderType === 'COUNTER_DIRECT'
      ? 0
      : Math.floor((rentalAfterDiscount * 0.5) / 1000) * 1000;

  // AC 4.3.3 AC6: Cọc bảo đảm = mức cọc × số bộ, cộng các dòng
  const securityDeposit = params.items.reduce(
    (sum, line) => sum + line.unitDeposit * line.quantity,
    0,
  );

  const totalAmount = rentalAfterDiscount + securityDeposit;

  // AC 4.3.3 AC7.3: Đơn Đã hủy hiển thị Đã thu 0 đ và Còn phải thanh toán 0 đ
  if (params.status === 'CANCELLED') {
    return {
      rentalDays: safeDays,
      rentalSubtotal,
      discount,
      rentalAfterDiscount,
      scheduleDeposit,
      securityDeposit,
      totalAmount,
      paidAmount: 0,
      remainingAmount: 0,
    };
  }

  const paidAmount = Math.max(0, Math.round(params.paidAmount ?? 0));
  const remainingAmount = Math.max(0, totalAmount - paidAmount);

  return {
    rentalDays: safeDays,
    rentalSubtotal,
    discount,
    rentalAfterDiscount,
    scheduleDeposit,
    securityDeposit,
    totalAmount,
    paidAmount,
    remainingAmount,
  };
}

export interface RentalDateTimeValidationErrors {
  expectedPickupAt?: string;
  expectedReturnAt?: string;
}

/**
 * Kiểm tra thời điểm nhận & trả theo đúng AC 4.1.5 mục 5 & AC 4.3.1 mục 4.
 */
export function validateRentalDateTimeRange(
  pickupIso: string | null | undefined,
  returnIso: string | null | undefined,
  options: { allowCurrentMinute?: boolean } = {},
): RentalDateTimeValidationErrors {
  const errors: RentalDateTimeValidationErrors = {};
  const now = dayjs();

  if (!pickupIso) {
    errors.expectedPickupAt = MESSAGES.validation.requiredSelect('thời điểm nhận');
  } else {
    const pickup = dayjs(pickupIso);
    const minAllowed = options.allowCurrentMinute ? now.subtract(2, 'minute') : now;
    const maxAdvanceDay = now.startOf('day').add(MAX_ADVANCE_BOOKING_DAYS, 'day');
    if (!pickup.isValid()) {
      errors.expectedPickupAt = MESSAGES.validation.invalidDate;
    } else if (pickup.isBefore(minAllowed)) {
      errors.expectedPickupAt = MESSAGES.orders.validation.pickupBeforeNow;
    } else if (pickup.startOf('day').isAfter(maxAdvanceDay, 'day')) {
      errors.expectedPickupAt = MESSAGES.orders.validation.pickupExceedMaxAdvanceDays;
    } else if (!isWithinStoreHours(pickup)) {
      errors.expectedPickupAt = MESSAGES.orders.validation.pickupOutsideHours;
    }
  }

  if (!returnIso) {
    errors.expectedReturnAt = MESSAGES.validation.requiredSelect('thời điểm trả');
  } else {
    const ret = dayjs(returnIso);
    if (!ret.isValid()) {
      errors.expectedReturnAt = MESSAGES.validation.invalidDate;
    } else if (!isWithinStoreHours(ret)) {
      errors.expectedReturnAt = MESSAGES.orders.validation.returnOutsideHours;
    } else if (pickupIso && dayjs(pickupIso).isValid()) {
      const pickup = dayjs(pickupIso);
      if (!ret.isAfter(pickup)) {
        errors.expectedReturnAt = MESSAGES.orders.validation.returnBeforePickup;
      } else if (ret.valueOf() - pickup.valueOf() > MAX_RENTAL_DAYS * DAY_MS) {
        errors.expectedReturnAt = MESSAGES.orders.validation.exceedMaxDays;
      }
    }
  }

  return errors;
}

/**
 * Lấy mốc thời điểm 30 phút hợp lệ gần nhất trong giờ mở cửa (08:30–20:30) cho mặc định Thuê trực tiếp (4.3.2).
 */
export function getNearestValidStoreSlotIso(offsetHours = 0): string {
  let d = dayjs().add(offsetHours, 'hour');
  const mins = d.minute();
  if (mins > 0 && mins <= 30) {
    d = d.minute(30).second(0).millisecond(0);
  } else if (mins > 30) {
    d = d.add(1, 'hour').minute(0).second(0).millisecond(0);
  } else {
    d = d.second(0).millisecond(0);
  }

  const totalMins = d.hour() * 60 + d.minute();
  if (totalMins < OPENING_HOUR_MINUTES) {
    d = d.hour(8).minute(30);
  } else if (totalMins > CLOSING_HOUR_MINUTES) {
    d = d.add(1, 'day').hour(8).minute(30);
  }
  return d.toISOString();
}

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'FREESIZE', 'FREE'];

/**
 * Sắp xếp size theo thứ tự chuẩn XS, S, M, L, XL hoặc số giày tăng dần (Wireframe 4.1.1 mục 7.5).
 */
export function sortSizesForDisplay(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const numA = Number(a);
    const numB = Number(b);
    if (Number.isFinite(numA) && Number.isFinite(numB)) {
      return numA - numB;
    }
    const idxA = SIZE_ORDER.indexOf(a.toUpperCase());
    const idxB = SIZE_ORDER.indexOf(b.toUpperCase());
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b, 'vi');
  });
}
