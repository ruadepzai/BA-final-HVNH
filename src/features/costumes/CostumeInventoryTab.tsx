import {
  Button,
  Card,
  Col,
  Flex,
  Row,
  Select,
  Statistic,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PictureOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DataTable, SearchInput } from '@/components';
import {
  ALL_ADMIN_COSTUME_CATEGORIES,
  ALL_FILTER_SIZES,
  COSTUME_CATEGORY_LABELS,
  isSizeAllowedForCategory,
} from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  DEFAULT_COSTUME_PAGE_SIZE,
  getInventoryStatusList,
} from '@/services/costumeService';
import { ServiceError } from '@/services/delay';
import type {
  CostumeCategory,
  InventoryRowView,
  InventorySummaryTotals,
} from '@/types/costume';
import { validateSearchKeyword } from '@/utils/validation';

interface AppliedFilter {
  keyword: string;
  category: CostumeCategory | 'ALL';
  size: string | 'ALL';
}

export interface CostumeInventoryTabProps {
  simulateError: boolean;
  onResetSimulateError: () => void;
}

/**
 * 3.1.5 – Tab Số lượng trang phục theo 5 trạng thái (chế độ chỉ đọc cho mọi vai trò nội bộ).
 * Đảm bảo Tổng số lượng = Sẵn sàng + Đang giữ chỗ + Đã để riêng + Đang cho thuê + Đang xử lý.
 */
export function CostumeInventoryTab({
  simulateError,
  onResetSimulateError,
}: CostumeInventoryTabProps) {
  const { token } = theme.useToken();
  const { staffUser, refreshStaffSession } = useAuth();

  const [keywordInput, setKeywordInput] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);
  const [categoryInput, setCategoryInput] = useState<CostumeCategory | 'ALL'>('ALL');
  const [sizeInput, setSizeInput] = useState<string | 'ALL'>('ALL');

  const [appliedFilter, setAppliedFilter] = useState<AppliedFilter>({
    keyword: '',
    category: 'ALL',
    size: 'ALL',
  });

  const [rows, setRows] = useState<InventoryRowView[]>([]);
  const [summary, setSummary] = useState<InventorySummaryTotals>({
    total: 0,
    available: 0,
    held: 0,
    reserved: 0,
    renting: 0,
    processing: 0,
  });
  const [availableSizes, setAvailableSizes] = useState<string[]>(ALL_FILTER_SIZES);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchInventory = useCallback(
    async (targetPage: number, filter: AppliedFilter, forceError: boolean) => {
      if (!staffUser) return;
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getInventoryStatusList(
          staffUser.id,
          {
            keyword: filter.keyword,
            category: filter.category,
            size: filter.size,
            page: targetPage,
            pageSize: DEFAULT_COSTUME_PAGE_SIZE,
          },
          { simulateError: forceError },
        );
        setRows(res.items);
        setSummary(res.summary);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalItems(res.total);
        setAvailableSizes(
          Array.from(new Set([...ALL_FILTER_SIZES, ...res.availableSizesInSystem])),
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
    void fetchInventory(page, appliedFilter, simulateError);
  }, [fetchInventory, page, appliedFilter, simulateError]);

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
      category: categoryInput,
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

  const hasActiveFilters =
    appliedFilter.keyword !== '' ||
    appliedFilter.category !== 'ALL' ||
    appliedFilter.size !== 'ALL';

  const handleClearFilters = () => {
    setKeywordInput('');
    setKeywordError(null);
    setCategoryInput('ALL');
    setSizeInput('ALL');
    setPage(1);
    setAppliedFilter({
      keyword: '',
      category: 'ALL',
      size: 'ALL',
    });
  };

  const categoryOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: MESSAGES.costumes.allCategories },
      ...ALL_ADMIN_COSTUME_CATEGORIES.map((cat) => ({
        value: cat,
        label: COSTUME_CATEGORY_LABELS[cat],
      })),
    ],
    [],
  );

  const sizeOptions = useMemo(
    () => [
      { value: 'ALL', label: MESSAGES.costumes.allSizes },
      ...availableSizes
        .filter((s) => isSizeAllowedForCategory(categoryInput, s))
        .map((s) => ({
          value: s,
          label: s,
        })),
    ],
    [availableSizes, categoryInput],
  );

  const columns: ColumnsType<InventoryRowView> = [
    {
      title: MESSAGES.costumes.pageTitle,
      key: 'costume',
      width: 280,
      render: (_, record) => (
        <Flex align="center" gap={token.paddingSM}>
          {record.thumbnailUrl ? (
            <img
              src={record.thumbnailUrl}
              alt={record.costumeName}
              style={{
                width: 40,
                height: 40,
                objectFit: 'cover',
                borderRadius: token.borderRadius,
                border: `1px solid ${token.colorBorder}`,
                flexShrink: 0,
              }}
            />
          ) : (
            <Flex
              align="center"
              justify="center"
              style={{
                width: 40,
                height: 40,
                borderRadius: token.borderRadius,
                backgroundColor: token.colorBgContainerDisabled,
                color: token.colorTextSecondary,
                flexShrink: 0,
              }}
            >
              <PictureOutlined />
            </Flex>
          )}
          <Flex vertical style={{ minWidth: 0 }}>
            <Typography.Text strong ellipsis>
              {record.costumeName}
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
              {record.costumeCode}
            </Typography.Text>
          </Flex>
        </Flex>
      ),
    },
    {
      title: MESSAGES.costumes.columns.category,
      dataIndex: 'category',
      key: 'category',
      width: 145,
      render: (cat: CostumeCategory) => COSTUME_CATEGORY_LABELS[cat],
    },
    {
      title: MESSAGES.costumes.columns.size,
      dataIndex: 'size',
      key: 'size',
      width: 90,
      render: (size: string) => <Tag style={{ marginInlineEnd: 0 }}>{size}</Tag>,
    },
    {
      title: MESSAGES.costumes.columns.total,
      dataIndex: 'total',
      key: 'total',
      width: 110,
      align: 'right',
      render: (val: number) => <Typography.Text strong>{val}</Typography.Text>,
    },
    {
      title: MESSAGES.costumes.columns.available,
      dataIndex: 'available',
      key: 'available',
      width: 145,
      align: 'right',
      render: (val: number) =>
        val > 0 ? (
          <Typography.Text strong style={{ color: token.colorSuccess }}>
            {val}
          </Typography.Text>
        ) : (
          <Tag
            style={{
              backgroundColor: token.colorError,
              color: token.colorWhite,
              border: 'none',
              marginInlineEnd: 0,
            }}
          >
            0 ({MESSAGES.costumes.outOfAvailableBadge})
          </Tag>
        ),
    },
    {
      title: MESSAGES.costumes.columns.held,
      dataIndex: 'held',
      key: 'held',
      width: 115,
      align: 'right',
    },
    {
      title: MESSAGES.costumes.columns.reserved,
      dataIndex: 'reserved',
      key: 'reserved',
      width: 110,
      align: 'right',
    },
    {
      title: MESSAGES.costumes.columns.renting,
      dataIndex: 'renting',
      key: 'renting',
      width: 120,
      align: 'right',
    },
    {
      title: MESSAGES.costumes.columns.processing,
      dataIndex: 'processing',
      key: 'processing',
      width: 110,
      align: 'right',
    },
  ];

  return (
    <Flex vertical gap={token.padding}>
      {/* Thẻ tổng quan nhanh 5 trạng thái toàn Tiệm */}
      <Row gutter={[token.padding, token.padding]}>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic title={MESSAGES.costumes.columns.total} value={summary.total} />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic
              title={MESSAGES.costumes.columns.available}
              value={summary.available}
              styles={{ content: { color: token.colorSuccess } }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic
              title={MESSAGES.costumes.columns.held}
              value={summary.held}
              styles={{ content: { color: token.colorWarning } }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic
              title={MESSAGES.costumes.columns.reserved}
              value={summary.reserved}
              styles={{ content: { color: token.colorPrimary } }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic
              title={MESSAGES.costumes.columns.renting}
              value={summary.renting}
              styles={{ content: { color: token.colorInfo } }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size="small">
            <Statistic
              title={MESSAGES.costumes.columns.processing}
              value={summary.processing}
              styles={{ content: { color: token.colorError } }}
            />
          </Card>
        </Col>
      </Row>

      {/* Bộ lọc */}
      <Card styles={{ body: { padding: token.padding } }}>
        <Flex wrap gap={token.paddingSM} align="flex-start">
          <SearchInput
            value={keywordInput}
            onChange={handleKeywordChange}
            onSearch={handleSearchSubmit}
            placeholder={MESSAGES.costumes.searchPlaceholder}
            error={keywordError}
            style={{ flex: '1 1 240px', maxWidth: 320 }}
          />

          <Select
            value={categoryInput}
            options={categoryOptions}
            onChange={(val) => {
              setCategoryInput(val);
              setSizeInput('ALL');
              setPage(1);
              setAppliedFilter((prev) => ({
                ...prev,
                category: val,
                size: 'ALL',
              }));
            }}
            style={{ width: 185 }}
          />

          <Select
            value={sizeInput}
            options={sizeOptions}
            onChange={(val) => {
              setSizeInput(val);
              setPage(1);
              setAppliedFilter((prev) => ({ ...prev, size: val }));
            }}
            style={{ width: 145 }}
          />

          <Button type="primary" onClick={handleSearchSubmit}>
            {MESSAGES.common.search}
          </Button>

          {hasActiveFilters && (
            <Button type="default" onClick={handleClearFilters}>
              {MESSAGES.costumes.clearFilters}
            </Button>
          )}
        </Flex>
      </Card>

      {/* Bảng 5 trạng thái */}
      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<InventoryRowView>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          loadError={loadError}
          onRetry={() => {
            onResetSimulateError();
            void fetchInventory(page, appliedFilter, false);
          }}
          emptyMessage={MESSAGES.costumes.emptyFiltered}
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      </Card>
    </Flex>
  );
}
