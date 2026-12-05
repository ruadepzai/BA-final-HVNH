import { Table } from 'antd';
import type { TableProps } from 'antd';
import type { ReactNode } from 'react';
import { EmptyState } from './EmptyState';
import { LoadErrorState } from './ErrorBanner';
import { PaginationBar } from './PaginationBar';

export interface DataTableProps<T extends object> extends Omit<TableProps<T>, 'pagination'> {
  emptyMessage?: string;
  emptyAction?: ReactNode;
  loadError?: string | null;
  onRetry?: () => void;
  page?: number;
  totalPages?: number;
  totalItems?: number;
  onPageChange?: (nextPage: number) => void;
}

/**
 * Bảng dữ liệu chuẩn theo docs/01_design-system.md:
 * - Dòng tiêu đề nền #E9E9E9 chữ đậm; dòng dữ liệu kẻ đường #C8C8C8 (qua .app-data-table + themeConfig.ts)
 * - Phân trang dùng PaginationBar ("Trước", "Sau", "Trang x/y")
 * - Hỗ trợ trạng thái lỗi tải (kèm nút "Thử lại") tách biệt với trạng thái rỗng.
 */
export function DataTable<T extends object>({
  emptyMessage,
  emptyAction,
  loadError,
  onRetry,
  page,
  totalPages,
  totalItems,
  onPageChange,
  loading,
  dataSource,
  ...rest
}: DataTableProps<T>) {
  if (loadError) {
    return <LoadErrorState message={loadError} onRetry={onRetry} />;
  }

  const showPagination =
    typeof page === 'number' &&
    typeof totalPages === 'number' &&
    typeof onPageChange === 'function' &&
    (dataSource?.length ?? 0) > 0;

  return (
    <div>
      <Table<T>
        className="app-data-table"
        loading={loading}
        dataSource={dataSource}
        pagination={false}
        scroll={{ x: 'max-content' }}
        locale={{
          emptyText: <EmptyState message={emptyMessage} action={emptyAction} />,
        }}
        {...rest}
      />

      {showPagination && (
        <PaginationBar
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={onPageChange}
          disabled={Boolean(loading)}
        />
      )}
    </div>
  );
}
