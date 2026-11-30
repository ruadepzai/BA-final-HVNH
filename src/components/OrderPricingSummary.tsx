import { Card, Divider, Flex, Typography, theme } from 'antd';
import { MESSAGES } from '@/constants/messages';
import type { OrderType } from '@/types/handover';
import type { OrderPricingBreakdown } from '@/utils/pricing';
import { formatVndNumber } from '@/utils/string';

export interface OrderPricingSummaryProps {
  title?: string;
  pricing: OrderPricingBreakdown;
  orderType: OrderType;
  showPaymentProgress?: boolean;
}

/**
 * Khối "Tóm tắt tiền tự tính" / "Thanh toán" dùng chung cho 4.1.5, 4.1.7, 4.3.1, 4.3.2, 4.3.5 (AC 4.3.3).
 */
export function OrderPricingSummary({
  title = MESSAGES.orders.pricing.titleSummary,
  pricing,
  orderType,
  showPaymentProgress = false,
}: OrderPricingSummaryProps) {
  const { token } = theme.useToken();
  const isDirect = orderType === 'COUNTER_DIRECT';

  const row = (label: string, value: string, highlight?: 'primary' | 'danger' | 'success' | 'bold') => {
    const color =
      highlight === 'primary'
        ? token.colorPrimary
        : highlight === 'danger'
          ? token.colorError
          : highlight === 'success'
            ? token.colorSuccess
            : token.colorText;

    return (
      <Flex align="center" justify="space-between" gap={token.paddingSM}>
        <Typography.Text type={highlight ? undefined : 'secondary'} strong={Boolean(highlight)}>
          {label}
        </Typography.Text>
        <Typography.Text strong={Boolean(highlight)} style={{ color }}>
          {value}
        </Typography.Text>
      </Flex>
    );
  };

  return (
    <Card size="small" title={title}>
      <Flex vertical gap={token.paddingSM}>
        {row(MESSAGES.orders.pricing.rentalDays, `${pricing.rentalDays} ngày`)}
        {row(
          MESSAGES.orders.pricing.rentalSubtotal,
          `${formatVndNumber(pricing.rentalSubtotal)} đ`,
        )}
        {row(
          MESSAGES.orders.pricing.discount,
          pricing.discount > 0 ? `− ${formatVndNumber(pricing.discount)} đ` : '0 đ',
        )}
        {!isDirect &&
          row(
            MESSAGES.orders.pricing.scheduleDeposit,
            `${formatVndNumber(pricing.scheduleDeposit)} đ`,
            'primary',
          )}
        {row(
          MESSAGES.orders.pricing.securityDeposit,
          `${formatVndNumber(pricing.securityDeposit)} đ`,
        )}

        <Divider style={{ margin: '4px 0' }} />

        {row(
          MESSAGES.orders.pricing.totalAmount,
          `${formatVndNumber(pricing.totalAmount)} đ`,
          'bold',
        )}

        {showPaymentProgress && (
          <>
            {row(
              MESSAGES.orders.pricing.paidAmount,
              `${formatVndNumber(pricing.paidAmount)} đ`,
            )}
            {row(
              MESSAGES.orders.pricing.remainingAmount,
              `${formatVndNumber(pricing.remainingAmount)} đ`,
              pricing.remainingAmount > 0 ? 'danger' : 'success',
            )}
          </>
        )}
      </Flex>
    </Card>
  );
}
