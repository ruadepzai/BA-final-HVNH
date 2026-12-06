import {
  Breadcrumb,
  Button,
  Card,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Spin,
  Typography,
  theme,
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmModal, ErrorBanner } from '@/components';
import {
  ALL_ADMIN_COSTUME_CATEGORIES,
  COSTUME_CATEGORY_LABELS,
  MAX_COSTUME_DESCRIPTION_LENGTH,
  MAX_COSTUME_IMAGES,
  MAX_COSTUME_NAME_LENGTH,
  validateCostumeImageFile,
} from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  createCostumeModel,
  getCostumeDetail,
  isCostumeNameDuplicatedSync,
  updateCostumeModel,
} from '@/services/costumeService';
import { ServiceError } from '@/services/delay';
import type { CostumeCategory, CostumeImageItem, CostumeModel } from '@/types/costume';

interface CostumeFormValues {
  name: string;
  category: CostumeCategory;
  pricePerDay: number | null;
  depositAmount: number | null;
  description: string;
}

interface InvalidFileFeedback {
  id: string;
  fileName: string;
  errorMessage: string;
}

const DEFAULT_CREATE_VALUES: CostumeFormValues = {
  name: '',
  category: 'AO_DAI',
  pricePerDay: 0,
  depositAmount: 0,
  description: '',
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

export interface CostumeFormPageProps {
  mode: 'create' | 'edit';
}

/**
 * Form gộp 3.1.1 Thêm mẫu trang phục & 3.1.2 Sửa mẫu trang phục:
 * - Đáp ứng đầy đủ validate, tải 1–5 ảnh JPG/PNG ≤ 5 MB, thẻ tệp lỗi viền đỏ,
 *   cảnh báo thoát khi có dữ liệu chưa lưu, và hộp thoại thành công.
 * - Sau khi thêm mới (3.1.1 AC3.6), bấm "Đóng" điều hướng sang 3.1.4 Thiết lập số lượng.
 */
export default function CostumeFormPage({ mode }: CostumeFormPageProps) {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { staffUser, hasStaffPermission } = useAuth();
  const canEditInventory = hasStaffPermission('EDIT_COSTUME_INFO');
  const [form] = Form.useForm<CostumeFormValues>();
  const watchedName = Form.useWatch('name', form) ?? '';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isEdit = mode === 'edit';

  const [initialModel, setInitialModel] = useState<CostumeModel | null>(null);
  const [initialFormSnapshot, setInitialFormSnapshot] =
    useState<CostumeFormValues>(DEFAULT_CREATE_VALUES);
  const [initialImageIds, setInitialImageIds] = useState<string>('');
  const [loadingInitial, setLoadingInitial] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [images, setImages] = useState<CostumeImageItem[]>([]);
  const [invalidFiles, setInvalidFiles] = useState<InvalidFileFeedback[]>([]);
  const [imageFieldError, setImageFieldError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);
  const [successDialog, setSuccessDialog] = useState<{
    open: boolean;
    savedModel: CostumeModel | null;
  }>({ open: false, savedModel: null });

  useEffect(() => {
    if (!isEdit) {
      form.setFieldsValue(DEFAULT_CREATE_VALUES);
      setInitialFormSnapshot(DEFAULT_CREATE_VALUES);
      setImages([]);
      setInitialImageIds('');
      setLoadingInitial(false);
      return;
    }

    if (!staffUser || !id) return;
    setLoadingInitial(true);
    setLoadError(null);

    void getCostumeDetail(staffUser.id, id)
      .then((detail) => {
        const snapshot: CostumeFormValues = {
          name: detail.name,
          category: detail.category,
          pricePerDay: detail.pricePerDay,
          depositAmount: detail.depositAmount,
          description: detail.description,
        };
        setInitialModel(detail);
        setInitialFormSnapshot(snapshot);
        form.setFieldsValue(snapshot);
        setImages(detail.images);
        setInitialImageIds(detail.images.map((i) => i.id).join(','));
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      })
      .finally(() => {
        setLoadingInitial(false);
      });
  }, [isEdit, id, staffUser, form]);

  const categoryOptions = useMemo(
    () =>
      ALL_ADMIN_COSTUME_CATEGORIES.map((cat) => ({
        value: cat,
        label: COSTUME_CATEGORY_LABELS[cat],
      })),
    [],
  );

  const isDirty = (): boolean => {
    const current = form.getFieldsValue(true) as Partial<CostumeFormValues>;
    const currentImageIds = images.map((i) => i.id).join(',');
    return (
      (current.name ?? '') !== initialFormSnapshot.name ||
      (current.category ?? 'AO_DAI') !== initialFormSnapshot.category ||
      Number(current.pricePerDay ?? 0) !== Number(initialFormSnapshot.pricePerDay ?? 0) ||
      Number(current.depositAmount ?? 0) !== Number(initialFormSnapshot.depositAmount ?? 0) ||
      (current.description ?? '') !== initialFormSnapshot.description ||
      currentImageIds !== initialImageIds ||
      invalidFiles.length > 0
    );
  };

  const handleRequestExit = () => {
    if (isDirty()) {
      setUnsavedConfirmOpen(true);
      return;
    }
    navigate('/admin/costumes');
  };

  const handleFilesSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    setImageFieldError(null);
    const nextValidImages: CostumeImageItem[] = [];
    const nextInvalidFiles: InvalidFileFeedback[] = [];
    let remainingSlots = MAX_COSTUME_IMAGES - images.length;

    for (const file of Array.from(fileList)) {
      const check = validateCostumeImageFile(file);
      if (!check.valid) {
        nextInvalidFiles.push({
          id: `invalid-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          fileName: file.name,
          errorMessage: check.message ?? MESSAGES.costumes.form.imageRuleError,
        });
        setImageFieldError(MESSAGES.costumes.form.imageRuleError);
        continue;
      }
      if (remainingSlots <= 0) {
        setImageFieldError(MESSAGES.costumes.form.imageMaxCountError);
        break;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        nextValidImages.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          name: file.name,
          url: dataUrl,
          sizeBytes: file.size,
          mimeType: file.type || 'image/jpeg',
        });
        remainingSlots -= 1;
      } catch {
        nextInvalidFiles.push({
          id: `invalid-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          fileName: file.name,
          errorMessage: MESSAGES.costumes.form.imageRuleError,
        });
      }
    }

    if (nextValidImages.length > 0) {
      setImages((prev) => [...prev, ...nextValidImages]);
    }
    if (nextInvalidFiles.length > 0) {
      setInvalidFiles((prev) => [...prev, ...nextInvalidFiles]);
    }

    // Reset input để có thể chọn lại cùng tệp sau khi xóa
    event.target.value = '';
  };

  const handleRemoveImage = (imageId: string) => {
    setImages((prev) => prev.filter((img) => img.id !== imageId));
  };

  const handleRemoveInvalidFile = (invalidId: string) => {
    setInvalidFiles((prev) => {
      const next = prev.filter((item) => item.id !== invalidId);
      if (next.length === 0) setImageFieldError(null);
      return next;
    });
  };

  const handleFinish = async (values: CostumeFormValues) => {
    if (!staffUser) return;
    setBannerError(null);
    setImageFieldError(null);

    const fieldErrors: Partial<Record<keyof CostumeFormValues, string>> = {};
    const trimmedName = (values.name ?? '').trim();
    const price = Number(values.pricePerDay ?? 0);
    const deposit = Number(values.depositAmount ?? 0);
    const description = values.description ?? '';

    if (!trimmedName) {
      fieldErrors.name = MESSAGES.costumes.form.nameRequired;
    } else if (trimmedName.length > MAX_COSTUME_NAME_LENGTH) {
      fieldErrors.name = MESSAGES.costumes.form.nameMaxLength;
    } else if (isCostumeNameDuplicatedSync(trimmedName, isEdit ? id : undefined)) {
      fieldErrors.name = MESSAGES.costumes.form.nameDuplicated;
    }

    if (!values.category) {
      fieldErrors.category = MESSAGES.costumes.form.categoryRequired;
    }

    if (!Number.isInteger(price) || price <= 0) {
      fieldErrors.pricePerDay = MESSAGES.costumes.form.priceInvalid;
    }

    if (!Number.isInteger(deposit) || deposit <= 0) {
      fieldErrors.depositAmount = MESSAGES.costumes.form.depositInvalid;
    }

    if (description.length > MAX_COSTUME_DESCRIPTION_LENGTH) {
      fieldErrors.description = MESSAGES.costumes.form.descriptionMaxLength;
    }

    let hasImageError = false;
    if (invalidFiles.length > 0) {
      setImageFieldError(MESSAGES.costumes.form.imageRuleError);
      hasImageError = true;
    } else if (images.length === 0) {
      setImageFieldError(MESSAGES.costumes.form.imageRequired);
      hasImageError = true;
    }

    if (Object.keys(fieldErrors).length > 0 || hasImageError) {
      form.setFields(
        Object.entries(fieldErrors).map(([name, error]) => ({
          name: name as keyof CostumeFormValues,
          errors: error ? [error] : [],
        })),
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit && id) {
        const res = await updateCostumeModel(staffUser.id, {
          id,
          name: trimmedName,
          category: values.category,
          pricePerDay: price,
          depositAmount: deposit,
          description,
          images,
        });
        setSuccessDialog({ open: true, savedModel: res.model });
      } else {
        const created = await createCostumeModel(staffUser.id, {
          name: trimmedName,
          category: values.category,
          pricePerDay: price,
          depositAmount: deposit,
          description,
          images,
        });
        setSuccessDialog({ open: true, savedModel: created });
      }
    } catch (err) {
      if (err instanceof ServiceError) {
        if (err.fieldErrors) {
          if (err.fieldErrors.images) {
            setImageFieldError(err.fieldErrors.images);
          }
          const formFieldErrors = Object.entries(err.fieldErrors).filter(
            ([key]) => key !== 'images',
          );
          if (formFieldErrors.length > 0) {
            form.setFields(
              formFieldErrors.map(([name, error]) => ({
                name: name as keyof CostumeFormValues,
                errors: [error],
              })),
            );
          }
        } else {
          setBannerError(err.message);
        }
      } else {
        setBannerError(MESSAGES.common.loadError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseSuccessDialog = () => {
    const saved = successDialog.savedModel;
    setSuccessDialog({ open: false, savedModel: null });
    if (!isEdit && saved && canEditInventory) {
      // AC 3.1.3 AC1: Chỉ Trưởng bộ phận Kho có quyền Sửa số lượng; NV Kho quay về danh sách mẫu
      navigate(`/admin/costumes/${saved.id}/inventory`, { replace: true });
    } else {
      navigate('/admin/costumes', { replace: true });
    }
  };

  if (loadingInitial) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: 240 }}>
        <Spin size="large" />
      </Flex>
    );
  }

  if (loadError) {
    return (
      <Flex vertical gap={token.padding}>
        <ErrorBanner message={loadError} />
        <div>
          <Button type="default" onClick={() => navigate('/admin/costumes')}>
            {MESSAGES.common.back}
          </Button>
        </div>
      </Flex>
    );
  }

  return (
    <Flex vertical gap={token.padding}>
      <Breadcrumb
        items={[
          { title: MESSAGES.costumes.breadcrumbRoot },
          {
            title: (
              <a
                onClick={(e) => {
                  e.preventDefault();
                  handleRequestExit();
                }}
              >
                {MESSAGES.costumes.breadcrumbCostumes}
              </a>
            ),
          },
          {
            title: isEdit
              ? MESSAGES.costumes.breadcrumbEdit
              : MESSAGES.costumes.breadcrumbAdd,
          },
        ]}
      />

      <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
        {isEdit && initialModel
          ? MESSAGES.costumes.form.editTitle(initialModel.code)
          : MESSAGES.costumes.form.createTitle}
      </Typography.Title>

      {bannerError && <ErrorBanner message={bannerError} />}

      <Card style={{ maxWidth: 860 }}>
        <Form<CostumeFormValues>
          form={form}
          layout="vertical"
          requiredMark
          onFinish={handleFinish}
        >
          <Form.Item
            label={MESSAGES.costumes.form.nameLabel}
            name="name"
            extra={
              <div style={{ textAlign: 'right', marginTop: 2 }}>
                <Typography.Text
                  type={watchedName.length > MAX_COSTUME_NAME_LENGTH ? 'danger' : 'secondary'}
                  style={{ fontSize: token.fontSizeSM }}
                >
                  {watchedName.length} / {MAX_COSTUME_NAME_LENGTH}
                </Typography.Text>
              </div>
            }
            rules={[
              {
                required: true,
                whitespace: true,
                message: MESSAGES.costumes.form.nameRequired,
              },
              {
                validator: async (_, value: string | undefined) => {
                  const trimmed = (value ?? '').trim();
                  if (!trimmed) return;
                  if (trimmed.length > MAX_COSTUME_NAME_LENGTH) {
                    throw new Error(MESSAGES.costumes.form.nameMaxLength);
                  }
                  if (isCostumeNameDuplicatedSync(trimmed, isEdit ? id : undefined)) {
                    throw new Error(MESSAGES.costumes.form.nameDuplicated);
                  }
                },
              },
            ]}
          >
            <Input
              placeholder={MESSAGES.costumes.form.namePlaceholder}
              maxLength={MAX_COSTUME_NAME_LENGTH + 5}
            />
          </Form.Item>

          <Flex wrap gap={token.padding}>
            <Form.Item
              label={MESSAGES.costumes.form.categoryLabel}
              name="category"
              style={{ flex: '1 1 240px' }}
              rules={[
                {
                  required: true,
                  message: MESSAGES.costumes.form.categoryRequired,
                },
              ]}
            >
              <Select options={categoryOptions} />
            </Form.Item>

            <Form.Item
              label={MESSAGES.costumes.form.priceLabel}
              name="pricePerDay"
              style={{ flex: '1 1 220px' }}
              rules={[
                {
                  required: true,
                  message: MESSAGES.costumes.form.priceInvalid,
                },
              ]}
            >
              <InputNumber<number>
                style={{ width: '100%' }}
                min={0}
                step={50000}
                precision={0}
                suffix="đ"
                formatter={(val) =>
                  `${val ?? 0}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                }
                parser={(val) => Number((val ?? '0').replace(/\./g, '').replace(/[^\d]/g, ''))}
              />
            </Form.Item>

            <Form.Item
              label={MESSAGES.costumes.form.depositLabel}
              name="depositAmount"
              style={{ flex: '1 1 220px' }}
              rules={[
                {
                  required: true,
                  message: MESSAGES.costumes.form.depositInvalid,
                },
              ]}
            >
              <InputNumber<number>
                style={{ width: '100%' }}
                min={0}
                step={100000}
                precision={0}
                suffix="đ"
                formatter={(val) =>
                  `${val ?? 0}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                }
                parser={(val) => Number((val ?? '0').replace(/\./g, '').replace(/[^\d]/g, ''))}
              />
            </Form.Item>
          </Flex>

          <Form.Item label={MESSAGES.costumes.form.descriptionLabel} name="description">
            <Input.TextArea
              rows={4}
              showCount
              maxLength={MAX_COSTUME_DESCRIPTION_LENGTH}
              placeholder={MESSAGES.costumes.form.descriptionPlaceholder}
            />
          </Form.Item>

          {/* Khối tải ảnh mẫu 1–5 ảnh */}
          <Form.Item
            label={MESSAGES.costumes.form.imagesLabel}
            required
            validateStatus={imageFieldError ? 'error' : undefined}
            help={imageFieldError ?? undefined}
          >
            <Flex vertical gap={token.paddingSM}>
              <Flex wrap gap={token.paddingSM} align="center">
                {images.map((img) => (
                  <div
                    key={img.id}
                    style={{
                      position: 'relative',
                      width: 108,
                      height: 108,
                      borderRadius: token.borderRadius,
                      border: `1px solid ${token.colorBorder}`,
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={img.url}
                      alt={img.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <Button
                      type="text"
                      danger
                      size="small"
                      icon={<CloseCircleOutlined />}
                      aria-label={`Xóa ảnh ${img.name}`}
                      onClick={() => handleRemoveImage(img.id)}
                      style={{
                        position: 'absolute',
                        top: 2,
                        right: 2,
                        backgroundColor: token.colorBgContainer,
                        borderRadius: '50%',
                        padding: 0,
                        width: 22,
                        height: 22,
                        minWidth: 22,
                      }}
                    />
                  </div>
                ))}

                {images.length < MAX_COSTUME_IMAGES && (
                  <Flex align="center" gap={token.paddingSM}>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        width: 108,
                        height: 108,
                        borderRadius: token.borderRadius,
                        border: `1px dashed ${imageFieldError ? token.colorError : token.colorBorder}`,
                        backgroundColor: token.colorBgLayout,
                        color: token.colorPrimary,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <PlusOutlined />
                      <span style={{ fontSize: token.fontSizeSM }}>
                        {MESSAGES.costumes.form.uploadButton}
                      </span>
                    </button>
                    <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                      {MESSAGES.costumes.form.uploadHint}
                    </Typography.Text>
                  </Flex>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => void handleFilesSelected(e)}
                />
              </Flex>

              {/* Khung hiển thị tệp lỗi viền đỏ theo Wireframe 3.1.1 mục 3.4 */}
              {invalidFiles.map((bad) => (
                <Flex
                  key={bad.id}
                  align="center"
                  justify="space-between"
                  gap={token.paddingSM}
                  style={{
                    padding: `${token.paddingSM}px ${token.padding}px`,
                    border: `1px solid ${token.colorError}`,
                    borderRadius: token.borderRadius,
                    backgroundColor: 'var(--app-color-error-bg)',
                  }}
                >
                  <Space align="start">
                    <ExclamationCircleOutlined style={{ color: token.colorError, marginTop: 3 }} />
                    <Flex vertical>
                      <Typography.Text strong style={{ color: token.colorError }}>
                        {bad.fileName}
                      </Typography.Text>
                      <Typography.Text style={{ color: token.colorError, fontSize: token.fontSizeSM }}>
                        {bad.errorMessage}
                      </Typography.Text>
                    </Flex>
                  </Space>
                  <Button
                    type="text"
                    danger
                    size="small"
                    onClick={() => handleRemoveInvalidFile(bad.id)}
                  >
                    Xóa
                  </Button>
                </Flex>
              ))}
            </Flex>
          </Form.Item>

          <Flex justify="end" gap={token.paddingSM} style={{ marginTop: token.paddingLG }}>
            <Button type="default" onClick={handleRequestExit} disabled={submitting}>
              {MESSAGES.common.back}
            </Button>
            <Button type="primary" htmlType="submit" loading={submitting}>
              {isEdit
                ? MESSAGES.costumes.form.editSubmit
                : MESSAGES.costumes.form.createSubmit}
            </Button>
          </Flex>
        </Form>
      </Card>

      {/* Pop-up cảnh báo thoát khi có dữ liệu chưa lưu */}
      <ConfirmModal
        open={unsavedConfirmOpen}
        title={MESSAGES.costumes.unsavedConfirm.title}
        confirmText={MESSAGES.costumes.unsavedConfirm.yes}
        cancelText={MESSAGES.costumes.unsavedConfirm.no}
        danger
        onCancel={() => setUnsavedConfirmOpen(false)}
        onConfirm={() => {
          setUnsavedConfirmOpen(false);
          navigate('/admin/costumes');
        }}
      >
        <Typography.Text>{MESSAGES.costumes.unsavedConfirm.message}</Typography.Text>
      </ConfirmModal>

      {/* Dialog thông báo thành công */}
      <Modal
        open={successDialog.open}
        title={
          <Space>
            <CheckCircleOutlined style={{ color: token.colorSuccess }} />
            <span>
              {isEdit
                ? MESSAGES.costumes.form.editSuccessTitle
                : MESSAGES.costumes.form.createSuccessTitle}
            </span>
          </Space>
        }
        onCancel={handleCloseSuccessDialog}
        maskClosable={false}
        footer={
          <Button type="primary" onClick={handleCloseSuccessDialog}>
            {MESSAGES.common.close}
          </Button>
        }
      >
        {successDialog.savedModel && (
          <Flex vertical gap={token.paddingSM}>
            <Typography.Text>
              {isEdit
                ? MESSAGES.costumes.form.editSuccessDesc(
                    successDialog.savedModel.code,
                    successDialog.savedModel.name,
                  )
                : MESSAGES.costumes.form.createSuccessDesc(successDialog.savedModel.name)}
            </Typography.Text>
            {!isEdit && (
              <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                Mã mẫu được cấp: <strong>{successDialog.savedModel.code}</strong>.
                {canEditInventory ? ` ${MESSAGES.costumes.form.createSuccessNextHint}` : ''}
              </Typography.Text>
            )}
          </Flex>
        )}
      </Modal>
    </Flex>
  );
}
