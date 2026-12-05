import {
  Breadcrumb,
  Button,
  Card,
  Descriptions,
  Flex,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckCircleOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmModal, EmptyState, ErrorBanner } from '@/components';
import {
  COSTUME_CATEGORY_LABELS,
  MAX_DECREASE_REASON_LENGTH,
  getAllowedSizesForCategory,
  getCostumeUnitLabel,
  isAccessoryCategory,
  isSizeAllowedForCategory,
} from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  getCostumeDetail,
  saveCostumeInventorySetup,
} from '@/services/costumeService';
import { ServiceError } from '@/services/delay';
import type {
  CostumeListItemView,
  InventoryAdjustmentChange,
} from '@/types/costume';

interface EditableSizeRow {
  rowKey: string;
  id?: string;
  size: string;
  total: number | null;
  originalTotal: number | null;
  committedMin: number; // Đang giữ chỗ + Đã để riêng + Đang cho thuê
  processingCount: number;
  decreaseReason: string;
  isNew: boolean;
}

function isRowDecreased(row: EditableSizeRow): boolean {
  return (
    !row.isNew &&
    row.originalTotal !== null &&
    row.total !== null &&
    row.total < row.originalTotal
  );
}

/**
 * 3.1.3 (AC mới) – Tính số lượng Sẵn sàng live trên dòng:
 * Khi giảm tổng số lượng, phần giảm trừ vào Đang xử lý trước, phần còn lại trừ vào Sẵn sàng (không âm).
 */
function computeLiveAvailable(row: EditableSizeRow): number | null {
  if (row.total === null) return null;
  const reduction =
    !row.isNew && row.originalTotal !== null && row.total < row.originalTotal
      ? row.originalTotal - row.total
      : 0;
  const effectiveProcessing = Math.max(0, row.processingCount - reduction);
  return Math.max(0, row.total - row.committedMin - effectiveProcessing);
}

/**
 * 3.1.3 (AC mới) – Màn hình Sửa số lượng theo mẫu và size (CHỈ Trưởng bộ phận Kho):
 * - Khai báo size mới hoặc điều chỉnh tổng số lượng; cột Sẵn sàng tự tính lại live (màu đỏ khi = 0).
 * - Mỗi dòng size bị giảm tổng số lượng tự mở ô nhập bắt buộc "Lý do giảm số lượng" (<= 500 ký tự, bộ đếm 0/500) ngay trên dòng đó.
 * - Trước khi lưu nếu có dòng bị giảm: hiện pop-up "Xác nhận giảm số lượng" liệt kê từng size (số cũ → mới, lý do).
 * - Sau khi lưu: hiện dialog "Cập nhật số lượng trang phục thành công!" kèm danh sách size đã thay đổi.
 */
export default function CostumeInventorySetupPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { staffUser } = useAuth();

  const [costume, setCostume] = useState<CostumeListItemView | null>(null);
  const [initialExistingCount, setInitialExistingCount] = useState(0);
  const [rows, setRows] = useState<EditableSizeRow[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);
  const [decreaseConfirmOpen, setDecreaseConfirmOpen] = useState(false);
  const [successDialog, setSuccessDialog] = useState<{
    open: boolean;
    changes: InventoryAdjustmentChange[];
  }>({ open: false, changes: [] });

  useEffect(() => {
    if (!staffUser || !id) return;
    setLoading(true);
    setLoadError(null);

    void getCostumeDetail(staffUser.id, id)
      .then((detail) => {
        setCostume(detail);
        setInitialExistingCount(detail.sizes.length);
        setRows(
          detail.sizes.map((s) => ({
            rowKey: s.id,
            id: s.id,
            size: s.size,
            total: s.total,
            originalTotal: s.total,
            committedMin: s.held + s.reserved + s.renting,
            processingCount: s.processing,
            decreaseReason: '',
            isNew: false,
          })),
        );
        setFieldErrors({});
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [staffUser, id]);

  const decreasedRows = useMemo(() => rows.filter(isRowDecreased), [rows]);
  const decreasedRowKeys = useMemo(
    () => decreasedRows.map((r) => r.rowKey),
    [decreasedRows],
  );

  const currentExistingCount = useMemo(
    () => rows.filter((r) => !r.isNew).length,
    [rows],
  );
  const hasDeletedExisting = currentExistingCount < initialExistingCount;

  const isDirty = useMemo(() => {
    if (rows.some((r) => r.isNew)) return true;
    if (hasDeletedExisting) return true;
    if (rows.some((r) => r.total !== r.originalTotal)) return true;
    if (rows.some((r) => r.decreaseReason.trim() !== '')) return true;
    return false;
  }, [rows, hasDeletedExisting]);

  const handleRequestExit = () => {
    if (isDirty) {
      setUnsavedConfirmOpen(true);
      return;
    }
    navigate('/admin/costumes');
  };

  const handleAddSizeRow = () => {
    setRows((prev) => [
      ...prev,
      {
        rowKey: `new-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        size: '',
        total: 0,
        originalTotal: null,
        committedMin: 0,
        processingCount: 0,
        decreaseReason: '',
        isNew: true,
      },
    ]);
  };

  const handleRemoveRow = (rowKey: string) => {
    setRows((prev) => prev.filter((r) => r.rowKey !== rowKey));
    setFieldErrors({});
  };

  const handleRowSizeChange = (index: number, nextSize: string) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, size: nextSize } : row)),
    );
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[`row_${index}_size`];
      return next;
    });
  };

  const handleRowTotalChange = (index: number, nextTotal: number | null) => {
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const stillDecreased =
          !row.isNew &&
          row.originalTotal !== null &&
          nextTotal !== null &&
          nextTotal < row.originalTotal;
        return {
          ...row,
          total: nextTotal,
          decreaseReason: stillDecreased ? row.decreaseReason : '',
        };
      }),
    );
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[`row_${index}_total`];
      delete next[`row_${index}_reason`];
      return next;
    });
  };

  const handleRowReasonChange = (index: number, nextReason: string) => {
    setRows((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, decreaseReason: nextReason } : row,
      ),
    );
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[`row_${index}_reason`];
      return next;
    });
  };

  const validateAllRows = (): boolean => {
    if (!costume) return false;
    setBannerError(null);

    const nextErrors: Record<string, string> = {};
    const seenSizes = new Set<string>();

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      const trimmedSize = row.size.trim();
      const key = trimmedSize.toLowerCase();

      if (!trimmedSize) {
        nextErrors[`row_${i}_size`] = MESSAGES.costumes.inventorySetup.sizeRequired;
      } else if (!isSizeAllowedForCategory(costume.category, trimmedSize)) {
        nextErrors[`row_${i}_size`] = MESSAGES.costumes.inventorySetup.sizeInvalidForCategory(
          isAccessoryCategory(costume.category),
        );
      } else if (seenSizes.has(key)) {
        nextErrors[`row_${i}_size`] = MESSAGES.costumes.inventorySetup.sizeDuplicated;
      } else {
        seenSizes.add(key);
      }

      if (row.total === null || !Number.isInteger(row.total) || row.total < 0) {
        nextErrors[`row_${i}_total`] = MESSAGES.costumes.inventorySetup.quantityInvalid;
      } else if (!row.isNew && row.total < row.committedMin) {
        nextErrors[`row_${i}_total`] =
          MESSAGES.costumes.inventorySetup.quantityBelowCommitted(row.committedMin);
      }

      if (isRowDecreased(row)) {
        const trimmedReason = row.decreaseReason.trim();
        if (!trimmedReason) {
          nextErrors[`row_${i}_reason`] =
            MESSAGES.costumes.inventorySetup.decreaseReasonRequired;
        } else if (trimmedReason.length > MAX_DECREASE_REASON_LENGTH) {
          nextErrors[`row_${i}_reason`] =
            MESSAGES.costumes.inventorySetup.decreaseReasonMaxLength;
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return false;
    }

    setFieldErrors({});
    return true;
  };

  const executeSave = async () => {
    if (!staffUser || !costume) return;
    setSubmitting(true);
    try {
      const res = await saveCostumeInventorySetup(
        staffUser.id,
        costume.id,
        rows.map((r) => ({
          id: r.id,
          size: r.size.trim(),
          total: r.total ?? 0,
          decreaseReason: isRowDecreased(r) ? r.decreaseReason.trim() : undefined,
        })),
      );
      setDecreaseConfirmOpen(false);
      setSuccessDialog({ open: true, changes: res.changes });
    } catch (err) {
      setDecreaseConfirmOpen(false);
      if (err instanceof ServiceError) {
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
        } else {
          setBannerError(err.message);
        }
      } else {
        setBannerError(MESSAGES.common.loadError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveClick = () => {
    if (!validateAllRows()) return;
    // AC 3.1.3 AC4.5 & BPMN bước 10: Nếu có dòng bị giảm -> mở pop-up "Xác nhận giảm số lượng"
    if (decreasedRows.length > 0) {
      setDecreaseConfirmOpen(true);
      return;
    }
    void executeSave();
  };

  const allowedSizeOptions = useMemo(() => {
    if (!costume) return [];
    return getAllowedSizesForCategory(costume.category).map((s) => ({
      value: s,
      label: s,
    }));
  }, [costume]);

  const unitLabel = costume ? getCostumeUnitLabel(costume.category, costume.name) : 'bộ';

  const columns: ColumnsType<EditableSizeRow> = [
    {
      title: (
        <span>
          {MESSAGES.costumes.inventorySetup.sizeColumn}{' '}
          <Typography.Text type="danger">*</Typography.Text>
        </span>
      ),
      key: 'size',
      width: 185,
      render: (_, record, index) => {
        const err = fieldErrors[`row_${index}_size`];
        return (
          <div>
            {record.isNew ? (
              <Select
                value={record.size || undefined}
                options={allowedSizeOptions}
                onChange={(val) => handleRowSizeChange(index, val)}
                placeholder={MESSAGES.costumes.inventorySetup.sizePlaceholder}
                status={err ? 'error' : undefined}
                style={{ width: '100%' }}
              />
            ) : (
              <Input
                value={record.size}
                disabled
                readOnly
                className="app-readonly-input"
              />
            )}
            {err && (
              <Typography.Text
                type="danger"
                style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
              >
                {err}
              </Typography.Text>
            )}
          </div>
        );
      },
    },
    {
      title: (
        <span>
          {MESSAGES.costumes.inventorySetup.totalColumn}{' '}
          <Typography.Text type="danger">*</Typography.Text>
        </span>
      ),
      key: 'total',
      width: 185,
      render: (_, record, index) => {
        const err = fieldErrors[`row_${index}_total`];
        return (
          <div>
            <InputNumber<number>
              value={record.total}
              onChange={(val) => handleRowTotalChange(index, val)}
              precision={0}
              status={err ? 'error' : undefined}
              style={{ width: 150 }}
            />
            {err && (
              <Typography.Text
                type="danger"
                style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
              >
                {err}
              </Typography.Text>
            )}
          </div>
        );
      },
    },
    {
      title: MESSAGES.costumes.inventorySetup.committedColumn,
      dataIndex: 'committedMin',
      key: 'committedMin',
      width: 150,
      render: (val: number) => (
        <Typography.Text type="secondary">
          <strong>{val}</strong> {unitLabel}
        </Typography.Text>
      ),
    },
    {
      title: MESSAGES.costumes.inventorySetup.processingHintColumn,
      dataIndex: 'processingCount',
      key: 'processingCount',
      width: 125,
      render: (val: number) => (
        <Typography.Text type="secondary">
          {val} {unitLabel}
        </Typography.Text>
      ),
    },
    {
      title: MESSAGES.costumes.inventorySetup.availableColumn,
      key: 'available',
      width: 125,
      render: (_, record) => {
        const available = computeLiveAvailable(record);
        if (available === null) {
          return <Typography.Text type="secondary">—</Typography.Text>;
        }
        // AC 3.1.3 AC2.2: Hiển thị màu đỏ khi Sẵn sàng bằng 0 (hoặc dưới ngưỡng cam kết)
        const isZeroOrInvalid =
          available === 0 || (record.total !== null && record.total < record.committedMin);
        return (
          <Typography.Text
            strong
            style={{ color: isZeroOrInvalid ? token.colorError : token.colorSuccess }}
          >
            {available} {unitLabel}
          </Typography.Text>
        );
      },
    },
    {
      title: MESSAGES.costumes.inventorySetup.actionColumn,
      key: 'action',
      width: 120,
      align: 'center',
      render: (_, record) => {
        if (record.isNew) {
          return (
            <Tooltip title="Xóa dòng size mới thêm chưa lưu">
              <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined />}
                aria-label="Xóa dòng"
                onClick={() => handleRemoveRow(record.rowKey)}
              >
                Xóa dòng
              </Button>
            </Tooltip>
          );
        }
        const isBusy = record.committedMin > 0 || record.processingCount > 0;
        return (
          <Tooltip
            title={
              isBusy
                ? MESSAGES.costumes.inventorySetup.cannotDeleteBusySize
                : 'Xóa size này khỏi mẫu'
            }
          >
            <Button
              type="text"
              danger
              size="small"
              disabled={isBusy}
              icon={<DeleteOutlined />}
              aria-label={`Xóa size ${record.size}`}
              onClick={() => handleRemoveRow(record.rowKey)}
            >
              Xóa size
            </Button>
          </Tooltip>
        );
      },
    },
  ];

  if (loading) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: 240 }}>
        <Spin size="large" />
      </Flex>
    );
  }

  if (loadError || !costume) {
    return (
      <Flex vertical gap={token.padding}>
        <ErrorBanner message={loadError ?? MESSAGES.common.loadError} />
        <div>
          <Button type="default" onClick={() => navigate('/admin/costumes')}>
            {MESSAGES.common.back}
          </Button>
        </div>
      </Flex>
    );
  }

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
                  handleRequestExit();
                }}
              >
                {MESSAGES.costumes.breadcrumbCostumes}
              </a>
            ),
          },
          { title: MESSAGES.costumes.breadcrumbInventoryEdit },
        ]}
      />

      <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
        {MESSAGES.costumes.inventorySetup.editTitle(costume.code)}
      </Typography.Title>

      {/* Thẻ tóm tắt mẫu trang phục (chỉ đọc) */}
      <Card size="small">
        <Descriptions column={{ xs: 1, sm: 3 }} size="small">
          <Descriptions.Item label={MESSAGES.costumes.columns.code}>
            <Typography.Text strong>{costume.code}</Typography.Text>
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.costumes.columns.name}>
            <Typography.Text strong>{costume.name}</Typography.Text>
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.costumes.columns.category}>
            {COSTUME_CATEGORY_LABELS[costume.category]}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {bannerError && <ErrorBanner message={bannerError} />}

      <Card>
        <Flex vertical gap={token.padding}>
          <Flex justify="space-between" align="center" wrap gap={token.paddingSM}>
            <Typography.Text strong>Danh sách Size và Tổng số lượng</Typography.Text>
            <Button type="default" icon={<PlusOutlined />} onClick={handleAddSizeRow}>
              {MESSAGES.costumes.inventorySetup.addSizeButton}
            </Button>
          </Flex>

          <Table<EditableSizeRow>
            className="app-data-table"
            rowKey="rowKey"
            columns={columns}
            dataSource={rows}
            pagination={false}
            scroll={{ x: 'max-content' }}
            expandable={{
              expandedRowKeys: decreasedRowKeys,
              showExpandColumn: false,
              expandedRowRender: (record, index) => {
                const reasonErr = fieldErrors[`row_${index}_reason`];
                return (
                  <div
                    style={{
                      padding: `${token.paddingSM}px ${token.padding}px`,
                      backgroundColor: token.colorBgLayout,
                      borderRadius: token.borderRadius,
                    }}
                  >
                    <Typography.Text
                      strong
                      style={{
                        display: 'block',
                        marginBottom: 6,
                        fontSize: token.fontSizeSM,
                      }}
                    >
                      {MESSAGES.costumes.inventorySetup.decreaseReasonLabel} – Size{' '}
                      {record.size} ({record.originalTotal} → {record.total} {unitLabel}){' '}
                      <Typography.Text type="danger">*</Typography.Text>
                    </Typography.Text>
                    <Input.TextArea
                      rows={2}
                      showCount
                      maxLength={MAX_DECREASE_REASON_LENGTH}
                      value={record.decreaseReason}
                      status={reasonErr ? 'error' : undefined}
                      placeholder={MESSAGES.costumes.inventorySetup.decreaseReasonPlaceholder}
                      onChange={(e) => handleRowReasonChange(index, e.target.value)}
                    />
                    {reasonErr && (
                      <Typography.Text
                        type="danger"
                        style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                      >
                        {reasonErr}
                      </Typography.Text>
                    )}
                  </div>
                );
              },
            }}
            locale={{
              emptyText: (
                <EmptyState message={MESSAGES.costumes.inventorySetup.emptyRows} />
              ),
            }}
          />

          <Flex justify="end" gap={token.paddingSM}>
            <Button type="default" onClick={handleRequestExit} disabled={submitting}>
              {MESSAGES.common.back}
            </Button>
            <Button type="primary" loading={submitting} onClick={handleSaveClick}>
              {MESSAGES.costumes.inventorySetup.saveEditButton}
            </Button>
          </Flex>
        </Flex>
      </Card>

      {/* AC 3.1.3 AC5: Pop-up cảnh báo thoát khi có dữ liệu chưa lưu */}
      <ConfirmModal
        open={unsavedConfirmOpen}
        title={MESSAGES.costumes.unsavedConfirm.title}
        confirmText={MESSAGES.costumes.unsavedConfirm.yes}
        cancelText={MESSAGES.costumes.unsavedConfirm.no}
        danger
        onCancel={() => setUnsavedConfirmOpen(false)}
        onConfirm={() => {
          setUnsavedConfirmOpen(false);
          navigate('/admin/costumes');
        }}
      >
        <Typography.Text>{MESSAGES.costumes.unsavedConfirm.message}</Typography.Text>
      </ConfirmModal>

      {/* AC 3.1.3 AC4.5: Pop-up "Xác nhận giảm số lượng" liệt kê từng size bị giảm (số cũ → mới, lý do) */}
      <Modal
        open={decreaseConfirmOpen}
        title={
          <Space>
            <ExclamationCircleOutlined style={{ color: token.colorWarning }} />
            <span>{MESSAGES.costumes.inventorySetup.decreaseConfirmTitle}</span>
          </Space>
        }
        onCancel={() => !submitting && setDecreaseConfirmOpen(false)}
        maskClosable={!submitting}
        footer={
          <Flex justify="end" gap={token.paddingSM}>
            <Button
              type="default"
              disabled={submitting}
              onClick={() => setDecreaseConfirmOpen(false)}
            >
              {MESSAGES.common.cancel}
            </Button>
            <Button
              type="primary"
              loading={submitting}
              onClick={() => void executeSave()}
            >
              {MESSAGES.common.confirm}
            </Button>
          </Flex>
        }
      >
        <Flex vertical gap={token.paddingSM} style={{ marginTop: token.paddingSM }}>
          <Typography.Text>
            {MESSAGES.costumes.inventorySetup.decreaseConfirmIntro}
          </Typography.Text>
          <Flex vertical gap={token.paddingSM}>
            {decreasedRows.map((r) => (
              <div
                key={r.rowKey}
                style={{
                  padding: `${token.paddingSM}px ${token.padding}px`,
                  border: `1px solid ${token.colorBorder}`,
                  borderRadius: token.borderRadius,
                  backgroundColor: token.colorBgLayout,
                }}
              >
                <Flex align="center" justify="space-between" gap={token.paddingSM}>
                  <Space size={6}>
                    <Tag style={{ marginInlineEnd: 0 }}>Size {r.size}</Tag>
                    <Typography.Text strong>
                      {r.originalTotal} → {r.total} {unitLabel}
                    </Typography.Text>
                  </Space>
                </Flex>
                <Typography.Text
                  type="secondary"
                  style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                >
                  Lý do: {r.decreaseReason.trim()}
                </Typography.Text>
              </div>
            ))}
          </Flex>
        </Flex>
      </Modal>

      {/* AC 3.1.3 AC4.6 & Mô tả 4.4: Dialog thành công kèm danh sách size đã thay đổi */}
      <Modal
        open={successDialog.open}
        title={
          <Space>
            <CheckCircleOutlined style={{ color: token.colorSuccess }} />
            <span>{MESSAGES.costumes.inventorySetup.successTitle}</span>
          </Space>
        }
        onCancel={() => {
          setSuccessDialog({ open: false, changes: [] });
          navigate('/admin/costumes', { replace: true });
        }}
        maskClosable={false}
        footer={
          <Button
            type="primary"
            onClick={() => {
              setSuccessDialog({ open: false, changes: [] });
              navigate('/admin/costumes', { replace: true });
            }}
          >
            {MESSAGES.common.close}
          </Button>
        }
      >
        <Flex vertical gap={token.paddingSM}>
          <Typography.Text>{MESSAGES.costumes.inventorySetup.successDesc}</Typography.Text>
          {successDialog.changes.length > 0 && (
            <Flex vertical gap={6}>
              {successDialog.changes.map((chg) => (
                <div
                  key={`${chg.action}-${chg.size}`}
                  style={{
                    padding: `${token.paddingXS}px ${token.paddingSM}px`,
                    borderRadius: token.borderRadius,
                    backgroundColor: token.colorBgLayout,
                    border: `1px solid ${token.colorBorder}`,
                  }}
                >
                  <Typography.Text strong>Size {chg.size}: </Typography.Text>
                  <Typography.Text>
                    {chg.action === 'ADD'
                      ? `Thêm mới (0 → ${chg.newTotal} ${unitLabel})`
                      : chg.action === 'DELETE'
                        ? `Đã xóa (${chg.oldTotal} → 0 ${unitLabel})`
                        : `${chg.oldTotal} → ${chg.newTotal} ${unitLabel}`}
                  </Typography.Text>
                  {chg.reason && (
                    <Typography.Text
                      type="secondary"
                      style={{ display: 'block', fontSize: token.fontSizeSM }}
                    >
                      Lý do giảm: {chg.reason}
                    </Typography.Text>
                  )}
                </div>
              ))}
            </Flex>
          )}
        </Flex>
      </Modal>
    </Flex>
  );
}
