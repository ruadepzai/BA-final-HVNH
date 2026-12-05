import {
  Button,
  Descriptions,
  Flex,
  Image,
  Modal,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PictureOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { DataTable, EmptyState } from '@/components';
import { COSTUME_CATEGORY_LABELS, getCostumeUnitLabel } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { getCostumeInventoryHistorySync } from '@/services/costumeService';
import type { AuditLogEntry } from '@/types/auditLog';
import type { CostumeListItemView, CostumeSizeInventory } from '@/types/costume';
import { formatAuditTimestamp } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

export interface CostumeDetailModalProps {
  open: boolean;
  costume: CostumeListItemView | null;
  onClose: () => void;
}

/**
 * 3.1.8 AC5 – Modal Xem chi tiết mẫu trang phục (chế độ chỉ đọc):
 * Hiển thị bộ ảnh 1–5 ảnh (chuyển đổi & phóng to), thông tin chung, giá thuê, mức cọc, mô tả,
 * và bảng tình trạng số lượng theo từng Size để nhân viên tư vấn khách.
 */
export function CostumeDetailModal({
  open,
  costume,
  onClose,
}: CostumeDetailModalProps) {
  const { token } = theme.useToken();
  const { staffUser } = useAuth();
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [costume?.id, open]);

  if (!costume) return null;

  const activeImage = costume.images[selectedIndex] ?? costume.images[0];
  const unitLabel = getCostumeUnitLabel(costume.category, costume.name);
  // AC 3.1.6 AC5.1: Khối "Lịch sử điều chỉnh số lượng" chỉ hiển thị với Trưởng bộ phận Kho và Chủ cửa hàng
  const canViewAdjustmentHistory =
    staffUser?.role === 'OWNER' ||
    (staffUser?.role === 'DEPARTMENT_HEAD' && staffUser?.department === 'WAREHOUSE_DELIVERY');
  const adjustmentHistory =
    open && canViewAdjustmentHistory ? getCostumeInventoryHistorySync(costume.code) : [];

  const historyColumns: ColumnsType<AuditLogEntry> = [
    {
      title: MESSAGES.auditLogs.columns.timestamp,
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 145,
      render: (iso: string) => formatAuditTimestamp(iso),
    },
    {
      title: MESSAGES.auditLogs.columns.actor,
      key: 'actor',
      width: 190,
      render: (_, record) => `${record.actorName} (${record.actorCode})`,
    },
    {
      title: MESSAGES.auditLogs.columns.content,
      dataIndex: 'content',
      key: 'content',
    },
  ];

  const sizeColumns: ColumnsType<CostumeSizeInventory> = [
    {
      title: MESSAGES.costumes.columns.size,
      dataIndex: 'size',
      key: 'size',
      width: 90,
      render: (size: string) => <Tag>{size}</Tag>,
    },
    {
      title: MESSAGES.costumes.columns.total,
      dataIndex: 'total',
      key: 'total',
      align: 'right',
      render: (val: number) => <Typography.Text strong>{val}</Typography.Text>,
    },
    {
      title: MESSAGES.costumes.columns.available,
      dataIndex: 'available',
      key: 'available',
      align: 'right',
      render: (val: number) =>
        val > 0 ? (
          <Typography.Text strong style={{ color: token.colorSuccess }}>
            {val}
          </Typography.Text>
        ) : (
          <Tag
            style={{
              backgroundColor: token.colorError,
              color: token.colorWhite,
              border: 'none',
              marginInlineEnd: 0,
            }}
          >
            0 ({MESSAGES.costumes.outOfAvailableBadge})
          </Tag>
        ),
    },
    {
      title: MESSAGES.costumes.columns.held,
      dataIndex: 'held',
      key: 'held',
      align: 'right',
    },
    {
      title: MESSAGES.costumes.columns.reserved,
      dataIndex: 'reserved',
      key: 'reserved',
      align: 'right',
    },
    {
      title: MESSAGES.costumes.columns.renting,
      dataIndex: 'renting',
      key: 'renting',
      align: 'right',
    },
    {
      title: MESSAGES.costumes.columns.processing,
      dataIndex: 'processing',
      key: 'processing',
      align: 'right',
    },
  ];

  return (
    <Modal
      open={open}
      title={`${MESSAGES.costumes.detail.title} – ${costume.code}`}
      onCancel={onClose}
      width={860}
      destroyOnHidden
      footer={
        <Button type="primary" onClick={onClose}>
          {MESSAGES.common.close}
        </Button>
      }
    >
      <Flex vertical gap={token.paddingLG} style={{ marginTop: token.paddingSM }}>
        <Flex wrap gap={token.paddingLG} align="flex-start">
          {/* Khu vực hiển thị ảnh mẫu (Image Gallery 1–5 ảnh) */}
          <Flex vertical gap={token.paddingSM} style={{ width: 260, flexShrink: 0 }}>
            {activeImage ? (
              <Image
                src={activeImage.url}
                alt={costume.name}
                width={260}
                height={260}
                style={{
                  objectFit: 'cover',
                  borderRadius: token.borderRadius,
                  border: `1px solid ${token.colorBorder}`,
                }}
              />
            ) : (
              <Flex
                align="center"
                justify="center"
                style={{
                  width: 260,
                  height: 260,
                  borderRadius: token.borderRadius,
                  backgroundColor: token.colorBgContainerDisabled,
                  color: token.colorTextSecondary,
                }}
              >
                <PictureOutlined style={{ fontSize: 32 }} />
              </Flex>
            )}

            {costume.images.length > 1 && (
              <Flex gap={token.paddingSM} wrap>
                {costume.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    style={{
                      padding: 0,
                      border:
                        idx === selectedIndex
                          ? `2px solid ${token.colorPrimary}`
                          : `1px solid ${token.colorBorder}`,
                      borderRadius: token.borderRadius,
                      overflow: 'hidden',
                      cursor: 'pointer',
                      background: 'transparent',
                      width: 56,
                      height: 56,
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

          {/* Khối thông tin chung & giá thuê */}
          <div style={{ flex: 1, minWidth: 280 }}>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label={MESSAGES.costumes.columns.code}>
                <Typography.Text strong>{costume.code}</Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.costumes.columns.name}>
                <Typography.Text strong>{costume.name}</Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.costumes.columns.category}>
                {COSTUME_CATEGORY_LABELS[costume.category]}
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.costumes.columns.pricePerDay}>
                <Typography.Text strong style={{ color: token.colorPrimary }}>
                  {formatVndNumber(costume.pricePerDay)} đ/{unitLabel}/ngày
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.costumes.form.depositLabel}>
                <Typography.Text strong>
                  {formatVndNumber(costume.depositAmount)} đ/{unitLabel}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.costumes.form.descriptionLabel}>
                <Typography.Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                  {costume.description || MESSAGES.costumes.detail.noDescription}
                </Typography.Paragraph>
              </Descriptions.Item>
            </Descriptions>
          </div>
        </Flex>

        {/* Bảng số lượng theo từng Size */}
        <div>
          <Typography.Title
            level={4}
            style={{ margin: `0 0 ${token.paddingSM}px`, fontSize: token.fontSizeHeading4 }}
          >
            {MESSAGES.costumes.detail.sizeTableTitle}
          </Typography.Title>

          {costume.sizes.length === 0 ? (
            <EmptyState message={MESSAGES.costumes.detail.noSizesNotice} />
          ) : (
            <DataTable<CostumeSizeInventory>
              rowKey="id"
              columns={sizeColumns}
              dataSource={costume.sizes}
              size="small"
            />
          )}
        </div>

        {/* AC 3.1.3 AC4.7 & AC 3.1.6 AC5.1: Lịch sử điều chỉnh số lượng (chỉ Trưởng bộ phận Kho & Chủ cửa hàng) */}
        {canViewAdjustmentHistory && (
          <div>
            <Typography.Title
              level={4}
              style={{ margin: `0 0 ${token.paddingSM}px`, fontSize: token.fontSizeHeading4 }}
            >
              {MESSAGES.costumes.detail.historyTableTitle}
            </Typography.Title>

            {adjustmentHistory.length === 0 ? (
              <EmptyState message={MESSAGES.costumes.detail.noHistoryNotice} />
            ) : (
              <DataTable<AuditLogEntry>
                rowKey="id"
                columns={historyColumns}
                dataSource={adjustmentHistory}
                size="small"
              />
            )}
          </div>
        )}
      </Flex>
    </Modal>
  );
}
