import { Button, Flex, Modal } from 'antd';
import type { ReactNode } from 'react';
import { MESSAGES } from '@/constants/messages';

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmText: string;
  cancelText?: string;
  danger?: boolean;
  loading?: boolean;
  maskClosable?: boolean;
  closable?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  width?: number;
}

/**
 * Popup xác nhận theo docs/01_design-system.md:
 * Dùng nút Nguy hiểm (nền #C0392B, chữ trắng) khi danger=true.
 */
export function ConfirmModal({
  open,
  title,
  children,
  confirmText,
  cancelText = MESSAGES.common.cancel,
  danger = false,
  loading = false,
  maskClosable = true,
  closable = true,
  onConfirm,
  onCancel,
  width = 480,
}: ConfirmModalProps) {
  return (
    <Modal
      open={open}
      title={title}
      onCancel={onCancel}
      maskClosable={maskClosable}
      closable={closable}
      destroyOnHidden
      width={width}
      footer={
        <Flex justify="end" gap={8}>
          <Button type="default" onClick={onCancel} disabled={loading}>
            {cancelText}
          </Button>
          <Button
            type="primary"
            danger={danger}
            loading={loading}
            onClick={onConfirm}
          >
            {confirmText}
          </Button>
        </Flex>
      }
    >
      {children}
    </Modal>
  );
}
