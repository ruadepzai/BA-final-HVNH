import {
  Alert,
  Breadcrumb,
  Button,
  Calendar,
  Card,
  Flex,
  Image,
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
import { useCallback, useEffect, useState } from 'react';
import { DataTable, SearchInput } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { ServiceError } from '@/services/delay';
import {
  RECONCILIATION_PAGE_SIZE,
  getReconciliationList,
} from '@/services/paymentService';
import type {
  ReconciliationTransaction,
  ReconciliationTransactionStatus,
} from '@/types/payment';
import {
  DATE_DISPLAY_FORMAT,
  formatDateTime,
  parseStrictVietnameseDate,
} from '@/utils/date';
import { formatVndNumber } from '@/utils/string';
import { MAX_SEARCH_KEYWORD_LENGTH } from '@/utils/validation';
import { ReconcileTransactionModal } from './ReconcileTransactionModal';

const ENABLE_DEMO_CONTROLS = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

/**
 * 5.1.2 (SCR-5.1.2-01) – Màn hình Đối soát cọc và chuyển khoản (TÀI CHÍNH > Đối soát):
 * - Kế toán: xem danh sách và thực hiện đối soát Khớp / Không khớp.
 * - Chủ cửa hàng: chỉ xem danh sách & kết quả đối soát (không có nút thao tác theo docs/04 R2 & R52).
 * - Bộ lọc: mã đơn, Trạng thái đối soát (mặc định "Chưa đối soát"), Ngày (dd/mm/yyyy). Đổi bộ lọc tự về trang 1.
 * - Mới nhất trước, 20 dòng mỗi trang.
 */
export default function ReconciliationPage() {
  const { token } = theme.useToken();
  const { staffUser, hasStaffPermission, refreshStaffSession } = useAuth();

  const canPerformReconciliation = hasStaffPermission('PERFORM_RECONCILIATION');

  const [keywordInput, setKeywordInput] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);
  const [statusInput, setStatusInput] = useState<ReconciliationTransactionStatus | 'ALL'>(
    'PENDING',
  );
  const [dateInput, setDateInput] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);

  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [appliedStatus, setAppliedStatus] = useState<
    ReconciliationTransactionStatus | 'ALL'
  >('PENDING');
  const [appliedDate, setAppliedDate] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<ReconciliationTransaction[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalInSystem, setTotalInSystem] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [simulateError, setSimulateError] = useState(false);

  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);

  const fetchTransactions = useCallback(
    async (
      targetPage: number,
      kw: string,
      status: ReconciliationTransactionStatus | 'ALL',
      date: string,
      forceError: boolean,
    ) => {
      if (!staffUser) return;
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getReconciliationList(
          staffUser.id,
          {
            keyword: kw,
            status,
            date,
            page: targetPage,
            pageSize: RECONCILIATION_PAGE_SIZE,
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
    void fetchTransactions(page, appliedKeyword, appliedStatus, appliedDate, simulateError);
  }, [fetchTransactions, page, appliedKeyword, appliedStatus, appliedDate, simulateError]);

  const handleSearch = () => {
    let hasErr = false;
    if (keywordInput.length > MAX_SEARCH_KEYWORD_LENGTH) {
      setKeywordError(MESSAGES.orders.keywordMaxError);
      hasErr = true;
    } else {
      setKeywordError(null);
    }

    const trimmedDate = dateInput.trim();
    if (trimmedDate && !parseStrictVietnameseDate(trimmedDate)) {
      setDateError(MESSAGES.validation.invalidDate);
      hasErr = true;
    } else {
      setDateError(null);
    }

    if (hasErr) return;

    setPage(1);
    setAppliedKeyword(keywordInput);
    setAppliedStatus(statusInput);
    setAppliedDate(trimmedDate);
  };

  const statusOptions = [
    { value: 'PENDING' as const, label: MESSAGES.reconciliation.statusLabels.PENDING },
    { value: 'MATCHED' as const, label: MESSAGES.reconciliation.statusLabels.MATCHED },
    { value: 'MISMATCHED' as const, label: MESSAGES.reconciliation.statusLabels.MISMATCHED },
    { value: 'ALL' as const, label: MESSAGES.reconciliation.statusFilterPlaceholder },
  ];

  const columns: ColumnsType<ReconciliationTransaction> = [
    {
      title: 'Mã đơn',
      dataIndex: 'orderCode',
      key: 'orderCode',
      width: 130,
      render: (code: string) => <Typography.Text strong>{code}</Typography.Text>,
    },
    {
      title: 'Số tiền',
      dataIndex: 'expectedAmount',
      key: 'expectedAmount',
      width: 145,
      align: 'right',
      render: (val: number) => (
        <Typography.Text strong>{formatVndNumber(val)} đ</Typography.Text>
      ),
    },
    {
      title: 'Bill',
      key: 'bill',
      width: 130,
      render: (_, record) =>
        record.source === 'ONLINE_BILL' && record.billImageUrl ? (
          <div onClick={(e) => e.stopPropagation()}>
            <Image
              src={record.billImageUrl}
              alt={`Bill ${record.orderCode}`}
              width={48}
              height={48}
              style={{
                objectFit: 'cover',
                borderRadius: token.borderRadius,
                border: `1px solid ${token.colorBorder}`,
              }}
            />
          </div>
        ) : (
          <Tag style={{ marginInlineEnd: 0 }}>
            {MESSAGES.reconciliation.sourceCounterLabel}
          </Tag>
        ),
    },
    {
      title: 'Thời gian',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 155,
      render: (iso: string) => formatDateTime(iso),
    },
    {
      title: 'Trạng thái đối soát',
      dataIndex: 'status',
      key: 'status',
      width: 150,
      render: (st: ReconciliationTransactionStatus) => {
        const bg =
          st === 'MATCHED'
            ? token.colorSuccess
            : st === 'MISMATCHED'
              ? token.colorError
              : token.colorWarning;
        const fg = st === 'PENDING' ? token.colorText : token.colorBgContainer;
        return (
          <Tag
            style={{
              marginInlineEnd: 0,
              backgroundColor: bg,
              color: fg,
              border: 'none',
              fontWeight: 600,
            }}
          >
            {MESSAGES.reconciliation.statusLabels[st]}
          </Tag>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 90,
      align: 'center',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTxId(record.id);
          }}
        >
          {MESSAGES.reconciliation.viewAction}
        </Button>
      ),
    },
  ];

  const isFilteredEmpty =
    totalInSystem > 0 &&
    (appliedKeyword.trim() !== '' || appliedStatus !== 'ALL' || appliedDate !== '');

  const parsedDateValue = parseStrictVietnameseDate(dateInput) ?? undefined;

  return (
    <Flex vertical gap={token.padding}>
      <Breadcrumb
        items={[
          { title: MESSAGES.reconciliation.breadcrumbRoot },
          { title: MESSAGES.reconciliation.breadcrumbCurrent },
        ]}
      />

      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <div>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.reconciliation.pageTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            {MESSAGES.reconciliation.pageSubtitle}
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

      {!canPerformReconciliation && (
        <Alert
          type="info"
          showIcon
          title={MESSAGES.reconciliation.readOnlyOwnerNotice}
        />
      )}

      <Card styles={{ body: { padding: token.padding } }}>
        <Flex wrap gap={token.paddingSM} align="flex-start">
          <div style={{ flex: '1 1 240px', maxWidth: 320 }}>
            <Typography.Text
              type="secondary"
              style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
            >
              Mã đơn
            </Typography.Text>
            <SearchInput
              value={keywordInput}
              onChange={(val) => {
                setKeywordInput(val);
                setKeywordError(
                  val.length > MAX_SEARCH_KEYWORD_LENGTH
                    ? MESSAGES.orders.keywordMaxError
                    : null,
                );
                if (val === '' && appliedKeyword !== '') {
                  setPage(1);
                  setAppliedKeyword('');
                }
              }}
              onSearch={handleSearch}
              placeholder={MESSAGES.reconciliation.searchPlaceholder}
              error={keywordError}
            />
          </div>

          <div style={{ width: 195 }}>
            <Typography.Text
              type="secondary"
              style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
            >
              Trạng thái đối soát
            </Typography.Text>
            <Select
              value={statusInput}
              options={statusOptions}
              style={{ width: '100%' }}
              onChange={(val) => {
                setStatusInput(val);
                setPage(1);
                setAppliedStatus(val);
              }}
            />
          </div>

          <div style={{ width: 185 }}>
            <Typography.Text
              type="secondary"
              style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
            >
              Ngày giao dịch
            </Typography.Text>
            <Input
              value={dateInput}
              onChange={(e) => {
                setDateInput(e.target.value);
                setDateError(null);
              }}
              placeholder="dd/mm/yyyy"
              allowClear
              status={dateError ? 'error' : undefined}
              suffix={
                <Popover
                  open={datePopoverOpen}
                  onOpenChange={setDatePopoverOpen}
                  trigger="click"
                  placement="bottomLeft"
                  content={
                    <div style={{ width: 300 }}>
                      <Calendar
                        fullscreen={false}
                        value={parsedDateValue}
                        onSelect={(d) => {
                          setDateInput(d.format(DATE_DISPLAY_FORMAT));
                          setDateError(null);
                          setDatePopoverOpen(false);
                        }}
                      />
                    </div>
                  }
                >
                  <CalendarOutlined
                    style={{ color: token.colorTextSecondary, cursor: 'pointer' }}
                    aria-label="Chọn ngày giao dịch"
                  />
                </Popover>
              }
            />
            {dateError && (
              <Typography.Text
                type="danger"
                style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
              >
                {dateError}
              </Typography.Text>
            )}
          </div>

          <div style={{ paddingTop: 22 }}>
            <Button type="primary" onClick={handleSearch}>
              {MESSAGES.common.search}
            </Button>
          </div>
        </Flex>
      </Card>

      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<ReconciliationTransaction>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          loadError={loadError}
          onRetry={() => {
            setSimulateError(false);
            void fetchTransactions(
              page,
              appliedKeyword,
              appliedStatus,
              appliedDate,
              false,
            );
          }}
          emptyMessage={
            isFilteredEmpty
              ? MESSAGES.reconciliation.emptyFiltered
              : MESSAGES.reconciliation.emptyInitial
          }
          onRow={(record) => ({
            onClick: () => setSelectedTxId(record.id),
            style: { cursor: 'pointer' },
          })}
          page={totalPages > 1 ? page : undefined}
          totalPages={totalPages > 1 ? totalPages : undefined}
          totalItems={totalItems}
          onPageChange={totalPages > 1 ? setPage : undefined}
        />
      </Card>

      {staffUser && (
        <ReconcileTransactionModal
          open={Boolean(selectedTxId)}
          callerId={staffUser.id}
          transactionId={selectedTxId}
          canPerformReconciliation={canPerformReconciliation}
          onClose={() => setSelectedTxId(null)}
          onReconciled={() => {
            void fetchTransactions(
              page,
              appliedKeyword,
              appliedStatus,
              appliedDate,
              simulateError,
            );
          }}
        />
      )}
    </Flex>
  );
}
