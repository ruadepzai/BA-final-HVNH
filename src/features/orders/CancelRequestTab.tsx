import { Button, Card, Flex, Select, Tag, Typography, theme } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useState } from 'react';
import { DataTable, SearchInput } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  CANCEL_REQUEST_PAGE_SIZE,
  getCancelRequestList,
} from '@/services/cancelApprovalService';
import { ServiceError } from '@/services/delay';
import type { CancelRequestRecord, CancelRequestStatus } from '@/types/payment';
import { formatDateTime } from '@/utils/date';
import { MAX_SEARCH_KEYWORD_LENGTH } from '@/utils/validation';
import { CancelRequestDetailModal } from './CancelRequestDetailModal';

export interface CancelRequestTabProps {
  initialRequestId?: string | null;
  onPendingCountChange?: (count: number) => void;
  onOrderUpdated?: () => void;
}

/**
 * 4.4.3 (SCR-4.4.3-01) – Tab "Chờ duyệt hủy" nằm trong trang Đơn thuê (không thêm mục vào menu trái theo docs/01_design-system.md):
 * - Chỉ hiển thị với Chủ cửa hàng và Trưởng bộ phận Kinh doanh.
 * - Tìm theo mã đơn, lọc theo Trạng thái (mặc định Chờ duyệt), mới nhất trước, 20 dòng/trang.
 * - Bấm dòng hoặc tự mở từ thông báo TB-N2 (?tab=cancel-requests&requestId=...) sẽ mở CancelRequestDetailModal.
 */
export function CancelRequestTab({
  initialRequestId = null,
  onPendingCountChange,
  onOrderUpdated,
}: CancelRequestTabProps) {
  const { token } = theme.useToken();
  const { staffUser, refreshStaffSession } = useAuth();

  const [keywordInput, setKeywordInput] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<CancelRequestStatus | 'ALL'>('PENDING');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<CancelRequestRecord[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalInSystem, setTotalInSystem] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    initialRequestId,
  );

  useEffect(() => {
    if (initialRequestId) {
      setSelectedRequestId(initialRequestId);
    }
  }, [initialRequestId]);

  const fetchRequests = useCallback(async () => {
    if (!staffUser) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await getCancelRequestList(staffUser.id, {
        keyword: appliedKeyword,
        status: statusFilter,
        page,
        pageSize: CANCEL_REQUEST_PAGE_SIZE,
      });
      setItems(res.items);
      setTotalItems(res.total);
      setTotalPages(res.totalPages);
      setTotalInSystem(res.totalInSystem);
      onPendingCountChange?.(res.pendingCount);
    } catch (err) {
      if (err instanceof ServiceError && err.code === 'LOCKED') {
        refreshStaffSession();
        return;
      }
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [
    staffUser,
    appliedKeyword,
    statusFilter,
    page,
    refreshStaffSession,
    onPendingCountChange,
  ]);

  useEffect(() => {
    void fetchRequests();
  }, [fetchRequests]);

  const handleSearch = () => {
    if (keywordInput.length > MAX_SEARCH_KEYWORD_LENGTH) {
      setKeywordError(MESSAGES.orders.keywordMaxError);
      return;
    }
    setKeywordError(null);
    setPage(1);
    setAppliedKeyword(keywordInput);
  };

  const statusOptions = [
    { value: 'PENDING' as const, label: MESSAGES.cancelApproval.statusLabels.PENDING },
    { value: 'APPROVED' as const, label: MESSAGES.cancelApproval.statusLabels.APPROVED },
    { value: 'REJECTED' as const, label: MESSAGES.cancelApproval.statusLabels.REJECTED },
    { value: 'ALL' as const, label: MESSAGES.cancelApproval.statusFilterPlaceholder },
  ];

  const columns: ColumnsType<CancelRequestRecord> = [
    {
      title: 'Mã đơn',
      dataIndex: 'orderCode',
      key: 'orderCode',
      width: 130,
      render: (code: string) => <Typography.Text strong>{code}</Typography.Text>,
    },
    {
      title: 'Loại yêu cầu',
      key: 'type',
      width: 135,
      render: () => (
        <Tag style={{ marginInlineEnd: 0 }}>
          {MESSAGES.cancelApproval.requestTypeCancel}
        </Tag>
      ),
    },
    {
      title: 'Người đề xuất',
      key: 'proposer',
      width: 190,
      render: (_, record) => `${record.proposedByStaffName} (${record.proposedByStaffCode})`,
    },
    {
      title: 'Lý do',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
    },
    {
      title: 'Thời gian gửi',
      dataIndex: 'proposedAt',
      key: 'proposedAt',
      width: 155,
      render: (iso: string) => formatDateTime(iso),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (st: CancelRequestStatus) => {
        const bg =
          st === 'APPROVED'
            ? token.colorSuccess
            : st === 'REJECTED'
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
            {MESSAGES.cancelApproval.statusLabels[st]}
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
            setSelectedRequestId(record.id);
          }}
        >
          {MESSAGES.reconciliation.viewAction}
        </Button>
      ),
    },
  ];

  const isFilteredEmpty =
    totalInSystem > 0 && (appliedKeyword.trim() !== '' || statusFilter !== 'ALL');

  return (
    <Flex vertical gap={token.padding}>
      <Card size="small">
        <Flex wrap gap={token.paddingSM} align="flex-start">
          <div style={{ flex: '1 1 260px', maxWidth: 340 }}>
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
              placeholder={MESSAGES.cancelApproval.searchPlaceholder}
              error={keywordError}
            />
          </div>

          <Select
            style={{ width: 190 }}
            value={statusFilter}
            options={statusOptions}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          />

          <Button type="primary" onClick={handleSearch}>
            {MESSAGES.common.search}
          </Button>
        </Flex>
      </Card>

      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<CancelRequestRecord>
          rowKey="id"
          columns={columns}
          dataSource={items}
          loading={loading}
          loadError={loadError}
          onRetry={() => void fetchRequests()}
          emptyMessage={
            isFilteredEmpty
              ? MESSAGES.cancelApproval.emptyFiltered
              : MESSAGES.cancelApproval.emptyInitial
          }
          onRow={(record) => ({
            onClick: () => setSelectedRequestId(record.id),
            style: { cursor: 'pointer' },
          })}
          page={totalPages > 1 ? page : undefined}
          totalPages={totalPages > 1 ? totalPages : undefined}
          totalItems={totalItems}
          onPageChange={totalPages > 1 ? setPage : undefined}
        />
      </Card>

      {staffUser && (
        <CancelRequestDetailModal
          open={Boolean(selectedRequestId)}
          callerId={staffUser.id}
          requestId={selectedRequestId}
          onClose={() => setSelectedRequestId(null)}
          onProcessed={() => {
            void fetchRequests();
            onOrderUpdated?.();
          }}
        />
      )}
    </Flex>
  );
}
