import { Button, Flex, Input, Popover, Select, Tooltip, Typography, theme } from 'antd';
import { CalendarOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { MESSAGES } from '@/constants/messages';
import {
  MAX_ADVANCE_BOOKING_DAYS,
  MAX_RENTAL_DAYS,
  STORE_TIME_SLOTS,
} from '@/utils/pricing';
import { StepDatePickerPanel } from './StepDatePickerPanel';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface RentalDateTimePickerProps {
  value: string | null;
  onChange: (isoString: string | null) => void;
  /** Báo lỗi gõ tay ngay lập tức cho component cha (VD: ngày không tồn tại 31/02/2026) */
  onManualErrorChange?: (errorMsg: string | null) => void;
  placeholder?: string;
  error?: string | null;
  minDateIso?: string | null;
  maxDaysFromMin?: number;
  /** Giới hạn số ngày đặt trước tối đa tính từ hôm nay khi chưa có minDateIso (mặc định 30 ngày) */
  maxAdvanceDays?: number;
  allowCurrentMinute?: boolean;
  disabled?: boolean;
}

function parseManualDate(dayText: string, monthText: string, yearText: string): Dayjs | null {
  const dTrim = dayText.trim();
  const mTrim = monthText.trim();
  const yTrim = yearText.trim();
  if (!/^\d{1,2}$/.test(dTrim) || !/^\d{1,2}$/.test(mTrim) || !/^\d{4}$/.test(yTrim)) {
    return null;
  }
  const dNum = Number(dTrim);
  const mNum = Number(mTrim);
  const yNum = Number(yTrim);
  if (mNum < 1 || mNum > 12 || dNum < 1 || dNum > 31) {
    return null;
  }
  const candidate = dayjs()
    .year(yNum)
    .month(mNum - 1)
    .date(dNum)
    .startOf('day');
  if (
    !candidate.isValid() ||
    candidate.year() !== yNum ||
    candidate.month() !== mNum - 1 ||
    candidate.date() !== dNum
  ) {
    return null;
  }
  return candidate;
}

function detectImmediateManualFormatError(
  dayText: string,
  monthText: string,
  yearText: string,
  requireComplete: boolean,
): string | null {
  const dTrim = dayText.trim();
  const mTrim = monthText.trim();
  const yTrim = yearText.trim();

  // Trống hoàn toàn → không phải lỗi định dạng (lỗi bắt buộc chỉ hiện khi submit)
  if (!dTrim && !mTrim && !yTrim) return null;

  // Chứa ký tự không phải chữ số
  if (
    (dTrim && !/^\d+$/.test(dTrim)) ||
    (mTrim && !/^\d+$/.test(mTrim)) ||
    (yTrim && !/^\d+$/.test(yTrim))
  ) {
    return MESSAGES.validation.invalidDate;
  }

  // Kiểm tra nhanh phạm vi số ngay khi gõ
  if (dTrim) {
    const dNum = Number(dTrim);
    if (dNum > 31 || (dTrim.length === 2 && dNum === 0)) {
      return MESSAGES.validation.invalidDate;
    }
  }
  if (mTrim) {
    const mNum = Number(mTrim);
    if (mNum > 12 || (mTrim.length === 2 && mNum === 0)) {
      return MESSAGES.validation.invalidDate;
    }
  }

  // Đã gõ đủ 3 ô (năm đủ 4 chữ số) hoặc blur mà vẫn không thành ngày hợp lệ (VD: 31/02/2026)
  if ((dTrim && mTrim && yTrim.length === 4) || requireComplete) {
    if (!parseManualDate(dTrim, mTrim, yTrim)) {
      return MESSAGES.validation.invalidDate;
    }
  }

  return null;
}

/**
 * Bộ chọn ngày giờ thuê dùng chung cho 4.1.5, 4.3.1, 4.3.2:
 * - Phía trên: 3 ô điền trực tiếp Ngày / Tháng / Năm + chọn Giờ (08:30 – 20:30), báo lỗi ngay khi gõ sai.
 * - Phía dưới (Popover khi bấm icon lịch): vào thẳng chọn Tháng (tiêu đề Năm kèm mũi tên) → Ngày → Giờ.
 * - Khóa chặt ngày & khung giờ không hợp lệ theo đúng AC 4.1.5 & 4.3.1 (≥ hiện tại, ≤ 30 ngày, 08:30–20:30, trả sau nhận, tối đa 7 ngày).
 */
export function RentalDateTimePicker({
  value,
  onChange,
  onManualErrorChange,
  error,
  minDateIso,
  maxDaysFromMin = MAX_RENTAL_DAYS,
  maxAdvanceDays = MAX_ADVANCE_BOOKING_DAYS,
  allowCurrentMinute = false,
  disabled = false,
}: RentalDateTimePickerProps) {
  const { token } = theme.useToken();
  const [open, setOpen] = useState(false);

  const parsedCurrent = value && dayjs(value).isValid() ? dayjs(value) : null;
  const [dayText, setDayText] = useState(parsedCurrent ? parsedCurrent.format('DD') : '');
  const [monthText, setMonthText] = useState(parsedCurrent ? parsedCurrent.format('MM') : '');
  const [yearText, setYearText] = useState(parsedCurrent ? parsedCurrent.format('YYYY') : '');
  const [timeSlot, setTimeSlot] = useState<string | undefined>(
    parsedCurrent ? parsedCurrent.format('HH:mm') : undefined,
  );
  const [manualError, setManualError] = useState<string | null>(null);
  const lastEmittedValueRef = useRef<string | null>(value);

  useEffect(() => {
    // Chỉ đồng bộ lại ô chữ khi prop value thay đổi từ bên ngoài (không ghi đè khi user đang gõ dở/gõ sai)
    if (value === lastEmittedValueRef.current) return;
    lastEmittedValueRef.current = value;
    if (parsedCurrent) {
      setDayText(parsedCurrent.format('DD'));
      setMonthText(parsedCurrent.format('MM'));
      setYearText(parsedCurrent.format('YYYY'));
      setTimeSlot(parsedCurrent.format('HH:mm'));
      setManualError(null);
      onManualErrorChange?.(null);
    } else {
      setDayText('');
      setMonthText('');
      setYearText('');
      setTimeSlot(undefined);
      setManualError(null);
      onManualErrorChange?.(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const emitValue = (nextIso: string | null) => {
    lastEmittedValueRef.current = nextIso;
    onChange(nextIso);
  };

  const reportManualError = (msg: string | null) => {
    setManualError(msg);
    onManualErrorChange?.(msg);
  };

  const now = dayjs();
  const minReference = minDateIso && dayjs(minDateIso).isValid() ? dayjs(minDateIso) : null;
  const minPickupBound = allowCurrentMinute ? now.subtract(2, 'minute') : now;
  const maxAdvanceDay = now.startOf('day').add(maxAdvanceDays, 'day');

  const isTimeSlotDisabled = (date: Dayjs, slot: string): boolean => {
    const [hh, mm] = slot.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return true;
    const candidate = date.hour(hh).minute(mm).second(0).millisecond(0);

    if (minReference) {
      // Thời điểm trả: phải sau Thời điểm nhận, ≥ hiện tại, và không vượt quá maxDaysFromMin (7 ngày)
      if (!candidate.isAfter(minReference)) return true;
      if (candidate.isBefore(now)) return true;
      if (candidate.valueOf() - minReference.valueOf() > maxDaysFromMin * DAY_MS) return true;
      return false;
    }

    // Thời điểm nhận: không trước hiện tại và không đặt trước quá maxAdvanceDays (mặc định 90 ngày)
    if (candidate.isBefore(minPickupBound)) return true;
    if (candidate.startOf('day').isAfter(maxAdvanceDay, 'day')) return true;
    return false;
  };

  const hasAnyValidSlotOnDate = (date: Dayjs): boolean => {
    return STORE_TIME_SLOTS.some((slot) => !isTimeSlotDisabled(date, slot));
  };

  // Ngày đầu tiên thực sự có ít nhất 1 khung giờ hợp lệ (VD: sau 20:30 hôm nay → tự đẩy sang ngày mai)
  const rawStartDay = minReference
    ? minReference.startOf('day').isAfter(now.startOf('day'))
      ? minReference.startOf('day')
      : now.startOf('day')
    : now.startOf('day');
  const firstValidDay = hasAnyValidSlotOnDate(rawStartDay)
    ? rawStartDay
    : rawStartDay.add(1, 'day');
  const lastValidDay = minReference
    ? minReference.add(maxDaysFromMin, 'day').startOf('day')
    : maxAdvanceDay;

  const isDateDisabled = (current: Dayjs): boolean => {
    return !hasAnyValidSlotOnDate(current.startOf('day'));
  };

  const isYearDisabled = (year: number): boolean => {
    const maxYear = Math.min(lastValidDay.year(), now.year() + 1);
    if (year < firstValidDay.year()) return true;
    if (year > maxYear) return true;
    return false;
  };

  const isMonthDisabled = (year: number, monthIndex: number): boolean => {
    const monthStart = dayjs().year(year).month(monthIndex).startOf('month');
    const monthEnd = monthStart.endOf('month');
    if (monthEnd.isBefore(firstValidDay, 'day')) return true;
    if (lastValidDay && monthStart.isAfter(lastValidDay, 'day')) return true;
    return false;
  };

  const manualDateObj = parseManualDate(dayText, monthText, yearText);

  const tryCommitManual = (
    nextDay: string,
    nextMonth: string,
    nextYear: string,
    nextTime: string | undefined,
    requireComplete = false,
  ) => {
    const dTrim = nextDay.trim();
    const mTrim = nextMonth.trim();
    const yTrim = nextYear.trim();

    if (!dTrim && !mTrim && !yTrim) {
      reportManualError(null);
      emitValue(null);
      return;
    }

    const immediateErr = detectImmediateManualFormatError(
      nextDay,
      nextMonth,
      nextYear,
      requireComplete,
    );
    if (immediateErr) {
      reportManualError(immediateErr);
      emitValue(null);
      return;
    }

    const candidate = parseManualDate(nextDay, nextMonth, nextYear);
    if (!candidate) {
      // Đang gõ dở các ô hợp lệ nhưng chưa đủ ngày/tháng/năm → xóa ISO cũ để khối tiền không giữ giá trị cũ
      reportManualError(null);
      emitValue(null);
      return;
    }

    reportManualError(null);
    const chosenSlot =
      nextTime ??
      STORE_TIME_SLOTS.find((slot) => !isTimeSlotDisabled(candidate, slot)) ??
      '09:00';
    const [hh, mm] = chosenSlot.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return;
    const combined = candidate.hour(hh).minute(mm).second(0).millisecond(0);
    setTimeSlot(chosenSlot);
    emitValue(combined.toISOString());
  };

  const displayedError = manualError ?? error;
  const statusProp = displayedError ? ('error' as const) : undefined;

  const handleManualBlur = () => {
    // Khi rời khỏi nhóm ô nếu đã gõ một phần mà chưa thành ngày hợp lệ -> báo lỗi ngay
    const err = detectImmediateManualFormatError(dayText, monthText, yearText, true);
    if (err) {
      reportManualError(err);
      emitValue(null);
    }
  };

  return (
    <div>
      <Flex align="center" gap={6} wrap>
        <Input
          value={dayText}
          onChange={(e) => {
            const v = e.target.value;
            setDayText(v);
            tryCommitManual(v, monthText, yearText, timeSlot);
          }}
          onBlur={handleManualBlur}
          placeholder="Ngày"
          maxLength={2}
          disabled={disabled}
          status={statusProp}
          aria-label="Ngày"
          style={{ width: 56, textAlign: 'center', paddingInline: 4 }}
        />
        <Typography.Text type="secondary">/</Typography.Text>
        <Input
          value={monthText}
          onChange={(e) => {
            const v = e.target.value;
            setMonthText(v);
            tryCommitManual(dayText, v, yearText, timeSlot);
          }}
          onBlur={handleManualBlur}
          placeholder="Tháng"
          maxLength={2}
          disabled={disabled}
          status={statusProp}
          aria-label="Tháng"
          style={{ width: 60, textAlign: 'center', paddingInline: 4 }}
        />
        <Typography.Text type="secondary">/</Typography.Text>
        <Input
          value={yearText}
          onChange={(e) => {
            const v = e.target.value;
            setYearText(v);
            tryCommitManual(dayText, monthText, v, timeSlot);
          }}
          onBlur={handleManualBlur}
          placeholder="Năm"
          maxLength={4}
          disabled={disabled}
          status={statusProp}
          aria-label="Năm"
          style={{ width: 70, textAlign: 'center', paddingInline: 4 }}
        />

        <Select
          value={timeSlot}
          onChange={(slot) => {
            setTimeSlot(slot);
            if (dayText || monthText || yearText) {
              tryCommitManual(dayText, monthText, yearText, slot);
            }
          }}
          placeholder="Giờ"
          disabled={disabled}
          status={statusProp}
          style={{ width: 92 }}
          options={STORE_TIME_SLOTS.map((slot) => ({
            value: slot,
            label: slot,
            disabled: manualDateObj ? isTimeSlotDisabled(manualDateObj, slot) : false,
          }))}
        />

        <Popover
          open={open}
          onOpenChange={(nextOpen) => {
            if (!disabled) setOpen(nextOpen);
          }}
          trigger="click"
          placement="bottomLeft"
          destroyOnHidden
          content={
            <StepDatePickerPanel
              selectedDate={parsedCurrent}
              defaultFocusDate={firstValidDay}
              includeTime
              disabledDate={isDateDisabled}
              disabledYear={isYearDisabled}
              disabledMonth={isMonthDisabled}
              disabledTimeSlot={isTimeSlotDisabled}
              onSelectDateTime={(combined) => {
                setDayText(combined.format('DD'));
                setMonthText(combined.format('MM'));
                setYearText(combined.format('YYYY'));
                setTimeSlot(combined.format('HH:mm'));
                reportManualError(null);
                emitValue(combined.toISOString());
                setOpen(false);
              }}
            />
          }
        >
          <Tooltip title="Chọn Tháng → Ngày → Giờ">
            <Button
              type="default"
              disabled={disabled}
              icon={<CalendarOutlined />}
              aria-label="Mở bảng chọn Tháng Ngày Giờ"
              style={{ paddingInline: 8 }}
            />
          </Tooltip>
        </Popover>
      </Flex>

      {displayedError && (
        <Typography.Text
          type="danger"
          style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
        >
          {displayedError}
        </Typography.Text>
      )}
    </div>
  );
}
