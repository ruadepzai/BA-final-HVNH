import { Button, Calendar, Flex, Input, Popover, Typography, theme } from 'antd';
import { CalendarOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import { MAX_RENTAL_DAYS, STORE_TIME_SLOTS } from '@/utils/pricing';

export interface RentalDateTimePickerProps {
  value: string | null;
  onChange: (isoString: string) => void;
  placeholder?: string;
  error?: string | null;
  minDateIso?: string | null;
  maxDaysFromMin?: number;
  disabled?: boolean;
}

/**
 * Bộ chọn ngày giờ thuê dùng chung cho 4.1.5, 4.3.1, 4.3.2 (Wireframe 4.1.5 mục 3.1–3.2):
 * - Không gõ tay; bấm mở lịch chọn ngày + danh sách giờ bước 30 phút (08:30 đến 20:30).
 * - Chọn ngày rồi chọn giờ thì đóng bảng và hiển thị dd/mm/yyyy HH:mm.
 * - Ngày đã qua hoặc ngoài phạm vi cho phép bị làm mờ (disabled).
 */
export function RentalDateTimePicker({
  value,
  onChange,
  placeholder = 'dd/mm/yyyy hh:mm',
  error,
  minDateIso,
  maxDaysFromMin = MAX_RENTAL_DAYS,
  disabled = false,
}: RentalDateTimePickerProps) {
  const { token } = theme.useToken();
  const [open, setOpen] = useState(false);

  const parsedCurrent = value && dayjs(value).isValid() ? dayjs(value) : null;
  const [draftDate, setDraftDate] = useState<Dayjs>(() =>
    parsedCurrent ?? (minDateIso && dayjs(minDateIso).isValid() ? dayjs(minDateIso) : dayjs()),
  );

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled) return;
    if (nextOpen) {
      setDraftDate(
        parsedCurrent ??
          (minDateIso && dayjs(minDateIso).isValid() ? dayjs(minDateIso) : dayjs()),
      );
    }
    setOpen(nextOpen);
  };

  const minReference = minDateIso && dayjs(minDateIso).isValid() ? dayjs(minDateIso) : null;

  const isDateDisabled = (current: Dayjs): boolean => {
    const todayStart = dayjs().startOf('day');
    if (current.isBefore(todayStart, 'day')) return true;
    if (minReference) {
      if (current.isBefore(minReference.startOf('day'), 'day')) return true;
      if (current.isAfter(minReference.add(maxDaysFromMin, 'day').endOf('day'))) return true;
    }
    return false;
  };

  const handleSelectTime = (slot: string) => {
    const [hh, mm] = slot.split(':').map(Number);
    const combined = draftDate.hour(hh).minute(mm).second(0).millisecond(0);
    onChange(combined.toISOString());
    setOpen(false);
  };

  const selectedTimeSlot = parsedCurrent ? parsedCurrent.format('HH:mm') : null;

  return (
    <div>
      <Popover
        open={open}
        onOpenChange={handleOpenChange}
        trigger="click"
        placement="bottomLeft"
        content={
          <Flex wrap gap={token.padding} style={{ maxWidth: 520 }}>
            <div style={{ width: 290 }}>
              <Calendar
                fullscreen={false}
                value={draftDate}
                disabledDate={isDateDisabled}
                onSelect={(date) => setDraftDate(date)}
              />
            </div>

            <div style={{ width: 196 }}>
              <Typography.Text
                strong
                style={{ display: 'block', marginBottom: token.paddingSM, fontSize: token.fontSizeSM }}
              >
                Chọn giờ (08:30 – 20:30)
              </Typography.Text>
              <Flex wrap gap={6} style={{ maxHeight: 270, overflowY: 'auto' }}>
                {STORE_TIME_SLOTS.map((slot) => {
                  const isActive =
                    parsedCurrent &&
                    parsedCurrent.isSame(draftDate, 'day') &&
                    selectedTimeSlot === slot;
                  return (
                    <Button
                      key={slot}
                      size="small"
                      type={isActive ? 'primary' : 'default'}
                      onClick={() => handleSelectTime(slot)}
                      style={{ width: 58 }}
                    >
                      {slot}
                    </Button>
                  );
                })}
              </Flex>
            </div>
          </Flex>
        }
      >
        <Input
          readOnly
          disabled={disabled}
          value={parsedCurrent ? parsedCurrent.format('DD/MM/YYYY HH:mm') : ''}
          placeholder={placeholder}
          status={error ? 'error' : undefined}
          suffix={<CalendarOutlined style={{ color: token.colorTextSecondary }} />}
          style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
        />
      </Popover>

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
