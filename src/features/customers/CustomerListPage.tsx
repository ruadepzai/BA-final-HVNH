import {
  Breadcrumb,
  Button,
  Card,
  Flex,
  Space,
  Switch,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable, SearchInput } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  CUSTOMER_ADMIN_PAGE_SIZE,
  searchCustomersForStaff,
  type StaffCustomerView,
} from '@/services/customerAdminService';
import { ServiceError } from '@/services/delay';
import type { CustomerType } from '@/types/customer';
import { MAX_SEARCH_KEYWORD_LENGTH } from '@/utils/validation';

const ENABLE_DEMO_CONTROLS = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

/**
 * 1.1.6 (SCR-1.1.6-01) – Màn hình Tìm kiếm & Danh sách Hồ sơ khách hàng (nội bộ):
 * - Mọi nhân viên có VIEW_CUSTOMERS đều xem được (ở mức xem).
 * - Chỉ tìm theo Số điện thoại hoặc Mã khách (không tìm theo Họ tên – AC-1.1.6-03.6).
 * - Phân trang 10 dòng/trang; rỗng hiển thị "Không tìm thấy hồ sơ khách phù hợp."
 * - Bấm dòng mở Chi tiết hồ sơ khách (/admin/customers/:id).
 */
export default function CustomerListPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { staffUser, refreshStaffSession } = useAuth();

  const [keywordInput, setKeywordInput] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<StaffCustomerView[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [simulateError, setSimulateError] = useState(false);

  const fetchCustomers = useCallback(
    async (targetPage: number, kw: string, forceError: boolean) => {
      if (!staffUser) return;
      setLoading(true);
      setLoadError(null);
      try {
        const res = await searchCustomersForStaff(
          staffUser.id,
          {
            keyword: kw,
            page: targetPage,
            pageSize: CUSTOMER_ADMIN_PAGE_SIZE,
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
    void fetchCustomers(page, appliedKeyword, simulateError);
  }, [fetchCustomers, page, appliedKeyword, simulateError]);

  const handleSearch = () => {
    if (keywordInput.length > MAX_SEARCH_KEYWORD_LENGTH) {
      setKeywordError(MESSAGES.customersAdmin.keywordMaxError);
      return;
    }
    setKeywordError(null);
    setPage(1);
    setAppliedKeyword(keywordInput);
  };

  const columns: ColumnsType<StaffCustomerView> = [
    {
      title: MESSAGES.customerAccount.customerCodeLabel,
      dataIndex: 'customerCode',
      key: 'customerCode',
      width: 120,
      render: (code: string) => <Typography.Text strong>{code}</Typography.Text>,
    },
    {
      title: MESSAGES.customerAccount.fullNameLabel,
      dataIndex: 'fullName',
      key: 'fullName',
      render: (name: string) => <Typography.Text>{name}</Typography.Text>,
    },
    {
      title: MESSAGES.customerAccount.phoneLabel,
      dataIndex: 'phone',
      key: 'phone',
      width: 140,
    },
    {
      title: MESSAGES.customersAdmin.customerTypeLabel,
      dataIndex: 'customerType',
      key: 'customerType',
      width: 130,
      render: (t: CustomerType) => (
        <Tag style={{ marginInlineEnd: 0 }}>
          {MESSAGES.customersAdmin.customerTypeLabels[t]}
        </Tag>
      ),
    },
    {
      title: MESSAGES.customersAdmin.accountStatusLabel,
      dataIndex: 'hasLoginAccount',
      key: 'hasLoginAccount',
      width: 130,
      render: (hasAccount: boolean) => (
        <Tag
          style={{
            marginInlineEnd: 0,
            backgroundColor: hasAccount
              ? token.colorSuccess
              : token.colorBgContainerDisabled,
            color: hasAccount ? token.colorBgContainer : token.colorTextSecondary,
            border: 'none',
            fontWeight: 600,
          }}
        >
          {hasAccount
            ? MESSAGES.customersAdmin.accountHasLogin
            : MESSAGES.customersAdmin.accountNoLogin}
        </Tag>
      ),
    },
  ];

  return (
    <Flex vertical gap={token.padding}>
      <Breadcrumb
        items={[
          { title: MESSAGES.customersAdmin.breadcrumbRoot },
          { title: MESSAGES.customersAdmin.listTitle },
        ]}
      />

      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <div>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.customersAdmin.listTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            Tra cứu hồ sơ khách hàng theo số điện thoại hoặc mã khách. Bấm một dòng để xem chi tiết.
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
        <Flex wrap gap={token.paddingSM} align="flex-start">
          <div style={{ flex: '1 1 280px', maxWidth: 420 }}>
            <SearchInput
              value={keywordInput}
              onChange={(val) => {
                setKeywordInput(val);
                setKeywordError(
                  val.length > MAX_SEARCH_KEYWORD_LENGTH
                    ? MESSAGES.customersAdmin.keywordMaxError
                    : null,
                );
                if (val === '' && appliedKeyword !== '') {
                  setPage(1);
                  setAppliedKeyword('');
                }
              }}
              onSearch={handleSearch}
              placeholder={MESSAGES.customersAdmin.searchPlaceholder}
              error={keywordError}
            />
          </div>

          <Button type="primary" onClick={handleSearch}>
            {MESSAGES.common.search}
          </Button>
        </Flex>
      </Card>

      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<StaffCustomerView>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          loadError={loadError}
          onRetry={() => {
            setSimulateError(false);
            void fetchCustomers(page, appliedKeyword, false);
          }}
          emptyMessage={MESSAGES.customersAdmin.emptyMessage}
          onRow={(record) => ({
            onClick: () => navigate(`/admin/customers/${record.id}`),
            style: { cursor: 'pointer' },
          })}
          page={totalPages > 1 ? page : undefined}
          totalPages={totalPages > 1 ? totalPages : undefined}
          totalItems={totalItems}
          onPageChange={totalPages > 1 ? setPage : undefined}
        />
      </Card>
    </Flex>
  );
}
