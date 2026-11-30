import { MESSAGES } from '@/constants/messages';

const PHONE_REGEX = /^0\d{9}$/;
const HAS_LETTER_REGEX = /[A-Za-z]/;
const HAS_DIGIT_REGEX = /\d/;

export const MAX_SEARCH_KEYWORD_LENGTH = 255;
export const MAX_LOCK_REASON_LENGTH = 500;

export function validateStaffFullName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return MESSAGES.validation.requiredInput('họ tên');
  }
  if (trimmed.length < 2 || trimmed.length > 100) {
    return MESSAGES.validation.fullNameLength;
  }
  return null;
}

export function validateVietnamesePhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return MESSAGES.validation.requiredInput('số điện thoại');
  }
  if (!PHONE_REGEX.test(trimmed)) {
    return MESSAGES.validation.phoneInvalid;
  }
  return null;
}

export function validatePasswordPolicy(value: string): string | null {
  if (!value) {
    return MESSAGES.validation.requiredInput('mật khẩu mới');
  }
  if (value.length < 8 || !HAS_LETTER_REGEX.test(value) || !HAS_DIGIT_REGEX.test(value)) {
    return MESSAGES.validation.passwordInvalid;
  }
  return null;
}

export function validateSearchKeyword(value: string): string | null {
  if (value.length > MAX_SEARCH_KEYWORD_LENGTH) {
    return MESSAGES.validation.keywordMaxLength;
  }
  return null;
}

export function validateLockReason(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return MESSAGES.validation.lockReasonRequired;
  }
  if (trimmed.length > MAX_LOCK_REASON_LENGTH) {
    return MESSAGES.validation.lockReasonMaxLength;
  }
  return null;
}
