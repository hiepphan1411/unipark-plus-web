import { useEffect, useState } from 'react';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { DataTable, type Column } from '@shared/ui/DataTable';
import { Modal } from '@shared/ui/Overlay';
import { Pager } from '@shared/ui/Pager';
import { Field, SearchInput, Select, TextInput } from '@shared/ui/form/fields';
import { PlateTag } from '@shared/ui/PlateTag';
import { useDebouncedValue } from '@shared/hooks/use-debounced-value';
import { useVehicleList, useVehicleMutations } from '../libs/use-vehicles';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDate } from '@shared/utils/format.utils';
import { ROLE_LABELS, type UserRole } from '@shared/models/user.model';
import { VEHICLE_TYPE_LABELS } from '@shared/constants/labels.constants';
import type { AdminVehicle, VehicleType } from '@shared/models/admin.model';

const PAGE_SIZE = 20;

// ============================================================
// VehiclesPage - "Quản lý phương tiện" (Admin): tìm theo biển số/chủ xe, sửa, xóa
// ============================================================
export function VehiclesPage() {
  const [keyword, setKeyword] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType | ''>('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminVehicle | null>(null);
  const [deleting, setDeleting] = useState<AdminVehicle | null>(null);
  const q = useDebouncedValue(keyword);

  const query = { q, vehicleType: vehicleType || undefined, page, limit: PAGE_SIZE };
  const list = useVehicleList(query);
  const { remove } = useVehicleMutations();

  const columns: Column<AdminVehicle>[] = [
    { key: 'plate', header: 'Biển số', cell: (v) => <PlateTag plate={v.plate} /> },
    {
      key: 'type',
      header: 'Loại xe',
      cell: (v) => (
        <span>
          {v.vehicleType ? VEHICLE_TYPE_LABELS[v.vehicleType] : <span className="text-muted">Chưa rõ</span>}
          {v.brandName && <span className="mt-0.5 block text-[13px] text-muted">{v.brandName}</span>}
        </span>
      ),
    },
    {
      key: 'owner',
      header: 'Chủ xe',
      cell: (v) =>
        v.owner ? (
          <span className="min-w-0">
            <span className="block truncate font-medium text-main">{v.owner.fullName ?? v.owner.email}</span>
            <span className="mt-0.5 block truncate text-[13px] text-muted">
              {ROLE_LABELS[v.owner.role as UserRole] ?? v.owner.role}, {v.owner.email}
            </span>
          </span>
        ) : (
          <span className="text-muted">Chưa gắn chủ</span>
        ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (v) => (
        <span className="flex flex-wrap gap-1.5">
          {v.inLot ? <Chip tone="info" dot>Trong bãi</Chip> : <Chip>Ngoài bãi</Chip>}
          {v.isDefault && <Chip tone="brand">Xe mặc định</Chip>}
        </span>
      ),
    },
    { key: 'created', header: 'Ngày khai báo', cell: (v) => <span className="text-muted tabular-nums">{formatDate(v.createdAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (v) => (
        <span className="inline-flex gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setEditing(v)}
            className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-brand transition-colors hover:bg-brand-soft"
          >
            Sửa
          </button>
          <button
            type="button"
            onClick={() => setDeleting(v)}
            disabled={v.inLot}
            title={v.inLot ? 'Xe đang trong bãi' : undefined}
            className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-danger transition-colors hover:bg-danger/10 disabled:text-faint disabled:hover:bg-transparent"
          >
            Xóa
          </button>
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput
          value={keyword}
          onChange={(v) => (setKeyword(v), setPage(1))}
          placeholder="Biển số (59F1-12345 / 59f112345) hoặc tên, email chủ xe"
          className="w-full sm:w-[360px]"
        />
        <Select
          value={vehicleType}
          onChange={(e) => (setVehicleType(e.target.value as VehicleType | ''), setPage(1))}
          className="w-auto"
          aria-label="Lọc loại xe"
        >
          <option value="">Mọi loại xe</option>
          {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map((t) => (
            <option key={t} value={t}>
              {VEHICLE_TYPE_LABELS[t]}
            </option>
          ))}
        </Select>
        <span className="ml-auto text-[13px] text-muted">{list.data ? `${list.data.total} phương tiện` : ''}</span>
      </div>

      <ErrorBanner message={list.isError ? resolveApiErrorMessage(list.error) : remove.isError ? resolveApiErrorMessage(remove.error) : null} />
      <DataTable
        columns={columns}
        rows={list.data?.items ?? []}
        rowKey={(v) => v.id}
        onRowClick={setEditing}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        emptyText="Không tìm thấy phương tiện nào."
      />
      <Pager page={page} limit={PAGE_SIZE} total={list.data?.total ?? 0} onChange={setPage} />

      <VehicleEditModal vehicle={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        title="Xóa phương tiện"
        tone="danger"
        message={
          <>
            Xóa xe <strong>{deleting?.plate}</strong>? Lịch sử gửi xe cũ vẫn giữ nguyên, chủ xe sẽ không thấy xe này trong app nữa.
          </>
        }
        confirmLabel="Xóa xe"
        isConfirming={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

function VehicleEditModal({ vehicle, onClose }: { vehicle: AdminVehicle | null; onClose: () => void }) {
  const [plate, setPlate] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType | ''>('');
  const [brandName, setBrandName] = useState('');
  const { update: save } = useVehicleMutations();
  const submit = () =>
    vehicle &&
    save.mutate(
      { id: vehicle.id, payload: { plate: plate.trim(), vehicleType: vehicleType || undefined, brandName: brandName.trim() } },
      { onSuccess: onClose },
    );

  useEffect(() => {
    if (!vehicle) return;
    setPlate(vehicle.plate);
    setVehicleType(vehicle.vehicleType ?? '');
    setBrandName(vehicle.brandName ?? '');
    save.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicle]);

  return (
    <Modal
      open={vehicle !== null}
      onClose={onClose}
      title="Sửa phương tiện"
      subtitle={vehicle?.owner ? `Chủ xe: ${vehicle.owner.fullName ?? vehicle.owner.email}` : undefined}
      width="sm"
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={save.isPending}>
            Hủy
          </Button>
          <Button onClick={submit} isLoading={save.isPending} disabled={!plate.trim()}>
            Lưu
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={save.isError ? resolveApiErrorMessage(save.error) : null} />
        <Field label="Biển số" required hint="Hệ thống tự bỏ dấu -, . và khoảng trắng" htmlFor="ve-plate">
          <TextInput id="ve-plate" value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} />
        </Field>
        <Field label="Loại xe" htmlFor="ve-type">
          <Select id="ve-type" value={vehicleType} onChange={(e) => setVehicleType(e.target.value as VehicleType | '')}>
            <option value="" disabled>
              Chọn loại xe
            </option>
            {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map((t) => (
              <option key={t} value={t}>
                {VEHICLE_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Hãng / dòng xe" htmlFor="ve-brand">
          <TextInput id="ve-brand" value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Honda Vision" />
        </Field>
        <p className="px-1 text-[13px] leading-snug text-muted">
          Chủ xe sẽ thấy thông tin mới ở màn "Xe của tôi" lần mở kế tiếp.
        </p>
      </div>
    </Modal>
  );
}
