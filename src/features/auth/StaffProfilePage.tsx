import { Button, Card, Descriptions, Flex, Typography, theme } from 'antd';
import { KeyOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { StatusTag } from '@/components';
import {
  DEPARTMENT_LABELS,
  ROLE_LABELS,
  getRoleDisplayLabel,
} from '@/constants/departments';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';

export default function StaffProfilePage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { staffUser } = useAuth();

  if (!staffUser) return null;

  return (
    <Flex vertical gap={token.padding}>
      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <div>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.staffProfile.pageTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            {MESSAGES.staffProfile.pageSubtitle}
          </Typography.Text>
        </div>

        <Button
          type="primary"
          icon={<KeyOutlined />}
          onClick={() => navigate('/admin/change-password')}
        >
          {MESSAGES.staffProfile.changePasswordAction}
        </Button>
      </Flex>

      <Card style={{ maxWidth: 680 }}>
        <Descriptions column={1} bordered size="middle">
          <Descriptions.Item label={MESSAGES.staff.columns.employeeCode}>
            {staffUser.employeeCode}
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.staff.columns.fullName}>
            {staffUser.fullName}
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.staff.columns.phone}>
            {staffUser.phone}
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.staff.columns.department}>
            {DEPARTMENT_LABELS[staffUser.department]}
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.staff.columns.role}>
            {ROLE_LABELS[staffUser.role]} ({getRoleDisplayLabel(staffUser.department, staffUser.role)})
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.staff.columns.status}>
            <StatusTag variant="staff" status={staffUser.status} />
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </Flex>
  );
}
