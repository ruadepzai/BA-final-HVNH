import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  Col,
  Flex,
  Input,
  InputNumber,
  Radio,
  Row,
  Select,
  Space,
  Steps,
  Tabs,
  Tag,
  Typography,
  message,
  theme,
} from 'antd';
import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ErrorBanner,
  OrderPricingSummary,
  RentalDateTimePicker,
} from '@/components';
import { getCostumeUnitLabel } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  getAvailableStockSync,
} from '@/services/customerCatalogService';
import { ServiceError } from '@/services/delay';
import { mockDb } from '@/services/mockDb';
import {
  createCounterOrder,
  findCustomerByPhone,
} from '@/services/orderService';
import type { CustomerProfile } from '@/types/customer';
import type { PickupMethod } from '@/types/handover';
import {
  MAX_ADVANCE_BOOKING_DAYS,
  MAX_RENTAL_DAYS,
  calculateOrderPricing,
  calculateRentalDays,
  getNearestValidStoreSlotIso,
  sortSizesForDisplay,
  validateRentalDateTimeRange,
} from '@/utils/pricing';
import { formatVndNumber } from '@/utils/string';
import { validateStaffFullName, validateVietnamesePhone } from '@/utils/validation';

interface DraftOrderLine {
  rowKey: string;
  costumeId: string | null;
  size: string | null;
  quantity: number;
}

/**
 * 4.3.1 (Tạo đơn đặt trước tại quầy) & 4.3.2 (Tạo đơn thuê trực tiếp tại quầy):
 * - Step 1 (L4-03): Loại đơn (Đặt trước / Thuê trực tiếp), Tab Khách có sẵn (tìm SĐT) / Khách mới.
 * - Step 2 (L4-04): Nhiều dòng trang phục (mẫu, chip size Còn/Hết, SL), thời điểm nhận/trả,
 *   phương thức nhận, người nhận mặc định theo khách, Tóm tắt tiền tự tính, khung QR hoặc Thanh toán tại quầy.
 */
export default function OrderCreatePage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { staffUser } = useAuth();

  const [step, setStep] = useState<0 | 1>(0);
  const [orderMode, setOrderMode] = useState<'COUNTER_PREORDER' | 'COUNTER_DIRECT'>(
    'COUNTER_PREORDER',
  );
  const [customerTab, setCustomerTab] = useState<'EXISTING' | 'NEW'>('EXISTING');

  // Bước 1 – Khách có sẵn
  const [searchPhone, setSearchPhone] = useState('');
  const [searchPhoneError, setSearchPhoneError] = useState<string | null>(null);
  const [searchingCustomer, setSearchingCustomer] = useState(false);
  const [foundCustomer, setFoundCustomer] = useState<CustomerProfile | null>(null);
  const [customerNotFound, setCustomerNotFound] = useState(false);

  // Bước 1 – Khách mới
  const [newFullName, setNewFullName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newCustomerErrors, setNewCustomerErrors] = useState<Record<string, string>>({});
  const [duplicateCustomerMatch, setDuplicateCustomerMatch] =
    useState<CustomerProfile | null>(null);

  // Bước 2 – Trang phục, thời gian, giao nhận
  const [lines, setLines] = useState<DraftOrderLine[]>([
    { rowKey: 'draft-1', costumeId: null, size: null, quantity: 1 },
  ]);
  const [expectedPickupAt, setExpectedPickupAt] = useState<string | null>(null);
  const [expectedReturnAt, setExpectedReturnAt] = useState<string | null>(null);
  const [pickupManualError, setPickupManualError] = useState<string | null>(null);
  const [returnManualError, setReturnManualError] = useState<string | null>(null);
  const [pickupMethod, setPickupMethod] = useState<PickupMethod>('AT_STORE');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');

  const [step2Errors, setStep2Errors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const costumeOptions = useMemo(() => {
    return mockDb.costumeModels.map((model) => {
      const sizes = mockDb.inventories.filter((inv) => inv.costumeId === model.id);
      const totalAvail = sizes.reduce((sum, s) => sum + s.available, 0);
      return {
        value: model.id,
        label: `${model.code} – ${model.name}${totalAvail <= 0 ? ' (Hết)' : ''}`,
        disabled: totalAvail <= 0,
      };
    });
  }, []);

  const handleFindCustomer = async () => {
    if (!staffUser) return;
    setSearchPhoneError(null);
    setCustomerNotFound(false);

    const err = validateVietnamesePhone(searchPhone);
    if (err) {
      setSearchPhoneError(err);
      return;
    }

    setSearchingCustomer(true);
    try {
      const match = await findCustomerByPhone(staffUser.id, searchPhone);
      if (match) {
        setFoundCustomer(match);
        setCustomerNotFound(false);
      } else {
        setFoundCustomer(null);
        setCustomerNotFound(true);
      }
    } catch (error) {
      setSearchPhoneError(
        error instanceof Error ? error.message : MESSAGES.common.loadError,
      );
    } finally {
      setSearchingCustomer(false);
    }
  };

  const handleOrderModeChange = (nextMode: 'COUNTER_PREORDER' | 'COUNTER_DIRECT') => {
    setOrderMode(nextMode);
    if (nextMode === 'COUNTER_DIRECT' && !expectedPickupAt) {
      setExpectedPickupAt(getNearestValidStoreSlotIso(0));
    }
  };

  const handleProceedStep2 = () => {
    setBannerError(null);

    if (customerTab === 'EXISTING') {
      if (!foundCustomer) {
        setSearchPhoneError('Vui lòng tìm và chọn khách hàng trước khi tiếp tục.');
        return;
      }
      setReceiverName(foundCustomer.fullName);
      setReceiverPhone(foundCustomer.phone);
      setDeliveryAddress(foundCustomer.address);
    } else {
      const errs: Record<string, string> = {};
      const nameErr = validateStaffFullName(newFullName);
      if (nameErr) errs.fullName = nameErr;
      const phoneErr = validateVietnamesePhone(newPhone);
      if (phoneErr) errs.phone = phoneErr;
      if (newAddress.trim().length > 255) {
        errs.address = MESSAGES.orders.validation.deliveryAddressMax;
      }

      if (!phoneErr) {
        const dup = mockDb.customers.find((c) => c.phone === newPhone.trim());
        if (dup) {
          errs.phone = MESSAGES.orders.create.duplicateCustomerPhone(
            dup.customerCode,
            dup.fullName,
          );
          setDuplicateCustomerMatch(dup);
        } else {
          setDuplicateCustomerMatch(null);
        }
      }

      if (Object.keys(errs).length > 0) {
        setNewCustomerErrors(errs);
        return;
      }

      setNewCustomerErrors({});
      setReceiverName(newFullName.trim());
      setReceiverPhone(newPhone.trim());
      setDeliveryAddress(newAddress.trim());
    }

    // AC 4.3.2 AC2: Đơn Thuê trực tiếp mặc định thời điểm nhận là hiện tại (mốc hợp lệ gần nhất)
    if (orderMode === 'COUNTER_DIRECT' && !expectedPickupAt) {
      const nowSlot = getNearestValidStoreSlotIso(0);
      setExpectedPickupAt(nowSlot);
      if (!expectedReturnAt) {
        setExpectedReturnAt(dayjs(nowSlot).add(1, 'day').toISOString());
      }
    }

    setStep(1);
  };

  const handleAddLine = () => {
    setLines((prev) => [
      ...prev,
      {
        rowKey: `draft-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        costumeId: null,
        size: null,
        quantity: 1,
      },
    ]);
  };

  const handleRemoveLine = (rowKey: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.rowKey !== rowKey) : prev));
  };

  const handleUpdateLine = (rowKey: string, patch: Partial<DraftOrderLine>) => {
    setLines((prev) =>
      prev.map((l) => (l.rowKey === rowKey ? { ...l, ...patch } : l)),
    );
    setStep2Errors({});
  };

  const validPricingLines = useMemo(() => {
    return lines
      .filter((l) => l.costumeId && l.size && l.quantity > 0)
      .map((l) => {
        const model = mockDb.costumeModels.find((c) => c.id === l.costumeId);
        return {
          unitPricePerDay: model?.pricePerDay ?? 0,
          unitDeposit: model?.depositAmount ?? 0,
          quantity: l.quantity,
        };
      });
  }, [lines]);

  // Kiểm tra thời điểm nhận/trả ngay lập tức khi gõ tay hoặc đổi ô nhận làm ô trả sai
  const liveTimeErrors = useMemo(() => {
    const raw = validateRentalDateTimeRange(expectedPickupAt, expectedReturnAt, {
      allowCurrentMinute: orderMode === 'COUNTER_DIRECT',
    });
    return {
      expectedPickupAt: expectedPickupAt ? raw.expectedPickupAt : undefined,
      expectedReturnAt: expectedReturnAt ? raw.expectedReturnAt : undefined,
    };
  }, [expectedPickupAt, expectedReturnAt, orderMode]);

  const displayedPickupError =
    pickupManualError ?? liveTimeErrors.expectedPickupAt ?? step2Errors.expectedPickupAt;
  const displayedReturnError =
    returnManualError ?? liveTimeErrors.expectedReturnAt ?? step2Errors.expectedReturnAt;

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
        items: validPricingLines,
        rentalDays: Math.max(1, rentalDays),
        orderType: orderMode,
        paidAmount: 0,
        status: orderMode === 'COUNTER_DIRECT' ? 'BOOKED' : 'PENDING_DEPOSIT',
      }),
    [validPricingLines, rentalDays, orderMode],
  );

  const handleCreateOrder = async () => {
    if (!staffUser || submitting) return;
    setBannerError(null);

    const errs: Record<string, string> = {};

    const preparedLines: { costumeId: string; size: string; quantity: number }[] = [];
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (!line.costumeId) {
        errs[`line_${i}_costume`] = 'Vui lòng chọn mẫu trang phục.';
        continue;
      }
      if (!line.size) {
        errs[`line_${i}_size`] = 'Vui lòng chọn size còn cho thuê.';
        continue;
      }
      const available = getAvailableStockSync(line.costumeId, line.size);
      if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > available) {
        errs[`line_${i}_qty`] = MESSAGES.customerPortal.outOfStockSizeError(available);
        continue;
      }
      preparedLines.push({
        costumeId: line.costumeId,
        size: line.size,
        quantity: line.quantity,
      });
    }

    const timeErrs = validateRentalDateTimeRange(expectedPickupAt, expectedReturnAt, {
      allowCurrentMinute: orderMode === 'COUNTER_DIRECT',
    });
    if (pickupManualError) {
      errs.expectedPickupAt = pickupManualError;
    } else if (timeErrs.expectedPickupAt) {
      errs.expectedPickupAt = timeErrs.expectedPickupAt;
    }
    if (returnManualError) {
      errs.expectedReturnAt = returnManualError;
    } else if (timeErrs.expectedReturnAt) {
      errs.expectedReturnAt = timeErrs.expectedReturnAt;
    }

    if (validateStaffFullName(receiverName)) {
      errs.receiverName = MESSAGES.orders.validation.receiverNameInvalid;
    }
    if (validateVietnamesePhone(receiverPhone)) {
      errs.receiverPhone = MESSAGES.orders.validation.receiverPhoneInvalid;
    }
    if (pickupMethod === 'DELIVERY') {
      const trimmedAddr = deliveryAddress.trim();
      if (!trimmedAddr) {
        errs.deliveryAddress = MESSAGES.orders.validation.deliveryAddressRequired;
      } else if (trimmedAddr.length > 255) {
        errs.deliveryAddress = MESSAGES.orders.validation.deliveryAddressMax;
      }
    }

    if (Object.keys(errs).length > 0) {
      setStep2Errors(errs);
      return;
    }

    // Cách A: Nếu đơn Đặt trước nhưng không tính được cọc giữ lịch hợp lệ để sinh mã QR -> không tạo đơn, báo lỗi đỏ
    if (orderMode === 'COUNTER_PREORDER' && (!Number.isFinite(pricing.scheduleDeposit) || pricing.scheduleDeposit <= 0)) {
      setBannerError(MESSAGES.orders.qr.invalidDepositError);
      return;
    }

    setStep2Errors({});
    setSubmitting(true);
    try {
      const created = await createCounterOrder(staffUser.id, {
        orderMode,
        customerSelection:
          customerTab === 'EXISTING' && foundCustomer
            ? { type: 'EXISTING', customerId: foundCustomer.id }
            : {
                type: 'NEW',
                fullName: newFullName.trim(),
                phone: newPhone.trim(),
                address: newAddress.trim(),
              },
        items: preparedLines,
        expectedPickupAt: expectedPickupAt as string,
        expectedReturnAt: expectedReturnAt as string,
        pickupMethod,
        receiverName,
        receiverPhone,
        deliveryAddress,
      });
      message.success(MESSAGES.orders.create.createSuccessToast(created.orderCode));
      navigate(`/admin/orders/${created.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ServiceError) {
        setBannerError(err.message);
        if (err.fieldErrors) setStep2Errors(err.fieldErrors);
      } else {
        setBannerError(MESSAGES.common.loadError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex vertical gap={token.padding}>
      <Breadcrumb
        items={[
          { title: MESSAGES.costumes.breadcrumbRoot },
          {
            title: (
              <a
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/admin/orders');
                }}
              >
                {MESSAGES.orders.listTitle}
              </a>
            ),
          },
          { title: MESSAGES.orders.create.pageTitle },
        ]}
      />

      <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
        {MESSAGES.orders.create.pageTitle}
      </Typography.Title>

      <Card size="small">
        <Steps
          current={step}
          items={[
            { title: MESSAGES.orders.create.step1Title },
            { title: MESSAGES.orders.create.step2Title },
          ]}
        />
      </Card>

      {bannerError && <ErrorBanner message={bannerError} />}

      {step === 0 ? (
        <Card style={{ maxWidth: 760 }}>
          <Flex vertical gap={token.padding}>
            <div>
              <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
                {MESSAGES.orders.create.orderTypeLabel}{' '}
                <Typography.Text type="danger">*</Typography.Text>
              </Typography.Text>
              <Radio.Group
                value={orderMode}
                onChange={(e) => handleOrderModeChange(e.target.value)}
                options={[
                  {
                    value: 'COUNTER_PREORDER',
                    label: MESSAGES.orders.create.preorderOption,
                  },
                  {
                    value: 'COUNTER_DIRECT',
                    label: MESSAGES.orders.create.directOption,
                  },
                ]}
              />
            </div>

            <Tabs
              activeKey={customerTab}
              onChange={(key) => setCustomerTab(key as 'EXISTING' | 'NEW')}
              items={[
                {
                  key: 'EXISTING',
                  label: MESSAGES.orders.create.existingCustomerTab,
                  children: (
                    <Flex vertical gap={token.padding}>
                      <Flex gap={token.paddingSM} align="flex-start" wrap>
                        <div style={{ flex: '1 1 260px' }}>
                          <Input
                            value={searchPhone}
                            placeholder="Nhập SĐT khách hàng (10 chữ số bắt đầu bằng 0)"
                            status={searchPhoneError ? 'error' : undefined}
                            onChange={(e) => {
                              setSearchPhone(e.target.value);
                              setSearchPhoneError(null);
                            }}
                            onPressEnter={() => void handleFindCustomer()}
                          />
                          {searchPhoneError && (
                            <Typography.Text
                              type="danger"
                              style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                            >
                              {searchPhoneError}
                            </Typography.Text>
                          )}
                        </div>
                        <Button
                          type="primary"
                          loading={searchingCustomer}
                          onClick={() => void handleFindCustomer()}
                        >
                          {MESSAGES.orders.create.findCustomerButton}
                        </Button>
                      </Flex>

                      {foundCustomer && (
                        <Card
                          size="small"
                          style={{
                            borderColor: token.colorPrimary,
                            backgroundColor: token.colorPrimaryBg,
                          }}
                        >
                          <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
                            <Flex vertical gap={2}>
                              <Space>
                                <Typography.Text strong>{foundCustomer.fullName}</Typography.Text>
                                <Tag color="processing">{foundCustomer.customerCode}</Tag>
                                <Tag color="success">{MESSAGES.orders.create.selectedBadge}</Tag>
                              </Space>
                              <Typography.Text type="secondary">
                                SĐT: {foundCustomer.phone}
                                {foundCustomer.address ? ` · Địa chỉ: ${foundCustomer.address}` : ''}
                              </Typography.Text>
                            </Flex>
                          </Flex>
                        </Card>
                      )}

                      {customerNotFound && (
                        <Alert
                          type="warning"
                          showIcon
                          title={MESSAGES.orders.create.customerNotFound}
                          action={
                            <Button
                              size="small"
                              type="primary"
                              onClick={() => {
                                setNewPhone(searchPhone.trim());
                                setCustomerTab('NEW');
                              }}
                            >
                              {MESSAGES.orders.create.switchToNewCustomer}
                            </Button>
                          }
                        />
                      )}
                    </Flex>
                  ),
                },
                {
                  key: 'NEW',
                  label: MESSAGES.orders.create.newCustomerTab,
                  children: (
                    <Flex vertical gap={token.padding}>
                      <div>
                        <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                          Họ tên <Typography.Text type="danger">*</Typography.Text>
                        </Typography.Text>
                        <Input
                          value={newFullName}
                          placeholder="Nhập họ tên khách hàng (2–100 ký tự)"
                          status={newCustomerErrors.fullName ? 'error' : undefined}
                          onChange={(e) => {
                            setNewFullName(e.target.value);
                            setNewCustomerErrors((prev) => ({ ...prev, fullName: '' }));
                          }}
                        />
                        {newCustomerErrors.fullName && (
                          <Typography.Text
                            type="danger"
                            style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                          >
                            {newCustomerErrors.fullName}
                          </Typography.Text>
                        )}
                      </div>

                      <div>
                        <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                          Số điện thoại <Typography.Text type="danger">*</Typography.Text>
                        </Typography.Text>
                        <Input
                          value={newPhone}
                          placeholder="10 chữ số bắt đầu bằng 0"
                          status={newCustomerErrors.phone ? 'error' : undefined}
                          onChange={(e) => {
                            setNewPhone(e.target.value);
                            setDuplicateCustomerMatch(null);
                            setNewCustomerErrors((prev) => ({ ...prev, phone: '' }));
                          }}
                        />
                        {newCustomerErrors.phone && (
                          <Space direction="vertical" size={4} style={{ marginTop: 4 }}>
                            <Typography.Text type="danger" style={{ fontSize: token.fontSizeSM }}>
                              {newCustomerErrors.phone}
                            </Typography.Text>
                            {duplicateCustomerMatch && (
                              <Button
                                size="small"
                                type="default"
                                onClick={() => {
                                  setFoundCustomer(duplicateCustomerMatch);
                                  setSearchPhone(duplicateCustomerMatch.phone);
                                  setCustomerTab('EXISTING');
                                  setDuplicateCustomerMatch(null);
                                  setNewCustomerErrors({});
                                }}
                              >
                                {MESSAGES.orders.create.useExistingCustomerButton}
                              </Button>
                            )}
                          </Space>
                        )}
                      </div>

                      <div>
                        <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                          Địa chỉ (không bắt buộc; bắt buộc nếu Giao hàng)
                        </Typography.Text>
                        <Input
                          value={newAddress}
                          maxLength={255}
                          placeholder="Nhập địa chỉ khách hàng"
                          onChange={(e) => setNewAddress(e.target.value)}
                        />
                      </div>
                    </Flex>
                  ),
                },
              ]}
            />

            <Flex justify="end" gap={token.paddingSM}>
              <Button type="default" onClick={() => navigate('/admin/orders')}>
                {MESSAGES.common.cancel}
              </Button>
              <Button type="primary" onClick={handleProceedStep2}>
                {MESSAGES.orders.create.continueButton}
              </Button>
            </Flex>
          </Flex>
        </Card>
      ) : (
        <Row gutter={[token.paddingLG, token.paddingLG]}>
          {/* Cột trái: Danh sách dòng trang phục + Thời gian & giao nhận */}
          <Col xs={24} lg={15}>
            <Flex vertical gap={token.padding}>
              <Card
                size="small"
                title="Trang phục thuê"
                extra={
                  <Button
                    type="default"
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={handleAddLine}
                  >
                    {MESSAGES.orders.create.addLineButton}
                  </Button>
                }
              >
                <Flex vertical gap={token.padding}>
                  {lines.map((line, index) => {
                    const model = mockDb.costumeModels.find((c) => c.id === line.costumeId);
                    const modelSizes = line.costumeId
                      ? mockDb.inventories.filter((inv) => inv.costumeId === line.costumeId)
                      : [];
                    const sortedSizeNames = sortSizesForDisplay(modelSizes.map((s) => s.size));
                    const orderedSizes = sortedSizeNames
                      .map((name) => modelSizes.find((s) => s.size === name))
                      .filter((s): s is NonNullable<typeof s> => Boolean(s));

                    const selectedSizeRow = orderedSizes.find((s) => s.size === line.size);
                    const costumeErr = step2Errors[`line_${index}_costume`];
                    const sizeErr = step2Errors[`line_${index}_size`];
                    const qtyErr =
                      step2Errors[`line_${index}_qty`] ??
                      (line.costumeId && line.size
                        ? step2Errors[`${line.costumeId}__${line.size}`]
                        : undefined);

                    return (
                      <Card
                        key={line.rowKey}
                        size="small"
                        style={{ backgroundColor: token.colorBgLayout }}
                      >
                        <Flex vertical gap={token.paddingSM}>
                          <Flex align="center" justify="space-between" gap={token.paddingSM}>
                            <Typography.Text strong>Dòng #{index + 1}</Typography.Text>
                            {lines.length > 1 && (
                              <Button
                                type="text"
                                danger
                                size="small"
                                icon={<CloseOutlined />}
                                onClick={() => handleRemoveLine(line.rowKey)}
                              />
                            )}
                          </Flex>

                          <div>
                            <Select
                              showSearch
                              optionFilterProp="label"
                              placeholder="Chọn mẫu trang phục..."
                              value={line.costumeId ?? undefined}
                              options={costumeOptions}
                              status={costumeErr ? 'error' : undefined}
                              onChange={(val) =>
                                handleUpdateLine(line.rowKey, {
                                  costumeId: val,
                                  size: null,
                                  quantity: 1,
                                })
                              }
                              style={{ width: '100%' }}
                            />
                            {costumeErr && (
                              <Typography.Text
                                type="danger"
                                style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                              >
                                {costumeErr}
                              </Typography.Text>
                            )}
                          </div>

                          {model && (
                            <>
                              <div>
                                <Typography.Text
                                  strong
                                  style={{ display: 'block', fontSize: token.fontSizeSM, marginBottom: 4 }}
                                >
                                  Size
                                </Typography.Text>
                                <Space wrap size={6}>
                                  {orderedSizes.map((sRow) => {
                                    const isOut = sRow.available <= 0;
                                    const isSel = line.size === sRow.size;
                                    return (
                                      <Button
                                        key={sRow.id}
                                        size="small"
                                        type={isSel ? 'primary' : 'default'}
                                        disabled={isOut}
                                        style={{
                                          textDecoration: isOut ? 'line-through' : 'none',
                                          opacity: isOut ? 0.55 : 1,
                                        }}
                                        onClick={() =>
                                          handleUpdateLine(line.rowKey, {
                                            size: sRow.size,
                                            quantity: Math.min(line.quantity, sRow.available),
                                          })
                                        }
                                      >
                                        {sRow.size}
                                      </Button>
                                    );
                                  })}
                                </Space>
                                {sizeErr && (
                                  <Typography.Text
                                    type="danger"
                                    style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                                  >
                                    {sizeErr}
                                  </Typography.Text>
                                )}
                              </div>

                              <Flex wrap align="center" justify="space-between" gap={token.padding}>
                                <Space align="center">
                                  <Typography.Text>Số lượng:</Typography.Text>
                                  <InputNumber<number>
                                    min={1}
                                    precision={0}
                                    value={line.quantity}
                                    disabled={!selectedSizeRow}
                                    status={qtyErr ? 'error' : undefined}
                                    onChange={(val) =>
                                      handleUpdateLine(line.rowKey, { quantity: val ?? 1 })
                                    }
                                    style={{ width: 90 }}
                                  />
                                  {selectedSizeRow && (
                                    <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                                      (Còn {selectedSizeRow.available}{' '}
                                      {getCostumeUnitLabel(model.category, model.name)})
                                    </Typography.Text>
                                  )}
                                </Space>

                                <Space wrap size={token.padding}>
                                  <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                                    Giá thuê:{' '}
                                    <strong>{formatVndNumber(model.pricePerDay)} đ/ngày</strong>
                                  </Typography.Text>
                                  <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                                    Mức cọc: <strong>{formatVndNumber(model.depositAmount)} đ</strong>
                                  </Typography.Text>
                                </Space>
                              </Flex>

                              {qtyErr && (
                                <Typography.Text type="danger" style={{ fontSize: token.fontSizeSM }}>
                                  {qtyErr}
                                </Typography.Text>
                              )}
                            </>
                          )}
                        </Flex>
                      </Card>
                    );
                  })}
                </Flex>
              </Card>

              <Card size="small" title="Thời gian và giao nhận">
                <Flex vertical gap={token.padding}>
                  <Row gutter={[token.padding, token.padding]}>
                    <Col xs={24} sm={12}>
                      <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                        Thời điểm nhận <Typography.Text type="danger">*</Typography.Text>
                      </Typography.Text>
                      <RentalDateTimePicker
                        value={expectedPickupAt}
                        allowCurrentMinute={orderMode === 'COUNTER_DIRECT'}
                        error={displayedPickupError}
                        onManualErrorChange={setPickupManualError}
                        onChange={(iso) => {
                          setExpectedPickupAt(iso);
                          setStep2Errors((prev) => {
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
                          setStep2Errors((prev) => {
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
                      onChange={(val) => setPickupMethod(val)}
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
                        Người nhận <Typography.Text type="danger">*</Typography.Text>
                      </Typography.Text>
                      <Input
                        value={receiverName}
                        status={step2Errors.receiverName ? 'error' : undefined}
                        onChange={(e) => setReceiverName(e.target.value)}
                      />
                      {step2Errors.receiverName && (
                        <Typography.Text
                          type="danger"
                          style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                        >
                          {step2Errors.receiverName}
                        </Typography.Text>
                      )}
                    </Col>

                    <Col xs={24} sm={12}>
                      <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                        SĐT người nhận <Typography.Text type="danger">*</Typography.Text>
                      </Typography.Text>
                      <Input
                        value={receiverPhone}
                        status={step2Errors.receiverPhone ? 'error' : undefined}
                        onChange={(e) => setReceiverPhone(e.target.value)}
                      />
                      {step2Errors.receiverPhone && (
                        <Typography.Text
                          type="danger"
                          style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                        >
                          {step2Errors.receiverPhone}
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
                        status={step2Errors.deliveryAddress ? 'error' : undefined}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                      />
                      {step2Errors.deliveryAddress && (
                        <Typography.Text
                          type="danger"
                          style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                        >
                          {step2Errors.deliveryAddress}
                        </Typography.Text>
                      )}
                    </div>
                  )}
                </Flex>
              </Card>
            </Flex>
          </Col>

          {/* Cột phải: Tóm tắt tiền + Khung Đặt trước (QR) hoặc Thanh toán tại quầy */}
          <Col xs={24} lg={9}>
            <Flex vertical gap={token.padding}>
              <OrderPricingSummary
                pricing={pricing}
                orderType={orderMode}
                invalidTimeRange={!isTimeRangeValid}
              />

              {orderMode === 'COUNTER_PREORDER' ? (
                <Card size="small" title={MESSAGES.orders.qr.title}>
                  <Flex vertical gap={token.paddingSM}>
                    <Flex align="center" justify="space-between">
                      <Typography.Text type="secondary">
                        {MESSAGES.orders.qr.amountLabel}
                      </Typography.Text>
                      <Typography.Text
                        strong
                        style={{
                          color:
                            isTimeRangeValid && pricing.scheduleDeposit > 0
                              ? token.colorPrimary
                              : token.colorTextSecondary,
                        }}
                      >
                        {isTimeRangeValid && pricing.scheduleDeposit > 0
                          ? `${formatVndNumber(pricing.scheduleDeposit)} đ`
                          : '—'}
                      </Typography.Text>
                    </Flex>
                    <div
                      style={{
                        padding: `${token.paddingSM}px ${token.padding}px`,
                        borderRadius: token.borderRadius,
                        backgroundColor: token.colorBgLayout,
                        textAlign: 'center',
                      }}
                    >
                      <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                        {MESSAGES.orders.create.qrPendingPlaceholder}
                      </Typography.Text>
                    </div>
                  </Flex>
                </Card>
              ) : (
                <Card size="small" title={MESSAGES.orders.create.directPayBoxTitle}>
                  <Flex vertical gap={token.paddingSM}>
                    <Typography.Text strong style={{ color: token.colorPrimary }}>
                      {MESSAGES.orders.create.directPayBoxAmount(
                        formatVndNumber(pricing.totalAmount),
                      )}
                    </Typography.Text>
                    <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                      {MESSAGES.orders.create.directPayBoxHint}
                    </Typography.Text>
                  </Flex>
                </Card>
              )}

              <Flex justify="space-between" gap={token.paddingSM}>
                <Button
                  type="default"
                  disabled={submitting}
                  onClick={() => setStep(0)}
                >
                  {MESSAGES.orders.create.backStepButton}
                </Button>
                <Button
                  type="primary"
                  size="large"
                  loading={submitting}
                  onClick={() => void handleCreateOrder()}
                >
                  {MESSAGES.orders.create.createOrderButton}
                </Button>
              </Flex>
            </Flex>
          </Col>
        </Row>
      )}
    </Flex>
  );
}
