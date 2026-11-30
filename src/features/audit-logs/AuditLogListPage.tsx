import {
  Button,
  Calendar,
  Card,
  Flex,
  Input,
  Popover,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CalendarOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DataTable } from '@/components';
import { ALL_AUDIT_EVENT_TYPES, AUDIT_EVENT_LABELS } from '@/constants/auditEvents';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  DEFAULT_AUDIT_PAGE_SIZE,
  getAuditActorOptions,
  getAuditLogs,
  type AuditActorOption,
} from '@/services/auditLogService';
import { ServiceError } from '@/services/delay';
import type { AuditEventType, AuditLogEntry } from '@/types/auditLog';
import {
  DATE_DISPLAY_FORMAT,
  formatAuditTimestamp,
  getDefaultAuditDateRange,
  parseStrictVietnameseDate,
} from '@/utils/date';

interface AppliedAuditFilter {
  fromDate: string;
  toDate: string;
  actorId: string | 'ALL';
  eventType: AuditEventType | 'ALL';
}

interface DateInputFieldProps {
  label: string;
  value: string;
  error: string | null;
  onChange: (val: string) => void;
}

/**
 * Ô nhập ngày dd/mm/yyyy hỗ trợ cả gõ tay (kiểm thử validate sai định dạng/ngày không tồn tại theo AC 2.1.3 mục 4)
 * và chọn nhanh trên lịch.
 */
function StrictDateInputField({ label, value, error, onChange }: DateInputFieldProps) {
  const { token } = theme.useToken();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const parsedValue = parseStrictVietnameseDate(value) ?? undefined;

  return (
    <div style={{ width: 185 }}>
      <Typography.Text
        type="secondary"
        style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
      >
        {label}
      </Typography.Text>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={MESSAGES.auditLogs.datePlaceholder}
        allowClear
        status={error ? 'error' : undefined}
        suffix={
          <Popover
            open={calendarOpen}
            onOpenChange={setCalendarOpen}
            trigger="click"
            placement="bottomLeft"
            content={
              <div style={{ width: 300 }}>
                <Calendar
                  fullscreen={false}
                  value={parsedValue}
                  onSelect={(date) => {
                    onChange(date.format(DATE_DISPLAY_FORMAT));
                    setCalendarOpen(false);
                  }}
                />
              </div>
            }
          >
            <CalendarOutlined
              style={{ color: token.colorTextSecondary, cursor: 'pointer' }}
              aria-label={`Chọn lịch ${label}`}
            />
          </Popover>
        }
      />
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

const ENABLE_DEMO_CONTROLS = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

/**
 * 2.1.3 – Màn hình Xem nhật ký thao tác (chỉ Chủ cửa hàng).
 * - Cột: Thời gian (hh:mm dd/mm/yyyy), Người làm, Loại thao tác, Đối tượng, Nội dung.
 * - Sắp xếp mới nhất trước, có phân trang.
 * - Bộ lọc: Từ ngày, Đến ngày (dd/mm/yyyy), Người làm, Loại thao tác; kiểm tra ngày trước khi truy vấn.
 * - Không có nút sửa hoặc xóa nhật ký (AC 2.1.2 mục 7).
 */
export default function AuditLogListPage() {
  const { token } = theme.useToken();
  const { staffUser, refreshStaffSession } = useAuth();

  const initialRange = useMemo(() => getDefaultAuditDateRange(), []);

  const [fromDateInput, setFromDateInput] = useState(initialRange.fromDate);
  const [toDateInput, setToDateInput] = useState(initialRange.toDate);
  const [fromDateError, setFromDateError] = useState<string | null>(null);
  const [toDateError, setToDateError] = useState<string | null>(null);
  const [actorInput, setActorInput] = useState<string | 'ALL'>('ALL');
  const [eventTypeInput, setEventTypeInput] = useState<AuditEventType | 'ALL'>('ALL');

  const [appliedFilter, setAppliedFilter] = useState<AppliedAuditFilter>({
    fromDate: initialRange.fromDate,
    toDate: initialRange.toDate,
    actorId: 'ALL',
    eventType: 'ALL',
  });

  const [actorOptions, setActorOptions] = useState<AuditActorOption[]>([]);
  const [rows, setRows] = useState<AuditLogEntry[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [simulateError, setSimulateError] = useState(false);

  useEffect(() => {
    if (!staffUser) return;
    void getAuditActorOptions(staffUser.id)
      .then(setActorOptions)
      .catch(() => {
        // Bỏ qua nếu đang mô phỏng lỗi, xử lý ở luồng tải chính
      });
  }, [staffUser]);

  const fetchLogs = useCallback(
    async (targetPage: number, filter: AppliedAuditFilter, forceError: boolean) => {
      if (!staffUser) return;
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getAuditLogs(
          staffUser.id,
          {
            fromDate: filter.fromDate,
            toDate: filter.toDate,
            actorId: filter.actorId,
            eventType: filter.eventType,
            page: targetPage,
            pageSize: DEFAULT_AUDIT_PAGE_SIZE,
          },
          { simulateError: forceError },
        );
        setRows(res.items);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalItems(res.total);
      } catch (err) {
        if (err instanceof ServiceError && err.code === 'LOCKED') {
          refreshStaffSession();
          return;
        }
        setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      } finally {
        setLoading(false);
      }
    },
    [staffUser, refreshStaffSession],
  );

  useEffect(() => {
    void fetchLogs(page, appliedFilter, simulateError);
  }, [fetchLogs, page, appliedFilter, simulateError]);

  const handleSearchSubmit = () => {
    let nextFromErr: string | null = null;
    let nextToErr: string | null = null;

    const trimmedFrom = fromDateInput.trim();
    const trimmedTo = toDateInput.trim();

    const parsedFrom = trimmedFrom ? parseStrictVietnameseDate(trimmedFrom) : null;
    const parsedTo = trimmedTo ? parseStrictVietnameseDate(trimmedTo) : null;

    if (trimmedFrom && !parsedFrom) {
      nextFromErr = MESSAGES.validation.invalidDate;
    }
    if (trimmedTo && !parsedTo) {
      nextToErr = MESSAGES.validation.invalidDate;
    }
    if (!nextFromErr && !nextToErr && parsedFrom && parsedTo && parsedTo.isBefore(parsedFrom, 'day')) {
      nextToErr = MESSAGES.validation.toDateBeforeFromDate;
    }

    setFromDateError(nextFromErr);
    setToDateError(nextToErr);

    // AC 2.1.3 mục 4.3: Có lỗi ngày thì không truy vấn
    if (nextFromErr || nextToErr) {
      return;
    }

    setPage(1);
    setAppliedFilter({
      fromDate: trimmedFrom,
      toDate: trimmedTo,
      actorId: actorInput,
      eventType: eventTypeInput,
    });
  };

  const actorSelectOptions = useMemo(
    () => [
      { value: 'ALL', label: MESSAGES.common.all },
      ...actorOptions.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    ],
    [actorOptions],
  );

  const eventSelectOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: MESSAGES.common.all },
      ...ALL_AUDIT_EVENT_TYPES.map((evt) => ({
        value: evt,
        label: AUDIT_EVENT_LABELS[evt],
      })),
    ],
    [],
  );

  const columns: ColumnsType<AuditLogEntry> = [
    {
      title: MESSAGES.auditLogs.columns.timestamp,
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 165,
      render: (iso: string) => formatAuditTimestamp(iso),
    },
    {
      title: MESSAGES.auditLogs.columns.actor,
      key: 'actor',
      width: 210,
      render: (_, record) =>
        record.actorId === 'SYSTEM'
          ? MESSAGES.common.systemActor
          : `${record.actorName} (${record.actorCode})`,
    },
    {
      title: MESSAGES.auditLogs.columns.eventType,
      dataIndex: 'eventType',
      key: 'eventType',
      width: 175,
      render: (evt: AuditEventType) => (
        <Tag style={{ marginInlineEnd: 0 }}>{AUDIT_EVENT_LABELS[evt]}</Tag>
      ),
    },
    {
      title: MESSAGES.auditLogs.columns.target,
      dataIndex: 'target',
      key: 'target',
      width: 120,
      render: (target: string) => <Typography.Text strong>{target}</Typography.Text>,
    },
    {
      title: MESSAGES.auditLogs.columns.content,
      dataIndex: 'content',
      key: 'content',
    },
  ];

  return (
    <Flex vertical gap={token.padding}>
      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <div>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.auditLogs.pageTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            {MESSAGES.auditLogs.pageSubtitle}
          </Typography.Text>
        </div>

        {ENABLE_DEMO_CONTROLS && (
          <Space size={6}>
            <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
              {MESSAGES.common.simulateErrorLabel}
            </Typography.Text>
            <Switch
              size="small"
              checked={simulateError}
              onChange={(checked) => setSimulateError(checked)}
            />
          </Space>
        )}
      </Flex>

      {/* Bộ lọc Nhật ký thao tác */}
      <Card styles={{ body: { padding: token.padding } }}>
        <Flex wrap gap={token.paddingSM} align="flex-start">
          <StrictDateInputField
            label={MESSAGES.auditLogs.fromDateLabel}
            value={fromDateInput}
            error={fromDateError}
            onChange={(val) => {
              setFromDateInput(val);
              setFromDateError(null);
            }}
          />

          <StrictDateInputField
            label={MESSAGES.auditLogs.toDateLabel}
            value={toDateInput}
            error={toDateError}
            onChange={(val) => {
              setToDateInput(val);
              setToDateError(null);
            }}
          />

          <div style={{ width: 240 }}>
            <Typography.Text
              type="secondary"
              style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
            >
              {MESSAGES.auditLogs.actorLabel}
            </Typography.Text>
            <Select
              value={actorInput}
              options={actorSelectOptions}
              onChange={(val) => setActorInput(val)}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ width: 220 }}>
            <Typography.Text
              type="secondary"
              style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
            >
              {MESSAGES.auditLogs.eventTypeLabel}
            </Typography.Text>
            <Select
              value={eventTypeInput}
              options={eventSelectOptions}
              onChange={(val) => setEventTypeInput(val)}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ paddingTop: 22 }}>
            <Button type="primary" onClick={handleSearchSubmit}>
              {MESSAGES.common.search}
            </Button>
          </div>
        </Flex>
      </Card>

      {/* Bảng Nhật ký thao tác */}
      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<AuditLogEntry>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          loadError={loadError}
          onRetry={() => {
            setSimulateError(false);
            void fetchLogs(page, appliedFilter, false);
          }}
          emptyMessage={MESSAGES.auditLogs.emptyFiltered}
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      </Card>
    </Flex>
  );
}
