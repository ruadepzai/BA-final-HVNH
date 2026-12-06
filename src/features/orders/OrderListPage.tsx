import {
  Badge,
  Button,
  Card,
  Flex,
  Select,
  Space,
  Switch,
  Tabs,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DataTable, SearchInput, StatusTag, StepDateInput } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { ORDER_STATUS_MAP } from '@/constants/orderStatus';
import { useAuth } from '@/contexts/useAuth';
import {
  getPendingCancelRequestCountSync,
  isSalesCancelApprover,
} from '@/services/cancelApprovalService';
import { ServiceError } from '@/services/delay';
import {
  INTERNAL_ORDER_PAGE_SIZE,
  getInternalOrderList,
  type OrderDateFilterField,
} from '@/services/orderService';
import { CancelRequestTab } from './CancelRequestTab';
import type { OrderStatus } from '@/types/common';
import type { RentalOrderRecord } from '@/types/handover';
import {
  DATE_DISPLAY_FORMAT,
  formatDateTime,
  validateFilterDateRange,
} from '@/utils/date';
import { ENABLE_DEMO_UI } from '@/constants/featureFlags';
import { formatVndNumber } from '@/utils/string';
import { MAX_SEARCH_KEYWORD_LENGTH } from '@/utils/validation';

interface AppliedOrderFilter {
  keyword: string;
  status: OrderStatus | 'ALL';
  dateField: OrderDateFilterField;
  fromDate: string;
  toDate: string;
  pickupDateOnly?: string;
  returnDateOnly?: string;
}

const ENABLE_DEMO_CONTROLS = ENABLE_DEMO_UI;

const ALL_STATUSES: OrderStatus[] = [
  'PENDING_DEPOSIT',
  'PENDING_CONFIRMATION',
  'BOOKED',
  'RENTING',
  'RETURNED',
  'CANCELLED',
];

/**
 * 4.3.4 (L4-01) – Màn hình Danh sách & Tìm kiếm đơn thuê nội bộ:
 * - Nút "+ Tạo đơn tại quầy" chỉ hiện với Kinh doanh & Chủ cửa hàng.
 * - Mở mặc định Từ ngày = hôm nay, Đến ngày = trống (lọc đơn có ngày nhận hoặc trả >= hôm nay).
 * - Sắp theo thời điểm nhận tăng dần; hỗ trợ đọc query param từ thông báo 7.1.2 (?status=, ?pickupDate=, ?returnDate=).
 * - Phân trang 20 dòng/trang, ẩn khi chỉ có 1 trang.
 */
export default function OrderListPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { staffUser, hasStaffPermission, refreshStaffSession } = useAuth();

  const canCreateCounterOrder = hasStaffPermission('CREATE_COUNTER_ORDER');
  // TODO(open-question): Tab "Chờ duyệt hủy" đặt trong trang Đơn thuê để tuân thủ docs/01_design-system.md (không thêm mục trên menu trái) — docs/OPEN_QUESTIONS.md mục 20.
  const canApproveCancel = isSalesCancelApprover(staffUser);

  const tabParam = searchParams.get('tab');
  const requestIdParam = searchParams.get('requestId');
  const [activeTab, setActiveTab] = useState<'orders' | 'cancel-requests'>(
    canApproveCancel && tabParam === 'cancel-requests' ? 'cancel-requests' : 'orders',
  );
  const [pendingCancelCount, setPendingCancelCount] = useState<number>(() =>
    canApproveCancel ? getPendingCancelRequestCountSync() : 0,
  );

  useEffect(() => {
    if (canApproveCancel && tabParam === 'cancel-requests') {
      setActiveTab('cancel-requests');
    } else if (!canApproveCancel) {
      setActiveTab('orders');
    }
  }, [canApproveCancel, tabParam]);

  const todayStr = useMemo(() => dayjs().format(DATE_DISPLAY_FORMAT), []);
  // Chỉ cho lọc trong khoảng từ năm bắt đầu có hệ thống (2026) đến năm kế tiếp tính từ hôm nay (2027)
  const minFilterYear = useMemo(() => Math.min(2026, dayjs().year()), []);
  const maxFilterYear = useMemo(() => dayjs().year() + 1, []);
  const skipNextInitialSyncRef = useRef(false);

  // Đọc điều kiện lọc sẵn từ đường dẫn thông báo 7.1.2 (AC 4.3.4 AC5)
  const initialFilter = useMemo<AppliedOrderFilter>(() => {
    const statusParam = searchParams.get('status') as OrderStatus | null;
    const pickupParam = searchParams.get('pickupDate');
    const returnParam = searchParams.get('returnDate');

    const resolvedStatus: OrderStatus | 'ALL' =
      statusParam && ALL_STATUSES.includes(statusParam) ? statusParam : 'ALL';

    const resolveShortcutDate = (val: string | null): string | undefined => {
      if (!val) return undefined;
      if (val === 'today') return dayjs().format(DATE_DISPLAY_FORMAT);
      if (val === 'tomorrow') return dayjs().add(1, 'day').format(DATE_DISPLAY_FORMAT);
      return val;
    };

    const pickupOnly = resolveShortcutDate(pickupParam);
    const returnOnly = resolveShortcutDate(returnParam);
    const hasNotificationPreset = Boolean(statusParam || pickupOnly || returnOnly);

    const presetDateField: OrderDateFilterField = returnOnly ? 'RETURN' : 'PICKUP';
    const presetDateStr = returnOnly ?? pickupOnly ?? '';

    return {
      keyword: '',
      status: resolvedStatus,
      dateField: presetDateField,
      // Mặc định Ngày nhận từ hôm nay trở đi; nếu đi từ thông báo TB-N3 thì điền sẵn ngày tương ứng
      fromDate: hasNotificationPreset ? presetDateStr : todayStr,
      toDate: hasNotificationPreset ? presetDateStr : '',
      pickupDateOnly: pickupOnly,
      returnDateOnly: returnOnly,
    };
  }, [searchParams, todayStr]);

  const [keywordInput, setKeywordInput] = useState(initialFilter.keyword);
  const [keywordError, setKeywordError] = useState<string | null>(null);
  const [statusInput, setStatusInput] = useState<OrderStatus | 'ALL'>(initialFilter.status);
  const [dateFieldInput, setDateFieldInput] = useState<OrderDateFilterField>(
    initialFilter.dateField,
  );
  const [fromDateInput, setFromDateInput] = useState(initialFilter.fromDate);
  const [toDateInput, setToDateInput] = useState(initialFilter.toDate);
  const [fromDateError, setFromDateError] = useState<string | null>(null);
  const [toDateError, setToDateError] = useState<string | null>(null);

  const [appliedFilter, setAppliedFilter] = useState<AppliedOrderFilter>(initialFilter);

  useEffect(() => {
    if (skipNextInitialSyncRef.current) {
      skipNextInitialSyncRef.current = false;
      return;
    }
    setKeywordInput(initialFilter.keyword);
    setStatusInput(initialFilter.status);
    setDateFieldInput(initialFilter.dateField);
    setFromDateInput(initialFilter.fromDate);
    setToDateInput(initialFilter.toDate);
    setAppliedFilter(initialFilter);
  }, [initialFilter]);

  const [rows, setRows] = useState<RentalOrderRecord[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalInSystem, setTotalInSystem] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [simulateError, setSimulateError] = useState(false);

  const fetchOrders = useCallback(
    async (targetPage: number, filter: AppliedOrderFilter, forceError: boolean) => {
      if (!staffUser) return;
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getInternalOrderList(
          staffUser.id,
          {
            keyword: filter.keyword,
            status: filter.status,
            dateField: filter.dateField,
            fromDate: filter.fromDate,
            toDate: filter.toDate,
            pickupDateOnly: filter.pickupDateOnly,
            returnDateOnly: filter.returnDateOnly,
            page: targetPage,
            pageSize: INTERNAL_ORDER_PAGE_SIZE,
          },
          { simulateError: forceError },
        );
        setRows(res.items);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalItems(res.total);
        setTotalInSystem(res.totalInSystem);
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
    void fetchOrders(page, appliedFilter, simulateError);
  }, [fetchOrders, page, appliedFilter, simulateError]);

  // Báo lỗi realtime cho Từ ngày / Đến ngày ngay sau khi điền đủ Ngày/Tháng/Năm (4 chữ số)
  const liveDateErrors = useMemo(
    () =>
      validateFilterDateRange(fromDateInput, toDateInput, {
        minYear: minFilterYear,
        maxYear: maxFilterYear,
        requireComplete: false,
      }),
    [fromDateInput, toDateInput, minFilterYear, maxFilterYear],
  );

  const displayedFromDateError = liveDateErrors.fromError ?? fromDateError;
  const displayedToDateError = liveDateErrors.toError ?? toDateError;

  const handleSearch = () => {
    let hasErr = false;

    if (keywordInput.length > MAX_SEARCH_KEYWORD_LENGTH) {
      setKeywordError(MESSAGES.orders.keywordMaxError);
      hasErr = true;
    } else {
      setKeywordError(null);
    }

    const trimmedFrom = fromDateInput.trim();
    const trimmedTo = toDateInput.trim();
    const submitDateErrors = validateFilterDateRange(trimmedFrom, trimmedTo, {
      minYear: minFilterYear,
      maxYear: maxFilterYear,
      requireComplete: true,
    });

    setFromDateError(submitDateErrors.fromError);
    setToDateError(submitDateErrors.toError);
    if (submitDateErrors.fromError || submitDateErrors.toError) {
      hasErr = true;
    }

    if (hasErr) return;

    setPage(1);
    setAppliedFilter({
      keyword: keywordInput,
      status: statusInput,
      dateField: dateFieldInput,
      fromDate: trimmedFrom,
      toDate: trimmedTo,
    });
  };

  const handleClearFilters = () => {
    setKeywordInput('');
    setKeywordError(null);
    setStatusInput('ALL');
    setDateFieldInput('PICKUP');
    setFromDateInput('');
    setToDateInput('');
    setFromDateError(null);
    setToDateError(null);
    setPage(1);
    setAppliedFilter({
      keyword: '',
      status: 'ALL',
      dateField: 'PICKUP',
      fromDate: '',
      toDate: '',
    });

    if (
      searchParams.has('status') ||
      searchParams.has('pickupDate') ||
      searchParams.has('returnDate')
    ) {
      skipNextInitialSyncRef.current = true;
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('status');
      nextParams.delete('pickupDate');
      nextParams.delete('returnDate');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleKeywordChange = (value: string) => {
    setKeywordInput(value);
    setKeywordError(
      value.length > MAX_SEARCH_KEYWORD_LENGTH ? MESSAGES.orders.keywordMaxError : null,
    );
    if (value === '' && appliedFilter.keyword !== '') {
      setPage(1);
      setAppliedFilter((prev) => ({ ...prev, keyword: '' }));
    }
  };

  const statusOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: MESSAGES.common.allStatuses },
      ...ALL_STATUSES.map((st) => ({
        value: st,
        label: ORDER_STATUS_MAP[st].label,
      })),
    ],
    [],
  );

  const columns: ColumnsType<RentalOrderRecord> = [
    {
      title: 'Mã đơn',
      key: 'orderCode',
      width: 170,
      render: (_, record) => (
        <Flex vertical gap={2}>
          <Typography.Text strong>{record.orderCode}</Typography.Text>
          <Tag style={{ width: 'fit-content', marginInlineEnd: 0 }}>
            {MESSAGES.orders.orderTypeLabels[record.orderType]}
          </Tag>
        </Flex>
      ),
    },
    {
      title: 'Khách hàng',
      key: 'customer',
      width: 210,
      render: (_, record) => (
        <Flex vertical>
          <Typography.Text strong>{record.customerName}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            {record.customerCode} · {record.customerPhone}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: 'Nhận / Trả',
      key: 'timeRange',
      width: 210,
      render: (_, record) => (
        <Flex vertical style={{ fontSize: token.fontSizeSM }}>
          <span>Nhận: {formatDateTime(record.expectedPickupAt)}</span>
          <span>Trả: {formatDateTime(record.expectedReturnAt)}</span>
        </Flex>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 135,
      render: (status: OrderStatus) => <StatusTag status={status} />,
    },
    {
      title: MESSAGES.orders.pricing.remainingAmount,
      dataIndex: 'remainingAmount',
      key: 'remainingAmount',
      width: 165,
      align: 'right',
      render: (val: number) => (
        <Typography.Text
          strong
          style={{ color: val > 0 ? token.colorError : token.colorSuccess }}
        >
          {formatVndNumber(val)} đ
        </Typography.Text>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 135,
      render: (_, record) => (
        <Link
          to={`/admin/orders/${record.id}`}
          style={{ color: token.colorPrimary, fontWeight: 500 }}
        >
          Xem chi tiết
        </Link>
      ),
    },
  ];

  const emptyMessage =
    totalInSystem === 0 ? MESSAGES.orders.emptyInitial : MESSAGES.orders.emptyFiltered;

  const ordersListContent = (
    <Flex vertical gap={token.padding}>
      {/* Bộ lọc tìm kiếm đơn thuê */}
      <Card styles={{ body: { padding: token.padding } }}>
        <Flex vertical gap={token.paddingSM}>
          <Flex wrap gap={token.paddingSM} align="flex-start">
            <div style={{ flex: '1 1 280px' }}>
              <Typography.Text
                type="secondary"
                style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
              >
                Từ khóa
              </Typography.Text>
              <SearchInput
                value={keywordInput}
                onChange={handleKeywordChange}
                onSearch={handleSearch}
                placeholder={MESSAGES.orders.searchPlaceholder}
                error={keywordError}
              />
            </div>

            <div style={{ width: 200 }}>
              <Typography.Text
                type="secondary"
                style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
              >
                Trạng thái
              </Typography.Text>
              <Select
                value={statusInput}
                options={statusOptions}
                onChange={(val) => setStatusInput(val)}
                style={{ width: '100%' }}
              />
            </div>

            <div style={{ width: 150 }}>
              <Typography.Text
                type="secondary"
                style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
              >
                Ngày
              </Typography.Text>
              <Select<OrderDateFilterField>
                value={dateFieldInput}
                options={[
                  { value: 'PICKUP', label: 'Ngày nhận' },
                  { value: 'RETURN', label: 'Ngày trả' },
                ]}
                onChange={(val) => setDateFieldInput(val)}
                style={{ width: '100%' }}
              />
            </div>
          </Flex>

          <Flex wrap gap={token.paddingSM} align="flex-start">
            <StepDateInput
              label={MESSAGES.auditLogs.fromDateLabel}
              value={fromDateInput}
              error={displayedFromDateError}
              minYear={minFilterYear}
              maxYear={maxFilterYear}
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
              minYear={minFilterYear}
              maxYear={maxFilterYear}
              onChange={(val) => {
                setToDateInput(val);
                setToDateError(null);
              }}
            />

            <Flex gap={token.paddingXS} style={{ paddingTop: 22 }}>
              <Button type="primary" onClick={handleSearch}>
                {MESSAGES.common.search}
              </Button>
              <Button type="default" onClick={handleClearFilters}>
                {MESSAGES.common.clearFilters}
              </Button>
            </Flex>
          </Flex>
        </Flex>
      </Card>

      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<RentalOrderRecord>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          loadError={loadError}
          onRetry={() => {
            setSimulateError(false);
            void fetchOrders(page, appliedFilter, false);
          }}
          emptyMessage={emptyMessage}
          page={totalPages > 1 ? page : undefined}
          totalPages={totalPages > 1 ? totalPages : undefined}
          totalItems={totalItems}
          onPageChange={totalPages > 1 ? (nextPage) => setPage(nextPage) : undefined}
        />
      </Card>
    </Flex>
  );

  return (
    <Flex vertical gap={token.padding}>
      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
          {MESSAGES.orders.listTitle}
        </Typography.Title>

        <Space>
          {ENABLE_DEMO_CONTROLS && activeTab === 'orders' && (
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

          {canCreateCounterOrder && (
            <Button type="primary" onClick={() => navigate('/admin/orders/new')}>
              {MESSAGES.orders.createCounterButton}
            </Button>
          )}
        </Space>
      </Flex>

      {canApproveCancel ? (
        <Tabs
          activeKey={activeTab}
          onChange={(key) => {
            const next = key as 'orders' | 'cancel-requests';
            setActiveTab(next);
            const nextParams = new URLSearchParams(searchParams);
            if (next === 'cancel-requests') {
              nextParams.set('tab', 'cancel-requests');
            } else {
              nextParams.delete('tab');
              nextParams.delete('requestId');
            }
            setSearchParams(nextParams, { replace: true });
          }}
          items={[
            {
              key: 'orders',
              label: MESSAGES.cancelApproval.ordersTabLabel,
              children: ordersListContent,
            },
            {
              key: 'cancel-requests',
              label: (
                <Space size={6}>
                  <span>{MESSAGES.cancelApproval.cancelRequestsTabLabel}</span>
                  {pendingCancelCount > 0 && (
                    <Badge count={pendingCancelCount} size="small" />
                  )}
                </Space>
              ),
              children: (
                <CancelRequestTab
                  initialRequestId={requestIdParam}
                  onPendingCountChange={setPendingCancelCount}
                  onOrderUpdated={() => {
                    void fetchOrders(page, appliedFilter, simulateError);
                  }}
                />
              ),
            },
          ]}
        />
      ) : (
        ordersListContent
      )}
    </Flex>
  );
}
