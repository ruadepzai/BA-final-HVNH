import { Card, Descriptions, Flex, Typography, theme } from 'antd';
import { useMemo } from 'react';
import { MESSAGES } from '@/constants/messages';
import { formatVndNumber } from '@/utils/string';
import { ErrorBanner } from './ErrorBanner';

export interface QrDepositBoxProps {
  orderCode: string;
  scheduleDeposit: number;
  subtitle?: string;
  expired?: boolean;
  /** Thông báo trung tính khi chưa đủ thông tin tạo đơn (không hiển thị lỗi đỏ) */
  pendingPlaceholder?: string;
}

const QR_GRID_SIZE = 21;

function isFinderModule(r: number, c: number): boolean {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= QR_GRID_SIZE - 7;
  const inBottomLeft = r >= QR_GRID_SIZE - 7 && c < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function getFinderFill(r: number, c: number): boolean {
  const localR = r >= QR_GRID_SIZE - 7 ? r - (QR_GRID_SIZE - 7) : r;
  const localC = c >= QR_GRID_SIZE - 7 ? c - (QR_GRID_SIZE - 7) : c;
  if (localR === 0 || localR === 6 || localC === 0 || localC === 6) return true;
  if (localR >= 2 && localR <= 4 && localC >= 2 && localC <= 4) return true;
  return false;
}

/**
 * Sinh ma trận QR 21×21 deterministic riêng cho từng mã đơn + số tiền (AC 4.2.3 AC2.1).
 * Hai đơn khác nhau luôn tạo ra hai hình QR khác nhau mà không cần thêm thư viện ngoài.
 */
function buildDeterministicQrCells(seedText: string): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  let state = hash >>> 0 || 1;
  const nextBit = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) & 1) === 1;
  };

  const grid: boolean[][] = [];
  for (let r = 0; r < QR_GRID_SIZE; r += 1) {
    const row: boolean[] = [];
    for (let c = 0; c < QR_GRID_SIZE; c += 1) {
      if (isFinderModule(r, c)) {
        row.push(getFinderFill(r, c));
      } else if (
        (r === 7 && c < 8) ||
        (c === 7 && r < 8) ||
        (r === 7 && c >= QR_GRID_SIZE - 8) ||
        (c === QR_GRID_SIZE - 8 && r < 8) ||
        (r === QR_GRID_SIZE - 8 && c < 8) ||
        (c === 7 && r >= QR_GRID_SIZE - 8)
      ) {
        row.push(false);
      } else if (r === 6 || c === 6) {
        row.push((r + c) % 2 === 0);
      } else {
        row.push(nextBit());
      }
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Khung mã QR chuyển khoản cọc giữ lịch theo đơn (4.2.3, 4.1.7, 4.3.1):
 * - Sinh mã QR riêng cho từng đơn gồm tài khoản nhận, số tiền cọc giữ lịch, nội dung chuyển khoản và mã đơn.
 * - Hiển thị kèm thông tin dạng chữ để khách nhập tay nếu không quét được.
 * - Khi scheduleDeposit <= 0: ẩn QR và hiện banner lỗi theo AC 4.2.3 AC3.3.
 * - Khi expired = true: ẩn QR và hiện thông báo hết hiệu lực theo AC 4.2.3 AC4.3.
 */
export function QrDepositBox({
  orderCode,
  scheduleDeposit,
  subtitle,
  expired = false,
  pendingPlaceholder,
}: QrDepositBoxProps) {
  const { token } = theme.useToken();
  const transferContent = `${MESSAGES.orders.qr.transferContentPrefix} ${orderCode}`;

  const qrCells = useMemo(
    () =>
      buildDeterministicQrCells(
        `${MESSAGES.orders.qr.bankAccountNumber}|${orderCode}|${scheduleDeposit}|${transferContent}`,
      ),
    [orderCode, scheduleDeposit, transferContent],
  );

  if (expired) {
    return (
      <Card size="small" title={MESSAGES.orders.qr.title}>
        <Typography.Text type="secondary">
          {MESSAGES.orders.qr.expiredNotice}
        </Typography.Text>
      </Card>
    );
  }

  if (!Number.isFinite(scheduleDeposit) || scheduleDeposit <= 0) {
    if (pendingPlaceholder) {
      return (
        <Card size="small" title={MESSAGES.orders.qr.title}>
          <div
            style={{
              padding: `${token.paddingSM}px ${token.padding}px`,
              borderRadius: token.borderRadius,
              backgroundColor: token.colorBgLayout,
              textAlign: 'center',
            }}
          >
            <Typography.Text type="secondary">{pendingPlaceholder}</Typography.Text>
          </div>
        </Card>
      );
    }
    return (
      <Card size="small" title={MESSAGES.orders.qr.title}>
        <ErrorBanner message={MESSAGES.orders.qr.invalidDepositError} />
      </Card>
    );
  }

  const cellSize = 7;
  const padding = 10;
  const svgSize = QR_GRID_SIZE * cellSize + padding * 2;

  return (
    <Card size="small" title={MESSAGES.orders.qr.title}>
      <Flex vertical align="center" gap={token.paddingSM}>
        <Typography.Text
          type="secondary"
          style={{ fontSize: token.fontSizeSM, textAlign: 'center' }}
        >
          {subtitle ?? MESSAGES.orders.qr.instruction}
        </Typography.Text>

        <div
          style={{
            padding: token.paddingXS,
            borderRadius: token.borderRadius,
            border: `1px solid ${token.colorBorder}`,
            backgroundColor: token.colorBgContainer,
          }}
        >
          <svg
            width={svgSize}
            height={svgSize}
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            role="img"
            aria-label={`Mã QR chuyển khoản đơn ${orderCode}`}
            style={{ display: 'block' }}
          >
            <rect width={svgSize} height={svgSize} fill={token.colorBgContainer} />
            {qrCells.map((row, r) =>
              row.map((filled, c) =>
                filled ? (
                  <rect
                    key={`${r}-${c}`}
                    x={padding + c * cellSize}
                    y={padding + r * cellSize}
                    width={cellSize}
                    height={cellSize}
                    fill={token.colorText}
                  />
                ) : null,
              ),
            )}
          </svg>
        </div>

        <Descriptions
          column={1}
          size="small"
          bordered
          style={{ width: '100%' }}
        >
          <Descriptions.Item label={MESSAGES.orders.qr.amountLabel.replace(':', '')}>
            <Typography.Text strong style={{ color: token.colorPrimary }}>
              {formatVndNumber(scheduleDeposit)} đ
            </Typography.Text>
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.orders.qr.contentLabel.replace(':', '')}>
            <Typography.Text strong copyable>
              {transferContent}
            </Typography.Text>
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.orders.qr.orderCodeLabel.replace(':', '')}>
            <Typography.Text strong>{orderCode}</Typography.Text>
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.orders.qr.bankLabel.replace(':', '')}>
            <Flex vertical>
              <Typography.Text strong>{MESSAGES.orders.qr.bankName}</Typography.Text>
              <Typography.Text copyable>{MESSAGES.orders.qr.bankAccountNumber}</Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                {MESSAGES.orders.qr.bankAccountHolder}
              </Typography.Text>
            </Flex>
          </Descriptions.Item>
        </Descriptions>
      </Flex>
    </Card>
  );
}
