import { Button, Flex, Space, Typography, theme } from 'antd';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useMemo, useState } from 'react';
import { STORE_TIME_SLOTS } from '@/utils/pricing';

export type PickerStep = 'MONTH' | 'DAY' | 'TIME';

export interface StepDatePickerPanelProps {
  /** Ngày đang chọn (nếu đã có) để làm nổi bật nút tương ứng */
  selectedDate: Dayjs | null;
  /** Ngày mặc định mở tới khi chưa có selectedDate (VD: ngày đầu tiên còn khung giờ hợp lệ) */
  defaultFocusDate?: Dayjs | null;
  /** Bật bước chọn giờ (08:30 – 20:30) cho bộ chọn ngày giờ thuê */
  includeTime?: boolean;
  /** Kiểm tra một ngày có bị vô hiệu không */
  disabledDate?: (date: Dayjs) => boolean;
  /** Kiểm tra một năm có hoàn toàn bị vô hiệu không */
  disabledYear?: (year: number) => boolean;
  /** Kiểm tra một tháng (0–11) của năm có hoàn toàn bị vô hiệu không */
  disabledMonth?: (year: number, monthIndex: number) => boolean;
  /** Kiểm tra một khung giờ HH:mm của ngày đang chọn có bị vô hiệu không */
  disabledTimeSlot?: (date: Dayjs, slot: string) => boolean;
  /** Gọi khi chọn xong Ngày (khi includeTime = false) */
  onSelectDate?: (date: Dayjs) => void;
  /** Gọi khi chọn xong Ngày + Giờ (khi includeTime = true) */
  onSelectDateTime?: (dateTime: Dayjs) => void;
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

/**
 * Bảng chọn thời gian từng bước theo thứ tự: Tháng (kèm tiêu đề Năm có mũi tên chuyển năm) → Ngày (→ Giờ nếu includeTime = true).
 * Tái sử dụng chung cho toàn bộ bộ lọc ngày và bộ chọn ngày giờ thuê.
 */
export function StepDatePickerPanel({
  selectedDate,
  defaultFocusDate,
  includeTime = false,
  disabledDate,
  disabledYear,
  disabledMonth,
  disabledTimeSlot,
  onSelectDate,
  onSelectDateTime,
}: StepDatePickerPanelProps) {
  const { token } = theme.useToken();
  const baseDate = selectedDate ?? defaultFocusDate ?? dayjs();

  const [step, setStep] = useState<PickerStep>('MONTH');
  const [pickedYear, setPickedYear] = useState<number>(baseDate.year());
  const [pickedMonth, setPickedMonth] = useState<number>(baseDate.month()); // 0..11
  const [pickedDay, setPickedDay] = useState<number>(baseDate.date());

  const calendarCells = useMemo(() => {
    const firstOfMonth = dayjs().year(pickedYear).month(pickedMonth).date(1).startOf('day');
    const daysInMonth = firstOfMonth.daysInMonth();
    // dayjs().day(): 0 = CN, 1 = T2 ... 6 = T7 → chuyển về T2 = 0 ... CN = 6
    const leadingEmpty = (firstOfMonth.day() + 6) % 7;
    const cells: Array<Dayjs | null> = [];
    for (let i = 0; i < leadingEmpty; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(firstOfMonth.date(d));
    }
    return cells;
  }, [pickedYear, pickedMonth]);

  const handlePickMonth = (monthIndex: number) => {
    setPickedMonth(monthIndex);
    setStep('DAY');
  };

  const handlePickDay = (date: Dayjs) => {
    setPickedDay(date.date());
    if (includeTime) {
      setStep('TIME');
    } else {
      onSelectDate?.(date);
    }
  };

  const handlePickTime = (slot: string) => {
    const [hh, mm] = slot.split(':').map(Number);
    const result = dayjs()
      .year(pickedYear)
      .month(pickedMonth)
      .date(pickedDay)
      .hour(hh)
      .minute(mm)
      .second(0)
      .millisecond(0);
    onSelectDateTime?.(result);
  };

  const selectedTimeSlot = selectedDate ? selectedDate.format('HH:mm') : null;
  const activeDayObj = useMemo(
    () => dayjs().year(pickedYear).month(pickedMonth).date(pickedDay).startOf('day'),
    [pickedYear, pickedMonth, pickedDay],
  );

  const stepItems: Array<{ key: PickerStep; label: string }> = [
    { key: 'MONTH', label: `Thg ${pickedMonth + 1}/${pickedYear}` },
    { key: 'DAY', label: `Ngày ${String(pickedDay).padStart(2, '0')}` },
  ];
  if (includeTime) {
    stepItems.push({ key: 'TIME', label: 'Giờ' });
  }

  const prevYearDisabled = disabledYear ? disabledYear(pickedYear - 1) : false;
  const nextYearDisabled = disabledYear ? disabledYear(pickedYear + 1) : false;

  return (
    <Flex vertical gap={token.paddingSM} style={{ width: 296 }}>
      {/* Thanh bước chọn dần: Tháng/Năm → Ngày (→ Giờ) */}
      <Flex
        align="center"
        justify="space-between"
        style={{
          paddingBottom: token.paddingXS,
          borderBottom: `1px solid ${token.colorBorder}`,
        }}
      >
        <Space size={4} wrap>
          {stepItems.map((item, idx) => {
            const isCurrent = step === item.key;
            return (
              <Space key={item.key} size={4}>
                {idx > 0 && (
                  <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                    ›
                  </Typography.Text>
                )}
                <Button
                  type={isCurrent ? 'primary' : 'text'}
                  size="small"
                  onClick={() => setStep(item.key)}
                  style={{
                    paddingInline: 6,
                    fontSize: token.fontSizeSM,
                    fontWeight: isCurrent ? 600 : 400,
                  }}
                >
                  {item.label}
                </Button>
              </Space>
            );
          })}
        </Space>
      </Flex>

      {/* Bước 1: Chọn Tháng (tiêu đề Năm kèm mũi tên chuyển năm) */}
      {step === 'MONTH' && (
        <Flex vertical gap={token.paddingXS}>
          <Flex align="center" justify="space-between">
            <Button
              size="small"
              type="text"
              icon={<LeftOutlined />}
              disabled={prevYearDisabled}
              onClick={() => setPickedYear((y) => y - 1)}
              aria-label="Năm trước"
            />
            <Typography.Text strong style={{ fontSize: token.fontSize }}>
              Năm {pickedYear}
            </Typography.Text>
            <Button
              size="small"
              type="text"
              icon={<RightOutlined />}
              disabled={nextYearDisabled}
              onClick={() => setPickedYear((y) => y + 1)}
              aria-label="Năm sau"
            />
          </Flex>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 6,
            }}
          >
            {Array.from({ length: 12 }, (_, mIdx) => {
              const isSelected =
                selectedDate !== null &&
                selectedDate.year() === pickedYear &&
                selectedDate.month() === mIdx;
              const isDisabled = disabledMonth ? disabledMonth(pickedYear, mIdx) : false;
              return (
                <Button
                  key={mIdx}
                  size="small"
                  type={isSelected ? 'primary' : 'default'}
                  disabled={isDisabled}
                  onClick={() => handlePickMonth(mIdx)}
                >
                  Tháng {mIdx + 1}
                </Button>
              );
            })}
          </div>
        </Flex>
      )}

      {/* Bước 2: Chọn Ngày */}
      {step === 'DAY' && (
        <Flex vertical gap={token.paddingXS}>
          <Typography.Text
            type="secondary"
            style={{ fontSize: token.fontSizeSM, textAlign: 'center' }}
          >
            Chọn ngày (Tháng {pickedMonth + 1}/{pickedYear})
          </Typography.Text>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 4,
              textAlign: 'center',
            }}
          >
            {WEEKDAY_LABELS.map((w) => (
              <Typography.Text
                key={w}
                type="secondary"
                strong
                style={{ fontSize: token.fontSizeSM, paddingBlock: 2 }}
              >
                {w}
              </Typography.Text>
            ))}

            {calendarCells.map((cellDate, idx) => {
              if (!cellDate) {
                return <div key={`empty-${idx}`} />;
              }
              const isSelected =
                selectedDate !== null && cellDate.isSame(selectedDate, 'day');
              const isDisabled = disabledDate ? disabledDate(cellDate) : false;
              return (
                <Button
                  key={cellDate.format('YYYY-MM-DD')}
                  size="small"
                  type={isSelected ? 'primary' : 'text'}
                  disabled={isDisabled}
                  onClick={() => handlePickDay(cellDate)}
                  style={{
                    paddingInline: 0,
                    minWidth: 0,
                    width: '100%',
                  }}
                >
                  {cellDate.date()}
                </Button>
              );
            })}
          </div>
        </Flex>
      )}

      {/* Bước 3: Chọn Giờ (chỉ dùng cho RentalDateTimePicker) */}
      {step === 'TIME' && includeTime && (
        <Flex vertical gap={token.paddingXS}>
          <Typography.Text
            type="secondary"
            style={{ fontSize: token.fontSizeSM, textAlign: 'center' }}
          >
            Chọn giờ ngày {String(pickedDay).padStart(2, '0')}/
            {String(pickedMonth + 1).padStart(2, '0')}/{pickedYear} (08:30 – 20:30)
          </Typography.Text>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 6,
              maxHeight: 220,
              overflowY: 'auto',
            }}
          >
            {STORE_TIME_SLOTS.map((slot) => {
              const isActive =
                selectedDate !== null &&
                selectedDate.year() === pickedYear &&
                selectedDate.month() === pickedMonth &&
                selectedDate.date() === pickedDay &&
                selectedTimeSlot === slot;
              const isDisabled = disabledTimeSlot
                ? disabledTimeSlot(activeDayObj, slot)
                : false;
              return (
                <Button
                  key={slot}
                  size="small"
                  type={isActive ? 'primary' : 'default'}
                  disabled={isDisabled}
                  onClick={() => handlePickTime(slot)}
                >
                  {slot}
                </Button>
              );
            })}
          </div>
        </Flex>
      )}
    </Flex>
  );
}
