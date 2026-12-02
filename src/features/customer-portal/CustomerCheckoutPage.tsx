import {
  Button,
  Card,
  Checkbox,
  Col,
  Flex,
  Input,
  Row,
  Select,
  Typography,
  theme,
} from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CostumeLineItem,
  ErrorBanner,
  OrderPricingSummary,
  RentalDateTimePicker,
} from '@/components';
import { RENTAL_POLICY_SECTIONS } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  createOnlineOrder,
  getCustomerProfileByIdSync,
  getPendingDepositOrderForCustomerSync,
} from '@/services/customerOrderService';
import { ServiceError } from '@/services/delay';
import type { PickupMethod } from '@/types/handover';
import {
  MAX_ADVANCE_BOOKING_DAYS,
  MAX_RENTAL_DAYS,
  calculateOrderPricing,
  calculateRentalDays,
  validateRentalDateTimeRange,
} from '@/utils/pricing';
import { validateStaffFullName, validateVietnamesePhone } from '@/utils/validation';
import { RentalPolicyModal } from './RentalPolicyModal';

/**
 * 4.1.5 (L3-07) – Màn hình Đặt đơn thuê trực tuyến:
 * - Các dòng đơn chỉ đọc kèm link "Sửa giỏ thuê".
 * - Chọn thời điểm nhận/trả (bộ chọn lịch + giờ 30 phút 08:30–20:30), phương thức nhận, người nhận.
 * - Tóm tắt tiền tự tính theo 4.3.3.
 * - Khối Chính sách thuê + Popup L3-14 đồng bộ checkbox bắt buộc đồng ý.
 */
export default function CustomerCheckoutPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { customerUser, cartItems, clearCart } = useAuth();

  const [expectedPickupAt, setExpectedPickupAt] = useState<string | null>(null);
  const [expectedReturnAt, setExpectedReturnAt] = useState<string | null>(null);
  const [pickupManualError, setPickupManualError] = useState<string | null>(null);
  const [returnManualError, setReturnManualError] = useState<string | null>(null);
  const [pickupMethod, setPickupMethod] = useState<PickupMethod>('AT_STORE');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [agreedPolicy, setAgreedPolicy] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [blockedPendingOrderId, setBlockedPendingOrderId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!customerUser) return;
    const profile = getCustomerProfileByIdSync(customerUser.id);
    setReceiverName(profile?.fullName ?? customerUser.fullName);
    setReceiverPhone(profile?.phone ?? customerUser.phone);
    setDeliveryAddress(profile?.address ?? '');
  }, [customerUser]);

  // Kiểm tra thời điểm nhận/trả ngay lập tức khi khách gõ tay hoặc đổi ô nhận làm ô trả sai (không tự xóa ô trả)
  const liveTimeErrors = useMemo(() => {
    const raw = validateRentalDateTimeRange(expectedPickupAt, expectedReturnAt);
    return {
      expectedPickupAt: expectedPickupAt ? raw.expectedPickupAt : undefined,
      expectedReturnAt: expectedReturnAt ? raw.expectedReturnAt : undefined,
    };
  }, [expectedPickupAt, expectedReturnAt]);

  const displayedPickupError =
    pickupManualError ?? liveTimeErrors.expectedPickupAt ?? fieldErrors.expectedPickupAt;
  const displayedReturnError =
    returnManualError ?? liveTimeErrors.expectedReturnAt ?? fieldErrors.expectedReturnAt;

  const isTimeRangeValid = Boolean(
    expectedPickupAt &&
      expectedReturnAt &&
      !pickupManualError &&
      !returnManualError &&
      !liveTimeErrors.expectedPickupAt &&
      !liveTimeErrors.expectedReturnAt,
  );

  const rentalDays = useMemo(() => {
    if (!isTimeRangeValid || !expectedPickupAt || !expectedReturnAt) return 0;
    return calculateRentalDays(expectedPickupAt, expectedReturnAt);
  }, [isTimeRangeValid, expectedPickupAt, expectedReturnAt]);

  const pricing = useMemo(
    () =>
      calculateOrderPricing({
        items: cartItems,
        rentalDays: Math.max(1, rentalDays),
        orderType: 'ONLINE',
        paidAmount: 0,
        status: 'PENDING_DEPOSIT',
      }),
    [cartItems, rentalDays],
  );

  if (cartItems.length === 0) {
    return (
      <Card>
        <Flex vertical align="center" gap={token.padding} style={{ padding: token.paddingLG }}>
          <Typography.Text type="secondary">
            {MESSAGES.customerPortal.cartEmptyText}
          </Typography.Text>
          <Button type="primary" onClick={() => navigate('/')}>
            {MESSAGES.customerPortal.viewCatalogButton}
          </Button>
        </Flex>
      </Card>
    );
  }

  const handleSubmit = async () => {
    if (!customerUser || submitting) return;
    setBannerError(null);
    setBlockedPendingOrderId(null);

    const nextErrors: Record<string, string> = {};
    const timeErrs = validateRentalDateTimeRange(expectedPickupAt, expectedReturnAt);
    if (pickupManualError) {
      nextErrors.expectedPickupAt = pickupManualError;
    } else if (timeErrs.expectedPickupAt) {
      nextErrors.expectedPickupAt = timeErrs.expectedPickupAt;
    }
    if (returnManualError) {
      nextErrors.expectedReturnAt = returnManualError;
    } else if (timeErrs.expectedReturnAt) {
      nextErrors.expectedReturnAt = timeErrs.expectedReturnAt;
    }

    if (!pickupMethod) {
      nextErrors.pickupMethod = MESSAGES.orders.validation.pickupMethodRequired;
    }
    if (validateStaffFullName(receiverName)) {
      nextErrors.receiverName = MESSAGES.orders.validation.receiverNameInvalid;
    }
    if (validateVietnamesePhone(receiverPhone)) {
      nextErrors.receiverPhone = MESSAGES.orders.validation.receiverPhoneInvalid;
    }
    if (pickupMethod === 'DELIVERY') {
      const trimmedAddr = deliveryAddress.trim();
      if (!trimmedAddr) {
        nextErrors.deliveryAddress = MESSAGES.orders.validation.deliveryAddressRequired;
      } else if (trimmedAddr.length > 255) {
        nextErrors.deliveryAddress = MESSAGES.orders.validation.deliveryAddressMax;
      }
    }
    if (!agreedPolicy) {
      nextErrors.agreedPolicy = MESSAGES.customerPortal.policyRequiredError;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const created = await createOnlineOrder(customerUser.id, {
        items: cartItems,
        expectedPickupAt: expectedPickupAt as string,
        expectedReturnAt: expectedReturnAt as string,
        pickupMethod,
        receiverName,
        receiverPhone,
        deliveryAddress,
        agreedPolicy,
      });
      clearCart();
      navigate(`/my-orders/${created.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ServiceError) {
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
          setBannerError(err.message);
        } else {
          setBannerError(err.message);
          if (err.message === MESSAGES.customerPortal.pendingDepositLimitError) {
            const pending = getPendingDepositOrderForCustomerSync(customerUser.id);
            setBlockedPendingOrderId(pending?.id ?? null);
          }
        }
      } else {
        setBannerError(MESSAGES.common.loadError);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex vertical gap={token.padding}>
      <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
        {MESSAGES.customerPortal.checkoutTitle}
      </Typography.Title>

      {bannerError && (
        <ErrorBanner
          message={bannerError}
          action={
            blockedPendingOrderId ? (
              <Link
                to={`/my-orders/${blockedPendingOrderId}`}
                style={{
                  color: token.colorPrimary,
                  fontWeight: 600,
                  textDecoration: 'underline',
                  whiteSpace: 'nowrap',
                }}
              >
                {MESSAGES.customerPortal.viewPendingDepositOrderLink}
              </Link>
            ) : undefined
          }
        />
      )}

      <Row gutter={[token.paddingLG, token.paddingLG]}>
        {/* Cột trái: Các dòng đơn chỉ đọc + Thời gian và nhận hàng */}
        <Col xs={24} lg={15}>
          <Flex vertical gap={token.padding}>
            <Card
              size="small"
              title="Trang phục đã chọn"
              extra={
                <Link to="/cart" style={{ color: token.colorPrimary }}>
                  {MESSAGES.customerPortal.editCartLink}
                </Link>
              }
            >
              <Flex vertical gap={token.paddingSM}>
                {cartItems.map((item) => {
                  const key = `${item.costumeId}__${item.size}`;
                  const stockErr = fieldErrors[key];
                  return (
                    <div key={key}>
                      <CostumeLineItem
                        item={{
                          id: key,
                          code: item.costumeCode,
                          name: item.costumeName,
                          size: item.size,
                          quantity: item.quantity,
                          imageUrl: item.thumbnailUrl,
                        }}
                      />
                      {stockErr && (
                        <Typography.Text
                          type="danger"
                          style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                        >
                          {stockErr}
                        </Typography.Text>
                      )}
                    </div>
                  );
                })}
              </Flex>
            </Card>

            <Card size="small" title="Thời gian và nhận hàng">
              <Flex vertical gap={token.padding}>
                <Row gutter={[token.padding, token.padding]}>
                  <Col xs={24} sm={12}>
                    <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                      Thời điểm nhận <Typography.Text type="danger">*</Typography.Text>
                    </Typography.Text>
                    <RentalDateTimePicker
                      value={expectedPickupAt}
                      error={displayedPickupError}
                      onManualErrorChange={setPickupManualError}
                      onChange={(iso) => {
                        setExpectedPickupAt(iso);
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.expectedPickupAt;
                          return next;
                        });
                      }}
                    />
                  </Col>

                  <Col xs={24} sm={12}>
                    <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                      Thời điểm trả <Typography.Text type="danger">*</Typography.Text>
                    </Typography.Text>
                    <RentalDateTimePicker
                      value={expectedReturnAt}
                      minDateIso={expectedPickupAt}
                      maxAdvanceDays={MAX_ADVANCE_BOOKING_DAYS + MAX_RENTAL_DAYS}
                      error={displayedReturnError}
                      onManualErrorChange={setReturnManualError}
                      onChange={(iso) => {
                        setExpectedReturnAt(iso);
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.expectedReturnAt;
                          return next;
                        });
                      }}
                    />
                  </Col>
                </Row>

                <div>
                  <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                    Phương thức nhận <Typography.Text type="danger">*</Typography.Text>
                  </Typography.Text>
                  <Select<PickupMethod>
                    value={pickupMethod}
                    onChange={(val) => {
                      setPickupMethod(val);
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.pickupMethod;
                        delete next.deliveryAddress;
                        return next;
                      });
                    }}
                    options={[
                      { value: 'AT_STORE', label: MESSAGES.orders.pickupMethodLabels.AT_STORE },
                      { value: 'DELIVERY', label: MESSAGES.orders.pickupMethodLabels.DELIVERY },
                    ]}
                    style={{ width: '100%' }}
                  />
                </div>

                <Row gutter={[token.padding, token.padding]}>
                  <Col xs={24} sm={12}>
                    <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                      Tên người nhận <Typography.Text type="danger">*</Typography.Text>
                    </Typography.Text>
                    <Input
                      value={receiverName}
                      status={fieldErrors.receiverName ? 'error' : undefined}
                      onChange={(e) => {
                        setReceiverName(e.target.value);
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.receiverName;
                          return next;
                        });
                      }}
                    />
                    {fieldErrors.receiverName && (
                      <Typography.Text
                        type="danger"
                        style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                      >
                        {fieldErrors.receiverName}
                      </Typography.Text>
                    )}
                  </Col>

                  <Col xs={24} sm={12}>
                    <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                      SĐT người nhận <Typography.Text type="danger">*</Typography.Text>
                    </Typography.Text>
                    <Input
                      value={receiverPhone}
                      status={fieldErrors.receiverPhone ? 'error' : undefined}
                      onChange={(e) => {
                        setReceiverPhone(e.target.value);
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.receiverPhone;
                          return next;
                        });
                      }}
                    />
                    {fieldErrors.receiverPhone && (
                      <Typography.Text
                        type="danger"
                        style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                      >
                        {fieldErrors.receiverPhone}
                      </Typography.Text>
                    )}
                  </Col>
                </Row>

                {pickupMethod === 'DELIVERY' && (
                  <div>
                    <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                      Địa chỉ giao <Typography.Text type="danger">*</Typography.Text>
                    </Typography.Text>
                    <Input
                      value={deliveryAddress}
                      maxLength={255}
                      status={fieldErrors.deliveryAddress ? 'error' : undefined}
                      placeholder="Nhập địa chỉ giao hàng (tối đa 255 ký tự)"
                      onChange={(e) => {
                        setDeliveryAddress(e.target.value);
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.deliveryAddress;
                          return next;
                        });
                      }}
                    />
                    {fieldErrors.deliveryAddress && (
                      <Typography.Text
                        type="danger"
                        style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                      >
                        {fieldErrors.deliveryAddress}
                      </Typography.Text>
                    )}
                  </div>
                )}
              </Flex>
            </Card>
          </Flex>
        </Col>

        {/* Cột phải: Tóm tắt tiền + Chính sách thuê + Nút Đặt đơn */}
        <Col xs={24} lg={9}>
          <Flex vertical gap={token.padding}>
            <OrderPricingSummary
              pricing={pricing}
              orderType="ONLINE"
              showPaymentProgress
              invalidTimeRange={!isTimeRangeValid}
            />

            <Card
              size="small"
              title={MESSAGES.customerPortal.policyTitle}
              extra={
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0 }}
                  onClick={() => setPolicyModalOpen(true)}
                >
                  {MESSAGES.customerPortal.viewFullPolicyLink}
                </Button>
              }
            >
              <Flex vertical gap={token.paddingSM}>
                {RENTAL_POLICY_SECTIONS.map((sec) => (
                  <div key={sec.title}>
                    <Typography.Text strong style={{ fontSize: token.fontSizeSM }}>
                      {sec.title}
                    </Typography.Text>
                    <Typography.Paragraph
                      type="secondary"
                      style={{ margin: 0, fontSize: token.fontSizeSM }}
                    >
                      {sec.summary}
                    </Typography.Paragraph>
                  </div>
                ))}

                <div style={{ marginTop: token.paddingSM }}>
                  <Checkbox
                    checked={agreedPolicy}
                    onChange={(e) => {
                      setAgreedPolicy(e.target.checked);
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.agreedPolicy;
                        return next;
                      });
                    }}
                  >
                    <span>
                      {MESSAGES.customerPortal.policyAgreeCheckbox}{' '}
                      <Typography.Text type="danger">*</Typography.Text>
                    </span>
                  </Checkbox>

                  {fieldErrors.agreedPolicy && (
                    <Typography.Text
                      type="danger"
                      style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                    >
                      {fieldErrors.agreedPolicy}
                    </Typography.Text>
                  )}
                </div>

                <Button
                  type="primary"
                  size="large"
                  block
                  loading={submitting}
                  onClick={() => void handleSubmit()}
                  style={{ marginTop: token.paddingSM }}
                >
                  {MESSAGES.customerPortal.submitOrderButton}
                </Button>
              </Flex>
            </Card>
          </Flex>
        </Col>
      </Row>

      <RentalPolicyModal
        open={policyModalOpen}
        agreed={agreedPolicy}
        onAgreedChange={(checked) => {
          setAgreedPolicy(checked);
          setFieldErrors((prev) => {
            const next = { ...prev };
            delete next.agreedPolicy;
            return next;
          });
        }}
        onClose={() => setPolicyModalOpen(false)}
      />
    </Flex>
  );
}
