import { useMemo, useState } from 'react';
import { Button } from '@shared/ui/Button';
import { SegmentedControl } from '@shared/ui/Chip';
import { Modal } from '@shared/ui/Overlay';
import { Checkbox } from '@shared/ui/Switch';
import { SearchInput } from '@shared/ui/form/fields';
import { formatRange } from '@shared/utils/date-range.utils';
import type { AdminUserItem, GuardLeaveRequest } from '@shared/models/admin.model';

type GuardFilter = 'all' | 'selected' | 'unselected' | 'leave';

const FILTERS: { value: GuardFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'selected', label: 'Đã chọn' },
  { value: 'unselected', label: 'Chưa chọn' },
  { value: 'leave', label: 'Có đơn nghỉ' },
];

// Bỏ dấu để gõ "nguyen" vẫn ra "Nguyễn"; đ không phải dấu kết hợp nên phải đổi riêng
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

function haystack(guard: AdminUserItem): string {
  return fold([guard.fullName, guard.email, guard.phoneNumber, guard.userIdNumber].filter(Boolean).join(' '));
}

interface GuardPickerModalProps {
  guards: AdminUserItem[];
  selected: number[];
  /** Đơn nghỉ đã duyệt trong kỳ, để admin thấy ai vắng trước khi chọn */
  leaves: GuardLeaveRequest[];
  onConfirm: (guardIds: number[]) => void;
  onClose: () => void;
}

// ============================================================
// GuardPickerModal - tìm, lọc và chọn nhiều bảo vệ. Chỉ ghi vào cấu hình khi bấm Xác nhận.
// Trang chỉ mount khi mở nên mỗi lần mở bắt đầu từ danh sách đang chọn.
// ============================================================
export function GuardPickerModal({ guards, selected, leaves, onConfirm, onClose }: GuardPickerModalProps) {
  const [picked, setPicked] = useState(() => new Set(selected));
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<GuardFilter>('all');

  const leavesOf = (id: number) => leaves.filter((leave) => leave.guard.id === id);

  const visible = useMemo(() => {
    const needle = fold(query.trim());
    return guards.filter((guard) => {
      if (needle && !haystack(guard).includes(needle)) return false;
      if (filter === 'selected') return picked.has(guard.id);
      if (filter === 'unselected') return !picked.has(guard.id);
      if (filter === 'leave') return leaves.some((leave) => leave.guard.id === guard.id);
      return true;
    });
  }, [guards, leaves, picked, query, filter]);

  const allVisiblePicked = visible.length > 0 && visible.every((guard) => picked.has(guard.id));

  const toggle = (id: number, checked: boolean) =>
    setPicked((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });

  const toggleVisible = () =>
    setPicked((current) => {
      const next = new Set(current);
      for (const guard of visible) {
        if (allVisiblePicked) next.delete(guard.id);
        else next.add(guard.id);
      }
      return next;
    });

  return (
    <Modal
      open
      width="md"
      onClose={onClose}
      title="Chọn bảo vệ tham gia"
      footer={
        <>
          <span className="mr-auto self-center text-[14px] font-medium text-muted tabular-nums">
            Đã chọn {picked.size}/{guards.length}
          </span>
          <Button variant="neutral" onClick={onClose}>
            Hủy
          </Button>
          <Button onClick={() => onConfirm(guards.filter((g) => picked.has(g.id)).map((g) => g.id))} disabled={picked.size === 0}>
            Xác nhận
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Tìm theo tên, email, số điện thoại" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl value={filter} onChange={setFilter} options={FILTERS} size="sm" />
          <Button variant="ghost" size="sm" onClick={toggleVisible} disabled={visible.length === 0}>
            {allVisiblePicked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </Button>
        </div>

        <div className="flex h-[min(46vh,380px)] flex-col overflow-y-auto">
          {visible.length === 0 && <p className="m-auto text-[14px] text-muted">Không có bảo vệ phù hợp.</p>}
          {visible.map((guard) => (
            <Checkbox
              key={guard.id}
              className="min-w-0 shrink-0 border-t border-subtle py-2.5 first:border-t-0"
              checked={picked.has(guard.id)}
              onChange={(checked) => toggle(guard.id, checked)}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{guard.fullName ?? guard.email}</span>
                <span className="truncate text-[13px] text-muted">{guard.fullName ? guard.email : guard.phoneNumber}</span>
              </span>
              {leavesOf(guard.id).map((leave) => (
                <span key={leave.id} className="shrink-0 rounded-full bg-success/15 px-2.5 py-0.5 text-[12.5px] font-medium text-success">
                  Nghỉ {formatRange({ from: leave.fromDate, to: leave.toDate })}
                </span>
              ))}
            </Checkbox>
          ))}
        </div>
      </div>
    </Modal>
  );
}
