export interface NotificationActionLink {
  label: string;
  targetPath: string;
}

export interface InternalNotificationItem {
  id: string;
  code: 'TB-N1' | 'TB-N2' | 'TB-N3';
  title: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  targetPath: string;
  dedupKey?: string;
  /** Dùng cho TB-N3: tách 2 đường dẫn lọc sẵn (đơn đến hạn trả hôm nay / đơn đến lấy ngày mai). */
  secondaryLinks?: NotificationActionLink[];
}

export interface CustomerNotificationItem {
  id: string;
  customerId: string;
  code: 'TB-K1' | 'TB-K2' | 'TB-K3' | 'TB-K4';
  title: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  targetPath: string;
  dedupKey?: string;
}
