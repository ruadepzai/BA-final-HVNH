import { Button, Checkbox, Divider, Flex, Modal, Typography, theme } from 'antd';
import { RENTAL_POLICY_SECTIONS } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';

export interface RentalPolicyModalProps {
  open: boolean;
  agreed: boolean;
  onAgreedChange: (checked: boolean) => void;
  onClose: () => void;
}

/**
 * 4.1.5 (L3-14) – Popup "Chính sách thuê" đầy đủ, cuộn được:
 * Ô tick trong popup đồng bộ 2 chiều với ô trên màn Đặt đơn thuê; bấm Đóng hoặc × giữ nguyên trạng thái đã chọn.
 */
export function RentalPolicyModal({
  open,
  agreed,
  onAgreedChange,
  onClose,
}: RentalPolicyModalProps) {
  const { token } = theme.useToken();

  return (
    <Modal
      open={open}
      title={MESSAGES.customerPortal.policyTitle}
      onCancel={onClose}
      width={680}
      footer={
        <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
          <Checkbox
            checked={agreed}
            onChange={(e) => onAgreedChange(e.target.checked)}
          >
            {MESSAGES.customerPortal.policyAgreeCheckbox}
          </Checkbox>

          <Button type="default" onClick={onClose}>
            {MESSAGES.common.close}
          </Button>
        </Flex>
      }
    >
      <div
        style={{
          maxHeight: 380,
          overflowY: 'auto',
          paddingRight: token.paddingSM,
        }}
      >
        <Flex vertical gap={token.padding}>
          {RENTAL_POLICY_SECTIONS.map((section, idx) => (
            <div key={section.title}>
              <Typography.Text strong style={{ display: 'block', marginBottom: 4 }}>
                {section.title}
              </Typography.Text>
              <Typography.Paragraph style={{ margin: 0 }}>
                {section.fullText}
              </Typography.Paragraph>
              {idx < RENTAL_POLICY_SECTIONS.length - 1 && (
                <Divider style={{ margin: `${token.padding}px 0 0` }} />
              )}
            </div>
          ))}
        </Flex>
      </div>
    </Modal>
  );
}
