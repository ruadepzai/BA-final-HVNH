import { Input, Typography, theme } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import type { ChangeEvent, KeyboardEvent } from 'react';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSearch?: () => void;
  placeholder?: string;
  error?: string | null;
  style?: React.CSSProperties;
  disabled?: boolean;
}

/**
 * Ô tìm kiếm theo docs/01_design-system.md:
 * Có nút × bên phải khi đã nhập chữ; hiển thị dòng lỗi đỏ bên dưới khi vượt quá giới hạn ký tự.
 */
export function SearchInput({
  value,
  onChange,
  onSearch,
  placeholder,
  error,
  style,
  disabled = false,
}: SearchInputProps) {
  const { token } = theme.useToken();

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && onSearch) {
      onSearch();
    }
  };

  return (
    <div style={style}>
      <Input
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        allowClear
        disabled={disabled}
        status={error ? 'error' : undefined}
        prefix={<SearchOutlined style={{ color: token.colorTextSecondary }} />}
      />
      {error && (
        <Typography.Text
          type="danger"
          style={{
            display: 'block',
            marginTop: 4,
            fontSize: token.fontSizeSM,
          }}
        >
          {error}
        </Typography.Text>
      )}
    </div>
  );
}
