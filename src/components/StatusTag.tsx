import { Tag, theme } from 'antd';
import { MESSAGES } from '@/constants/messages';
import { ORDER_STATUS_MAP } from '@/constants/orderStatus';
import type { StaffStatus } from '@/types/auth';
import type { OrderStatus } from '@/types/common';

interface OrderStatusTagProps {
  variant?: 'order';
  status: OrderStatus;
}

interface StaffStatusTagProps {
  variant: 'staff';
  status: StaffStatus;
}

export type StatusTagProps = OrderStatusTagProps | StaffStatusTagProps;

export function StatusTag(props: StatusTagProps) {
  const { token } = theme.useToken();

  if (props.variant === 'staff') {
    const isActive = props.status === 'ACTIVE';
    return (
      <Tag
        style={{
          backgroundColor: isActive ? token.colorSuccess : token.colorError,
          color: token.colorWhite,
          border: 'none',
          fontWeight: 500,
          marginInlineEnd: 0,
        }}
      >
        {MESSAGES.staffStatus[props.status]}
      </Tag>
    );
  }

  const config = ORDER_STATUS_MAP[props.status];
  return (
    <Tag
      style={{
        backgroundColor: config.backgroundColor,
        color: config.textColor,
        border: 'none',
        fontWeight: 500,
        marginInlineEnd: 0,
      }}
    >
      {config.label}
    </Tag>
  );
}
