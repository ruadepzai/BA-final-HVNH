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
  /** Khi khoảng ngày nhận/trả chưa đủ hoặc đang sai lỗi → hiển thị "—" thay vì tính trên ngày sai */
  invalidTimeRange?: boolean;
}

/**
 * Khối "Tóm tắt tiền tự tính" / "Thanh toán" dùng chung cho 4.1.5, 4.1.7, 4.3.1, 4.3.2, 4.3.5 (AC 4.3.3).
 */
export function OrderPricingSummary({
  title = MESSAGES.orders.pricing.titleSummary,
  pricing,
  orderType,
  showPaymentProgress = false,
  invalidTimeRange = false,
}: OrderPricingSummaryProps) {
  const { token } = theme.useToken();
  const isDirect = orderType === 'COUNTER_DIRECT';
  const placeholder = '—';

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
        {row(
          MESSAGES.orders.pricing.rentalDays,
          invalidTimeRange ? placeholder : `${pricing.rentalDays} ngày`,
        )}
        {row(
          MESSAGES.orders.pricing.rentalSubtotal,
          invalidTimeRange ? placeholder : `${formatVndNumber(pricing.rentalSubtotal)} đ`,
        )}
        {row(
          MESSAGES.orders.pricing.discount,
          invalidTimeRange
            ? placeholder
            : pricing.discount > 0
              ? `− ${formatVndNumber(pricing.discount)} đ`
              : '0 đ',
        )}
        {!isDirect &&
          row(
            MESSAGES.orders.pricing.scheduleDeposit,
            invalidTimeRange ? placeholder : `${formatVndNumber(pricing.scheduleDeposit)} đ`,
            invalidTimeRange ? undefined : 'primary',
          )}
        {row(
          MESSAGES.orders.pricing.securityDeposit,
          invalidTimeRange ? placeholder : `${formatVndNumber(pricing.securityDeposit)} đ`,
        )}

        <Divider style={{ margin: '4px 0' }} />

        {row(
          MESSAGES.orders.pricing.totalAmount,
          invalidTimeRange ? placeholder : `${formatVndNumber(pricing.totalAmount)} đ`,
          invalidTimeRange ? undefined : 'bold',
        )}

        {showPaymentProgress && (
          <>
            {row(
              MESSAGES.orders.pricing.paidAmount,
              invalidTimeRange ? placeholder : `${formatVndNumber(pricing.paidAmount)} đ`,
            )}
            {row(
              MESSAGES.orders.pricing.remainingAmount,
              invalidTimeRange ? placeholder : `${formatVndNumber(pricing.remainingAmount)} đ`,
              invalidTimeRange
                ? undefined
                : pricing.remainingAmount > 0
                  ? 'danger'
                  : 'success',
            )}
          </>
        )}
      </Flex>
    </Card>
  );
}
