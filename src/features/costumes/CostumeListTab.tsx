import {
  Button,
  Card,
  Flex,
  Select,
  Tag,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PictureOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  getCostumeList,
} from '@/services/costumeService';
import { ServiceError } from '@/services/delay';
import type {
  CostumeCategory,
  CostumeListItemView,
  InventoryStatusFilter,
} from '@/types/costume';
import { formatPricePerDay, formatVndNumber } from '@/utils/string';
import { validateSearchKeyword } from '@/utils/validation';
import { CostumeDetailModal } from './CostumeDetailModal';

interface AppliedFilter {
  keyword: string;
  category: CostumeCategory | 'ALL';
  size: string | 'ALL';
  inventoryStatus: InventoryStatusFilter;
}

export interface CostumeListTabProps {
  simulateError: boolean;
  onResetSimulateError: () => void;
}

/**
 * 3.1.8 – Tab Danh sách & Tìm kiếm mẫu trang phục (kèm lối vào 3.1.1, 3.1.2, 3.1.4 theo phân quyền).
 * Bố cục bám sát docs/07_mo-ta-man-hinh.md (MH-1.1.01) & Wireframe 3.1.8.
 */
export function CostumeListTab({
  simulateError,
  onResetSimulateError,
}: CostumeListTabProps) {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { staffUser, hasStaffPermission, refreshStaffSession } = useAuth();

  const canEditCostumeInfo = hasStaffPermission('EDIT_COSTUME_INFO');

  const [keywordInput, setKeywordInput] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);
  const [categoryInput, setCategoryInput] = useState<CostumeCategory | 'ALL'>('ALL');
  const [sizeInput, setSizeInput] = useState<string | 'ALL'>('ALL');
  const [statusInput, setStatusInput] = useState<InventoryStatusFilter>('ALL');

  const [appliedFilter, setAppliedFilter] = useState<AppliedFilter>({
    keyword: '',
    category: 'ALL',
    size: 'ALL',
    inventoryStatus: 'ALL',
  });

  const [rows, setRows] = useState<CostumeListItemView[]>([]);
  const [availableSizes, setAvailableSizes] = useState<string[]>(ALL_FILTER_SIZES);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalInSystem, setTotalInSystem] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [detailCostume, setDetailCostume] = useState<CostumeListItemView | null>(null);

  const fetchCostumes = useCallback(
    async (targetPage: number, filter: AppliedFilter, forceError: boolean) => {
      if (!staffUser) return;
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getCostumeList(
          staffUser.id,
          {
            keyword: filter.keyword,
            category: filter.category,
            size: filter.size,
            inventoryStatus: filter.inventoryStatus,
            page: targetPage,
            pageSize: DEFAULT_COSTUME_PAGE_SIZE,
          },
          { simulateError: forceError },
        );
        setRows(res.items);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalItems(res.total);
        setTotalInSystem(res.totalInSystem);
        const mergedSizes = Array.from(
          new Set([...ALL_FILTER_SIZES, ...res.availableSizesInSystem]),
        );
        setAvailableSizes(mergedSizes);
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
    void fetchCostumes(page, appliedFilter, simulateError);
  }, [fetchCostumes, page, appliedFilter, simulateError]);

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
      inventoryStatus: statusInput,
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
    appliedFilter.size !== 'ALL' ||
    appliedFilter.inventoryStatus !== 'ALL';

  const handleClearFilters = () => {
    setKeywordInput('');
    setKeywordError(null);
    setCategoryInput('ALL');
    setSizeInput('ALL');
    setStatusInput('ALL');
    setPage(1);
    setAppliedFilter({
      keyword: '',
      category: 'ALL',
      size: 'ALL',
      inventoryStatus: 'ALL',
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

  const statusOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: MESSAGES.costumes.allInventoryStatus },
      {
        value: 'HAS_AVAILABLE' as const,
        label: MESSAGES.costumes.statusFilterOptions.HAS_AVAILABLE,
      },
      {
        value: 'OUT_OF_AVAILABLE' as const,
        label: MESSAGES.costumes.statusFilterOptions.OUT_OF_AVAILABLE,
      },
    ],
    [],
  );

  const columns: ColumnsType<CostumeListItemView> = [
    {
      title: MESSAGES.costumes.columns.image,
      key: 'image',
      width: 64,
      render: (_, record) => {
        const thumb = record.images[0]?.url;
        return thumb ? (
          <img
            src={thumb}
            alt={record.name}
            style={{
              width: 44,
              height: 44,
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
              width: 44,
              height: 44,
              borderRadius: token.borderRadius,
              backgroundColor: token.colorBgContainerDisabled,
              color: token.colorTextSecondary,
            }}
          >
            <PictureOutlined />
          </Flex>
        );
      },
    },
    {
      title: MESSAGES.costumes.columns.code,
      dataIndex: 'code',
      key: 'code',
      width: 92,
      render: (code: string) => <Typography.Text strong>{code}</Typography.Text>,
    },
    {
      title: MESSAGES.costumes.columns.name,
      dataIndex: 'name',
      key: 'name',
      width: 165,
      render: (name: string, record) => (
        <Button
          type="link"
          style={{ padding: 0, height: 'auto', textAlign: 'left', whiteSpace: 'normal' }}
          onClick={(e) => {
            e.stopPropagation();
            setDetailCostume(record);
          }}
        >
          {name}
        </Button>
      ),
    },
    {
      title: MESSAGES.costumes.columns.category,
      dataIndex: 'category',
      key: 'category',
      width: 110,
      render: (cat: CostumeCategory) => COSTUME_CATEGORY_LABELS[cat],
    },
    {
      title: MESSAGES.costumes.columns.pricePerDay,
      dataIndex: 'pricePerDay',
      key: 'pricePerDay',
      width: 122,
      align: 'right',
      render: (val: number) => (
        <Typography.Text strong style={{ whiteSpace: 'nowrap' }}>
          {formatPricePerDay(val)}
        </Typography.Text>
      ),
    },
    {
      title: MESSAGES.costumes.columns.deposit,
      dataIndex: 'depositAmount',
      key: 'depositAmount',
      width: 108,
      align: 'right',
      render: (val: number) => (
        <span style={{ whiteSpace: 'nowrap' }}>{formatVndNumber(val)} đ</span>
      ),
    },
    {
      title: MESSAGES.costumes.columns.stockStatus,
      key: 'stockStatus',
      width: 195,
      render: (_, record) => {
        if (record.sizes.length === 0) {
          return (
            <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
              Chưa thiết lập
            </Typography.Text>
          );
        }
        // AC 3.1.6 AC3.5: Khi đang lọc theo Size, mỗi dòng chỉ hiển thị nhãn của size đó
        const visibleSizes =
          appliedFilter.size !== 'ALL'
            ? record.sizes.filter(
                (s) => s.size.toLowerCase() === appliedFilter.size.toLowerCase(),
              )
            : record.sizes;
        const sortedSizes = [...visibleSizes].sort((a, b) => {
          const idxA = ALL_FILTER_SIZES.indexOf(a.size);
          const idxB = ALL_FILTER_SIZES.indexOf(b.size);
          if (idxA !== -1 && idxB !== -1) return idxA - idxB;
          if (idxA !== -1) return -1;
          if (idxB !== -1) return 1;
          return a.size.localeCompare(b.size);
        });
        return (
          <Flex wrap gap={4}>
            {sortedSizes.map((s) => {
              const hasStock = s.available > 0;
              return (
                <Tooltip
                  key={s.id}
                  title={
                    <div style={{ fontSize: token.fontSizeSM }}>
                      <div>
                        <strong>Size {s.size}</strong> (Tổng: {s.total})
                      </div>
                      <div>Sẵn sàng: {s.available}</div>
                      <div>Đang giữ chỗ: {s.held}</div>
                      <div>Đã để riêng: {s.reserved}</div>
                      <div>Đang cho thuê: {s.renting}</div>
                      <div>Đang xử lý: {s.processing}</div>
                    </div>
                  }
                >
                  <Tag
                    style={{
                      marginInlineEnd: 0,
                      border: 'none',
                      borderRadius: token.borderRadiusSM,
                      paddingInline: 6,
                      fontWeight: 500,
                      fontSize: token.fontSizeSM,
                      backgroundColor: hasStock
                        ? 'var(--app-color-success-bg)'
                        : 'var(--app-color-error-bg)',
                      color: hasStock ? token.colorSuccess : token.colorError,
                    }}
                  >
                    {s.size}: {s.available}/{s.total}
                  </Tag>
                </Tooltip>
              );
            })}
          </Flex>
        );
      },
    },
    {
      title: MESSAGES.costumes.columns.actions,
      key: 'actions',
      width: 240,
      render: (_, record) => {
        return (
          <Flex align="center" gap={10} wrap={false}>
            <Button
              type="link"
              size="small"
              style={{ padding: 0, whiteSpace: 'nowrap' }}
              onClick={(e) => {
                e.stopPropagation();
                setDetailCostume(record);
              }}
            >
              {MESSAGES.costumes.actions.viewDetail}
            </Button>

            {/* AC 3.1.3 AC1: Chỉ Trưởng bộ phận Kho được khai báo & điều chỉnh tổng số lượng */}
            {canEditCostumeInfo && (
              <Button
                type="link"
                size="small"
                style={{ padding: 0, whiteSpace: 'nowrap' }}
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/admin/costumes/${record.id}/inventory`);
                }}
              >
                {MESSAGES.costumes.actions.editInventory}
              </Button>
            )}

            {/* AC 3.1.2 AC1 & AC 3.1.8 AC1: Nút Sửa chỉ hiện với Trưởng bộ phận Kho */}
            {canEditCostumeInfo && (
              <Button
                type="link"
                size="small"
                style={{ padding: 0, whiteSpace: 'nowrap' }}
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/admin/costumes/${record.id}/edit`);
                }}
              >
                {MESSAGES.costumes.actions.edit}
              </Button>
            )}
          </Flex>
        );
      },
    },
  ];

  const emptyMessage =
    totalInSystem === 0
      ? MESSAGES.costumes.emptyInitial
      : MESSAGES.costumes.emptyFiltered;

  return (
    <Flex vertical gap={token.padding}>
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

          <Select
            value={statusInput}
            options={statusOptions}
            onChange={(val) => {
              setStatusInput(val);
              setPage(1);
              setAppliedFilter((prev) => ({ ...prev, inventoryStatus: val }));
            }}
            style={{ width: 175 }}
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

      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<CostumeListItemView>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          loadError={loadError}
          onRetry={() => {
            onResetSimulateError();
            void fetchCostumes(page, appliedFilter, false);
          }}
          emptyMessage={emptyMessage}
          emptyAction={
            totalInSystem > 0 && hasActiveFilters ? (
              <Button type="default" onClick={handleClearFilters}>
                {MESSAGES.costumes.clearFilters}
              </Button>
            ) : undefined
          }
          onRow={(record) => ({
            onClick: () => setDetailCostume(record),
            style: { cursor: 'pointer' },
          })}
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      </Card>

      <CostumeDetailModal
        open={Boolean(detailCostume)}
        costume={detailCostume}
        onClose={() => setDetailCostume(null)}
      />
    </Flex>
  );
}
