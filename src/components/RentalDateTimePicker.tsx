import { Button, Flex, Input, Popover, Select, Tooltip, Typography, theme } from 'antd';
import { CalendarOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useState } from 'react';
import {
  MAX_ADVANCE_BOOKING_DAYS,
  MAX_RENTAL_DAYS,
  STORE_TIME_SLOTS,
} from '@/utils/pricing';
import { StepDatePickerPanel } from './StepDatePickerPanel';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface RentalDateTimePickerProps {
  value: string | null;
  onChange: (isoString: string) => void;
  placeholder?: string;
  error?: string | null;
  minDateIso?: string | null;
  maxDaysFromMin?: number;
  /** Giới hạn số ngày đặt trước tối đa tính từ hôm nay khi chưa có minDateIso (mặc định 90 ngày) */
  maxAdvanceDays?: number;
  allowCurrentMinute?: boolean;
  disabled?: boolean;
}

function parseManualDate(dayText: string, monthText: string, yearText: string): Dayjs | null {
  const dNum = Number(dayText);
  const mNum = Number(monthText);
  const yNum = Number(yearText);
  if (
    !Number.isInteger(dNum) ||
    !Number.isInteger(mNum) ||
    !Number.isInteger(yNum) ||
    yearText.trim().length !== 4 ||
    mNum < 1 ||
    mNum > 12 ||
    dNum < 1 ||
    dNum > 31
  ) {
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

/**
 * Bộ chọn ngày giờ thuê dùng chung cho 4.1.5, 4.3.1, 4.3.2:
 * - Phía trên: 3 ô điền trực tiếp Ngày / Tháng / Năm + chọn Giờ (08:30 – 20:30).
 * - Phía dưới (Popover khi bấm icon lịch): vào thẳng chọn Tháng (tiêu đề Năm kèm mũi tên) → Ngày → Giờ.
 * - Khóa chặt ngày & khung giờ không hợp lệ theo đúng AC 4.1.5 & 4.3.1 (≥ hiện tại, trong 08:30–20:30, trả sau nhận, tối đa 7 ngày).
 */
export function RentalDateTimePicker({
  value,
  onChange,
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

  useEffect(() => {
    if (parsedCurrent) {
      setDayText(parsedCurrent.format('DD'));
      setMonthText(parsedCurrent.format('MM'));
      setYearText(parsedCurrent.format('YYYY'));
      setTimeSlot(parsedCurrent.format('HH:mm'));
    } else {
      setDayText('');
      setMonthText('');
      setYearText('');
      setTimeSlot(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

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
  ) => {
    const candidate = parseManualDate(nextDay, nextMonth, nextYear);
    if (!candidate) return;

    const chosenSlot =
      nextTime ??
      STORE_TIME_SLOTS.find((slot) => !isTimeSlotDisabled(candidate, slot)) ??
      '09:00';
    const [hh, mm] = chosenSlot.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return;
    const combined = candidate.hour(hh).minute(mm).second(0).millisecond(0);
    setTimeSlot(chosenSlot);
    onChange(combined.toISOString());
  };

  const statusProp = error ? ('error' as const) : undefined;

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
            if (dayText && monthText && yearText) {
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
                onChange(combined.toISOString());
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

      {error && (
        <Typography.Text
          type="danger"
          style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
        >
          {error}
        </Typography.Text>
      )}
    </div>
  );
}
