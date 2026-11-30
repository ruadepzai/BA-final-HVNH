import type { ThemeConfig } from 'antd';

/**
 * Nguồn cấu hình màu sắc, font chữ, khoảng cách và bo góc duy nhất cho toàn dự án.
 * Đối chiếu: docs/01_design-system.md
 */
export const APP_COLORS = {
  primary: '#315C91',
  primaryBg: '#EAF0F7',
  infoBlue: '#2474BF',
  purple: '#7B5EA7',
  success: '#2E8B57',
  warning: '#E0A800',
  error: '#C0392B',
  errorBg: '#FDF2F2',
  errorBorder: '#C0392B',
  successBg: '#EEF7F2',
  warningBg: '#FFF9E6',
  text: '#333333',
  textSecondary: '#666666',
  textInverse: '#FFFFFF',
  bgLayout: '#FAFAFA',
  bgContainer: '#FFFFFF',
  bgDisabled: '#E9E9E9',
  border: '#C8C8C8',
} as const;

export const APP_FONT = {
  family: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  sizeHeading1: 24,
  sizeHeading2: 18,
  sizeBase: 14,
  sizeSmall: 12,
} as const;

export const APP_SPACING = {
  sm: 8,
  md: 16,
  lg: 24,
} as const;

export const APP_RADIUS = 8;

export const appThemeConfig: ThemeConfig = {
  token: {
    colorPrimary: APP_COLORS.primary,
    colorPrimaryBg: APP_COLORS.primaryBg,
    colorInfo: APP_COLORS.infoBlue,
    colorSuccess: APP_COLORS.success,
    colorWarning: APP_COLORS.warning,
    colorError: APP_COLORS.error,
    colorText: APP_COLORS.text,
    colorTextSecondary: APP_COLORS.textSecondary,
    colorBgLayout: APP_COLORS.bgLayout,
    colorBgContainer: APP_COLORS.bgContainer,
    colorBgContainerDisabled: APP_COLORS.bgDisabled,
    colorTextDisabled: APP_COLORS.textSecondary,
    colorBorder: APP_COLORS.border,
    fontFamily: APP_FONT.family,
    fontSize: APP_FONT.sizeBase,
    fontSizeSM: APP_FONT.sizeSmall,
    fontSizeHeading2: APP_FONT.sizeHeading1,
    fontSizeHeading4: APP_FONT.sizeHeading2,
    borderRadius: APP_RADIUS,
    controlHeight: 36,
    paddingSM: APP_SPACING.sm,
    padding: APP_SPACING.md,
    paddingLG: APP_SPACING.lg,
  },
  components: {
    Button: {
      borderRadius: APP_RADIUS,
      defaultBorderColor: APP_COLORS.primary,
      defaultColor: APP_COLORS.primary,
      defaultBg: APP_COLORS.bgContainer,
      defaultHoverBorderColor: APP_COLORS.primary,
      defaultHoverColor: APP_COLORS.primary,
      defaultHoverBg: APP_COLORS.primaryBg,
      dangerColor: APP_COLORS.textInverse,
      colorError: APP_COLORS.error,
      colorBgContainerDisabled: APP_COLORS.bgDisabled,
      colorTextDisabled: APP_COLORS.textSecondary,
      borderColorDisabled: APP_COLORS.border,
    },
    Table: {
      headerBg: APP_COLORS.bgDisabled,
      headerColor: APP_COLORS.text,
      borderColor: APP_COLORS.border,
      headerBorderRadius: APP_RADIUS,
      rowHoverBg: APP_COLORS.primaryBg,
    },
    Menu: {
      itemSelectedBg: APP_COLORS.primaryBg,
      itemSelectedColor: APP_COLORS.primary,
      itemHoverBg: APP_COLORS.primaryBg,
      itemHoverColor: APP_COLORS.primary,
      itemColor: APP_COLORS.text,
      groupTitleColor: APP_COLORS.textSecondary,
      itemBorderRadius: APP_RADIUS,
    },
    Input: {
      borderRadius: APP_RADIUS,
      activeBorderColor: APP_COLORS.primary,
      hoverBorderColor: APP_COLORS.primary,
      errorActiveShadow: 'none',
    },
    Select: {
      borderRadius: APP_RADIUS,
      optionSelectedBg: APP_COLORS.primaryBg,
      optionSelectedColor: APP_COLORS.primary,
    },
    DatePicker: {
      borderRadius: APP_RADIUS,
    },
    Modal: {
      borderRadiusLG: APP_RADIUS,
    },
    Card: {
      borderRadiusLG: APP_RADIUS,
    },
    Tag: {
      borderRadiusSM: APP_RADIUS,
    },
    Layout: {
      headerBg: APP_COLORS.bgContainer,
      siderBg: APP_COLORS.bgContainer,
      bodyBg: APP_COLORS.bgLayout,
      footerBg: APP_COLORS.bgContainer,
    },
  },
};

/**
 * Đồng bộ CSS variables từ APP_COLORS vào :root để các style phụ trợ không bao giờ hardcode màu.
 */
export function applyThemeCssVariables(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--app-color-primary', APP_COLORS.primary);
  root.style.setProperty('--app-color-primary-bg', APP_COLORS.primaryBg);
  root.style.setProperty('--app-color-error', APP_COLORS.error);
  root.style.setProperty('--app-color-error-bg', APP_COLORS.errorBg);
  root.style.setProperty('--app-color-success', APP_COLORS.success);
  root.style.setProperty('--app-color-success-bg', APP_COLORS.successBg);
  root.style.setProperty('--app-color-warning', APP_COLORS.warning);
  root.style.setProperty('--app-color-warning-bg', APP_COLORS.warningBg);
  root.style.setProperty('--app-color-text', APP_COLORS.text);
  root.style.setProperty('--app-color-text-secondary', APP_COLORS.textSecondary);
  root.style.setProperty('--app-color-bg-layout', APP_COLORS.bgLayout);
  root.style.setProperty('--app-color-bg-container', APP_COLORS.bgContainer);
  root.style.setProperty('--app-color-bg-disabled', APP_COLORS.bgDisabled);
  root.style.setProperty('--app-color-border', APP_COLORS.border);
  root.style.setProperty('--app-font-family', APP_FONT.family);
  root.style.setProperty('--app-radius', `${APP_RADIUS}px`);
}
