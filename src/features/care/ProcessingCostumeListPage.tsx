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
import { PictureOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DataTable, SearchInput } from '@/components';
import { SUGGESTED_COSTUME_SIZES } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { getProcessingCostumes } from '@/services/careService';
import { DEFAULT_COSTUME_PAGE_SIZE } from '@/services/costumeService';
import { ServiceError } from '@/services/delay';
import type { InventoryRowView } from '@/types/costume';
import { validateSearchKeyword } from '@/utils/validation';
import { MoveToReadyModal } from './MoveToReadyModal';

interface AppliedFilter {
  keyword: string;
  size: string | 'ALL';
}

const ENABLE_DEMO_CONTROLS = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

/**
 * 3.2.2 & 3.2.1 – Màn hình Danh sách trang phục đang xử lý:
 * - Quyền xem: Chủ cửa hàng, Trưởng bộ phận (gồm Trưởng BP Chăm sóc), NV Kho.
 * - Cột & nút "Chuyển sang Sẵn sàng": CHỈ hiển thị với NV Kho & Trưởng BP Kho; ẩn hoàn toàn với các vai trò chỉ xem.
 * - Dữ liệu đồng bộ 100% cùng bảng Số lượng trang phục (3.1.5).
 */
export default function ProcessingCostumeListPage() {
  const { token } = theme.useToken();
  const { staffUser, hasStaffPermission, refreshStaffSession } = useAuth();
  const canMoveToReady = hasStaffPermission('UPDATE_PROCESSING_COSTUMES');

  const [keywordInput, setKeywordInput] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);
  const [sizeInput, setSizeInput] = useState<string | 'ALL'>('ALL');
  const [appliedFilter, setAppliedFilter] = useState<AppliedFilter>({
    keyword: '',
    size: 'ALL',
  });

  const [rows, setRows] = useState<InventoryRowView[]>([]);
  const [availableSizes, setAvailableSizes] = useState<string[]>(SUGGESTED_COSTUME_SIZES);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [simulateError, setSimulateError] = useState(false);

  const [selectedItem, setSelectedItem] = useState<InventoryRowView | null>(null);

  const fetchProcessingList = useCallback(
    async (targetPage: number, filter: AppliedFilter, forceError: boolean) => {
      if (!staffUser) return;
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getProcessingCostumes(
          staffUser.id,
          {
            keyword: filter.keyword,
            size: filter.size,
            page: targetPage,
            pageSize: DEFAULT_COSTUME_PAGE_SIZE,
          },
          { simulateError: forceError },
        );
        setRows(res.items);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalItems(res.total);
        setAvailableSizes(
          Array.from(new Set([...SUGGESTED_COSTUME_SIZES, ...res.availableSizes])),
        );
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
    void fetchProcessingList(page, appliedFilter, simulateError);
  }, [fetchProcessingList, page, appliedFilter, simulateError]);

  const handleSearchSubmit = () => {
    const err = validateSearchKeyword(keywordInput);
    if (err) {
      setKeywordError(err);
      return;
    }
    setKeywordError(null);
    setPage(1);
    setAppliedFilter({
      keyword: keywordInput,
      size: sizeInput,
    });
  };

  const handleKeywordChange = (value: string) => {
    setKeywordInput(value);
    setKeywordError(validateSearchKeyword(value));
    if (value === '' && appliedFilter.keyword !== '') {
      setPage(1);
      setAppliedFilter((prev) => ({ ...prev, keyword: '' }));
    }
  };

  const sizeOptions = useMemo(
    () => [
      { value: 'ALL', label: MESSAGES.costumes.allSizes },
      ...availableSizes.map((s) => ({ value: s, label: s })),
    ],
    [availableSizes],
  );

  const columns = useMemo<ColumnsType<InventoryRowView>>(() => {
    const baseCols: ColumnsType<InventoryRowView> = [
      {
        title: MESSAGES.care.columns.image,
        key: 'image',
        width: 72,
        render: (_, record) =>
          record.thumbnailUrl ? (
            <img
              src={record.thumbnailUrl}
              alt={record.costumeName}
              style={{
                width: 48,
                height: 48,
                objectFit: 'cover',
                borderRadius: token.borderRadius,
                border: `1px solid ${token.colorBorder}`,
                display: 'block',
              }}
            />
          ) : (
            <Flex
              align="center"
              justify="center"
              style={{
                width: 48,
                height: 48,
                borderRadius: token.borderRadius,
                backgroundColor: token.colorBgContainerDisabled,
                color: token.colorTextSecondary,
              }}
            >
              <PictureOutlined />
            </Flex>
          ),
      },
      {
        title: MESSAGES.care.columns.costume,
        key: 'costume',
        width: 280,
        render: (_, record) => (
          <Flex vertical>
            <Typography.Text strong>{record.costumeName}</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
              {record.costumeCode}
            </Typography.Text>
          </Flex>
        ),
      },
      {
        title: MESSAGES.care.columns.size,
        dataIndex: 'size',
        key: 'size',
        width: 100,
        render: (size: string) => <Tag style={{ marginInlineEnd: 0 }}>{size}</Tag>,
      },
      {
        title: MESSAGES.care.columns.processingQuantity,
        dataIndex: 'processing',
        key: 'processing',
        width: 140,
        align: 'right',
        render: (val: number) => <Typography.Text strong>{val}</Typography.Text>,
      },
      {
        title: MESSAGES.care.columns.latestNote,
        dataIndex: 'latestReturnNote',
        key: 'latestReturnNote',
        render: (note: string | null) =>
          note ? (
            <Typography.Text>{note}</Typography.Text>
          ) : (
            <Typography.Text type="secondary">—</Typography.Text>
          ),
      },
    ];

    if (canMoveToReady) {
      baseCols.push({
        title: MESSAGES.care.columns.actions,
        key: 'actions',
        width: 190,
        render: (_, record) => (
          <Button
            type="primary"
            size="small"
            onClick={() => setSelectedItem(record)}
          >
            {MESSAGES.care.moveAction}
          </Button>
        ),
      });
    }

    return baseCols;
  }, [canMoveToReady, token.borderRadius, token.colorBgContainerDisabled, token.colorBorder, token.colorTextSecondary, token.fontSizeSM]);

  return (
    <Flex vertical gap={token.padding}>
      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <div>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.care.pageTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            {MESSAGES.care.pageSubtitle}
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

      <Card styles={{ body: { padding: token.padding } }}>
        <Flex wrap gap={token.paddingSM} align="flex-end">
          <div style={{ flex: '1 1 260px', maxWidth: 360 }}>
            <Typography.Text
              type="secondary"
              style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
            >
              {MESSAGES.care.searchLabel}
            </Typography.Text>
            <SearchInput
              value={keywordInput}
              onChange={handleKeywordChange}
              onSearch={handleSearchSubmit}
              placeholder={MESSAGES.care.searchPlaceholder}
              error={keywordError}
            />
          </div>

          <div style={{ width: 170 }}>
            <Typography.Text
              type="secondary"
              style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
            >
              {MESSAGES.care.sizeLabel}
            </Typography.Text>
            <Select
              value={sizeInput}
              options={sizeOptions}
              onChange={(val) => setSizeInput(val)}
              style={{ width: '100%' }}
            />
          </div>

          <Button type="primary" onClick={handleSearchSubmit}>
            {MESSAGES.common.search}
          </Button>
        </Flex>
      </Card>

      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<InventoryRowView>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          loadError={loadError}
          onRetry={() => {
            setSimulateError(false);
            void fetchProcessingList(page, appliedFilter, false);
          }}
          emptyMessage={`${MESSAGES.care.emptyTitle}. ${MESSAGES.care.emptySubtitle}`}
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      </Card>

      <MoveToReadyModal
        open={Boolean(selectedItem)}
        item={selectedItem}
        onClose={(didUpdate) => {
          setSelectedItem(null);
          if (didUpdate) {
            void fetchProcessingList(page, appliedFilter, false);
          }
        }}
      />
    </Flex>
  );
}
