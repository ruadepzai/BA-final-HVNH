import dayjs from 'dayjs';
import { APP_COLORS } from '@/theme/themeConfig';
import type { AuditLogEntry } from '@/types/auditLog';
import type { DepartmentCode, StaffRoleCode, StaffStatus } from '@/types/auth';
import type { CostumeModel, CostumeSizeInventory } from '@/types/costume';
import type { CustomerProfile } from '@/types/customer';
import type { RentalOrderRecord } from '@/types/handover';
import type {
  CustomerNotificationItem,
  InternalNotificationItem,
} from '@/types/notification';
import type {
  CancelRequestRecord,
  PaymentRecord,
  ReconciliationTransaction,
} from '@/types/payment';
import type { StaffAccount } from '@/types/staff';
import { isoFromNowHours, isoFromNowMinutes } from '@/utils/date';
import { calculateOrderPricing, calculateRentalDays } from '@/utils/pricing';
import { generateSalt, hashPasswordSync } from '@/utils/security';

export interface DemoAccountPreset {
  employeeCode: string;
  fullName: string;
  phone: string;
  demoPassword: string;
  department: DepartmentCode;
  role: StaffRoleCode;
  status: StaffStatus;
  scenarioTag?: string;
}

interface SeedStaffSpec {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  plainPassword: string;
  department: DepartmentCode;
  role: StaffRoleCode;
  status: StaffStatus;
  isTempPassword: boolean;
  tempOffsetHours: number | null;
  lockReason: string | null;
  createdOffsetHours: number;
  scenarioTag?: string;
}

const DEFAULT_DEMO_PASSWORD = 'Dongdieu123';
const ACTIVE_TEMP_DEMO_PASSWORD = 'DD-A7K9M2P4';
const EXPIRED_TEMP_DEMO_PASSWORD = 'DD-X4N8Q3R6';
export const DEFAULT_CUSTOMER_DEMO_PASSWORD = 'Khach123';
export const TEMP_CUSTOMER_DEMO_PASSWORD = 'DD-KH9M4P2Q';

/**
 * Danh sách nhân sự khởi tạo bám sát cơ cấu 15 nhân sự trong docs/Tài liệu KH BA final.md
 * kèm các trạng thái phục vụ kiểm thử đầy đủ AC 1.2.1 – 1.2.7 & 2.1.1 – 2.1.3.
 * Mọi mốc thời gian (hạn dùng mật khẩu tạm, nhật ký) được tính động theo Date.now() ± giờ.
 */
const SEED_STAFF_SPECS: SeedStaffSpec[] = [
  {
    id: 'staff-1',
    employeeCode: 'NV0001',
    fullName: 'Đặng Thị Quyên',
    phone: '0901000001',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'OWNER',
    role: 'OWNER',
    status: 'ACTIVE',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: null,
    createdOffsetHours: -720,
    scenarioTag: 'Chủ cửa hàng',
  },
  {
    id: 'staff-2',
    employeeCode: 'NV0002',
    fullName: 'Lê Bích Thủy',
    phone: '0901000002',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'SALES_CS',
    role: 'DEPARTMENT_HEAD',
    status: 'ACTIVE',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: null,
    createdOffsetHours: -680,
    scenarioTag: 'Trưởng BP Kinh doanh',
  },
  {
    id: 'staff-3',
    employeeCode: 'NV0003',
    fullName: 'Nguyễn Minh Anh',
    phone: '0901000003',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'SALES_CS',
    role: 'STAFF',
    status: 'ACTIVE',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: null,
    createdOffsetHours: -640,
    scenarioTag: 'NV Kinh doanh',
  },
  {
    id: 'staff-4',
    employeeCode: 'NV0004',
    fullName: 'Trần Hải Nam',
    phone: '0901000004',
    plainPassword: ACTIVE_TEMP_DEMO_PASSWORD,
    department: 'SALES_CS',
    role: 'STAFF',
    status: 'ACTIVE',
    isTempPassword: true,
    tempOffsetHours: 18, // Còn hạn 18 giờ kể từ thời điểm chạy (Date.now() + 18h)
    lockReason: null,
    createdOffsetHours: -6,
    scenarioTag: 'MK tạm còn hạn (bắt buộc đổi)',
  },
  {
    id: 'staff-5',
    employeeCode: 'NV0005',
    fullName: 'Phạm Thu Hương',
    phone: '0901000005',
    plainPassword: EXPIRED_TEMP_DEMO_PASSWORD,
    department: 'SALES_CS',
    role: 'STAFF',
    status: 'ACTIVE',
    isTempPassword: true,
    tempOffsetHours: -3, // Đã hết hạn 3 giờ trước thời điểm chạy (Date.now() - 3h)
    lockReason: null,
    createdOffsetHours: -27,
    scenarioTag: 'MK tạm đã hết hạn',
  },
  {
    id: 'staff-6',
    employeeCode: 'NV0006',
    fullName: 'Vàng Thị Quyên',
    phone: '0901000006',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'WAREHOUSE_DELIVERY',
    role: 'DEPARTMENT_HEAD',
    status: 'ACTIVE',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: null,
    createdOffsetHours: -600,
    scenarioTag: 'Trưởng BP Kho',
  },
  {
    id: 'staff-7',
    employeeCode: 'NV0007',
    fullName: 'Hoàng Văn Long',
    phone: '0901000007',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'WAREHOUSE_DELIVERY',
    role: 'STAFF',
    status: 'ACTIVE',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: null,
    createdOffsetHours: -580,
    scenarioTag: 'NV Kho',
  },
  {
    id: 'staff-8',
    employeeCode: 'NV0008',
    fullName: 'Bùi Quốc Khánh',
    phone: '0901000008',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'WAREHOUSE_DELIVERY',
    role: 'STAFF',
    status: 'LOCKED',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: 'Nhân viên nghỉ việc theo đơn xin nghỉ ngày đầu tháng.',
    createdOffsetHours: -560,
    scenarioTag: 'Tài khoản Bị khóa',
  },
  {
    id: 'staff-9',
    employeeCode: 'NV0009',
    fullName: 'Đỗ Minh Tuấn',
    phone: '0901000009',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'WAREHOUSE_DELIVERY',
    role: 'STAFF',
    status: 'ACTIVE',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: null,
    createdOffsetHours: -540,
  },
  {
    id: 'staff-10',
    employeeCode: 'NV0010',
    fullName: 'Đặng Lan Phương',
    phone: '0901000010',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'COSTUME_CARE',
    role: 'DEPARTMENT_HEAD',
    status: 'ACTIVE',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: null,
    createdOffsetHours: -520,
    scenarioTag: 'Trưởng BP Chăm sóc trang phục',
  },
  {
    id: 'staff-11',
    employeeCode: 'NV0011',
    fullName: 'Vũ Phương Anh',
    phone: '0901000011',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'FINANCE_ACCOUNTING',
    role: 'ACCOUNTANT',
    status: 'ACTIVE',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: null,
    createdOffsetHours: -500,
    scenarioTag: 'Kế toán',
  },
  {
    id: 'staff-12',
    employeeCode: 'NV0012',
    fullName: 'Ngô Thị Mai',
    phone: '0901000012',
    plainPassword: DEFAULT_DEMO_PASSWORD,
    department: 'FINANCE_ACCOUNTING',
    role: 'CASHIER',
    status: 'ACTIVE',
    isTempPassword: false,
    tempOffsetHours: null,
    lockReason: null,
    createdOffsetHours: -480,
    scenarioTag: 'Thu ngân',
  },
];

function buildInitialStaffAccounts(): StaffAccount[] {
  return SEED_STAFF_SPECS.map((spec) => {
    const salt = generateSalt(16);
    const passwordHash = hashPasswordSync(spec.plainPassword, salt);
    const createdAt = isoFromNowHours(spec.createdOffsetHours);
    return {
      id: spec.id,
      employeeCode: spec.employeeCode,
      fullName: spec.fullName,
      phone: spec.phone,
      department: spec.department,
      role: spec.role,
      status: spec.status,
      passwordHash,
      passwordSalt: salt,
      isTempPassword: spec.isTempPassword,
      tempPasswordExpiresAt:
        spec.isTempPassword && spec.tempOffsetHours !== null
          ? isoFromNowHours(spec.tempOffsetHours)
          : null,
      lockReason: spec.lockReason,
      createdAt,
      updatedAt: createdAt,
    };
  });
}

function buildInitialAuditLogs(): AuditLogEntry[] {
  return [
    {
      id: 'log-1',
      timestamp: isoFromNowMinutes(-15),
      actorId: 'staff-1',
      actorName: 'Đặng Thị Quyên',
      actorCode: 'NV0001',
      eventType: 'LOGIN',
      target: 'NV0001',
      content: 'Đăng nhập thành công vào hệ thống nội bộ.',
    },
    {
      id: 'log-2',
      timestamp: isoFromNowHours(-2),
      actorId: 'staff-11',
      actorName: 'Vũ Phương Anh',
      actorCode: 'NV0011',
      eventType: 'CHANGE_PASSWORD',
      target: 'NV0011',
      content: 'Nhân viên tự thay đổi mật khẩu đăng nhập.',
    },
    {
      id: 'log-3',
      timestamp: isoFromNowHours(-6),
      actorId: 'staff-1',
      actorName: 'Đặng Thị Quyên',
      actorCode: 'NV0001',
      eventType: 'CREATE_ACCOUNT',
      target: 'NV0004',
      content:
        'Tạo tài khoản nhân viên Trần Hải Nam (Bộ phận: Kinh doanh và chăm sóc khách hàng, Vai trò: Nhân viên).',
    },
    {
      id: 'log-4',
      timestamp: isoFromNowHours(-18),
      actorId: 'staff-1',
      actorName: 'Đặng Thị Quyên',
      actorCode: 'NV0001',
      eventType: 'LOCK_ACCOUNT',
      target: 'NV0008',
      content:
        'Khóa tài khoản Bùi Quốc Khánh (NV0008). Lý do: Nhân viên nghỉ việc theo đơn xin nghỉ ngày đầu tháng.',
    },
    {
      id: 'log-5',
      timestamp: isoFromNowHours(-27),
      actorId: 'staff-1',
      actorName: 'Đặng Thị Quyên',
      actorCode: 'NV0001',
      eventType: 'ISSUE_TEMP_PASSWORD',
      target: 'NV0005',
      content: 'Cấp mật khẩu tạm cho tài khoản Phạm Thu Hương (NV0005), hiệu lực 24 giờ.',
    },
    {
      id: 'log-6',
      timestamp: isoFromNowHours(-42),
      actorId: 'staff-1',
      actorName: 'Đặng Thị Quyên',
      actorCode: 'NV0001',
      eventType: 'CHANGE_ROLE',
      target: 'NV0006',
      content: 'Vai trò: Nhân viên → Trưởng bộ phận (Bộ phận: Kho và giao nhận).',
    },
    {
      id: 'log-7',
      timestamp: isoFromNowHours(-42),
      actorId: 'staff-1',
      actorName: 'Đặng Thị Quyên',
      actorCode: 'NV0001',
      eventType: 'UPDATE_ACCOUNT',
      target: 'NV0006',
      content: 'Sửa thông tin tài khoản NV0006: Vai trò: Nhân viên → Trưởng bộ phận.',
    },
    {
      id: 'log-8',
      timestamp: isoFromNowHours(-75),
      actorId: 'staff-2',
      actorName: 'Lê Bích Thủy',
      actorCode: 'NV0002',
      eventType: 'LOGIN',
      target: 'NV0002',
      content: 'Đăng nhập thành công vào hệ thống nội bộ.',
    },
  ];
}

export const DEMO_ACCOUNT_PRESETS: DemoAccountPreset[] = SEED_STAFF_SPECS.filter(
  (item) => Boolean(item.scenarioTag),
).map((item) => ({
  employeeCode: item.employeeCode,
  fullName: item.fullName,
  phone: item.phone,
  demoPassword: item.plainPassword,
  department: item.department,
  role: item.role,
  status: item.status,
  scenarioTag: item.scenarioTag,
}));

function makeMockCostumeSvg(code: string, label: string, bg: string, fg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480"><rect width="480" height="480" fill="${bg}"/><rect x="28" y="28" width="424" height="424" rx="16" fill="none" stroke="${fg}" stroke-opacity="0.25" stroke-width="2"/><text x="240" y="218" text-anchor="middle" font-family="Inter, sans-serif" font-size="30" font-weight="700" fill="${fg}">${code}</text><text x="240" y="264" text-anchor="middle" font-family="Inter, sans-serif" font-size="20" fill="${fg}">${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildInitialCostumeModels(): CostumeModel[] {
  const created = isoFromNowHours(-240);
  return [
    {
      id: 'costume-1',
      code: 'MTP0001',
      name: 'Áo dài lụa tơ tằm xanh cổ vịt thêu tay',
      category: 'AO_DAI',
      description:
        'Áo dài lụa tơ tằm 2 tà truyền thống, họa tiết hoa sen thêu tay ở ngực và cổ tay. Kèm quần lụa đồng màu và mấn đội đầu.',
      pricePerDay: 300000,
      depositAmount: 1500000,
      images: [
        {
          id: 'img-1-1',
          name: 'ao-dai-xanh-co-vit-1.jpg',
          url: makeMockCostumeSvg('MTP0001', 'Áo dài xanh cổ vịt (Trước)', APP_COLORS.primaryBg, APP_COLORS.primary),
          sizeBytes: 420000,
          mimeType: 'image/jpeg',
        },
        {
          id: 'img-1-2',
          name: 'ao-dai-xanh-co-vit-2.jpg',
          url: makeMockCostumeSvg('MTP0001', 'Áo dài xanh cổ vịt (Sau)', APP_COLORS.successBg, APP_COLORS.success),
          sizeBytes: 380000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-2',
      code: 'MTP0002',
      name: 'Váy dạ hội đuôi cá ánh kim cổ V',
      category: 'PARTY_DRESS',
      description:
        'Váy dạ hội dáng đuôi cá ôm tôn dáng, đính kim sa nhẹ toàn thân, khóa kéo chìm sau lưng. Phù hợp dự tiệc tối và lễ trao giải.',
      pricePerDay: 450000,
      depositAmount: 2800000,
      images: [
        {
          id: 'img-2-1',
          name: 'vay-duoi-ca-anh-kim.png',
          url: makeMockCostumeSvg('MTP0002', 'Váy dạ hội đuôi cá', APP_COLORS.warningBg, APP_COLORS.text),
          sizeBytes: 610000,
          mimeType: 'image/png',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-3',
      code: 'MTP0003',
      name: 'Vest nam 2 hàng khuy xanh navy slimfit',
      category: 'VEST',
      description:
        'Bộ vest nam vải wool cao cấp 2 hàng khuy, gồm áo vest, quần âu và nơ/cà vạt đồng bộ.',
      pricePerDay: 350000,
      depositAmount: 2200000,
      images: [
        {
          id: 'img-3-1',
          name: 'vest-nam-navy.jpg',
          url: makeMockCostumeSvg('MTP0003', 'Vest nam xanh navy', APP_COLORS.primaryBg, APP_COLORS.primary),
          sizeBytes: 510000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-4',
      code: 'MTP0004',
      name: 'Trang phục múa sen cách tân ánh hồng',
      category: 'PERFORMANCE',
      description:
        'Bộ trang phục biểu diễn văn nghệ chất liệu voan lụa bay bổng, gồm áo yếm cách tân, chân váy xòe 360 độ và quạt lụa.',
      pricePerDay: 250000,
      depositAmount: 1200000,
      images: [
        {
          id: 'img-4-1',
          name: 'trang-phuc-mua-sen.jpg',
          url: makeMockCostumeSvg('MTP0004', 'Trang phục múa sen', APP_COLORS.errorBg, APP_COLORS.error),
          sizeBytes: 390000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-5',
      code: 'MTP0005',
      name: 'Áo dài Nhật Bình đỏ hoàng gia',
      category: 'PHOTOSHOOT',
      description:
        'Cổ phục Nhật Bình màu đỏ thêu phượng cổ điển, kèm khăn vấn và quần lụa trắng. Chuyên dùng chụp ảnh ngoại cảnh và kỷ yếu.',
      pricePerDay: 500000,
      depositAmount: 3500000,
      images: [
        {
          id: 'img-5-1',
          name: 'nhat-binh-do.jpg',
          url: makeMockCostumeSvg('MTP0005', 'Nhật Bình đỏ hoàng gia', APP_COLORS.errorBg, APP_COLORS.error),
          sizeBytes: 540000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-6',
      code: 'MTP0006',
      name: 'Váy công chúa voan tầng trắng kem',
      category: 'PARTY_DRESS',
      description:
        'Váy dự tiệc dáng xòe voan nhiều tầng màu trắng kem, cổ vuông tay bồng thanh lịch.',
      pricePerDay: 400000,
      depositAmount: 2400000,
      images: [
        {
          id: 'img-6-1',
          name: 'vay-voan-trang-kem.png',
          url: makeMockCostumeSvg('MTP0006', 'Váy voan trắng kem', APP_COLORS.bgDisabled, APP_COLORS.text),
          sizeBytes: 470000,
          mimeType: 'image/png',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-7',
      code: 'MTP0007',
      name: 'Giày cao gót ánh kim 7cm quai mảnh',
      category: 'ACCESSORY',
      description:
        'Giày cao gót 7cm ánh kim phối váy dạ hội hoặc áo dài, đế chống trơn nhẹ chân.',
      pricePerDay: 120000,
      depositAmount: 600000,
      images: [
        {
          id: 'img-7-1',
          name: 'giay-cao-got-anh-kim.jpg',
          url: makeMockCostumeSvg('MTP0007', 'Giày cao gót 7cm', APP_COLORS.warningBg, APP_COLORS.text),
          sizeBytes: 310000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-8',
      code: 'MTP0008',
      name: 'Quạt lụa múa cổ trang họa tiết sen',
      category: 'ACCESSORY',
      description:
        'Quạt lụa nan tre vẽ tay họa tiết hoa sen mềm mại, dùng kèm áo dài và trang phục biểu diễn.',
      pricePerDay: 80000,
      depositAmount: 300000,
      images: [
        {
          id: 'img-8-1',
          name: 'quat-lua-co-trang.png',
          url: makeMockCostumeSvg('MTP0008', 'Quạt lụa cổ trang', APP_COLORS.successBg, APP_COLORS.success),
          sizeBytes: 260000,
          mimeType: 'image/png',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-9',
      code: 'MTP0009',
      name: 'Áo dài gấm đỏ đô cổ tròn dáng suông',
      category: 'AO_DAI',
      description:
        'Áo dài gấm họa tiết hoa mai nổi màu đỏ đô, dáng suông thanh lịch, phù hợp lễ Tết và chụp ảnh gia đình.',
      pricePerDay: 280000,
      depositAmount: 1400000,
      images: [
        {
          id: 'img-9-1',
          name: 'ao-dai-gam-do-do.jpg',
          url: makeMockCostumeSvg('MTP0009', 'Áo dài gấm đỏ đô', APP_COLORS.errorBg, APP_COLORS.error),
          sizeBytes: 410000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-10',
      code: 'MTP0010',
      name: 'Áo dài trắng nữ sinh tơ voan mềm',
      category: 'AO_DAI',
      description:
        'Áo dài trắng truyền thống chất liệu tơ voan 2 lớp kín đáo, chuyên chụp ảnh kỷ yếu và bế giảng.',
      pricePerDay: 140000,
      depositAmount: 700000,
      images: [
        {
          id: 'img-10-1',
          name: 'ao-dai-trang-ky-yeu.jpg',
          url: makeMockCostumeSvg('MTP0010', 'Áo dài trắng kỷ yếu', APP_COLORS.primaryBg, APP_COLORS.primary),
          sizeBytes: 360000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-11',
      code: 'MTP0011',
      name: 'Áo dài cách tân pastel xanh ngọc tay lỡ',
      category: 'AO_DAI',
      description:
        'Áo dài cách tân 4 tà phối quần ống rộng cùng tông xanh ngọc nhẹ nhàng, dễ vận động.',
      pricePerDay: 220000,
      depositAmount: 1100000,
      images: [
        {
          id: 'img-11-1',
          name: 'ao-dai-xanh-ngoc.jpg',
          url: makeMockCostumeSvg('MTP0011', 'Áo dài xanh ngọc', APP_COLORS.successBg, APP_COLORS.success),
          sizeBytes: 390000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-12',
      code: 'MTP0012',
      name: 'Váy dự tiệc lụa satin trễ vai champagne',
      category: 'PARTY_DRESS',
      description:
        'Váy midi lụa satin cao cấp tông champagne ánh ngọc trai, thiết kế trễ vai tôn xương quai xanh.',
      pricePerDay: 320000,
      depositAmount: 1800000,
      images: [
        {
          id: 'img-12-1',
          name: 'vay-satin-champagne.jpg',
          url: makeMockCostumeSvg('MTP0012', 'Váy satin champagne', APP_COLORS.warningBg, APP_COLORS.text),
          sizeBytes: 440000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-13',
      code: 'MTP0013',
      name: 'Váy nhung đen cổ vuông xẻ tà quý phái',
      category: 'PARTY_DRESS',
      description:
        'Váy dạ tiệc chất nhung tuyết co giãn nhẹ, xẻ tà tinh tế, thích hợp tiệc tối và gala dinner.',
      pricePerDay: 340000,
      depositAmount: 1900000,
      images: [
        {
          id: 'img-13-1',
          name: 'vay-nhung-den.jpg',
          url: makeMockCostumeSvg('MTP0013', 'Váy nhung đen', APP_COLORS.bgDisabled, APP_COLORS.text),
          sizeBytes: 430000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-14',
      code: 'MTP0014',
      name: 'Váy cocktail hoa nhí cổ yếm hồng phấn',
      category: 'PARTY_DRESS',
      description:
        'Váy ngắn dáng chữ A chất voan tơ hoa nhí, thích hợp dự tiệc trà, sinh nhật và chụp ảnh dã ngoại.',
      pricePerDay: 180000,
      depositAmount: 900000,
      images: [
        {
          id: 'img-14-1',
          name: 'vay-cocktail-hong.jpg',
          url: makeMockCostumeSvg('MTP0014', 'Váy cocktail hồng', APP_COLORS.errorBg, APP_COLORS.error),
          sizeBytes: 350000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-15',
      code: 'MTP0015',
      name: 'Vest nam màu kem sữa dáng Hàn Quốc',
      category: 'VEST',
      description:
        'Bộ vest nam 1 hàng khuy màu kem sáng trẻ trung, kèm quần âu ống đứng và khăn cài túi ngực.',
      pricePerDay: 330000,
      depositAmount: 2000000,
      images: [
        {
          id: 'img-15-1',
          name: 'vest-kem-han-quoc.jpg',
          url: makeMockCostumeSvg('MTP0015', 'Vest kem Hàn Quốc', APP_COLORS.warningBg, APP_COLORS.text),
          sizeBytes: 480000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-16',
      code: 'MTP0016',
      name: 'Vest tuxedo đen ve bóng dự lễ cưới',
      category: 'VEST',
      description:
        'Tuxedo đen cổ ve lụa bóng sang trọng, kèm nơ đen và đai bụng cummerbund chuẩn lễ phục.',
      pricePerDay: 480000,
      depositAmount: 3000000,
      images: [
        {
          id: 'img-16-1',
          name: 'vest-tuxedo-den.jpg',
          url: makeMockCostumeSvg('MTP0016', 'Tuxedo đen ve bóng', APP_COLORS.primaryBg, APP_COLORS.primary),
          sizeBytes: 520000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-17',
      code: 'MTP0017',
      name: 'Vest nữ công sở màu be kèm quần suông',
      category: 'VEST',
      description:
        'Set blazer nữ vai đứng màu be trung tính phối quần ống suông thanh lịch, phù hợp MC và sự kiện.',
      pricePerDay: 240000,
      depositAmount: 1300000,
      images: [
        {
          id: 'img-17-1',
          name: 'vest-nu-mau-be.jpg',
          url: makeMockCostumeSvg('MTP0017', 'Vest nữ màu be', APP_COLORS.bgDisabled, APP_COLORS.text),
          sizeBytes: 400000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-18',
      code: 'MTP0018',
      name: 'Trang phục múa dân gian áo tứ thân mớ ba',
      category: 'PERFORMANCE',
      description:
        'Bộ áo tứ thân truyền thống kèm yếm đào, thắt lưng lụa và nón quai thao cho tiết mục dân gian.',
      pricePerDay: 200000,
      depositAmount: 1000000,
      images: [
        {
          id: 'img-18-1',
          name: 'ao-tu-than.jpg',
          url: makeMockCostumeSvg('MTP0018', 'Áo tứ thân mớ ba', APP_COLORS.warningBg, APP_COLORS.text),
          sizeBytes: 380000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-19',
      code: 'MTP0019',
      name: 'Trang phục múa đương đại voan xanh biển',
      category: 'PERFORMANCE',
      description:
        'Váy múa chất voan tơ chuyển màu xanh biển loang ombre, tà rủ nhẹ bắt sáng sân khấu tốt.',
      pricePerDay: 230000,
      depositAmount: 1150000,
      images: [
        {
          id: 'img-19-1',
          name: 'mua-duong-dai-xanh.jpg',
          url: makeMockCostumeSvg('MTP0019', 'Múa đương đại xanh', APP_COLORS.primaryBg, APP_COLORS.primary),
          sizeBytes: 370000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-20',
      code: 'MTP0020',
      name: 'Trang phục biểu diễn Tây Bắc thổ cẩm rực rỡ',
      category: 'PERFORMANCE',
      description:
        'Bộ váy áo thổ cẩm H-Mông đính xu bạc kèm khăn đội đầu, chuyên biểu diễn văn nghệ tập thể.',
      pricePerDay: 190000,
      depositAmount: 950000,
      images: [
        {
          id: 'img-20-1',
          name: 'tho-cam-tay-bac.jpg',
          url: makeMockCostumeSvg('MTP0020', 'Thổ cẩm Tây Bắc', APP_COLORS.errorBg, APP_COLORS.error),
          sizeBytes: 420000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-21',
      code: 'MTP0021',
      name: 'Việt phục Áo Tấc xanh lam cổ điển',
      category: 'PHOTOSHOOT',
      description:
        'Áo Tấc tay rộng may từ gấm tơ tằm màu xanh lam, kèm quần trắng và khăn xếp chụp ảnh cổ trang.',
      pricePerDay: 380000,
      depositAmount: 2500000,
      images: [
        {
          id: 'img-21-1',
          name: 'ao-tac-xanh-lam.jpg',
          url: makeMockCostumeSvg('MTP0021', 'Áo Tấc xanh lam', APP_COLORS.primaryBg, APP_COLORS.primary),
          sizeBytes: 490000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-22',
      code: 'MTP0022',
      name: 'Váy vintage cổ điển châu Âu tay phồng',
      category: 'PHOTOSHOOT',
      description:
        'Đầm dài phong cách cổ điển châu Âu phối ren cổ và đai eo corset, chụp ảnh ngoại cảnh cực nổi.',
      pricePerDay: 290000,
      depositAmount: 1600000,
      images: [
        {
          id: 'img-22-1',
          name: 'vay-vintage-chau-au.jpg',
          url: makeMockCostumeSvg('MTP0022', 'Váy vintage châu Âu', APP_COLORS.successBg, APP_COLORS.success),
          sizeBytes: 450000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-23',
      code: 'MTP0023',
      name: 'Cổ phục Giao Lĩnh vàng hoàng yến chụp ảnh',
      category: 'PHOTOSHOOT',
      description:
        'Bộ Giao Lĩnh phối váy quây màu vàng hoàng yến thêu mây ngũ sắc, phù hợp concept cổ trang cung đình.',
      pricePerDay: 420000,
      depositAmount: 2600000,
      images: [
        {
          id: 'img-23-1',
          name: 'giao-linh-vang.jpg',
          url: makeMockCostumeSvg('MTP0023', 'Giao Lĩnh vàng', APP_COLORS.warningBg, APP_COLORS.text),
          sizeBytes: 510000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-24',
      code: 'MTP0024',
      name: 'Set kỷ yếu sơ mi trắng chân váy xếp ly',
      category: 'PHOTOSHOOT',
      description:
        'Set chụp kỷ yếu học đường gồm sơ mi thắt nơ và chân váy xếp ly màu xanh than, gọn nhẹ trẻ trung.',
      pricePerDay: 120000,
      depositAmount: 500000,
      images: [
        {
          id: 'img-24-1',
          name: 'set-ky-yeu-hoc-duong.jpg',
          url: makeMockCostumeSvg('MTP0024', 'Set kỷ yếu học đường', APP_COLORS.primaryBg, APP_COLORS.primary),
          sizeBytes: 320000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-25',
      code: 'MTP0025',
      name: 'Mấn đội đầu ngọc trai thêu tay',
      category: 'ACCESSORY',
      description:
        'Mấn đội đầu đính ngọc trai nhân tạo và hoa lụa thủ công, phối hoàn hảo với áo dài cưới và lễ Tết.',
      pricePerDay: 90000,
      depositAmount: 350000,
      images: [
        {
          id: 'img-25-1',
          name: 'man-ngoc-trai.jpg',
          url: makeMockCostumeSvg('MTP0025', 'Mấn ngọc trai', APP_COLORS.warningBg, APP_COLORS.text),
          sizeBytes: 240000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
    {
      id: 'costume-26',
      code: 'MTP0026',
      name: 'Túi cầm tay clutch đính đá dự tiệc',
      category: 'ACCESSORY',
      description:
        'Clutch cứng đính đá lấp lánh kèm dây đeo xích tháo rời, phù hợp váy dạ hội và sự kiện buổi tối.',
      pricePerDay: 110000,
      depositAmount: 450000,
      images: [
        {
          id: 'img-26-1',
          name: 'clutch-dinh-da.jpg',
          url: makeMockCostumeSvg('MTP0026', 'Clutch đính đá', APP_COLORS.bgDisabled, APP_COLORS.text),
          sizeBytes: 280000,
          mimeType: 'image/jpeg',
        },
      ],
      createdAt: created,
      updatedAt: created,
    },
  ];
}

function buildInitialInventories(): CostumeSizeInventory[] {
  const updated = isoFromNowHours(-12);
  return [
    {
      id: 'inv-1',
      costumeId: 'costume-1',
      size: 'S',
      total: 6,
      available: 4,
      held: 1,
      reserved: 1,
      renting: 0,
      processing: 0,
      latestReturnNote: null,
      updatedAt: updated,
    },
    {
      id: 'inv-2',
      costumeId: 'costume-1',
      size: 'M',
      total: 8,
      available: 3,
      held: 0,
      reserved: 2,
      renting: 1,
      processing: 2,
      latestReturnNote: 'Xử lý vết bẩn nhẹ ở gấu tà áo',
      updatedAt: updated,
    },
    {
      id: 'inv-3',
      costumeId: 'costume-1',
      size: 'L',
      total: 5,
      available: 4,
      held: 0,
      reserved: 0,
      renting: 1,
      processing: 0,
      latestReturnNote: null,
      updatedAt: updated,
    },
    {
      id: 'inv-4',
      costumeId: 'costume-2',
      size: 'S',
      total: 4,
      available: 2,
      held: 0,
      reserved: 1,
      renting: 0,
      processing: 1,
      latestReturnNote: 'Vệ sinh sau khi trả, kiểm tra khóa kéo lưng',
      updatedAt: updated,
    },
    {
      id: 'inv-5',
      costumeId: 'costume-2',
      size: 'M',
      total: 3,
      available: 0,
      held: 1,
      reserved: 1,
      renting: 1,
      processing: 0,
      latestReturnNote: null,
      updatedAt: updated,
    },
    {
      id: 'inv-6',
      costumeId: 'costume-3',
      size: 'L',
      total: 6,
      available: 4,
      held: 0,
      reserved: 0,
      renting: 1,
      processing: 1,
      latestReturnNote: 'Là hơi toàn bộ áo vest và quần âu',
      updatedAt: updated,
    },
    {
      id: 'inv-7',
      costumeId: 'costume-3',
      size: 'XL',
      total: 4,
      available: 3,
      held: 1,
      reserved: 0,
      renting: 0,
      processing: 0,
      latestReturnNote: null,
      updatedAt: updated,
    },
    {
      id: 'inv-8',
      costumeId: 'costume-4',
      size: 'M',
      total: 10,
      available: 7,
      held: 0,
      reserved: 0,
      renting: 0,
      processing: 3,
      latestReturnNote: 'Giặt tay và kiểm tra quạt lụa đi kèm',
      updatedAt: updated,
    },
    {
      id: 'inv-9',
      costumeId: 'costume-5',
      size: 'M',
      total: 2,
      available: 0,
      held: 0,
      reserved: 0,
      renting: 0,
      processing: 2,
      latestReturnNote: 'Khâu lại khuy cổ áo bị bung chỉ',
      updatedAt: updated,
    },
    {
      id: 'inv-10',
      costumeId: 'costume-6',
      size: 'S',
      total: 5,
      available: 4,
      held: 1,
      reserved: 0,
      renting: 0,
      processing: 0,
      latestReturnNote: null,
      updatedAt: updated,
    },
    {
      id: 'inv-11',
      costumeId: 'costume-7',
      size: '39',
      total: 3,
      available: 3,
      held: 0,
      reserved: 0,
      renting: 0,
      processing: 0,
      latestReturnNote: null,
      updatedAt: updated,
    },
    {
      id: 'inv-12',
      costumeId: 'costume-7',
      size: '37',
      total: 2,
      available: 2,
      held: 0,
      reserved: 0,
      renting: 0,
      processing: 0,
      latestReturnNote: null,
      updatedAt: updated,
    },
    {
      id: 'inv-13',
      costumeId: 'costume-7',
      size: '38',
      total: 1,
      available: 0,
      held: 0,
      reserved: 0,
      renting: 0,
      processing: 1,
      latestReturnNote: 'Vệ sinh đế giày sau thuê',
      updatedAt: updated,
    },
    {
      id: 'inv-14',
      costumeId: 'costume-8',
      size: 'Freesize',
      total: 8,
      available: 8,
      held: 0,
      reserved: 0,
      renting: 0,
      processing: 0,
      latestReturnNote: null,
      updatedAt: updated,
    },
    // Tồn kho cho các mẫu MTP0009–MTP0026 (khớp số lượng đang thuê / đã để riêng của các đơn DT000113–DT000126)
    { id: 'inv-15', costumeId: 'costume-9', size: 'S', total: 4, available: 3, held: 0, reserved: 0, renting: 1, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-16', costumeId: 'costume-9', size: 'M', total: 5, available: 5, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-17', costumeId: 'costume-10', size: 'XS', total: 6, available: 6, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-18', costumeId: 'costume-10', size: 'S', total: 8, available: 8, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-19', costumeId: 'costume-10', size: 'M', total: 6, available: 5, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-20', costumeId: 'costume-11', size: 'S', total: 3, available: 3, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-21', costumeId: 'costume-11', size: 'L', total: 3, available: 2, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-22', costumeId: 'costume-12', size: 'S', total: 4, available: 3, held: 0, reserved: 0, renting: 1, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-23', costumeId: 'costume-12', size: 'M', total: 4, available: 4, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    // MTP0013: Hết sẵn sàng (available = 0) để kiểm thử thẻ "Hết" không bị làm mờ
    { id: 'inv-24', costumeId: 'costume-13', size: 'M', total: 3, available: 0, held: 0, reserved: 1, renting: 0, processing: 2, latestReturnNote: 'Giặt khô nhung tuyết sau tiệc tối', updatedAt: updated },
    { id: 'inv-25', costumeId: 'costume-14', size: 'XS', total: 3, available: 3, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-26', costumeId: 'costume-14', size: 'S', total: 4, available: 3, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-27', costumeId: 'costume-15', size: 'M', total: 3, available: 2, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-28', costumeId: 'costume-15', size: 'L', total: 4, available: 4, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-29', costumeId: 'costume-15', size: 'XL', total: 2, available: 2, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-30', costumeId: 'costume-16', size: 'L', total: 3, available: 2, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-31', costumeId: 'costume-16', size: 'XL', total: 2, available: 2, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-32', costumeId: 'costume-17', size: 'S', total: 3, available: 2, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-33', costumeId: 'costume-17', size: 'M', total: 3, available: 3, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-34', costumeId: 'costume-18', size: 'M', total: 10, available: 9, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-35', costumeId: 'costume-19', size: 'S', total: 5, available: 5, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-36', costumeId: 'costume-19', size: 'M', total: 5, available: 5, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-37', costumeId: 'costume-20', size: 'L', total: 8, available: 7, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-38', costumeId: 'costume-21', size: 'M', total: 3, available: 2, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-39', costumeId: 'costume-21', size: 'L', total: 3, available: 3, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-40', costumeId: 'costume-22', size: 'S', total: 4, available: 4, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-41', costumeId: 'costume-22', size: 'M', total: 3, available: 2, held: 0, reserved: 1, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    // MTP0023: Hết toàn bộ (đang xử lý) để kiểm thử thẻ "Hết" không bị làm mờ
    { id: 'inv-42', costumeId: 'costume-23', size: 'S', total: 1, available: 0, held: 0, reserved: 0, renting: 0, processing: 1, latestReturnNote: 'Kiểm tra chỉ thêu mây trên tay áo', updatedAt: updated },
    { id: 'inv-43', costumeId: 'costume-24', size: 'XS', total: 6, available: 6, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-44', costumeId: 'costume-24', size: 'S', total: 8, available: 8, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-45', costumeId: 'costume-24', size: 'M', total: 6, available: 6, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-46', costumeId: 'costume-25', size: 'Freesize', total: 6, available: 6, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
    { id: 'inv-47', costumeId: 'costume-26', size: 'Freesize', total: 4, available: 4, held: 0, reserved: 0, renting: 0, processing: 0, latestReturnNote: null, updatedAt: updated },
  ];
}

function makeCustomerCredentials(plainPassword: string) {
  const salt = generateSalt();
  return {
    passwordSalt: salt,
    passwordHash: hashPasswordSync(plainPassword, salt),
  };
}

function buildInitialCustomers(): CustomerProfile[] {
  const created = isoFromNowHours(-300);
  const c1Cred = makeCustomerCredentials(DEFAULT_CUSTOMER_DEMO_PASSWORD);
  const c2Cred = makeCustomerCredentials(DEFAULT_CUSTOMER_DEMO_PASSWORD);
  const c5Cred = makeCustomerCredentials(TEMP_CUSTOMER_DEMO_PASSWORD);

  return [
    {
      id: 'cus-1',
      customerCode: 'KH0001',
      fullName: 'Nguyễn Thảo Linh',
      phone: '0988123456',
      address: '45 Lý Thường Kiệt, Quận Hoàn Kiếm, Hà Nội',
      hasLoginAccount: true,
      passwordHash: c1Cred.passwordHash,
      passwordSalt: c1Cred.passwordSalt,
      mustChangePassword: false,
      createdAt: created,
    },
    {
      id: 'cus-2',
      customerCode: 'KH0002',
      fullName: 'Trần Minh Quân',
      phone: '0977234567',
      address: '12 Nguyễn Chí Thanh, Quận Ba Đình, Hà Nội',
      hasLoginAccount: true,
      passwordHash: c2Cred.passwordHash,
      passwordSalt: c2Cred.passwordSalt,
      mustChangePassword: false,
      createdAt: created,
    },
    {
      id: 'cus-3',
      customerCode: 'KH0003',
      fullName: 'Lê Hoàng Yến',
      phone: '0966345678',
      address: '88 Cầu Giấy, Quận Cầu Giấy, Hà Nội',
      hasLoginAccount: false,
      passwordHash: null,
      passwordSalt: null,
      mustChangePassword: false,
      createdAt: created,
    },
    {
      id: 'cus-4',
      customerCode: 'KH0004',
      fullName: 'Phạm Gia Bảo',
      phone: '0955456789',
      address: '210 Xã Đàn, Quận Đống Đa, Hà Nội',
      hasLoginAccount: false,
      passwordHash: null,
      passwordSalt: null,
      mustChangePassword: false,
      createdAt: created,
    },
    {
      id: 'cus-5',
      customerCode: 'KH0005',
      fullName: 'Vũ Khánh Linh',
      phone: '0944567890',
      address: '18 Tràng Tiền, Quận Hoàn Kiếm, Hà Nội',
      hasLoginAccount: true,
      passwordHash: c5Cred.passwordHash,
      passwordSalt: c5Cred.passwordSalt,
      mustChangePassword: true,
      createdAt: created,
    },
  ];
}

function buildSeededOrder(
  base: Omit<
    RentalOrderRecord,
    | 'rentalDays'
    | 'rentalSubtotal'
    | 'discount'
    | 'scheduleDeposit'
    | 'securityDeposit'
    | 'totalAmount'
    | 'remainingAmount'
  >,
): RentalOrderRecord {
  const rentalDays = calculateRentalDays(base.expectedPickupAt, base.expectedReturnAt);
  const pricing = calculateOrderPricing({
    items: base.items,
    rentalDays,
    orderType: base.orderType,
    paidAmount: base.paidAmount,
    status: base.status,
  });

  return {
    ...base,
    rentalDays: pricing.rentalDays,
    rentalSubtotal: pricing.rentalSubtotal,
    discount: pricing.discount,
    scheduleDeposit: pricing.scheduleDeposit,
    securityDeposit: pricing.securityDeposit,
    totalAmount: pricing.totalAmount,
    paidAmount: pricing.paidAmount,
    remainingAmount: pricing.remainingAmount,
  };
}

/**
 * Sinh mốc ISO luôn nằm trong khung giờ mở cửa tiệm (08:30 – 20:30) theo ngày lệch so với hôm nay.
 */
function isoStoreTime(dayOffset: number, hour: number, minute = 0): string {
  return dayjs()
    .startOf('day')
    .add(dayOffset, 'day')
    .hour(hour)
    .minute(minute)
    .second(0)
    .millisecond(0)
    .toISOString();
}

function buildInitialOrders(costumes: CostumeModel[]): RentalOrderRecord[] {
  const thumb = (id: string) => costumes.find((c) => c.id === id)?.images[0]?.url;
  const mockBillSvg = makeMockCostumeSvg(
    'BILL CK',
    'VCB · DT000107 · 675.000 đ',
    APP_COLORS.primaryBg,
    APP_COLORS.primary,
  );

  // Tất cả mốc nhận/trả dự kiến nằm gọn trong giờ mở cửa 08:30 – 20:30
  const order101Pickup = isoStoreTime(0, 14, 0);
  const order101Return = isoStoreTime(5, 14, 0); // 120h -> 5 ngày
  // MTP0001-M x2 (300k*2*5=3.000k, dep 3.000k) + MTP0002-S x1 (450k*1*5=2.250k, dep 2.800k)
  // => rent 5.250k, chiết khấu -500k (10%, tối đa 500k), sau CK 4.750k, cọc giữ lịch 2.375k, tổng 10.550k
  const order102Pickup = isoStoreTime(1, 10, 0);
  const order102Return = isoStoreTime(3, 10, 0); // 2 ngày
  // MTP0001-S x1 (300k*2=600k, dep 1.500k) + MTP0002-M x1 (450k*2=900k, dep 2.800k) => rent 1.500k + dep 4.300k = 5.800k; paid scheduleDeposit 750k -> còn 5.050k

  return [
    buildSeededOrder({
      id: 'order-101',
      orderCode: 'DT000101',
      orderType: 'ONLINE',
      status: 'BOOKED',
      customerId: 'cus-1',
      customerCode: 'KH0001',
      customerName: 'Nguyễn Thảo Linh',
      customerPhone: '0988123456',
      pickupMethod: 'AT_STORE',
      receiverName: 'Nguyễn Thảo Linh',
      receiverPhone: '0988123456',
      deliveryAddress: null,
      expectedPickupAt: order101Pickup,
      expectedReturnAt: order101Return,
      paidAmount: 10550000, // Đã thanh toán đủ 100% (có chiết khấu 500.000 đ) -> Còn phải thanh toán = 0 đ
      holdExpiresAt: null,
      billImageUrl: mockBillSvg,
      billUploadedAt: isoFromNowHours(-23.5),
      reconciliationStatus: 'MATCHED',
      reconciliationNote: null,
      cancelReason: null,
      cancelledAt: null,
      createdByStaffCode: null,
      createdByStaffName: null,
      items: [
        {
          id: 'line-101-1',
          costumeId: 'costume-1',
          costumeCode: 'MTP0001',
          costumeName: 'Áo dài lụa tơ tằm xanh cổ vịt thêu tay',
          size: 'M',
          quantity: 2,
          unitPricePerDay: 300000,
          unitDeposit: 1500000,
          thumbnailUrl: thumb('costume-1'),
        },
        {
          id: 'line-101-2',
          costumeId: 'costume-2',
          costumeCode: 'MTP0002',
          costumeName: 'Váy dạ hội đuôi cá ánh kim cổ V',
          size: 'S',
          quantity: 1,
          unitPricePerDay: 450000,
          unitDeposit: 2800000,
          thumbnailUrl: thumb('costume-2'),
        },
      ],
      actualHandoverAt: null,
      handoverByStaffCode: null,
      handoverByStaffName: null,
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowHours(-24),
    }),
    buildSeededOrder({
      id: 'order-102',
      orderCode: 'DT000102',
      orderType: 'COUNTER_PREORDER',
      status: 'BOOKED',
      customerId: 'cus-2',
      customerCode: 'KH0002',
      customerName: 'Trần Minh Quân',
      customerPhone: '0977234567',
      pickupMethod: 'DELIVERY',
      receiverName: 'Trần Minh Quân',
      receiverPhone: '0977234567',
      deliveryAddress: '12 Nguyễn Chí Thanh, Quận Ba Đình, Hà Nội',
      expectedPickupAt: order102Pickup,
      expectedReturnAt: order102Return,
      paidAmount: 750000, // Đã thu cọc giữ lịch -> Còn nợ > 0 đ (bị chặn giao 6.1.1)
      holdExpiresAt: null,
      billImageUrl: null,
      reconciliationStatus: null,
      reconciliationNote: null,
      cancelReason: null,
      cancelledAt: null,
      createdByStaffCode: 'NV0003',
      createdByStaffName: 'Nguyễn Minh Anh',
      items: [
        {
          id: 'line-102-1',
          costumeId: 'costume-1',
          costumeCode: 'MTP0001',
          costumeName: 'Áo dài lụa tơ tằm xanh cổ vịt thêu tay',
          size: 'S',
          quantity: 1,
          unitPricePerDay: 300000,
          unitDeposit: 1500000,
          thumbnailUrl: thumb('costume-1'),
        },
        {
          id: 'line-102-2',
          costumeId: 'costume-2',
          costumeCode: 'MTP0002',
          costumeName: 'Váy dạ hội đuôi cá ánh kim cổ V',
          size: 'M',
          quantity: 1,
          unitPricePerDay: 450000,
          unitDeposit: 2800000,
          thumbnailUrl: thumb('costume-2'),
        },
      ],
      actualHandoverAt: null,
      handoverByStaffCode: null,
      handoverByStaffName: null,
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowHours(-20),
    }),
    buildSeededOrder({
      id: 'order-103',
      orderCode: 'DT000103',
      orderType: 'COUNTER_DIRECT',
      status: 'RENTING',
      customerId: 'cus-3',
      customerCode: 'KH0003',
      customerName: 'Lê Hoàng Yến',
      customerPhone: '0966345678',
      pickupMethod: 'AT_STORE',
      receiverName: 'Lê Hoàng Yến',
      receiverPhone: '0966345678',
      deliveryAddress: null,
      expectedPickupAt: isoStoreTime(-2, 17, 0),
      expectedReturnAt: isoStoreTime(0, 17, 0), // 48h -> 2 ngày; rent = (300+350)*2=1.300k + dep 3.700k = 5.000k
      paidAmount: 5000000,
      holdExpiresAt: null,
      billImageUrl: null,
      reconciliationStatus: null,
      reconciliationNote: null,
      cancelReason: null,
      cancelledAt: null,
      createdByStaffCode: 'NV0002',
      createdByStaffName: 'Lê Bích Thủy',
      items: [
        {
          id: 'line-103-1',
          costumeId: 'costume-1',
          costumeCode: 'MTP0001',
          costumeName: 'Áo dài lụa tơ tằm xanh cổ vịt thêu tay',
          size: 'M',
          quantity: 1,
          unitPricePerDay: 300000,
          unitDeposit: 1500000,
          thumbnailUrl: thumb('costume-1'),
        },
        {
          id: 'line-103-2',
          costumeId: 'costume-3',
          costumeCode: 'MTP0003',
          costumeName: 'Vest nam 2 hàng khuy xanh navy slimfit',
          size: 'L',
          quantity: 1,
          unitPricePerDay: 350000,
          unitDeposit: 2200000,
          thumbnailUrl: thumb('costume-3'),
        },
      ],
      actualHandoverAt: isoFromNowHours(-26),
      handoverByStaffCode: 'NV0007',
      handoverByStaffName: 'Hoàng Văn Long',
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowHours(-48),
    }),
    buildSeededOrder({
      id: 'order-104',
      orderCode: 'DT000104',
      orderType: 'ONLINE',
      status: 'RENTING',
      customerId: 'cus-4',
      customerCode: 'KH0004',
      customerName: 'Phạm Gia Bảo',
      customerPhone: '0955456789',
      pickupMethod: 'DELIVERY',
      receiverName: 'Phạm Gia Bảo',
      receiverPhone: '0955456789',
      deliveryAddress: '210 Xã Đàn, Quận Đống Đa, Hà Nội',
      expectedPickupAt: isoStoreTime(-3, 9, 30),
      expectedReturnAt: isoStoreTime(0, 9, 30), // 72h -> 3 ngày; rent=(300+450)*3=2.250k + dep 4.300k = 6.550k
      paidAmount: 6550000,
      holdExpiresAt: null,
      billImageUrl: mockBillSvg,
      billUploadedAt: isoFromNowHours(-95),
      reconciliationStatus: 'MATCHED',
      reconciliationNote: null,
      cancelReason: null,
      cancelledAt: null,
      createdByStaffCode: null,
      createdByStaffName: null,
      items: [
        {
          id: 'line-104-1',
          costumeId: 'costume-1',
          costumeCode: 'MTP0001',
          costumeName: 'Áo dài lụa tơ tằm xanh cổ vịt thêu tay',
          size: 'L',
          quantity: 1,
          unitPricePerDay: 300000,
          unitDeposit: 1500000,
          thumbnailUrl: thumb('costume-1'),
        },
        {
          id: 'line-104-2',
          costumeId: 'costume-2',
          costumeCode: 'MTP0002',
          costumeName: 'Váy dạ hội đuôi cá ánh kim cổ V',
          size: 'M',
          quantity: 1,
          unitPricePerDay: 450000,
          unitDeposit: 2800000,
          thumbnailUrl: thumb('costume-2'),
        },
      ],
      actualHandoverAt: isoFromNowHours(-72),
      handoverByStaffCode: 'NV0007',
      handoverByStaffName: 'Hoàng Văn Long',
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowHours(-96),
    }),
    buildSeededOrder({
      id: 'order-105',
      orderCode: 'DT000105',
      orderType: 'ONLINE',
      status: 'RETURNED',
      customerId: 'cus-5',
      customerCode: 'KH0005',
      customerName: 'Vũ Khánh Linh',
      customerPhone: '0944567890',
      pickupMethod: 'AT_STORE',
      receiverName: 'Vũ Khánh Linh',
      receiverPhone: '0944567890',
      deliveryAddress: null,
      expectedPickupAt: isoStoreTime(-5, 9, 0),
      expectedReturnAt: isoStoreTime(-1, 9, 0), // 96h -> 4 ngày; 250k*3*4=3.000k + dep 3.600k = 6.600k
      paidAmount: 6600000,
      holdExpiresAt: null,
      billImageUrl: mockBillSvg,
      billUploadedAt: isoFromNowHours(-119),
      reconciliationStatus: 'MATCHED',
      reconciliationNote: null,
      cancelReason: null,
      cancelledAt: null,
      createdByStaffCode: null,
      createdByStaffName: null,
      items: [
        {
          id: 'line-105-1',
          costumeId: 'costume-4',
          costumeCode: 'MTP0004',
          costumeName: 'Trang phục múa sen cách tân ánh hồng',
          size: 'M',
          quantity: 3,
          unitPricePerDay: 250000,
          unitDeposit: 1200000,
          thumbnailUrl: thumb('costume-4'),
        },
      ],
      actualHandoverAt: isoFromNowHours(-96),
      handoverByStaffCode: 'NV0006',
      handoverByStaffName: 'Vàng Thị Quyên',
      actualReturnAt: isoFromNowHours(-12),
      returnByStaffCode: 'NV0007',
      returnByStaffName: 'Hoàng Văn Long',
      returnNote: 'Giặt tay và kiểm tra quạt lụa đi kèm',
      createdAt: isoFromNowHours(-120),
    }),
    // Đơn Chờ cọc trực tuyến của KH0002 (còn 2.5h giữ chỗ, khớp held=1 của MTP0001-S)
    buildSeededOrder({
      id: 'order-106',
      orderCode: 'DT000106',
      orderType: 'ONLINE',
      status: 'PENDING_DEPOSIT',
      customerId: 'cus-2',
      customerCode: 'KH0002',
      customerName: 'Trần Minh Quân',
      customerPhone: '0977234567',
      pickupMethod: 'AT_STORE',
      receiverName: 'Trần Minh Quân',
      receiverPhone: '0977234567',
      deliveryAddress: null,
      expectedPickupAt: isoStoreTime(1, 9, 0),
      expectedReturnAt: isoStoreTime(3, 9, 0),
      paidAmount: 0,
      holdExpiresAt: isoFromNowHours(2.5),
      billImageUrl: null,
      reconciliationStatus: null,
      reconciliationNote: null,
      cancelReason: null,
      cancelledAt: null,
      createdByStaffCode: null,
      createdByStaffName: null,
      items: [
        {
          id: 'line-106-1',
          costumeId: 'costume-1',
          costumeCode: 'MTP0001',
          costumeName: 'Áo dài lụa tơ tằm xanh cổ vịt thêu tay',
          size: 'S',
          quantity: 1,
          unitPricePerDay: 300000,
          unitDeposit: 1500000,
          thumbnailUrl: thumb('costume-1'),
        },
      ],
      actualHandoverAt: null,
      handoverByStaffCode: null,
      handoverByStaffName: null,
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowMinutes(-30),
    }),
    // Đơn Chờ xác nhận trực tuyến của KH0001 (đã tải bill, khớp held=1 của MTP0002-M)
    buildSeededOrder({
      id: 'order-107',
      orderCode: 'DT000107',
      orderType: 'ONLINE',
      status: 'PENDING_CONFIRMATION',
      customerId: 'cus-1',
      customerCode: 'KH0001',
      customerName: 'Nguyễn Thảo Linh',
      customerPhone: '0988123456',
      pickupMethod: 'DELIVERY',
      receiverName: 'Nguyễn Thảo Linh',
      receiverPhone: '0988123456',
      deliveryAddress: '45 Lý Thường Kiệt, Quận Hoàn Kiếm, Hà Nội',
      expectedPickupAt: isoStoreTime(3, 10, 0),
      expectedReturnAt: isoStoreTime(6, 10, 0),
      paidAmount: 0, // AC 4.1.7 AC3.2: Chờ xác nhận Đã thu = 0 đến khi Kế toán đối soát Khớp
      holdExpiresAt: null,
      billImageUrl: mockBillSvg,
      billUploadedAt: isoFromNowMinutes(-90),
      reconciliationStatus: 'PENDING',
      reconciliationNote: null,
      cancelReason: null,
      cancelledAt: null,
      createdByStaffCode: null,
      createdByStaffName: null,
      items: [
        {
          id: 'line-107-1',
          costumeId: 'costume-2',
          costumeCode: 'MTP0002',
          costumeName: 'Váy dạ hội đuôi cá ánh kim cổ V',
          size: 'M',
          quantity: 1,
          unitPricePerDay: 450000,
          unitDeposit: 2800000,
          thumbnailUrl: thumb('costume-2'),
        },
      ],
      actualHandoverAt: null,
      handoverByStaffCode: null,
      handoverByStaffName: null,
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowHours(-2),
    }),
    // Đơn Đã hủy của KH0001 (kiểm thử hiển thị Đã hủy: Đã thu = 0 đ, Còn phải thanh toán = 0 đ)
    buildSeededOrder({
      id: 'order-108',
      orderCode: 'DT000108',
      orderType: 'ONLINE',
      status: 'CANCELLED',
      customerId: 'cus-1',
      customerCode: 'KH0001',
      customerName: 'Nguyễn Thảo Linh',
      customerPhone: '0988123456',
      pickupMethod: 'AT_STORE',
      receiverName: 'Nguyễn Thảo Linh',
      receiverPhone: '0988123456',
      deliveryAddress: null,
      expectedPickupAt: isoStoreTime(2, 14, 0),
      expectedReturnAt: isoStoreTime(4, 14, 0),
      paidAmount: 0,
      holdExpiresAt: null,
      billImageUrl: null,
      reconciliationStatus: null,
      reconciliationNote: null,
      cancelReason: 'Khách tự hủy',
      cancelledBy: 'Khách hàng',
      cancelledAt: isoFromNowHours(-8),
      createdByStaffCode: null,
      createdByStaffName: null,
      items: [
        {
          id: 'line-108-1',
          costumeId: 'costume-6',
          costumeCode: 'MTP0006',
          costumeName: 'Váy công chúa voan tầng trắng kem',
          size: 'S',
          quantity: 1,
          unitPricePerDay: 400000,
          unitDeposit: 2400000,
          thumbnailUrl: thumb('costume-6'),
        },
      ],
      actualHandoverAt: null,
      handoverByStaffCode: null,
      handoverByStaffName: null,
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowHours(-10),
    }),
    // Đơn đặt trước tại quầy Chờ cọc của KH0001 (khách có tài khoản: hiện QR + nút Hủy đơn, ẩn nút Tải bill; khớp held=1 của MTP0003-XL)
    buildSeededOrder({
      id: 'order-109',
      orderCode: 'DT000109',
      orderType: 'COUNTER_PREORDER',
      status: 'PENDING_DEPOSIT',
      customerId: 'cus-1',
      customerCode: 'KH0001',
      customerName: 'Nguyễn Thảo Linh',
      customerPhone: '0988123456',
      pickupMethod: 'AT_STORE',
      receiverName: 'Nguyễn Thảo Linh',
      receiverPhone: '0988123456',
      deliveryAddress: null,
      expectedPickupAt: isoStoreTime(1, 15, 0),
      expectedReturnAt: isoStoreTime(3, 15, 0), // 48h -> 2 ngày; 350k*2=700k, cọc giữ lịch 350k, cọc bảo đảm 2.200k
      paidAmount: 0,
      holdExpiresAt: isoFromNowHours(2),
      billImageUrl: null,
      billUploadedAt: null,
      reconciliationStatus: null,
      reconciliationNote: null,
      cancelReason: null,
      cancelledBy: null,
      cancelledAt: null,
      createdByStaffCode: 'NV0003',
      createdByStaffName: 'Nguyễn Minh Anh',
      items: [
        {
          id: 'line-109-1',
          costumeId: 'costume-3',
          costumeCode: 'MTP0003',
          costumeName: 'Vest nam 2 hàng khuy xanh navy slimfit',
          size: 'XL',
          quantity: 1,
          unitPricePerDay: 350000,
          unitDeposit: 2200000,
          thumbnailUrl: thumb('costume-3'),
        },
      ],
      actualHandoverAt: null,
      handoverByStaffCode: null,
      handoverByStaffName: null,
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowMinutes(-60),
    }),
    // Đơn trực tuyến Chờ xác nhận có đối soát Không khớp + yêu cầu hủy Chờ duyệt (khớp held=1 của MTP0006-S)
    buildSeededOrder({
      id: 'order-110',
      orderCode: 'DT000110',
      orderType: 'ONLINE',
      status: 'PENDING_CONFIRMATION',
      customerId: 'cus-2',
      customerCode: 'KH0002',
      customerName: 'Trần Minh Quân',
      customerPhone: '0977234567',
      pickupMethod: 'AT_STORE',
      receiverName: 'Trần Minh Quân',
      receiverPhone: '0977234567',
      deliveryAddress: null,
      expectedPickupAt: isoStoreTime(2, 16, 0),
      expectedReturnAt: isoStoreTime(4, 16, 0), // 2 ngày; 400k*2=800k, cọc giữ lịch 400k, cọc bảo đảm 2.400k
      paidAmount: 0,
      holdExpiresAt: null,
      billImageUrl: makeMockCostumeSvg(
        'BILL CK',
        'VCB · DT000110 · 350.000 đ',
        APP_COLORS.errorBg,
        APP_COLORS.error,
      ),
      billUploadedAt: isoFromNowHours(-3),
      reconciliationStatus: 'MISMATCHED',
      reconciliationNote: 'Chuyển thiếu 50.000 đ so với cọc giữ lịch 400.000 đ.',
      cancelReason: null,
      cancelledBy: null,
      cancelledAt: null,
      createdByStaffCode: null,
      createdByStaffName: null,
      items: [
        {
          id: 'line-110-1',
          costumeId: 'costume-6',
          costumeCode: 'MTP0006',
          costumeName: 'Váy công chúa voan tầng trắng kem',
          size: 'S',
          quantity: 1,
          unitPricePerDay: 400000,
          unitDeposit: 2400000,
          thumbnailUrl: thumb('costume-6'),
        },
      ],
      actualHandoverAt: null,
      handoverByStaffCode: null,
      handoverByStaffName: null,
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowHours(-4),
    }),
    // Đơn Đã trả KHÔNG bill của KH0001 (đơn thuê trực tiếp tại quầy)
    buildSeededOrder({
      id: 'order-111',
      orderCode: 'DT000111',
      orderType: 'COUNTER_DIRECT',
      status: 'RETURNED',
      customerId: 'cus-1',
      customerCode: 'KH0001',
      customerName: 'Nguyễn Thảo Linh',
      customerPhone: '0988123456',
      pickupMethod: 'AT_STORE',
      receiverName: 'Nguyễn Thảo Linh',
      receiverPhone: '0988123456',
      deliveryAddress: null,
      expectedPickupAt: isoStoreTime(-5, 10, 0),
      expectedReturnAt: isoStoreTime(-3, 10, 0), // 48h -> 2 ngày; 280k*2=560k + dep 1.400k = 1.960k
      paidAmount: 1960000,
      holdExpiresAt: null,
      billImageUrl: null,
      billUploadedAt: null,
      reconciliationStatus: null,
      reconciliationNote: null,
      cancelReason: null,
      cancelledBy: null,
      cancelledAt: null,
      createdByStaffCode: 'NV0003',
      createdByStaffName: 'Nguyễn Minh Anh',
      items: [
        {
          id: 'line-111-1',
          costumeId: 'costume-9',
          costumeCode: 'MTP0009',
          costumeName: 'Áo dài gấm đỏ đô cổ tròn dáng suông',
          size: 'S',
          quantity: 1,
          unitPricePerDay: 280000,
          unitDeposit: 1400000,
          thumbnailUrl: thumb('costume-9'),
        },
      ],
      actualHandoverAt: isoStoreTime(-5, 10, 15),
      handoverByStaffCode: 'NV0007',
      handoverByStaffName: 'Hoàng Văn Long',
      actualReturnAt: isoStoreTime(-3, 9, 45),
      returnByStaffCode: 'NV0007',
      returnByStaffName: 'Hoàng Văn Long',
      returnNote: 'Khách trả đúng hạn, trang phục nguyên vẹn.',
      createdAt: isoFromNowHours(-144),
    }),
    // Đơn bị hệ thống tự động hủy do hết 3 giờ giữ chỗ của KH0001 (kiểm thử TH tự động hủy)
    buildSeededOrder({
      id: 'order-112',
      orderCode: 'DT000112',
      orderType: 'ONLINE',
      status: 'CANCELLED',
      customerId: 'cus-1',
      customerCode: 'KH0001',
      customerName: 'Nguyễn Thảo Linh',
      customerPhone: '0988123456',
      pickupMethod: 'AT_STORE',
      receiverName: 'Nguyễn Thảo Linh',
      receiverPhone: '0988123456',
      deliveryAddress: null,
      expectedPickupAt: isoStoreTime(1, 10, 0),
      expectedReturnAt: isoStoreTime(3, 10, 0),
      paidAmount: 0,
      holdExpiresAt: null,
      billImageUrl: null,
      reconciliationStatus: null,
      reconciliationNote: null,
      cancelReason: 'Quá 3 giờ chưa tải bill',
      cancelledBy: 'Hệ thống',
      cancelledAt: isoFromNowHours(-12),
      createdByStaffCode: null,
      createdByStaffName: null,
      items: [
        {
          id: 'line-112-1',
          costumeId: 'costume-12',
          costumeCode: 'MTP0012',
          costumeName: 'Váy dự tiệc lụa satin trễ vai champagne',
          size: 'S',
          quantity: 1,
          unitPricePerDay: 320000,
          unitDeposit: 1800000,
          thumbnailUrl: thumb('costume-12'),
        },
      ],
      actualHandoverAt: null,
      handoverByStaffCode: null,
      handoverByStaffName: null,
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowHours(-15),
    }),
    // Đơn Đã hủy CÓ BILL của KH0001 (đã tải bill -> Chờ xác nhận -> Tiệm duyệt hủy)
    buildSeededOrder({
      id: 'order-131',
      orderCode: 'DT000131',
      orderType: 'ONLINE',
      status: 'CANCELLED',
      customerId: 'cus-1',
      customerCode: 'KH0001',
      customerName: 'Nguyễn Thảo Linh',
      customerPhone: '0988123456',
      pickupMethod: 'AT_STORE',
      receiverName: 'Nguyễn Thảo Linh',
      receiverPhone: '0988123456',
      deliveryAddress: null,
      expectedPickupAt: isoStoreTime(3, 10, 0),
      expectedReturnAt: isoStoreTime(5, 10, 0),
      paidAmount: 0,
      holdExpiresAt: null,
      billImageUrl: mockBillSvg,
      billUploadedAt: isoFromNowHours(-6),
      reconciliationStatus: 'MISMATCHED',
      reconciliationNote: 'Khách chuyển thiếu tiền cọc giữ lịch và đề nghị hủy đơn.',
      cancelReason: 'Khách chuyển thiếu cọc và yêu cầu hủy đơn',
      cancelledBy: 'Nguyễn Lan Anh (NV0001)',
      cancelledAt: isoFromNowHours(-5),
      createdByStaffCode: null,
      createdByStaffName: null,
      items: [
        {
          id: 'line-131-1',
          costumeId: 'costume-5',
          costumeCode: 'MTP0005',
          costumeName: 'Áo dài cưới ren trắng đính ngọc trai',
          size: 'M',
          quantity: 1,
          unitPricePerDay: 420000,
          unitDeposit: 2500000,
          thumbnailUrl: thumb('costume-5'),
        },
      ],
      actualHandoverAt: null,
      handoverByStaffCode: null,
      handoverByStaffName: null,
      actualReturnAt: null,
      returnByStaffCode: null,
      returnByStaffName: null,
      returnNote: null,
      createdAt: isoFromNowHours(-7),
    }),
    // 18 đơn bổ sung (DT000113 – DT000130) phục vụ kiểm thử phân trang (20 dòng/trang) ở danh sách đơn thuê nội bộ
    ...[
      // Đơn Đang thuê nhận trong ngày hôm nay để hiện ngay trang 1 Danh sách đơn thuê nội bộ (lọc mặc định từ hôm nay)
      { seq: 113, custIdx: 2, costumeId: 'costume-9', size: 'S', dayOffset: 0, days: 2, hour: 10, status: 'RENTING' as const, orderType: 'COUNTER_DIRECT' as const, delivery: false },
      { seq: 114, custIdx: 3, costumeId: 'costume-10', size: 'M', dayOffset: 2, days: 2, hour: 9, status: 'BOOKED' as const, orderType: 'COUNTER_PREORDER' as const, delivery: false },
      { seq: 115, custIdx: 4, costumeId: 'costume-11', size: 'L', dayOffset: 2, days: 3, hour: 15, status: 'BOOKED' as const, orderType: 'ONLINE' as const, delivery: true },
      // Đơn Đang thuê của KH0001 (nhận hôm nay) để cả màn Đơn của tôi và trang 1 Đơn thuê nội bộ đều có trạng thái Đang thuê
      { seq: 116, custIdx: 0, costumeId: 'costume-12', size: 'S', dayOffset: 0, days: 3, hour: 9, status: 'RENTING' as const, orderType: 'ONLINE' as const, delivery: false },
      { seq: 117, custIdx: 1, costumeId: 'costume-13', size: 'M', dayOffset: 4, days: 2, hour: 14, status: 'BOOKED' as const, orderType: 'COUNTER_PREORDER' as const, delivery: true },
      { seq: 118, custIdx: 2, costumeId: 'costume-14', size: 'S', dayOffset: 5, days: 2, hour: 9, status: 'BOOKED' as const, orderType: 'ONLINE' as const, delivery: false },
      { seq: 119, custIdx: 3, costumeId: 'costume-15', size: 'M', dayOffset: 6, days: 1, hour: 16, status: 'BOOKED' as const, orderType: 'COUNTER_PREORDER' as const, delivery: false },
      { seq: 120, custIdx: 4, costumeId: 'costume-16', size: 'L', dayOffset: 7, days: 3, hour: 10, status: 'BOOKED' as const, orderType: 'ONLINE' as const, delivery: true },
      { seq: 121, custIdx: 2, costumeId: 'costume-17', size: 'S', dayOffset: 8, days: 2, hour: 11, status: 'BOOKED' as const, orderType: 'ONLINE' as const, delivery: false },
      { seq: 122, custIdx: 1, costumeId: 'costume-18', size: 'M', dayOffset: 9, days: 2, hour: 13, status: 'BOOKED' as const, orderType: 'COUNTER_PREORDER' as const, delivery: false },
      { seq: 123, custIdx: 2, costumeId: 'costume-19', size: 'S', dayOffset: 10, days: 1, hour: 15, status: 'CANCELLED' as const, orderType: 'ONLINE' as const, delivery: false },
      { seq: 124, custIdx: 3, costumeId: 'costume-20', size: 'L', dayOffset: 11, days: 2, hour: 9, status: 'BOOKED' as const, orderType: 'COUNTER_PREORDER' as const, delivery: true },
      { seq: 125, custIdx: 4, costumeId: 'costume-21', size: 'M', dayOffset: 12, days: 2, hour: 10, status: 'BOOKED' as const, orderType: 'ONLINE' as const, delivery: false },
      { seq: 126, custIdx: 3, costumeId: 'costume-22', size: 'M', dayOffset: 14, days: 3, hour: 14, status: 'BOOKED' as const, orderType: 'ONLINE' as const, delivery: true },
      { seq: 127, custIdx: 1, costumeId: 'costume-9', size: 'M', dayOffset: 16, days: 2, hour: 11, status: 'CANCELLED' as const, orderType: 'ONLINE' as const, delivery: false },
      { seq: 128, custIdx: 2, costumeId: 'costume-10', size: 'S', dayOffset: -8, days: 2, hour: 10, status: 'RETURNED' as const, orderType: 'COUNTER_DIRECT' as const, delivery: false },
      { seq: 129, custIdx: 3, costumeId: 'costume-11', size: 'M', dayOffset: -10, days: 2, hour: 14, status: 'RETURNED' as const, orderType: 'ONLINE' as const, delivery: false },
      { seq: 130, custIdx: 4, costumeId: 'costume-12', size: 'S', dayOffset: -12, days: 1, hour: 9, status: 'RETURNED' as const, orderType: 'COUNTER_PREORDER' as const, delivery: false },
    ].map((spec) => {
      const demoCustomers = [
        { id: 'cus-1', code: 'KH0001', name: 'Nguyễn Thảo Linh', phone: '0988123456', addr: '45 Lý Thường Kiệt, Quận Hoàn Kiếm, Hà Nội' },
        { id: 'cus-2', code: 'KH0002', name: 'Trần Minh Quân', phone: '0977234567', addr: '12 Nguyễn Chí Thanh, Quận Ba Đình, Hà Nội' },
        { id: 'cus-3', code: 'KH0003', name: 'Lê Hoàng Yến', phone: '0966345678', addr: '88 Cầu Giấy, Quận Cầu Giấy, Hà Nội' },
        { id: 'cus-4', code: 'KH0004', name: 'Phạm Gia Bảo', phone: '0955456789', addr: '210 Xã Đàn, Quận Đống Đa, Hà Nội' },
        { id: 'cus-5', code: 'KH0005', name: 'Vũ Khánh Linh', phone: '0944567890', addr: '18 Tràng Tiền, Quận Hoàn Kiếm, Hà Nội' },
      ];
      const cust = demoCustomers[spec.custIdx];
      const model = costumes.find((c) => c.id === spec.costumeId) ?? costumes[0];
      const pickupAt = isoStoreTime(spec.dayOffset, spec.hour, 0);
      const returnAt = isoStoreTime(spec.dayOffset + spec.days, spec.hour, 0);
      const rentTotal = model.pricePerDay * spec.days;
      const schedDeposit =
        spec.orderType === 'COUNTER_DIRECT'
          ? 0
          : Math.floor((rentTotal * 0.5) / 1000) * 1000;
      const paid =
        spec.status === 'RETURNED' || spec.status === 'RENTING'
          ? rentTotal + model.depositAmount
          : spec.status === 'BOOKED'
            ? schedDeposit
            : 0;
      return buildSeededOrder({
        id: `order-${spec.seq}`,
        orderCode: `DT000${spec.seq}`,
        orderType: spec.orderType,
        status: spec.status,
        customerId: cust.id,
        customerCode: cust.code,
        customerName: cust.name,
        customerPhone: cust.phone,
        pickupMethod: spec.delivery ? 'DELIVERY' : 'AT_STORE',
        receiverName: cust.name,
        receiverPhone: cust.phone,
        deliveryAddress: spec.delivery ? cust.addr : null,
        expectedPickupAt: pickupAt,
        expectedReturnAt: returnAt,
        paidAmount: paid,
        holdExpiresAt: null,
        billImageUrl:
          spec.orderType === 'ONLINE' &&
          (spec.status === 'BOOKED' || spec.status === 'RENTING' || spec.status === 'RETURNED')
            ? mockBillSvg
            : null,
        billUploadedAt:
          spec.orderType === 'ONLINE' &&
          (spec.status === 'BOOKED' || spec.status === 'RENTING' || spec.status === 'RETURNED')
            ? isoFromNowHours(-36)
            : null,
        reconciliationStatus:
          spec.status === 'BOOKED' || spec.status === 'RENTING' || spec.status === 'RETURNED'
            ? 'MATCHED'
            : null,
        reconciliationNote: null,
        cancelReason: spec.status === 'CANCELLED' ? 'Khách thay đổi kế hoạch thuê.' : null,
        cancelledBy: spec.status === 'CANCELLED' ? cust.name : null,
        cancelledAt: spec.status === 'CANCELLED' ? isoStoreTime(-1, 14, 0) : null,
        createdByStaffCode: spec.orderType === 'ONLINE' ? null : 'NV0003',
        createdByStaffName: spec.orderType === 'ONLINE' ? null : 'Nguyễn Minh Anh',
        items: [
          {
            id: `line-${spec.seq}-1`,
            costumeId: model.id,
            costumeCode: model.code,
            costumeName: model.name,
            size: spec.size,
            quantity: 1,
            unitPricePerDay: model.pricePerDay,
            unitDeposit: model.depositAmount,
            thumbnailUrl: thumb(model.id),
          },
        ],
        actualHandoverAt:
          spec.status === 'RETURNED' || spec.status === 'RENTING'
            ? isoStoreTime(spec.dayOffset, spec.hour, 15)
            : null,
        handoverByStaffCode:
          spec.status === 'RETURNED' || spec.status === 'RENTING' ? 'NV0007' : null,
        handoverByStaffName:
          spec.status === 'RETURNED' || spec.status === 'RENTING' ? 'Hoàng Văn Long' : null,
        actualReturnAt: spec.status === 'RETURNED' ? isoStoreTime(spec.dayOffset + spec.days, spec.hour, 0) : null,
        returnByStaffCode: spec.status === 'RETURNED' ? 'NV0007' : null,
        returnByStaffName: spec.status === 'RETURNED' ? 'Hoàng Văn Long' : null,
        returnNote: spec.status === 'RETURNED' ? 'Khách trả đúng hạn, trang phục nguyên vẹn.' : null,
        createdAt: isoFromNowHours(-24 - (spec.seq - 112) * 3),
      });
    }),
  ];
}

function buildInitialPayments(orders: RentalOrderRecord[]): PaymentRecord[] {
  const byCode = (code: string) => orders.find((o) => o.orderCode === code);
  const o101 = byCode('DT000101');
  const o102 = byCode('DT000102');
  const o103 = byCode('DT000103');
  const o104 = byCode('DT000104');
  const o105 = byCode('DT000105');
  const o111 = byCode('DT000111');

  const list: PaymentRecord[] = [];
  if (o101) {
    list.push(
      {
        id: 'pay-1',
        orderId: o101.id,
        orderCode: o101.orderCode,
        amount: o101.scheduleDeposit, // 1.050.000 đ
        method: 'BANK_TRANSFER',
        collectedAt: isoFromNowHours(-23),
        collectedByStaffId: 'staff-11',
        collectedByStaffCode: 'NV0011',
        collectedByStaffName: 'Đặng Phương Thảo',
        isScheduleDeposit: true,
        reconciliationId: 'rec-1',
      },
      {
        id: 'pay-2',
        orderId: o101.id,
        orderCode: o101.orderCode,
        amount: o101.paidAmount - o101.scheduleDeposit, // 6.850.000 đ
        method: 'CASH',
        collectedAt: isoFromNowHours(-6),
        collectedByStaffId: 'staff-12',
        collectedByStaffCode: 'NV0012',
        collectedByStaffName: 'Tạ Quang Minh',
        isScheduleDeposit: false,
        reconciliationId: null,
      },
    );
  }
  if (o102) {
    list.push({
      id: 'pay-3',
      orderId: o102.id,
      orderCode: o102.orderCode,
      amount: o102.paidAmount, // 750.000 đ (chuyển khoản tại quầy — không cần đối soát 5.1.2)
      method: 'BANK_TRANSFER',
      collectedAt: isoFromNowHours(-19),
      collectedByStaffId: 'staff-3',
      collectedByStaffCode: 'NV0003',
      collectedByStaffName: 'Nguyễn Minh Anh',
      isScheduleDeposit: true,
      reconciliationId: null,
    });
  }
  if (o103) {
    list.push({
      id: 'pay-4',
      orderId: o103.id,
      orderCode: o103.orderCode,
      amount: o103.paidAmount,
      method: 'CASH',
      collectedAt: isoFromNowHours(-27),
      collectedByStaffId: 'staff-12',
      collectedByStaffCode: 'NV0012',
      collectedByStaffName: 'Tạ Quang Minh',
      isScheduleDeposit: false,
      reconciliationId: null,
    });
  }
  if (o104) {
    list.push({
      id: 'pay-5',
      orderId: o104.id,
      orderCode: o104.orderCode,
      amount: o104.paidAmount,
      method: 'CASH',
      collectedAt: isoFromNowHours(-73),
      collectedByStaffId: 'staff-12',
      collectedByStaffCode: 'NV0012',
      collectedByStaffName: 'Tạ Quang Minh',
      isScheduleDeposit: false,
      reconciliationId: null,
    });
  }
  if (o105) {
    list.push({
      id: 'pay-6',
      orderId: o105.id,
      orderCode: o105.orderCode,
      amount: o105.paidAmount,
      method: 'CASH',
      collectedAt: isoFromNowHours(-97),
      collectedByStaffId: 'staff-12',
      collectedByStaffCode: 'NV0012',
      collectedByStaffName: 'Tạ Quang Minh',
      isScheduleDeposit: false,
      reconciliationId: null,
    });
  }
  if (o111) {
    list.push({
      id: 'pay-7',
      orderId: o111.id,
      orderCode: o111.orderCode,
      amount: o111.paidAmount,
      method: 'BANK_TRANSFER',
      collectedAt: isoFromNowHours(-140),
      collectedByStaffId: 'staff-11',
      collectedByStaffCode: 'NV0011',
      collectedByStaffName: 'Đặng Phương Thảo',
      isScheduleDeposit: false,
      reconciliationId: null,
    });
  }
  return list;
}

function buildInitialReconciliationTransactions(
  orders: RentalOrderRecord[],
): ReconciliationTransaction[] {
  const byCode = (code: string) => orders.find((o) => o.orderCode === code);
  const o101 = byCode('DT000101');
  const o107 = byCode('DT000107');
  const o110 = byCode('DT000110');

  const list: ReconciliationTransaction[] = [];
  if (o107) {
    list.push({
      id: 'rec-2',
      orderId: o107.id,
      orderCode: o107.orderCode,
      source: 'ONLINE_BILL',
      expectedAmount: o107.scheduleDeposit,
      transferContent: `ĐĐ ${o107.orderCode}`,
      billImageUrl: o107.billImageUrl,
      billUploadedAt: o107.billUploadedAt ?? isoFromNowMinutes(-90),
      paymentMethod: 'BANK_TRANSFER',
      collectedByStaffName: null,
      collectedAt: null,
      status: 'PENDING',
      reconciledByStaffId: null,
      reconciledByStaffCode: null,
      reconciledByStaffName: null,
      reconciledAt: null,
      note: null,
      createdAt: o107.billUploadedAt ?? isoFromNowMinutes(-90),
    });
  }
  if (o110) {
    list.push({
      id: 'rec-4',
      orderId: o110.id,
      orderCode: o110.orderCode,
      source: 'ONLINE_BILL',
      expectedAmount: o110.scheduleDeposit,
      transferContent: `ĐĐ ${o110.orderCode}`,
      billImageUrl: o110.billImageUrl,
      billUploadedAt: o110.billUploadedAt ?? isoFromNowHours(-3),
      paymentMethod: 'BANK_TRANSFER',
      collectedByStaffName: null,
      collectedAt: null,
      status: 'MISMATCHED',
      reconciledByStaffId: 'staff-11',
      reconciledByStaffCode: 'NV0011',
      reconciledByStaffName: 'Đặng Phương Thảo',
      reconciledAt: isoFromNowHours(-2),
      note: o110.reconciliationNote,
      createdAt: o110.billUploadedAt ?? isoFromNowHours(-3),
    });
  }
  if (o101) {
    list.push({
      id: 'rec-1',
      orderId: o101.id,
      orderCode: o101.orderCode,
      source: 'ONLINE_BILL',
      expectedAmount: o101.scheduleDeposit,
      transferContent: `ĐĐ ${o101.orderCode}`,
      billImageUrl: o101.billImageUrl,
      billUploadedAt: isoFromNowHours(-23.5),
      paymentMethod: 'BANK_TRANSFER',
      collectedByStaffName: null,
      collectedAt: null,
      status: 'MATCHED',
      reconciledByStaffId: 'staff-11',
      reconciledByStaffCode: 'NV0011',
      reconciledByStaffName: 'Đặng Phương Thảo',
      reconciledAt: isoFromNowHours(-23),
      note: null,
      createdAt: isoFromNowHours(-23.5),
    });
  }
  return list;
}

function buildInitialCancelRequests(
  orders: RentalOrderRecord[],
): CancelRequestRecord[] {
  const o110 = orders.find((o) => o.orderCode === 'DT000110');
  const o102 = orders.find((o) => o.orderCode === 'DT000102');
  const list: CancelRequestRecord[] = [];
  if (o110) {
    list.push({
      id: 'cancel-req-1',
      orderId: o110.id,
      orderCode: o110.orderCode,
      orderStatusAtRequest: 'PENDING_CONFIRMATION',
      customerName: o110.customerName,
      scheduleDepositPaid: o110.paidAmount,
      reason: 'Khách chuyển thiếu 50.000 đ và báo không có nhu cầu thuê nữa sau khi liên hệ.',
      status: 'PENDING',
      proposedByStaffId: 'staff-3',
      proposedByStaffCode: 'NV0003',
      proposedByStaffName: 'Nguyễn Minh Anh',
      proposedAt: isoFromNowMinutes(-45),
      reviewedByStaffId: null,
      reviewedByStaffCode: null,
      reviewedByStaffName: null,
      reviewedAt: null,
      reviewReason: null,
      depositHandlingNote: null,
    });
  }
  if (o102) {
    list.push({
      id: 'cancel-req-2',
      orderId: o102.id,
      orderCode: o102.orderCode,
      orderStatusAtRequest: 'BOOKED',
      customerName: o102.customerName,
      scheduleDepositPaid: o102.paidAmount,
      reason: 'Khách báo bận đột xuất muốn hủy đơn sát ngày nhận.',
      status: 'REJECTED',
      proposedByStaffId: 'staff-3',
      proposedByStaffCode: 'NV0003',
      proposedByStaffName: 'Nguyễn Minh Anh',
      proposedAt: isoFromNowHours(-5),
      reviewedByStaffId: 'staff-1',
      reviewedByStaffCode: 'NV0001',
      reviewedByStaffName: 'Nguyễn Lan Anh',
      reviewedAt: isoFromNowHours(-4),
      reviewReason: 'Đơn đã để riêng sát lịch nhận, liên hệ tư vấn khách giữ lịch hoặc đổi khung giờ nhận.',
      depositHandlingNote: null,
    });
  }
  return list;
}

function buildInitialCustomerNotifications(
  orders: RentalOrderRecord[],
): CustomerNotificationItem[] {
  const o101 = orders.find((o) => o.orderCode === 'DT000101');
  const o112 = orders.find((o) => o.orderCode === 'DT000112');
  const list: CustomerNotificationItem[] = [];
  if (o101) {
    list.push({
      id: 'cnoti-1',
      customerId: o101.customerId,
      code: 'TB-K1',
      title: 'Đơn được xác nhận',
      content: `Đơn ${o101.orderCode} đã được xác nhận. Số tiền còn phải thanh toán: 0 đ.`,
      createdAt: isoFromNowHours(-23),
      isRead: false,
      targetPath: `/my-orders/${o101.id}`,
      dedupKey: `TB-K1:${o101.id}`,
    });
  }
  if (o112) {
    list.push({
      id: 'cnoti-2',
      customerId: o112.customerId,
      code: 'TB-K2',
      title: 'Đơn đã hủy do hết hạn giữ chỗ',
      content: `Đơn ${o112.orderCode} đã bị hủy do quá 3 giờ chưa tải bill. Bạn có thể tạo đơn mới nếu còn nhu cầu.`,
      createdAt: o112.cancelledAt ?? isoFromNowHours(-12),
      isRead: false,
      targetPath: `/my-orders/${o112.id}`,
      dedupKey: `TB-K2:${o112.id}`,
    });
  }
  return list;
}

const initialCostumes = buildInitialCostumeModels();
const initialInventories = buildInitialInventories();
const initialOrders = buildInitialOrders(initialCostumes);

export const mockDb = {
  staffAccounts: buildInitialStaffAccounts(),
  auditLogs: buildInitialAuditLogs(),
  customers: buildInitialCustomers(),
  costumeModels: initialCostumes,
  inventories: initialInventories,
  orders: initialOrders,
  payments: buildInitialPayments(initialOrders),
  reconciliationTransactions: buildInitialReconciliationTransactions(initialOrders),
  cancelRequests: buildInitialCancelRequests(initialOrders),
  customerNotifications: buildInitialCustomerNotifications(initialOrders),
  nextStaffSequence: SEED_STAFF_SPECS.length + 1,
  nextAuditSequence: 9,
  nextCustomerSequence: 6,
  nextCostumeSequence: initialCostumes.length + 1,
  nextInventorySequence: initialInventories.length + 1,
  nextOrderSequence: 132,
  nextPaymentSequence: 8,
  nextReconciliationSequence: 5,
  nextCancelRequestSequence: 3,
  nextNotificationSequence: 10,
  notificationsByRole: {
    ACCOUNTANT: [
      {
        id: 'noti-1',
        code: 'TB-N1',
        title: 'Có bill chờ đối soát',
        content: 'Đơn DT000107 có bill chờ đối soát, cọc giữ lịch 675.000 đ.',
        createdAt: isoFromNowMinutes(-40),
        isRead: false,
        targetPath: '/admin/reconciliation',
        dedupKey: 'TB-N1:order-107',
      },
    ],
    OWNER: [
      {
        id: 'noti-2',
        code: 'TB-N2',
        title: 'Có yêu cầu hủy chờ duyệt',
        content:
          'Đơn DT000110 có đề xuất hủy: Khách chuyển thiếu 50.000 đ và báo không có nhu cầu thuê nữa sau khi liên hệ.',
        createdAt: isoFromNowMinutes(-45),
        isRead: false,
        targetPath: '/admin/orders?tab=cancel-requests&requestId=cancel-req-1',
        dedupKey: 'TB-N2:cancel-req-1',
      },
    ],
    SALES_HEAD: [
      {
        id: 'noti-3',
        code: 'TB-N2',
        title: 'Có yêu cầu hủy chờ duyệt',
        content:
          'Đơn DT000110 có đề xuất hủy: Khách chuyển thiếu 50.000 đ và báo không có nhu cầu thuê nữa sau khi liên hệ.',
        createdAt: isoFromNowMinutes(-45),
        isRead: false,
        targetPath: '/admin/orders?tab=cancel-requests&requestId=cancel-req-1',
        dedupKey: 'TB-N2:cancel-req-1',
      },
    ],
    WAREHOUSE_STAFF: [] as InternalNotificationItem[],
  } as Record<string, InternalNotificationItem[]>,
};

export function getNotificationsForStaff(
  department: DepartmentCode,
  role: StaffRoleCode,
): InternalNotificationItem[] {
  if (role === 'OWNER') return mockDb.notificationsByRole.OWNER ?? [];
  if (role === 'ACCOUNTANT') return mockDb.notificationsByRole.ACCOUNTANT ?? [];
  if (department === 'SALES_CS' && role === 'DEPARTMENT_HEAD') {
    return mockDb.notificationsByRole.SALES_HEAD ?? [];
  }
  if (department === 'WAREHOUSE_DELIVERY' && (role === 'STAFF' || role === 'DEPARTMENT_HEAD')) {
    return mockDb.notificationsByRole.WAREHOUSE_STAFF ?? [];
  }
  return [];
}

// Helper gọn cho Console (F12) phục vụ chụp ảnh 2 trạng thái tranh chấp tức thời (không hiển thị trên UI)
if (typeof window !== 'undefined') {
  const demoApi = {
    markOrderNotPending: (orderCode: string) => {
      const target = mockDb.orders.find((o) => o.orderCode === orderCode);
      if (!target) return false;
      target.status = 'PENDING_CONFIRMATION';
      target.holdExpiresAt = null;
      return true;
    },
    setAvailableStock: (costumeCode: string, size: string, available: number) => {
      const model = mockDb.costumeModels.find((m) => m.code === costumeCode);
      if (!model) return false;
      const inv = mockDb.inventories.find(
        (row) => row.costumeId === model.id && row.size.toLowerCase() === size.toLowerCase(),
      );
      if (!inv) return false;
      inv.available = Math.max(0, available);
      return true;
    },
  };
  (window as unknown as { __tddDemo?: typeof demoApi }).__tddDemo = demoApi;
}
