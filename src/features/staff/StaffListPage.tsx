import {
  Button,
  Card,
  Flex,
  Select,
  Space,
  Switch,
  Typography,
  message,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ConfirmModal,
  DataTable,
  SearchInput,
  StatusTag,
} from '@/components';
import {
  ALL_DEPARTMENTS,
  DEPARTMENT_LABELS,
  ROLE_LABELS,
} from '@/constants/departments';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { ServiceError } from '@/services/delay';
import {
  DEFAULT_STAFF_PAGE_SIZE,
  createStaffAccount,
  getStaffList,
  issueTempPasswordForStaff,
  lockStaffAccount,
  unlockStaffAccount,
  updateStaffAccount,
} from '@/services/staffService';
import type { DepartmentCode, StaffStatus } from '@/types/auth';
import type {
  CreateStaffPayload,
  StaffAccountView,
  TempPasswordResult,
  UpdateStaffPayload,
} from '@/types/staff';
import { validateSearchKeyword } from '@/utils/validation';
import { LockStaffModal } from './LockStaffModal';
import { StaffFormModal } from './StaffFormModal';
import { TempPasswordModal } from './TempPasswordModal';
import { UnlockStaffModal } from './UnlockStaffModal';

interface AppliedFilterState {
  keyword: string;
  department: DepartmentCode | 'ALL';
  status: StaffStatus | 'ALL';
}

const ENABLE_DEMO_CONTROLS = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

/**
 * 1.2.7 – Màn hình Danh sách tài khoản nhân viên (tích hợp 1.2.1, 1.2.2, 1.2.3, 1.2.6).
 * Bố cục chuẩn theo docs/07_mo-ta-man-hinh.md & Wireframe 1.2.7:
 * tiêu đề trang + nút "+ Tạo tài khoản" (góc phải) -> hàng bộ lọc -> bảng -> phân trang.
 */
export default function StaffListPage() {
  const { token } = theme.useToken();
  const { staffUser, refreshStaffSession } = useAuth();

  // Trạng thái bộ lọc trên giao diện (nháp) & bộ lọc đang áp dụng
  const [keywordInput, setKeywordInput] = useState('');
  const [keywordError, setKeywordError] = useState<string | null>(null);
  const [departmentInput, setDepartmentInput] = useState<DepartmentCode | 'ALL'>('ALL');
  const [statusInput, setStatusInput] = useState<StaffStatus | 'ALL'>('ALL');
  const [appliedFilter, setAppliedFilter] = useState<AppliedFilterState>({
    keyword: '',
    department: 'ALL',
    status: 'ALL',
  });

  // Trạng thái dữ liệu bảng
  const [rows, setRows] = useState<StaffAccountView[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalInSystem, setTotalInSystem] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [simulateError, setSimulateError] = useState(false);

  // Modal Tạo / Sửa (1.2.1, 1.2.2)
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffAccountView | null>(null);

  // Modal Khóa / Mở khóa (1.2.3)
  const [lockingStaff, setLockingStaff] = useState<StaffAccountView | null>(null);
  const [unlockingStaff, setUnlockingStaff] = useState<StaffAccountView | null>(null);

  // Modal Cấp MK tạm & Hiển thị MK tạm 1 lần (1.2.1, 1.2.6)
  const [confirmIssueTarget, setConfirmIssueTarget] = useState<StaffAccountView | null>(null);
  const [issuingTempPassword, setIssuingTempPassword] = useState(false);
  const [tempPasswordModalState, setTempPasswordModalState] = useState<{
    open: boolean;
    mode: 'created' | 'issued';
    result: TempPasswordResult | null;
    targetStaff: StaffAccountView | null;
  }>({
    open: false,
    mode: 'created',
    result: null,
    targetStaff: null,
  });

  const fetchList = useCallback(
    async (targetPage: number, filter: AppliedFilterState, forceError: boolean) => {
      if (!staffUser) return;
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getStaffList(
          staffUser.id,
          {
            keyword: filter.keyword,
            department: filter.department,
            status: filter.status,
            page: targetPage,
            pageSize: DEFAULT_STAFF_PAGE_SIZE,
          },
          { simulateError: forceError },
        );
        setRows(res.items);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalItems(res.total);
        setTotalInSystem(res.totalInSystem);
      } catch (err) {
        if (err instanceof ServiceError && err.code === 'LOCKED') {
          refreshStaffSession();
          return;
        }
        setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      } finally {
        setLoading(false);
      }
    },
    [staffUser, refreshStaffSession],
  );

  useEffect(() => {
    void fetchList(page, appliedFilter, simulateError);
  }, [fetchList, page, appliedFilter, simulateError]);

  const handleSearchSubmit = () => {
    const err = validateSearchKeyword(keywordInput);
    if (err) {
      setKeywordError(err);
      return;
    }
    setKeywordError(null);
    setPage(1);
    setAppliedFilter({
      keyword: keywordInput,
      department: departmentInput,
      status: statusInput,
    });
  };

  const handleKeywordChange = (value: string) => {
    setKeywordInput(value);
    const err = validateSearchKeyword(value);
    setKeywordError(err);
    // Khi người dùng bấm nút × xóa trắng từ khóa, tự động tải lại danh sách theo bộ lọc hiện tại
    if (value === '' && appliedFilter.keyword !== '') {
      setPage(1);
      setAppliedFilter((prev) => ({ ...prev, keyword: '' }));
    }
  };

  const handleCreateSubmit = async (payload: CreateStaffPayload) => {
    if (!staffUser) return;
    const res = await createStaffAccount(staffUser.id, payload);
    setFormModalOpen(false);
    setEditingStaff(null);
    setTempPasswordModalState({
      open: true,
      mode: 'created',
      result: res.tempPasswordResult,
      targetStaff: res.account,
    });
    await fetchList(1, appliedFilter, false);
  };

  const handleEditSubmit = async (payload: UpdateStaffPayload) => {
    if (!staffUser) return;
    const res = await updateStaffAccount(staffUser.id, payload);
    setFormModalOpen(false);
    setEditingStaff(null);
    if (res.changed) {
      message.success(MESSAGES.staff.form.editSuccess);
      refreshStaffSession();
      await fetchList(page, appliedFilter, false);
    } else {
      message.info(MESSAGES.staff.form.noChangesInfo);
    }
  };

  const handleLockConfirm = async (staffId: string, reason: string) => {
    if (!staffUser) return;
    await lockStaffAccount(staffUser.id, staffId, reason);
    setLockingStaff(null);
    message.success(MESSAGES.staff.lock.success);
    await fetchList(page, appliedFilter, false);
  };

  const handleUnlockConfirm = async (staffId: string) => {
    if (!staffUser) return;
    await unlockStaffAccount(staffUser.id, staffId);
    setUnlockingStaff(null);
    message.success(MESSAGES.staff.unlock.success);
    await fetchList(page, appliedFilter, false);
  };

  const handleConfirmIssueTempPassword = async () => {
    if (!staffUser || !confirmIssueTarget) return;
    setIssuingTempPassword(true);
    try {
      const result = await issueTempPasswordForStaff(staffUser.id, confirmIssueTarget.id);
      const issuedTarget = confirmIssueTarget;
      setConfirmIssueTarget(null);
      setTempPasswordModalState({
        open: true,
        mode: 'issued',
        result,
        targetStaff: issuedTarget,
      });
    } catch (err) {
      message.error(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setIssuingTempPassword(false);
    }
  };

  const departmentFilterOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: MESSAGES.common.allDepartments },
      ...ALL_DEPARTMENTS.map((dept) => ({
        value: dept,
        label: DEPARTMENT_LABELS[dept],
      })),
    ],
    [],
  );

  const statusFilterOptions = useMemo(
    () => [
      { value: 'ALL' as const, label: MESSAGES.common.allStatuses },
      { value: 'ACTIVE' as const, label: MESSAGES.staffStatus.ACTIVE },
      { value: 'LOCKED' as const, label: MESSAGES.staffStatus.LOCKED },
    ],
    [],
  );

  const columns: ColumnsType<StaffAccountView> = [
    {
      title: MESSAGES.staff.columns.employeeCode,
      dataIndex: 'employeeCode',
      key: 'employeeCode',
      width: 130,
      render: (code: string) => <Typography.Text strong>{code}</Typography.Text>,
    },
    {
      title: MESSAGES.staff.columns.fullName,
      dataIndex: 'fullName',
      key: 'fullName',
      width: 190,
    },
    {
      title: MESSAGES.staff.columns.phone,
      dataIndex: 'phone',
      key: 'phone',
      width: 135,
    },
    {
      title: MESSAGES.staff.columns.department,
      dataIndex: 'department',
      key: 'department',
      width: 230,
      render: (dept: DepartmentCode) => DEPARTMENT_LABELS[dept],
    },
    {
      title: MESSAGES.staff.columns.role,
      dataIndex: 'role',
      key: 'role',
      width: 145,
      render: (role: StaffAccountView['role']) => ROLE_LABELS[role],
    },
    {
      title: MESSAGES.staff.columns.status,
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: StaffStatus) => <StatusTag variant="staff" status={status} />,
    },
    {
      title: MESSAGES.staff.columns.actions,
      key: 'actions',
      width: 220,
      render: (_, record) => {
        const isOwnerRow = record.role === 'OWNER';
        return (
          <Space size={4} wrap>
            <Button
              type="link"
              size="small"
              onClick={() => {
                setEditingStaff(record);
                setFormModalOpen(true);
              }}
            >
              {MESSAGES.staff.actions.edit}
            </Button>

            {/* AC 1.2.3 mục 7 & AC 1.2.7 mục 6.3: Dòng của Chủ cửa hàng không hiện Khóa và Cấp MK tạm */}
            {!isOwnerRow && record.status === 'ACTIVE' && (
              <Button
                type="link"
                danger
                size="small"
                onClick={() => setLockingStaff(record)}
              >
                {MESSAGES.staff.actions.lock}
              </Button>
            )}

            {!isOwnerRow && record.status === 'LOCKED' && (
              <Button
                type="link"
                size="small"
                onClick={() => setUnlockingStaff(record)}
              >
                {MESSAGES.staff.actions.unlock}
              </Button>
            )}

            {!isOwnerRow && (
              <Button
                type="link"
                size="small"
                onClick={() => setConfirmIssueTarget(record)}
              >
                {MESSAGES.staff.actions.issueTempPassword}
              </Button>
            )}
          </Space>
        );
      },
    },
  ];

  const emptyMessage =
    totalInSystem === 0
      ? MESSAGES.staff.emptyInitial
      : MESSAGES.staff.emptyFiltered;

  return (
    <Flex vertical gap={token.padding}>
      {/* Tiêu đề trang + nút "+ Tạo tài khoản" góc phải */}
      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <div>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.staff.listTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            {MESSAGES.staff.listSubtitle}
          </Typography.Text>
        </div>

        <Space>
          {ENABLE_DEMO_CONTROLS && (
            <Space size={6}>
              <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                {MESSAGES.common.simulateErrorLabel}
              </Typography.Text>
              <Switch
                size="small"
                checked={simulateError}
                onChange={(checked) => setSimulateError(checked)}
              />
            </Space>
          )}

          <Button
            type="primary"
            onClick={() => {
              setEditingStaff(null);
              setFormModalOpen(true);
            }}
          >
            {MESSAGES.staff.createButton}
          </Button>
        </Space>
      </Flex>

      {/* Hàng bộ lọc */}
      <Card styles={{ body: { padding: token.padding } }}>
        <Flex wrap gap={token.paddingSM} align="flex-start">
          <SearchInput
            value={keywordInput}
            onChange={handleKeywordChange}
            onSearch={handleSearchSubmit}
            placeholder={MESSAGES.staff.searchPlaceholder}
            error={keywordError}
            style={{ flex: '1 1 260px', maxWidth: 360 }}
          />

          <Select
            value={departmentInput}
            options={departmentFilterOptions}
            onChange={(val) => setDepartmentInput(val)}
            style={{ width: 260 }}
            aria-label={MESSAGES.staff.columns.department}
          />

          <Select
            value={statusInput}
            options={statusFilterOptions}
            onChange={(val) => setStatusInput(val)}
            style={{ width: 190 }}
            aria-label={MESSAGES.staff.columns.status}
          />

          <Button type="primary" onClick={handleSearchSubmit}>
            {MESSAGES.common.search}
          </Button>
        </Flex>
      </Card>

      {/* Bảng dữ liệu + Phân trang */}
      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<StaffAccountView>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={loading}
          loadError={loadError}
          onRetry={() => {
            setSimulateError(false);
            void fetchList(page, appliedFilter, false);
          }}
          emptyMessage={emptyMessage}
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      </Card>

      {/* Modal 1.2.1 Tạo & 1.2.2 Sửa */}
      <StaffFormModal
        open={formModalOpen}
        editingStaff={editingStaff}
        onCancel={() => {
          setFormModalOpen(false);
          setEditingStaff(null);
        }}
        onSubmitCreate={handleCreateSubmit}
        onSubmitEdit={handleEditSubmit}
      />

      {/* Modal 1.2.3 Khóa */}
      <LockStaffModal
        open={Boolean(lockingStaff)}
        staff={lockingStaff}
        onCancel={() => setLockingStaff(null)}
        onConfirmLock={handleLockConfirm}
      />

      {/* Modal 1.2.3 Mở khóa */}
      <UnlockStaffModal
        open={Boolean(unlockingStaff)}
        staff={unlockingStaff}
        onCancel={() => setUnlockingStaff(null)}
        onConfirmUnlock={handleUnlockConfirm}
      />

      {/* Modal 1.2.6 Bước 1: Xác nhận cấp mật khẩu tạm (cũng dùng cho nút "Cấp lại" theo AC 1.2.6 mục 6.3) */}
      <ConfirmModal
        open={Boolean(confirmIssueTarget)}
        title={MESSAGES.staff.tempPassword.issueConfirmTitle}
        confirmText={MESSAGES.staff.tempPassword.issueConfirmSubmit}
        loading={issuingTempPassword}
        onCancel={() => setConfirmIssueTarget(null)}
        onConfirm={() => void handleConfirmIssueTempPassword()}
      >
        {confirmIssueTarget && (
          <Flex vertical gap={token.paddingSM}>
            <Typography.Text strong>
              {MESSAGES.staff.tempPassword.issueConfirmQuestion(
                confirmIssueTarget.fullName,
                confirmIssueTarget.employeeCode,
              )}
            </Typography.Text>
            <Typography.Text type="secondary">
              {MESSAGES.staff.tempPassword.issueConfirmWarning}
            </Typography.Text>
          </Flex>
        )}
      </ConfirmModal>

      {/* Modal 1.2.1 & 1.2.6 Bước 2: Hiển thị mật khẩu tạm một lần */}
      <TempPasswordModal
        open={tempPasswordModalState.open}
        mode={tempPasswordModalState.mode}
        result={tempPasswordModalState.result}
        reissueLoading={issuingTempPassword}
        onReissueRequest={() => {
          if (tempPasswordModalState.targetStaff) {
            // AC 1.2.6 mục 6.3: "Cấp lại" mở bước xác nhận trước khi vô hiệu MK tạm đang có
            setConfirmIssueTarget(tempPasswordModalState.targetStaff);
          }
        }}
        onClose={() =>
          setTempPasswordModalState({
            open: false,
            mode: 'created',
            result: null,
            targetStaff: null,
          })
        }
      />
    </Flex>
  );
}
