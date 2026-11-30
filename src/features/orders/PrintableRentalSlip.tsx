import dayjs from 'dayjs';
import { MESSAGES } from '@/constants/messages';
import type { RentalOrderRecord } from '@/types/handover';
import { DATE_DISPLAY_FORMAT, formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

export interface PrintableRentalSlipProps {
  order: RentalOrderRecord;
}

/**
 * 4.3.6 – Mẫu in khổ A4 "PHIẾU THUÊ VÀ GIAO NHẬN TRANG PHỤC":
 * - Phần A: Điền sẵn mã đơn, ngày lập, khách hàng, địa chỉ/hình thức nhận, thời điểm nhận/trả, bảng trang phục, khối tiền.
 * - Phần B: Xác nhận giao (điền sẵn danh sách trang phục và hình thức giao; để trống SL thực giao, tình trạng, giờ, chữ ký).
 * - Phần C: Xác nhận nhận lại (điền sẵn danh sách trang phục và SL phải trả; để trống tình trạng 4 mức, kết quả, chữ ký).
 * Ẩn trên màn hình, chỉ hiển thị khi gọi window.print() (CSS @media print trong src/index.css).
 */
export function PrintableRentalSlip({ order }: PrintableRentalSlipProps) {
  const isAtStore = order.pickupMethod === 'AT_STORE';
  const rentalAfterDiscount = order.rentalSubtotal - order.discount;
  const printDate = dayjs().format(DATE_DISPLAY_FORMAT);

  return (
    <div className="print-only-slip">
      {/* Tiêu đề & Mã đơn */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 8,
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{MESSAGES.brand.name}</div>
          <div>
            {MESSAGES.brand.address} · ĐT: {MESSAGES.brand.hotline}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div>
            <strong>Mã phiếu / Mã đơn:</strong> {order.orderCode}
          </div>
          <div>
            <strong>Ngày lập:</strong> {printDate}
          </div>
        </div>
      </div>

      <h2
        style={{
          textAlign: 'center',
          fontSize: 16,
          margin: '6px 0 10px',
          textTransform: 'uppercase',
        }}
      >
        PHIẾU THUÊ VÀ GIAO NHẬN TRANG PHỤC
      </h2>

      {/* PHẦN A: THÔNG TIN KHÁCH HÀNG, ĐƠN THUÊ VÀ THANH TOÁN */}
      <div style={{ fontWeight: 700, marginBottom: 4 }}>
        PHẦN A. THÔNG TIN ĐƠN THUÊ VÀ THANH TOÁN
      </div>
      <table>
        <tbody>
          <tr>
            <td style={{ width: '50%' }}>
              <strong>Khách hàng:</strong> {order.customerName} ({order.customerCode})
            </td>
            <td style={{ width: '50%' }}>
              <strong>Số điện thoại:</strong> {order.customerPhone}
            </td>
          </tr>
          <tr>
            <td>
              <strong>Người nhận:</strong> {order.receiverName} ({order.receiverPhone})
            </td>
            <td>
              <strong>Hình thức nhận:</strong>{' '}
              {isAtStore ? '☑ Tại cửa hàng   ☐ Giao ship' : '☐ Tại cửa hàng   ☑ Giao ship'}
            </td>
          </tr>
          <tr>
            <td colSpan={2}>
              <strong>Địa chỉ nhận:</strong>{' '}
              {isAtStore ? 'Nhận tại cửa hàng' : order.deliveryAddress ?? '—'}
            </td>
          </tr>
          <tr>
            <td>
              <strong>Ngày giờ nhận dự kiến:</strong> {formatDateTime(order.expectedPickupAt)}
            </td>
            <td>
              <strong>Ngày giờ trả dự kiến:</strong> {formatDateTime(order.expectedReturnAt)}
            </td>
          </tr>
        </tbody>
      </table>

      <table>
        <thead>
          <tr>
            <th style={{ width: 36, textAlign: 'center' }}>STT</th>
            <th>Tên trang phục / phụ kiện</th>
            <th style={{ width: 64, textAlign: 'center' }}>Size</th>
            <th style={{ width: 46, textAlign: 'center' }}>SL</th>
            <th style={{ width: 96, textAlign: 'right' }}>Đơn giá/ngày</th>
            <th style={{ width: 104, textAlign: 'right' }}>
              Thành tiền ({order.rentalDays} ngày)
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, idx) => (
            <tr key={item.id}>
              <td style={{ textAlign: 'center' }}>{idx + 1}</td>
              <td>
                {item.costumeName} ({item.costumeCode})
              </td>
              <td style={{ textAlign: 'center' }}>{item.size}</td>
              <td style={{ textAlign: 'center' }}>{item.quantity}</td>
              <td style={{ textAlign: 'right' }}>{formatVndNumber(item.unitPricePerDay)} đ</td>
              <td style={{ textAlign: 'right' }}>
                {formatVndNumber(item.unitPricePerDay * item.quantity * order.rentalDays)} đ
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <table>
        <tbody>
          <tr>
            <td style={{ width: '50%' }}>
              <strong>Tổng tiền thuê{order.discount > 0 ? ' (sau chiết khấu)' : ''}:</strong>{' '}
              {formatVndNumber(rentalAfterDiscount)} đ
              {order.discount > 0
                ? ` (đã giảm ${formatVndNumber(order.discount)} đ)`
                : ''}
            </td>
            <td style={{ width: '50%' }}>
              <strong>Tiền cọc trang phục (bảo đảm):</strong>{' '}
              {formatVndNumber(order.securityDeposit)} đ
            </td>
          </tr>
          <tr>
            <td>
              <strong>Tiền xác nhận đặt thuê / Đã thu:</strong>{' '}
              {formatVndNumber(order.paidAmount)} đ
            </td>
            <td>
              <strong>Số tiền còn phải thanh toán:</strong>{' '}
              {formatVndNumber(order.remainingAmount)} đ
            </td>
          </tr>
          <tr>
            <td colSpan={2}>
              <strong>Ghi chú:</strong>
              <span style={{ display: 'inline-block', minWidth: 320 }} />
            </td>
          </tr>
        </tbody>
      </table>

      {/* PHẦN B: XÁC NHẬN GIAO TRANG PHỤC (ĐIỀN TAY) */}
      <div style={{ fontWeight: 700, marginTop: 10, marginBottom: 4 }}>
        PHẦN B. XÁC NHẬN GIAO TRANG PHỤC (Điền tay khi bàn giao)
      </div>
      <div style={{ marginBottom: 4 }}>
        <strong>Hình thức giao:</strong>{' '}
        {isAtStore
          ? '☑ Khách nhận tại cửa hàng   ☐ Bàn giao đơn vị vận chuyển'
          : '☐ Khách nhận tại cửa hàng   ☑ Bàn giao đơn vị vận chuyển'}
      </div>
      <table>
        <thead>
          <tr>
            <th style={{ width: 34, textAlign: 'center' }}>STT</th>
            <th>Tên trang phục / phụ kiện</th>
            <th style={{ width: 52, textAlign: 'center' }}>Size</th>
            <th style={{ width: 58, textAlign: 'center' }}>SL đặt</th>
            <th style={{ width: 64, textAlign: 'center' }}>SL giao</th>
            <th>Tình trạng lúc giao &amp; phụ kiện kèm</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, idx) => (
            <tr key={`b-${item.id}`}>
              <td style={{ textAlign: 'center' }}>{idx + 1}</td>
              <td>{item.costumeName}</td>
              <td style={{ textAlign: 'center' }}>{item.size}</td>
              <td style={{ textAlign: 'center' }}>{item.quantity}</td>
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginBottom: 8 }}>
        Ngày giờ giao thực tế: ...../...../.......... ......:...... &nbsp;|&nbsp; Số CCCD (nếu đối
        chiếu): ....................................
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          marginBottom: 14,
          textAlign: 'center',
        }}
      >
        <div>
          <strong>Người giao (Kho)</strong>
          <div style={{ height: 34 }} />
          <div>(Ký, ghi rõ họ tên)</div>
        </div>
        <div>
          <strong>Người nhận / Khách hàng</strong>
          <div style={{ height: 34 }} />
          <div>(Ký, ghi rõ họ tên)</div>
        </div>
      </div>

      {/* PHẦN C: XÁC NHẬN NHẬN LẠI TRANG PHỤC (ĐIỀN TAY) */}
      <div style={{ fontWeight: 700, marginTop: 8, marginBottom: 4 }}>
        PHẦN C. XÁC NHẬN NHẬN LẠI TRANG PHỤC (Điền tay khi khách trả)
      </div>
      <table>
        <thead>
          <tr>
            <th style={{ width: 34, textAlign: 'center' }}>STT</th>
            <th>Tên trang phục / phụ kiện</th>
            <th style={{ width: 52, textAlign: 'center' }}>Size</th>
            <th style={{ width: 58, textAlign: 'center' }}>SL trả</th>
            <th style={{ width: 64, textAlign: 'center' }}>Thực nhận</th>
            <th>Tình trạng (☐ Bình thường ☐ Bẩn nhẹ ☐ Có hư hỏng ☐ Thiếu phụ kiện) &amp; Ghi chú</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, idx) => (
            <tr key={`c-${item.id}`}>
              <td style={{ textAlign: 'center' }}>{idx + 1}</td>
              <td>{item.costumeName}</td>
              <td style={{ textAlign: 'center' }}>{item.size}</td>
              <td style={{ textAlign: 'center' }}>{item.quantity}</td>
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginBottom: 4 }}>
        Ngày giờ trả thực tế: ...../...../.......... ......:...... &nbsp;|&nbsp; Kết quả trả: ☐ Đúng
        hạn &nbsp; ☐ Trả muộn
      </div>
      <div style={{ marginBottom: 8 }}>
        Mô tả hư hỏng / mất mát (nếu có):
        ....................................................................................................
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          textAlign: 'center',
        }}
      >
        <div>
          <strong>Nhân viên nhận lại (Kho)</strong>
          <div style={{ height: 34 }} />
          <div>(Ký, ghi rõ họ tên)</div>
        </div>
        <div>
          <strong>Xác nhận của Khách hàng (khi có hư hỏng/mất)</strong>
          <div style={{ height: 34 }} />
          <div>(Ký, ghi rõ họ tên)</div>
        </div>
      </div>
    </div>
  );
}
