import dayjs from 'dayjs';
import { MESSAGES } from '@/constants/messages';
import type { RentalOrderRecord } from '@/types/handover';
import { DATE_DISPLAY_FORMAT, formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

export interface PrintableRentalSlipProps {
  order: RentalOrderRecord;
}

/**
 * 4.3.6 – Mẫu in khổ A4 "PHIẾU THUÊ VÀ GIAO NHẬN TRANG PHỤC" bám sát biểu mẫu Figma:
 * - Phần A: Thông tin khách hàng và đơn thuê + bảng trang phục/phụ kiện + bảng tiền 4 cột + ghi chú.
 * - Phần B: Xác nhận giao trang phục (không ghi số CCCD).
 * - Phần C: Xác nhận nhận lại trang phục (không đặt ô tích ở tiêu đề; ô tích chọn nằm trong từng dòng sản phẩm).
 * Ẩn trên màn hình, chỉ hiển thị khi gọi window.print() (CSS @media print trong src/index.css).
 */
export function PrintableRentalSlip({ order }: PrintableRentalSlipProps) {
  const isAtStore = order.pickupMethod === 'AT_STORE';
  const rentalAfterDiscount = order.rentalSubtotal - order.discount;
  const printDate = dayjs().format(DATE_DISPLAY_FORMAT);

  const dottedLineStyle = {
    display: 'inline-block',
    borderBottom: '1px dotted currentColor',
    minWidth: 160,
    height: '1em',
    verticalAlign: 'baseline',
  } as const;

  return (
    <div className="print-only-slip">
      {/* Tiêu đề căn giữa đúng mẫu Figma */}
      <div style={{ textAlign: 'center', marginBottom: 10 }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: 13,
            textTransform: 'uppercase',
            letterSpacing: '0.03em',
          }}
        >
          {MESSAGES.brand.name}
        </div>
        <h2
          style={{
            fontSize: 15,
            fontWeight: 700,
            margin: '3px 0 4px',
            textTransform: 'uppercase',
          }}
        >
          PHIẾU THUÊ VÀ GIAO NHẬN TRANG PHỤC
        </h2>
        <div style={{ fontSize: 11 }}>
          Mã phiếu/đơn thuê: <strong>{order.orderCode}</strong>
          <span style={{ display: 'inline-block', width: 28 }} />
          Ngày lập: <strong>{printDate}</strong>
        </div>
      </div>

      {/* A. THÔNG TIN KHÁCH HÀNG VÀ ĐƠN THUÊ */}
      <div style={{ fontWeight: 700, marginBottom: 4, textTransform: 'uppercase' }}>
        A. THÔNG TIN KHÁCH HÀNG VÀ ĐƠN THUÊ
      </div>
      <table>
        <tbody>
          <tr>
            <td style={{ width: '18%' }}>Họ và tên khách</td>
            <td style={{ width: '34%' }}>
              <strong>{order.customerName}</strong>
            </td>
            <td style={{ width: '16%' }}>Số điện thoại</td>
            <td style={{ width: '32%' }}>
              <strong>{order.customerPhone}</strong>
            </td>
          </tr>
          <tr>
            <td>Địa chỉ nhận</td>
            <td>
              <strong>
                {isAtStore ? 'Tại cửa hàng' : (order.deliveryAddress ?? '—')}
              </strong>
            </td>
            <td>Hình thức nhận</td>
            <td>
              {isAtStore
                ? '☑ Tại cửa hàng   ☐ Giao ship'
                : '☐ Tại cửa hàng   ☑ Giao ship'}
            </td>
          </tr>
          <tr>
            <td>Ngày giờ nhận dự kiến</td>
            <td>
              <strong>{formatDateTime(order.expectedPickupAt)}</strong>
            </td>
            <td>Ngày giờ trả dự kiến</td>
            <td>
              <strong>{formatDateTime(order.expectedReturnAt)}</strong>
            </td>
          </tr>
        </tbody>
      </table>

      <table>
        <thead>
          <tr>
            <th style={{ width: 34, textAlign: 'center' }}>STT</th>
            <th>Tên trang phục/phụ kiện</th>
            <th style={{ width: 58, textAlign: 'center' }}>Size</th>
            <th style={{ width: 42, textAlign: 'center' }}>SL</th>
            <th style={{ width: 108, textAlign: 'right' }}>Đơn giá thuê</th>
            <th style={{ width: 104, textAlign: 'right' }}>Thành tiền</th>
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
              <td style={{ textAlign: 'right' }}>
                {formatVndNumber(item.unitPricePerDay)} đ/ngày
              </td>
              <td style={{ textAlign: 'right' }}>
                {formatVndNumber(item.unitPricePerDay * item.quantity * order.rentalDays)} đ
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <table>
        <thead>
          <tr>
            <th style={{ width: '25%', textAlign: 'center' }}>Tổng tiền thuê</th>
            <th style={{ width: '25%', textAlign: 'center' }}>
              Tiền xác nhận đặt thuê đã thu
            </th>
            <th style={{ width: '25%', textAlign: 'center' }}>
              Tiền cọc trang phục đi thuê
            </th>
            <th style={{ width: '25%', textAlign: 'center' }}>
              Số tiền còn phải thanh toán
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ textAlign: 'center', fontWeight: 700 }}>
              {formatVndNumber(rentalAfterDiscount)} đ
            </td>
            <td style={{ textAlign: 'center', fontWeight: 700 }}>
              {formatVndNumber(order.paidAmount)} đ
            </td>
            <td style={{ textAlign: 'center', fontWeight: 700 }}>
              {formatVndNumber(order.securityDeposit)} đ
            </td>
            <td style={{ textAlign: 'center', fontWeight: 700 }}>
              {formatVndNumber(order.remainingAmount)} đ
            </td>
          </tr>
        </tbody>
      </table>

      <div style={{ margin: '4px 0 10px' }}>
        Ghi chú:{' '}
        <span style={{ ...dottedLineStyle, width: 'calc(100% - 60px)' }} />
      </div>

      {/* B. XÁC NHẬN GIAO TRANG PHỤC (NHÂN VIÊN KHO/GIAO NHẬN) */}
      <div style={{ fontWeight: 700, marginBottom: 4, textTransform: 'uppercase' }}>
        B. XÁC NHẬN GIAO TRANG PHỤC (NHÂN VIÊN KHO/GIAO NHẬN)
      </div>
      <table>
        <thead>
          <tr>
            <th style={{ width: 34, textAlign: 'center' }}>STT</th>
            <th>Tên trang phục/phụ kiện</th>
            <th style={{ width: 88, textAlign: 'center' }}>SL thực giao</th>
            <th style={{ width: '38%' }}>Tình trạng lúc giao / phụ kiện đi kèm</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, idx) => (
            <tr key={`b-${item.id}`}>
              <td style={{ textAlign: 'center' }}>{idx + 1}</td>
              <td>
                {item.costumeName} ({item.costumeCode})
              </td>
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginBottom: 4 }}>
        Ngày, giờ giao thực tế:{' '}
        <span style={{ ...dottedLineStyle, minWidth: 220 }} />
      </div>
      <div style={{ marginBottom: 6 }}>
        Hình thức:{' '}
        {isAtStore
          ? '☑ Khách nhận tại cửa hàng     ☐ Bàn giao đơn vị vận chuyển'
          : '☐ Khách nhận tại cửa hàng     ☑ Bàn giao đơn vị vận chuyển'}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px 24px',
          marginBottom: 12,
        }}
      >
        <div>
          Người giao: <span style={dottedLineStyle} />
        </div>
        <div>
          Người nhận/xác nhận: <span style={dottedLineStyle} />
        </div>
        <div>
          Chữ ký người giao: <span style={dottedLineStyle} />
        </div>
        <div>
          Chữ ký người nhận: <span style={dottedLineStyle} />
        </div>
      </div>

      {/* C. XÁC NHẬN NHẬN LẠI TRANG PHỤC (NHÂN VIÊN KHO/GIAO NHẬN) */}
      <div style={{ fontWeight: 700, marginBottom: 4, textTransform: 'uppercase' }}>
        C. XÁC NHẬN NHẬN LẠI TRANG PHỤC (NHÂN VIÊN KHO/GIAO NHẬN)
      </div>
      <table>
        <thead>
          <tr>
            <th style={{ width: 34, textAlign: 'center' }}>STT</th>
            <th>Tên trang phục/phụ kiện</th>
            <th style={{ width: 72, textAlign: 'center' }}>SL phải trả</th>
            <th style={{ width: 72, textAlign: 'center' }}>SL thực nhận</th>
            <th style={{ width: '38%' }}>Tình trạng khi trả / ghi chú</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, idx) => (
            <tr key={`c-${item.id}`}>
              <td style={{ textAlign: 'center' }}>{idx + 1}</td>
              <td>
                {item.costumeName} ({item.costumeCode})
              </td>
              <td style={{ textAlign: 'center' }}>{item.quantity}</td>
              <td />
              <td>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '2px 8px',
                    marginBottom: 4,
                  }}
                >
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <input type="checkbox" /> Bình thường
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <input type="checkbox" /> Bẩn nhẹ
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <input type="checkbox" /> Có hư hỏng
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <input type="checkbox" /> Thiếu phụ kiện
                  </label>
                </div>
                <div>
                  Ghi chú: <span style={{ ...dottedLineStyle, minWidth: 120 }} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '4px 24px',
          marginBottom: 4,
        }}
      >
        <div>
          Ngày/giờ trả dự kiến: <strong>{formatDateTime(order.expectedReturnAt)}</strong>
        </div>
        <div>
          Ngày/giờ trả thực tế: <span style={dottedLineStyle} />
        </div>
      </div>

      <div style={{ marginBottom: 6 }}>
        Kết quả khi trả:&nbsp;
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 12 }}>
          <input type="checkbox" /> Đúng hạn
        </label>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <input type="checkbox" /> Trả muộn
        </label>{' '}
        <span style={{ ...dottedLineStyle, minWidth: 180 }} /> ngày/giờ
      </div>

      <div style={{ marginBottom: 4 }}>
        Nếu hư hỏng/thiếu đồ, mô tả cụ thể (tên món, vị trí lỗi, mức độ, phụ kiện thiếu):
      </div>
      <div style={{ borderBottom: '1px dotted currentColor', height: 18, marginBottom: 4 }} />
      <div style={{ borderBottom: '1px dotted currentColor', height: 18, marginBottom: 10 }} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px 24px',
        }}
      >
        <div>
          Người nhận lại: <span style={dottedLineStyle} />
        </div>
        <div>
          Chữ ký nhân viên: <span style={dottedLineStyle} />
        </div>
        <div>
          Khách hàng xác nhận (nếu có mặt): <span style={{ ...dottedLineStyle, minWidth: 110 }} />
        </div>
        <div>
          Chữ ký: <span style={dottedLineStyle} />
        </div>
      </div>
    </div>
  );
}
