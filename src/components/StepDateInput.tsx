import { Button, Flex, Input, Popover, Tooltip, Typography, theme } from 'antd';
import { CalendarOutlined, CloseCircleFilled } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { DATE_DISPLAY_FORMAT, parseStrictVietnameseDate } from '@/utils/date';
import { StepDatePickerPanel } from './StepDatePickerPanel';

export interface StepDateInputProps {
  label?: string;
  value: string;
  error?: string | null;
  onChange: (ddMmYyyy: string) => void;
  disabled?: boolean;
  /** Giới hạn năm nhỏ nhất cho bảng chọn lịch (VD: năm bắt đầu có hệ thống 2026) */
  minYear?: number;
  /** Giới hạn năm lớn nhất cho bảng chọn lịch (VD: năm hiện tại + 1 = 2027) */
  maxYear?: number;
}

function splitDateParts(raw: string): { day: string; month: string; year: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { day: '', month: '', year: '' };
  const parts = trimmed.split('/');
  return {
    day: parts[0] ?? '',
    month: parts[1] ?? '',
    year: parts[2] ?? '',
  };
}

function joinDateParts(day: string, month: string, year: string): string {
  const d = day.trim();
  const m = month.trim();
  const y = year.trim();
  if (!d && !m && !y) return '';
  return `${d}/${m}/${y}`;
}

/**
 * Bộ nhập & chọn ngày dùng chung cho toàn bộ filter (Đơn thuê, Đối soát, Nhật ký thao tác):
 * - Phía trên: 3 ô điền trực tiếp Ngày / Tháng / Năm (hỗ trợ gõ tay & xóa nhanh).
 * - Phía dưới (Popover khi bấm icon lịch): vào thẳng bước chọn Tháng (tiêu đề Năm có mũi tên) → Ngày.
 */
export function StepDateInput({
  label,
  value,
  error,
  onChange,
  disabled = false,
  minYear,
  maxYear,
}: StepDateInputProps) {
  const { token } = theme.useToken();
  const [open, setOpen] = useState(false);

  const initialParts = splitDateParts(value);
  const [dayText, setDayText] = useState(initialParts.day);
  const [monthText, setMonthText] = useState(initialParts.month);
  const [yearText, setYearText] = useState(initialParts.year);

  useEffect(() => {
    const next = splitDateParts(value);
    setDayText(next.day);
    setMonthText(next.month);
    setYearText(next.year);
  }, [value]);

  const parsedDate = parseStrictVietnameseDate(value);
  const isYearDisabled =
    minYear !== undefined || maxYear !== undefined
      ? (year: number) =>
          (minYear !== undefined && year < minYear) ||
          (maxYear !== undefined && year > maxYear)
      : undefined;
  const pickerSelectedDate =
    parsedDate && (!isYearDisabled || !isYearDisabled(parsedDate.year()))
      ? parsedDate
      : null;
  const hasAnyValue = Boolean(dayText || monthText || yearText);
  const statusProp = error ? ('error' as const) : undefined;

  const updateParts = (nextDay: string, nextMonth: string, nextYear: string) => {
    setDayText(nextDay);
    setMonthText(nextMonth);
    setYearText(nextYear);
    onChange(joinDateParts(nextDay, nextMonth, nextYear));
  };

  return (
    <div style={{ width: 238 }}>
      {label && (
        <Typography.Text
          type="secondary"
          style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
        >
          {label}
        </Typography.Text>
      )}

      <Flex align="center" gap={4}>
        <Input
          value={dayText}
          onChange={(e) => updateParts(e.target.value, monthText, yearText)}
          placeholder="Ngày"
          maxLength={2}
          disabled={disabled}
          status={statusProp}
          aria-label={label ? `${label} - Ngày` : 'Ngày'}
          style={{ width: 54, textAlign: 'center', paddingInline: 4 }}
        />
        <Typography.Text type="secondary">/</Typography.Text>
        <Input
          value={monthText}
          onChange={(e) => updateParts(dayText, e.target.value, yearText)}
          placeholder="Tháng"
          maxLength={2}
          disabled={disabled}
          status={statusProp}
          aria-label={label ? `${label} - Tháng` : 'Tháng'}
          style={{ width: 58, textAlign: 'center', paddingInline: 4 }}
        />
        <Typography.Text type="secondary">/</Typography.Text>
        <Input
          value={yearText}
          onChange={(e) => updateParts(dayText, monthText, e.target.value)}
          placeholder="Năm"
          maxLength={4}
          disabled={disabled}
          status={statusProp}
          aria-label={label ? `${label} - Năm` : 'Năm'}
          style={{ width: 68, textAlign: 'center', paddingInline: 4 }}
        />

        {hasAnyValue && !disabled && (
          <Tooltip title="Xóa ngày">
            <Button
              type="text"
              size="small"
              icon={<CloseCircleFilled style={{ color: token.colorTextSecondary }} />}
              onClick={() => updateParts('', '', '')}
              aria-label="Xóa ngày"
              style={{ paddingInline: 2 }}
            />
          </Tooltip>
        )}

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
              selectedDate={pickerSelectedDate}
              disabledYear={isYearDisabled}
              onSelectDate={(picked) => {
                onChange(picked.format(DATE_DISPLAY_FORMAT));
                setOpen(false);
              }}
            />
          }
        >
          <Tooltip title="Chọn Tháng → Ngày">
            <Button
              type="default"
              size="middle"
              disabled={disabled}
              icon={<CalendarOutlined />}
              aria-label={label ? `Chọn lịch ${label}` : 'Chọn lịch'}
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
