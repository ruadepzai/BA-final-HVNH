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
  Tooltip,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircleOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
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
import type { CostumeListItemView } from '@/types/costume';

interface EditableSizeRow {
  rowKey: string;
  id?: string;
  size: string;
  total: number | null;
  originalTotal: number | null;
  committedMin: number; // Đang giữ chỗ + Đã để riêng + Đang cho thuê
  processingCount: number;
  isNew: boolean;
}

/**
 * 3.1.4 – Màn hình Thiết lập tổng số lượng theo mẫu và size (NV Kho & Trưởng BP Kho).
 * - Khai báo size mới (ComboBox gợi ý + nhập tự do) hoặc điều chỉnh tổng số lượng.
 * - Khi giảm tổng số lượng ở bất kỳ size nào: tự động bật ô bắt buộc "Lý do giảm số lượng" (<= 500 ký tự)
 *   và chặn giảm thấp hơn tổng (Đang giữ chỗ + Đã để riêng + Đang cho thuê).
 */
export default function CostumeInventorySetupPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { staffUser, hasStaffPermission } = useAuth();
  const canEditOrDeleteExisting = hasStaffPermission('EDIT_COSTUME_INFO');

  const [costume, setCostume] = useState<CostumeListItemView | null>(null);
  const [initialExistingCount, setInitialExistingCount] = useState(0);
  const [rows, setRows] = useState<EditableSizeRow[]>([]);
  const [decreaseReason, setDecreaseReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);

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
            isNew: false,
          })),
        );
        setDecreaseReason('');
        setFieldErrors({});
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [staffUser, id]);

  const hasAnyDecrease = useMemo(
    () =>
      rows.some(
        (r) =>
          !r.isNew &&
          r.originalTotal !== null &&
          r.total !== null &&
          r.total < r.originalTotal,
      ),
    [rows],
  );

  const isEditMode = initialExistingCount > 0;
  const currentExistingCount = useMemo(
    () => rows.filter((r) => !r.isNew).length,
    [rows],
  );
  const hasDeletedExisting = currentExistingCount < initialExistingCount;

  const isDirty = useMemo(() => {
    if (rows.some((r) => r.isNew)) return true;
    if (hasDeletedExisting) return true;
    if (rows.some((r) => r.total !== r.originalTotal)) return true;
    if (decreaseReason.trim() !== '') return true;
    return false;
  }, [rows, decreaseReason, hasDeletedExisting]);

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
      prev.map((row, idx) => (idx === index ? { ...row, total: nextTotal } : row)),
    );
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[`row_${index}_total`];
      return next;
    });
  };

  const handleSave = async () => {
    if (!staffUser || !costume) return;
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
    }

    if (hasAnyDecrease) {
      const trimmedReason = decreaseReason.trim();
      if (!trimmedReason) {
        nextErrors.decreaseReason = MESSAGES.costumes.inventorySetup.decreaseReasonRequired;
      } else if (trimmedReason.length > MAX_DECREASE_REASON_LENGTH) {
        nextErrors.decreaseReason = MESSAGES.costumes.inventorySetup.decreaseReasonMaxLength;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await saveCostumeInventorySetup(
        staffUser.id,
        costume.id,
        rows.map((r) => ({
          id: r.id,
          size: r.size.trim(),
          total: r.total ?? 0,
        })),
        decreaseReason,
      );
      setSuccessOpen(true);
    } catch (err) {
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
      width: 180,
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
      width: 180,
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
      width: 130,
      render: (val: number) => (
        <Typography.Text type="secondary">
          {val} {unitLabel}
        </Typography.Text>
      ),
    },
    {
      title: MESSAGES.costumes.inventorySetup.availableColumn,
      key: 'available',
      width: 130,
      render: (_, record) => {
        if (record.total === null) {
          return <Typography.Text type="secondary">—</Typography.Text>;
        }
        const available = record.total - record.committedMin - record.processingCount;
        const color =
          available > 0
            ? token.colorSuccess
            : available < 0
              ? token.colorError
              : token.colorTextSecondary;
        return (
          <Typography.Text strong style={{ color }}>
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
        if (!canEditOrDeleteExisting) return null;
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
          {
            title: isEditMode
              ? MESSAGES.costumes.breadcrumbInventoryEdit
              : MESSAGES.costumes.breadcrumbInventorySetup,
          },
        ]}
      />

      <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
        {isEditMode
          ? MESSAGES.costumes.inventorySetup.editTitle(costume.code)
          : MESSAGES.costumes.inventorySetup.title(costume.code)}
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
            locale={{
              emptyText: (
                <EmptyState message={MESSAGES.costumes.inventorySetup.emptyRows} />
              ),
            }}
          />

          {/* Ô nhập Lý do giảm số lượng: chỉ hiện và bắt buộc khi có dòng giảm SL */}
          {hasAnyDecrease && (
            <div>
              <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                {MESSAGES.costumes.inventorySetup.decreaseReasonLabel}{' '}
                <Typography.Text type="danger">*</Typography.Text>
              </Typography.Text>
              <Input.TextArea
                rows={3}
                showCount
                maxLength={MAX_DECREASE_REASON_LENGTH}
                value={decreaseReason}
                status={fieldErrors.decreaseReason ? 'error' : undefined}
                placeholder={MESSAGES.costumes.inventorySetup.decreaseReasonPlaceholder}
                onChange={(e) => {
                  setDecreaseReason(e.target.value);
                  setFieldErrors((prev) => {
                    const next = { ...prev };
                    delete next.decreaseReason;
                    return next;
                  });
                }}
              />
              {fieldErrors.decreaseReason && (
                <Typography.Text
                  type="danger"
                  style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                >
                  {fieldErrors.decreaseReason}
                </Typography.Text>
              )}
            </div>
          )}

          <Flex justify="end" gap={token.paddingSM}>
            <Button type="default" onClick={handleRequestExit} disabled={submitting}>
              {MESSAGES.common.back}
            </Button>
            <Button type="primary" loading={submitting} onClick={() => void handleSave()}>
              {isEditMode
                ? MESSAGES.costumes.inventorySetup.saveEditButton
                : MESSAGES.costumes.inventorySetup.saveButton}
            </Button>
          </Flex>
        </Flex>
      </Card>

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

      <Modal
        open={successOpen}
        title={
          <Space>
            <CheckCircleOutlined style={{ color: token.colorSuccess }} />
            <span>{MESSAGES.costumes.inventorySetup.successTitle}</span>
          </Space>
        }
        onCancel={() => {
          setSuccessOpen(false);
          navigate('/admin/costumes', { replace: true });
        }}
        maskClosable={false}
        footer={
          <Button
            type="primary"
            onClick={() => {
              setSuccessOpen(false);
              navigate('/admin/costumes', { replace: true });
            }}
          >
            {MESSAGES.common.close}
          </Button>
        }
      >
        <Typography.Text>{MESSAGES.costumes.inventorySetup.successDesc}</Typography.Text>
      </Modal>
    </Flex>
  );
}
