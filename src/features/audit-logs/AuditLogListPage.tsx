import {
  Button,
  Card,
  Flex,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DataTable, StepDateInput } from '@/components';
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
import { ENABLE_DEMO_UI } from '@/constants/featureFlags';
import type { AuditEventType, AuditLogEntry } from '@/types/auditLog';
import {
  formatAuditTimestamp,
  getDefaultAuditDateRange,
  validateFilterDateRange,
} from '@/utils/date';

interface AppliedAuditFilter {
  fromDate: string;
  toDate: string;
  actorId: string | 'ALL';
  eventType: AuditEventType | 'ALL';
}

const ENABLE_DEMO_CONTROLS = ENABLE_DEMO_UI;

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

  // Báo lỗi realtime cho Từ ngày / Đến ngày ngay sau khi điền đủ Ngày/Tháng/Năm (4 chữ số)
  const liveDateErrors = useMemo(
    () =>
      validateFilterDateRange(fromDateInput, toDateInput, {
        requireComplete: false,
      }),
    [fromDateInput, toDateInput],
  );

  const displayedFromDateError = liveDateErrors.fromError ?? fromDateError;
  const displayedToDateError = liveDateErrors.toError ?? toDateError;

  const handleSearchSubmit = () => {
    const trimmedFrom = fromDateInput.trim();
    const trimmedTo = toDateInput.trim();
    const submitErrors = validateFilterDateRange(trimmedFrom, trimmedTo, {
      requireComplete: true,
    });

    setFromDateError(submitErrors.fromError);
    setToDateError(submitErrors.toError);

    // AC 2.1.3 mục 4.3: Có lỗi ngày thì không truy vấn
    if (submitErrors.fromError || submitErrors.toError) {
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
        <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
          {MESSAGES.auditLogs.pageTitle}
        </Typography.Title>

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
          <StepDateInput
            label={MESSAGES.auditLogs.fromDateLabel}
            value={fromDateInput}
            error={displayedFromDateError}
            onChange={(val) => {
              setFromDateInput(val);
              setFromDateError(null);
              setToDateError(null);
            }}
          />

          <StepDateInput
            label={MESSAGES.auditLogs.toDateLabel}
            value={toDateInput}
            error={displayedToDateError}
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
