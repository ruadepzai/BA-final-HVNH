import { Button, Flex, Space, Switch, Tabs, Typography, theme } from 'antd';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { CostumeInventoryTab } from './CostumeInventoryTab';
import { CostumeListTab } from './CostumeListTab';

const ENABLE_DEMO_CONTROLS = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

/**
 * Trang quản lý Mẫu trang phục (/admin/costumes) gồm 2 thẻ:
 * - Tab 1: Danh sách mẫu trang phục (3.1.8, lối vào 3.1.1, 3.1.2, 3.1.4)
 * - Tab 2: Số lượng trang phục theo 5 trạng thái (3.1.5)
 */
export default function CostumesPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { hasStaffPermission } = useAuth();
  const [simulateError, setSimulateError] = useState(false);

  const canManageCostumes = hasStaffPermission('MANAGE_COSTUMES');
  const activeTab = searchParams.get('tab') === 'inventory' ? 'inventory' : 'list';

  return (
    <Flex vertical gap={token.padding}>
      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <div>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.costumes.pageTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            {MESSAGES.costumes.pageSubtitle}
          </Typography.Text>
        </div>

        <Space>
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

          {canManageCostumes && (
            <Button type="primary" onClick={() => navigate('/admin/costumes/new')}>
              {MESSAGES.costumes.addButton}
            </Button>
          )}
        </Space>
      </Flex>

      <Tabs
        activeKey={activeTab}
        onChange={(key) => setSearchParams(key === 'inventory' ? { tab: 'inventory' } : {})}
        items={[
          {
            key: 'list',
            label: MESSAGES.costumes.tabList,
            children: (
              <CostumeListTab
                simulateError={simulateError}
                onResetSimulateError={() => setSimulateError(false)}
              />
            ),
          },
          {
            key: 'inventory',
            label: MESSAGES.costumes.tabInventory,
            children: (
              <CostumeInventoryTab
                simulateError={simulateError}
                onResetSimulateError={() => setSimulateError(false)}
              />
            ),
          },
        ]}
      />
    </Flex>
  );
}
