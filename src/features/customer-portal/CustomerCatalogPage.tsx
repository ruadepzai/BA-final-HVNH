import { Button, Card, Flex, Grid, Select, Spin, Typography, theme } from 'antd';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CostumeCard,
  EmptyState,
  LoadErrorState,
  PaginationBar,
  SearchInput,
} from '@/components';
import {
  ACCESSORY_SIZES,
  ALL_ADMIN_COSTUME_CATEGORIES,
  ALL_FILTER_SIZES,
  CLOTHING_SIZES,
  COSTUME_CATEGORY_LABELS,
  CUSTOMER_PRICE_RANGE_OPTIONS,
  type CustomerPriceRangeKey,
} from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import {
  getCustomerCatalog,
  type CustomerCatalogItemView,
  type CustomerCatalogMenuKey,
} from '@/services/customerCatalogService';
import type { CostumeCategory } from '@/types/costume';
import { MAX_SEARCH_KEYWORD_LENGTH } from '@/utils/validation';

interface AppliedFilter {
  keyword: string;
  size: string | 'ALL';
  priceRange: CustomerPriceRangeKey;
}

const VALID_CATEGORIES = new Set<string>([
  'AO_DAI',
  'PARTY_DRESS',
  'VEST',
  'PERFORMANCE',
  'PHOTOSHOOT',
  'ACCESSORY',
]);

/**
 * 4.1.1 & 4.1.3 – Danh sách & Tìm kiếm mẫu trang phục phía Khách hàng:
 * - Mặc định hiển thị "Tất cả trang phục" (5 loại trang phục, không gồm Phụ kiện).
 * - Đổi loại ở menu đưa bộ lọc về "Tất cả"; xem Phụ kiện ẩn lọc Size & Giá thuê.
 * - 10 thẻ/trang, 5 thẻ/hàng trên desktop (responsive 2 thẻ/hàng mobile); ẩn phân trang nếu chỉ có 1 trang.
 */
export default function CustomerCatalogPage() {
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCategory = searchParams.get('category');
  const categoryMenu: CustomerCatalogMenuKey =
    rawCategory === 'ALL_CLOTHING'
      ? 'ALL_CLOTHING'
      : rawCategory && VALID_CATEGORIES.has(rawCategory)
        ? (rawCategory as CostumeCategory)
        : 'ALL';

  const [keywordInput, setKeywordInput] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);
  const [sizeInput, setSizeInput] = useState<string | 'ALL'>('ALL');
  const [priceRangeInput, setPriceRangeInput] = useState<CustomerPriceRangeKey>('ALL');

  const [appliedFilter, setAppliedFilter] = useState<AppliedFilter>({
    keyword: '',
    size: 'ALL',
    priceRange: 'ALL',
  });

  const [items, setItems] = useState<CustomerCatalogItemView[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalInCategory, setTotalInCategory] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Đổi Loại → ô Size tự về "Tất cả size", về trang 1 và danh sách cập nhật ngay không chờ bấm Tìm kiếm
  useEffect(() => {
    setSizeInput('ALL');
    setKeywordError(null);
    setPage(1);
    setAppliedFilter((prev) => ({
      ...prev,
      size: 'ALL',
    }));
  }, [categoryMenu]);

  const fetchCatalog = useCallback(
    async (
      menuKey: CustomerCatalogMenuKey,
      targetPage: number,
      filter: AppliedFilter,
    ) => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getCustomerCatalog({
          categoryMenu: menuKey,
          keyword: filter.keyword,
          size: filter.size,
          priceRange: filter.priceRange,
          page: targetPage,
        });
        setItems(res.items);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalItems(res.total);
        setTotalInCategory(res.totalInCategory);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void fetchCatalog(categoryMenu, page, appliedFilter);
  }, [fetchCatalog, categoryMenu, page, appliedFilter]);

  const handleSearch = () => {
    if (keywordInput.length > MAX_SEARCH_KEYWORD_LENGTH) {
      setKeywordError(MESSAGES.customerPortal.keywordMaxError);
      return;
    }
    setKeywordError(null);
    setPage(1);
    setAppliedFilter({
      keyword: keywordInput,
      size: sizeInput,
      priceRange: priceRangeInput,
    });
  };

  const handleCategoryChange = (nextCategory: CustomerCatalogMenuKey) => {
    setSizeInput('ALL');
    setPage(1);
    setAppliedFilter((prev) => ({ ...prev, size: 'ALL' }));
    if (nextCategory === 'ALL') {
      setSearchParams({});
    } else {
      setSearchParams({ category: nextCategory });
    }
  };

  const handleKeywordChange = (value: string) => {
    setKeywordInput(value);
    setKeywordError(
      value.length > MAX_SEARCH_KEYWORD_LENGTH
        ? MESSAGES.customerPortal.keywordMaxError
        : null,
    );
    if (value === '' && appliedFilter.keyword !== '') {
      setPage(1);
      setAppliedFilter((prev) => ({ ...prev, keyword: '' }));
    }
  };

  const hasActiveFilters =
    categoryMenu !== 'ALL' ||
    keywordInput.trim() !== '' ||
    appliedFilter.keyword !== '' ||
    sizeInput !== 'ALL' ||
    priceRangeInput !== 'ALL';

  const handleClearFilters = () => {
    setKeywordInput('');
    setKeywordError(null);
    setSizeInput('ALL');
    setPriceRangeInput('ALL');
    setPage(1);
    setAppliedFilter({
      keyword: '',
      size: 'ALL',
      priceRange: 'ALL',
    });
    if (categoryMenu !== 'ALL') {
      setSearchParams({});
    }
  };

  const categoryTitleName =
    categoryMenu === 'ALL'
      ? MESSAGES.costumes.allCategories
      : categoryMenu === 'ALL_CLOTHING'
        ? MESSAGES.customerPortal.allClothingLabel
        : COSTUME_CATEGORY_LABELS[categoryMenu];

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

  // Bảng Size hiển thị tương ứng theo Loại đang chọn (chỉ hiện đúng nhóm size hợp lệ)
  const sizeOptions = useMemo(() => {
    const allowedList =
      categoryMenu === 'ALL'
        ? ALL_FILTER_SIZES
        : categoryMenu === 'ACCESSORY'
          ? ACCESSORY_SIZES
          : CLOTHING_SIZES;
    return [
      { value: 'ALL', label: MESSAGES.costumes.allSizes },
      ...allowedList.map((s) => ({ value: s, label: s })),
    ];
  }, [categoryMenu]);

  const gridColumns = screens.xl ? 5 : screens.lg ? 4 : screens.sm ? 2 : 1;

  const emptyMessage =
    totalInCategory === 0
      ? MESSAGES.customerPortal.emptyCatalog
      : MESSAGES.customerPortal.emptySearchResult;

  return (
    <Flex vertical gap={token.padding}>
      <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
        {MESSAGES.customerPortal.catalogTitlePrefix} {categoryTitleName}
      </Typography.Title>

      {/* Thanh tìm kiếm & bộ lọc theo AC 4.1.3 */}
      <Card styles={{ body: { padding: token.padding } }}>
        <Flex wrap gap={token.paddingSM} align="flex-start">
          <SearchInput
            value={keywordInput}
            onChange={handleKeywordChange}
            onSearch={handleSearch}
            placeholder={MESSAGES.layout.customer.searchPlaceholder}
            error={keywordError}
            style={{ flex: '1 1 260px', maxWidth: 420 }}
          />

          <Select<CustomerCatalogMenuKey>
            value={categoryMenu === 'ALL_CLOTHING' ? 'ALL' : categoryMenu}
            options={categoryOptions}
            onChange={(val) => handleCategoryChange(val)}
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
            style={{ width: 155 }}
          />

          <Select
            value={priceRangeInput}
            options={CUSTOMER_PRICE_RANGE_OPTIONS}
            onChange={(val) => {
              setPriceRangeInput(val);
              setPage(1);
              setAppliedFilter((prev) => ({ ...prev, priceRange: val }));
            }}
            style={{ width: 215 }}
          />

          <Button type="primary" onClick={handleSearch}>
            {MESSAGES.common.search}
          </Button>

          {hasActiveFilters && (
            <Button type="default" onClick={handleClearFilters}>
              {MESSAGES.costumes.clearFilters}
            </Button>
          )}
        </Flex>
      </Card>

      {loadError ? (
        <LoadErrorState
          message={loadError}
          onRetry={() => void fetchCatalog(categoryMenu, page, appliedFilter)}
        />
      ) : loading ? (
        <Flex align="center" justify="center" style={{ minHeight: 240 }}>
          <Spin size="large" />
        </Flex>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState message={emptyMessage} />
        </Card>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))`,
              gap: token.padding,
            }}
          >
            {items.map((item) => {
              // Wireframe 4.1.1 mục 7.5: Mẫu Hết và phụ kiện size "Free"/"Freesize" không hiện dòng "Size còn"
              const firstSizeLower = item.availableSizesSorted[0]?.toLowerCase() ?? '';
              const showSizes =
                item.stockStatus === 'AVAILABLE' &&
                !(
                  item.isAccessory &&
                  item.availableSizesSorted.length === 1 &&
                  (firstSizeLower === 'free' || firstSizeLower === 'freesize')
                );

              return (
                <CostumeCard
                  key={item.id}
                  item={{
                    id: item.id,
                    code: item.code,
                    name: item.name,
                    imageUrl: item.images[0]?.url,
                    pricePerDay: item.pricePerDay,
                    stockStatus: item.stockStatus,
                    availableSizes: showSizes ? item.availableSizesSorted : undefined,
                  }}
                  onClick={() => navigate(`/costumes/${item.id}`)}
                />
              );
            })}
          </div>

          {/* AC 4.1.1 AC9.2: Ẩn phân trang khi chỉ có một trang */}
          {totalPages > 1 && (
            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          )}
        </>
      )}
    </Flex>
  );
}
