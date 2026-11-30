import { Input, Typography, theme } from 'antd';
import type { PasswordProps } from 'antd/es/input';
import { MESSAGES } from '@/constants/messages';

export interface PasswordInputProps extends PasswordProps {
  showRuleHint?: boolean;
}

/**
 * Ô mật khẩu theo docs/01_design-system.md:
 * Có icon mắt ẩn/hiện và tùy chọn dòng gợi ý "Ít nhất 8 ký tự, gồm chữ và số."
 */
export function PasswordInput({ showRuleHint = false, ...rest }: PasswordInputProps) {
  const { token } = theme.useToken();

  return (
    <div>
      <Input.Password {...rest} />
      {showRuleHint && (
        <Typography.Text
          type="secondary"
          style={{
            display: 'block',
            marginTop: 4,
            fontSize: token.fontSizeSM,
          }}
        >
          {MESSAGES.validation.passwordRuleHint}
        </Typography.Text>
      )}
    </div>
  );
}
