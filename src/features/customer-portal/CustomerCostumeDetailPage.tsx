import {
  Button,
  Card,
  Col,
  Divider,
  Flex,
  InputNumber,
  Row,
  Space,
  Spin,
  Tag,
  Typography,
  message,
  theme,
} from 'antd';
import { PictureOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ErrorBanner } from '@/components';
import { COSTUME_CATEGORY_LABELS } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  getCustomerCostumeDetail,
  type CustomerCatalogItemView,
} from '@/services/customerCatalogService';
import { formatVndNumber } from '@/utils/string';

/**
 * 4.1.2, 4.1.4 & 4.1.9 – Chi tiết mẫu trang phục phía Khách:
 * - Xem tự do không cần đăng nhập; bấm "Thêm vào giỏ thuê" hoặc "Thuê ngay" khi chưa đăng nhập
 *   sẽ chuyển sang /login?redirect=/costumes/:id rồi quay lại đúng mẫu.
 * - Chip size Còn chọn được; size Hết mờ, gạch ngang chữ và không chọn được; phụ kiện "Free" tự chọn ngầm.
 */
export default function CustomerCostumeDetailPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { customerUser, addToCart } = useAuth();

  const [item, setItem] = useState<CustomerCatalogItemView | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number | null>(1);
  const [qtyError, setQtyError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    setActiveImageIdx(0);
    setSelectedSize(null);
    setQuantity(1);
    setQtyError(null);

    void getCustomerCostumeDetail(id)
      .then((detail) => {
        setItem(detail);
        // Nếu là phụ kiện chỉ có duy nhất size "Free" đang còn -> tự chọn ngầm (Wireframe 4.1.2 mục 3.1)
        if (
          detail.isAccessory &&
          detail.sizes.length === 1 &&
          detail.sizes[0].size.toLowerCase() === 'free' &&
          detail.sizes[0].available > 0
        ) {
          setSelectedSize(detail.sizes[0].size);
        }
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: 260 }}>
        <Spin size="large" />
      </Flex>
    );
  }

  if (loadError || !item) {
    return (
      <Flex vertical gap={token.padding}>
        <ErrorBanner message={loadError ?? MESSAGES.common.loadError} />
        <div>
          <Button type="default" onClick={() => navigate('/')}>
            {MESSAGES.customerPortal.viewCatalogButton}
          </Button>
        </div>
      </Flex>
    );
  }

  const isFreeOnlyAccessory =
    item.isAccessory &&
    item.sizes.length === 1 &&
    item.sizes[0].size.toLowerCase() === 'free';

  const selectedSizeRow = item.sizes.find((s) => s.size === selectedSize) ?? null;
  const availableForSelected = selectedSizeRow?.available ?? 0;
  const canOrder = Boolean(selectedSizeRow && selectedSizeRow.available > 0);
  const activeImage = item.images[activeImageIdx] ?? item.images[0];

  const handleAction = (mode: 'ADD_TO_CART' | 'RENT_NOW') => {
    setQtyError(null);

    // AC 4.1.2 AC4.1 & AC 4.1.9 AC1: Chưa đăng nhập -> chuyển đăng nhập rồi quay lại đúng mẫu
    if (!customerUser) {
      navigate(`/login?redirect=${encodeURIComponent(`/costumes/${item.id}`)}`);
      return;
    }

    if (!selectedSizeRow || selectedSizeRow.available <= 0) {
      return;
    }

    const qty = quantity ?? 0;
    if (!Number.isInteger(qty) || qty < 1 || qty > selectedSizeRow.available) {
      setQtyError(MESSAGES.customerPortal.outOfStockSizeError(selectedSizeRow.available));
      return;
    }

    const res = addToCart(
      {
        costumeId: item.id,
        costumeCode: item.code,
        costumeName: item.name,
        size: selectedSizeRow.size,
        quantity: qty,
        unitPricePerDay: item.pricePerDay,
        unitDeposit: item.depositAmount,
        isAccessory: item.isAccessory,
        thumbnailUrl: item.images[0]?.url,
      },
      selectedSizeRow.available,
    );

    if (!res.ok) {
      setQtyError(res.error ?? MESSAGES.customerPortal.outOfStockSizeError(selectedSizeRow.available));
      return;
    }

    message.success({ content: MESSAGES.customerPortal.addedToCartToast, duration: 3 });

    if (mode === 'RENT_NOW') {
      navigate('/cart');
    }
  };

  return (
    <Card>
      <Row gutter={[token.paddingLG, token.paddingLG]}>
        {/* Cột ảnh: Ảnh lớn + các ảnh nhỏ bên dưới (không mũi tên chuyển ảnh theo Wireframe 4.1.2 mục 2.1) */}
        <Col xs={24} md={11}>
          <Flex vertical gap={token.paddingSM}>
            {activeImage ? (
              <img
                src={activeImage.url}
                alt={item.name}
                style={{
                  width: '100%',
                  maxHeight: 440,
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
                  width: '100%',
                  height: 360,
                  borderRadius: token.borderRadius,
                  backgroundColor: token.colorBgContainerDisabled,
                  color: token.colorTextSecondary,
                }}
              >
                <PictureOutlined style={{ fontSize: 40 }} />
              </Flex>
            )}

            {item.images.length > 1 && (
              <Flex wrap gap={token.paddingSM}>
                {item.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    style={{
                      padding: 0,
                      width: 72,
                      height: 72,
                      borderRadius: token.borderRadius,
                      border:
                        idx === activeImageIdx
                          ? `2px solid ${token.colorPrimary}`
                          : `1px solid ${token.colorBorder}`,
                      overflow: 'hidden',
                      cursor: 'pointer',
                      background: 'transparent',
                    }}
                  >
                    <img
                      src={img.url}
                      alt={img.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </button>
                ))}
              </Flex>
            )}
          </Flex>
        </Col>

        {/* Cột thông tin & chọn size/số lượng */}
        <Col xs={24} md={13}>
          <Flex vertical gap={token.padding}>
            <div>
              <Tag style={{ marginBottom: token.paddingSM }}>
                {COSTUME_CATEGORY_LABELS[item.category]}
              </Tag>
              <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
                {item.name}
              </Typography.Title>
            </div>

            <Flex
              vertical
              gap={4}
              style={{
                padding: token.padding,
                borderRadius: token.borderRadius,
                backgroundColor: token.colorPrimaryBg,
              }}
            >
              <Typography.Text
                strong
                style={{ fontSize: token.fontSizeHeading2, color: token.colorPrimary }}
              >
                {formatVndNumber(item.pricePerDay)}{' '}
                {item.isAccessory
                  ? MESSAGES.customerPortal.pricePerItemUnit
                  : MESSAGES.customerPortal.pricePerSetUnit}
              </Typography.Text>
              <Typography.Text type="secondary">
                {item.isAccessory
                  ? MESSAGES.customerPortal.depositPerItemLabel
                  : MESSAGES.customerPortal.depositPerSetLabel}
                :{' '}
                <strong>{formatVndNumber(item.depositAmount)} đ</strong>
              </Typography.Text>
            </Flex>

            <div>
              <Typography.Text strong style={{ display: 'block', marginBottom: 4 }}>
                {MESSAGES.costumes.form.descriptionLabel}
              </Typography.Text>
              <Typography.Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                {item.description || MESSAGES.costumes.detail.noDescription}
              </Typography.Paragraph>
            </div>

            <Divider style={{ margin: 0 }} />

            {/* Chọn Size bằng Chip: size Hết mờ + gạch ngang chữ + không bấm được */}
            {!isFreeOnlyAccessory && (
              <div>
                <Typography.Text strong style={{ display: 'block', marginBottom: token.paddingSM }}>
                  {MESSAGES.customerPortal.sizeLabel}{' '}
                  <Typography.Text type="danger">*</Typography.Text>
                </Typography.Text>
                <Space wrap size={token.paddingSM}>
                  {item.sizes.map((sizeRow) => {
                    const isOut = sizeRow.available <= 0;
                    const isSelected = selectedSize === sizeRow.size;
                    return (
                      <Button
                        key={sizeRow.id}
                        type={isSelected ? 'primary' : 'default'}
                        disabled={isOut}
                        onClick={() => {
                          setSelectedSize(sizeRow.size);
                          setQtyError(null);
                          if ((quantity ?? 1) > sizeRow.available) {
                            setQuantity(sizeRow.available);
                          }
                        }}
                        style={{
                          minWidth: 52,
                          textDecoration: isOut ? 'line-through' : 'none',
                          opacity: isOut ? 0.55 : 1,
                        }}
                      >
                        {sizeRow.size}
                      </Button>
                    );
                  })}
                </Space>
              </div>
            )}

            {/* Chọn Số lượng & hiển thị số còn cho thuê */}
            <div>
              <Flex align="center" gap={token.padding} wrap>
                <div>
                  <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                    {MESSAGES.customerPortal.quantityLabel}{' '}
                    <Typography.Text type="danger">*</Typography.Text>
                  </Typography.Text>
                  <InputNumber<number>
                    min={1}
                    precision={0}
                    value={quantity}
                    disabled={!canOrder}
                    status={qtyError ? 'error' : undefined}
                    onChange={(val) => {
                      setQuantity(val);
                      if (
                        selectedSizeRow &&
                        val !== null &&
                        val > selectedSizeRow.available
                      ) {
                        setQtyError(
                          MESSAGES.customerPortal.outOfStockSizeError(
                            selectedSizeRow.available,
                          ),
                        );
                      } else {
                        setQtyError(null);
                      }
                    }}
                    style={{ width: 120 }}
                  />
                </div>

                {selectedSizeRow && (
                  <Typography.Text
                    type="secondary"
                    style={{ paddingTop: 22 }}
                  >
                    {item.isAccessory
                      ? MESSAGES.customerPortal.stockItemCountLabel(availableForSelected)
                      : MESSAGES.customerPortal.stockCountLabel(availableForSelected)}
                  </Typography.Text>
                )}
              </Flex>

              {qtyError && (
                <Typography.Text
                  type="danger"
                  style={{ display: 'block', marginTop: 6, fontSize: token.fontSizeSM }}
                >
                  {qtyError}
                </Typography.Text>
              )}
            </div>

            {/* Nút Thêm vào giỏ thuê & Thuê ngay (vô hiệu cho đến khi chọn size Còn) */}
            <Flex wrap gap={token.paddingSM} style={{ marginTop: token.paddingSM }}>
              <Button
                type="default"
                size="large"
                disabled={!canOrder}
                onClick={() => handleAction('ADD_TO_CART')}
              >
                {MESSAGES.customerPortal.addToCartButton}
              </Button>
              <Button
                type="primary"
                size="large"
                disabled={!canOrder}
                onClick={() => handleAction('RENT_NOW')}
              >
                {MESSAGES.customerPortal.rentNowButton}
              </Button>
            </Flex>
          </Flex>
        </Col>
      </Row>
    </Card>
  );
}
