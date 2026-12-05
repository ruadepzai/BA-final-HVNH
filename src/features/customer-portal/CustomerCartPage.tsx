import { Button, Card, Flex, InputNumber, Space, Typography, theme } from 'antd';
import { CloseOutlined, PictureOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCostumeUnitLabel } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { getAvailableStockSync } from '@/services/customerCatalogService';
import { formatVndNumber } from '@/utils/string';

/**
 * 4.1.5 (L3-07a) – Màn hình Giỏ thuê:
 * - Sửa số lượng (validate 1..số còn), xóa dòng; giá thuê và mức cọc chỉ đọc.
 * - Giỏ rỗng hiện "Giỏ thuê đang trống." kèm nút Chính "Xem danh sách mẫu" và ẩn nút "Đặt đơn thuê".
 */
export default function CustomerCartPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { cartItems, updateCartItemQuantity, removeCartItem } = useAuth();
  const [lineErrors, setLineErrors] = useState<Record<string, string>>({});

  if (cartItems.length === 0) {
    return (
      <Flex vertical gap={token.padding}>
        <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
          {MESSAGES.customerPortal.cartTitle}
        </Typography.Title>
        <Card>
          <Flex
            vertical
            align="center"
            justify="center"
            gap={token.padding}
            style={{ padding: `${token.paddingLG * 1.5}px 0` }}
          >
            <Typography.Text type="secondary">
              {MESSAGES.customerPortal.cartEmptyText}
            </Typography.Text>
            <Button type="primary" onClick={() => navigate('/')}>
              {MESSAGES.customerPortal.viewCatalogButton}
            </Button>
          </Flex>
        </Card>
      </Flex>
    );
  }

  const handleQtyChange = (costumeId: string, size: string, nextVal: number | null) => {
    const lineKey = `${costumeId}__${size}`;
    const available = getAvailableStockSync(costumeId, size);
    const val = nextVal ?? 0;

    if (!Number.isInteger(val) || val < 1 || val > available) {
      setLineErrors((prev) => ({
        ...prev,
        [lineKey]: MESSAGES.customerPortal.outOfStockSizeError(available),
      }));
      return;
    }

    const res = updateCartItemQuantity(costumeId, size, val, available);
    if (!res.ok) {
      setLineErrors((prev) => ({
        ...prev,
        [lineKey]: res.error ?? MESSAGES.customerPortal.outOfStockSizeError(available),
      }));
      return;
    }

    setLineErrors((prev) => {
      const next = { ...prev };
      delete next[lineKey];
      return next;
    });
  };

  const handleProceedCheckout = () => {
    const nextErrors: Record<string, string> = {};
    for (const item of cartItems) {
      const available = getAvailableStockSync(item.costumeId, item.size);
      if (item.quantity < 1 || item.quantity > available) {
        nextErrors[`${item.costumeId}__${item.size}`] =
          MESSAGES.customerPortal.outOfStockSizeError(available);
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setLineErrors(nextErrors);
      return;
    }
    navigate('/checkout');
  };

  return (
    <Flex vertical gap={token.padding}>
      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
          {MESSAGES.customerPortal.cartTitle}
        </Typography.Title>
        <Link to="/" style={{ color: token.colorPrimary }}>
          {MESSAGES.customerPortal.continueShoppingLink}
        </Link>
      </Flex>

      <Card>
        <Flex vertical gap={token.padding}>
          {cartItems.map((item) => {
            const lineKey = `${item.costumeId}__${item.size}`;
            const available = getAvailableStockSync(item.costumeId, item.size);
            const unitLabel = getCostumeUnitLabel(
              item.isAccessory ? 'ACCESSORY' : 'AO_DAI',
              item.costumeName,
            );
            const error = lineErrors[lineKey];

            return (
              <Flex
                key={lineKey}
                wrap
                align="center"
                justify="space-between"
                gap={token.padding}
                style={{
                  padding: token.padding,
                  border: `1px solid ${error ? token.colorError : token.colorBorder}`,
                  borderRadius: token.borderRadius,
                }}
              >
                <Flex align="center" gap={token.padding} style={{ flex: '1 1 280px' }}>
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.costumeName}
                      style={{
                        width: 64,
                        height: 64,
                        objectFit: 'cover',
                        borderRadius: token.borderRadius,
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <Flex
                      align="center"
                      justify="center"
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: token.borderRadius,
                        backgroundColor: token.colorBgContainerDisabled,
                        color: token.colorTextSecondary,
                        flexShrink: 0,
                      }}
                    >
                      <PictureOutlined />
                    </Flex>
                  )}

                  <Flex vertical gap={2}>
                    <Typography.Text strong>{item.costumeName}</Typography.Text>
                    <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                      {item.costumeCode} – Size {item.size} (Còn {available} {unitLabel})
                    </Typography.Text>
                    <Space wrap size={token.paddingSM}>
                      <Typography.Text style={{ fontSize: token.fontSizeSM }}>
                        Giá thuê:{' '}
                        <strong>
                          {formatVndNumber(item.unitPricePerDay)} đ/{unitLabel}/ngày
                        </strong>
                      </Typography.Text>
                      <Typography.Text style={{ fontSize: token.fontSizeSM }}>
                        Mức cọc:{' '}
                        <strong>
                          {formatVndNumber(item.unitDeposit)} đ/{unitLabel}
                        </strong>
                      </Typography.Text>
                    </Space>
                  </Flex>
                </Flex>

                <Flex align="center" gap={token.padding}>
                  <div>
                    <InputNumber<number>
                      min={1}
                      precision={0}
                      value={item.quantity}
                      status={error ? 'error' : undefined}
                      onChange={(val) => handleQtyChange(item.costumeId, item.size, val)}
                      style={{ width: 92 }}
                    />
                    {error && (
                      <Typography.Text
                        type="danger"
                        style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                      >
                        {error}
                      </Typography.Text>
                    )}
                  </div>

                  <Button
                    type="text"
                    danger
                    icon={<CloseOutlined />}
                    aria-label={`Xóa ${item.costumeName}`}
                    onClick={() => removeCartItem(item.costumeId, item.size)}
                  />
                </Flex>
              </Flex>
            );
          })}

          <Flex justify="end">
            <Button type="primary" size="large" onClick={handleProceedCheckout}>
              {MESSAGES.customerPortal.proceedCheckoutButton}
            </Button>
          </Flex>
        </Flex>
      </Card>
    </Flex>
  );
}
