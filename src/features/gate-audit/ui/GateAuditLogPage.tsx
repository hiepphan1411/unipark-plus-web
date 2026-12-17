import { useState } from 'react';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import { Panel, ShellButton } from '@shared/ui/layout';
import { PlateTag } from '@shared/ui/PlateTag';
import { SearchInput, Select } from '@shared/ui/form/fields';
import { useDebouncedValue } from '@shared/hooks/use-debounced-value';
import { formatDateTime } from '@shared/utils/format.utils';
import type { GateAuditAction, GateAuditChainStatus, GateAuditLogEntry } from '@shared/models/gate-audit.model';
import { useGateAuditLog } from '../libs/use-gate-audit-log';

const ACTION_OPTIONS: { value: GateAuditAction; label: string }[] = [
  { value: 'MANUAL_CHECKOUT', label: 'Cho xe ra bằng tay' },
  { value: 'MANUAL_CHECKIN', label: 'Cho xe vào bằng tay' },
  { value: 'EMERGENCY_SCAN_CHECKOUT', label: 'Nút khẩn cấp cổng ra' },
  { value: 'EMERGENCY_SCAN_CHECKIN', label: 'Nút khẩn cấp cổng vào' },
  { value: 'BARRIER_OPENED_LOCALLY', label: 'Barrier mở không qua máy chủ' },
];

export function GateAuditLogPage() {
  const [action, setAction] = useState<GateAuditAction | ''>('');
  const [plate, setPlate] = useState('');
  const debouncedPlate = useDebouncedValue(plate.trim(), 350);
  const { entries, chain, isLoading, isFetching, refetch, errorMessage } = useGateAuditLog({
    ...(action ? { action } : {}),
    ...(debouncedPlate ? { plate: debouncedPlate } : {}),
  });

  return (
    <div className="flex flex-col gap-5">
      <ErrorBanner message={errorMessage} />
      {chain && <ChainStatus chain={chain} />}
      <Panel
        title="Lượt cổng mở không qua thẻ hoặc điện thoại"
        subtitle="200 lượt gần nhất. Mỗi dòng nối chuỗi băm với dòng trước, không sửa hay xoá được."
        aside={
          <ShellButton icon="refresh" variant="surface" onClick={refetch} disabled={isFetching}>
            Tải lại
          </ShellButton>
        }
      >
        <div className="mb-4 flex flex-col gap-2.5 sm:flex-row">
          <SearchInput
            value={plate}
            onChange={setPlate}
            placeholder="Tìm biển số"
            className="sm:max-w-[240px]"
          />
          <Select
            value={action}
            onChange={(e) => setAction(e.target.value as GateAuditAction | '')}
            className="sm:w-[260px]"
            aria-label="Lọc loại can thiệp"
          >
            <option value="">Mọi loại can thiệp</option>
            {ACTION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        {isLoading ? (
          <p className="py-6 text-center text-[14px] text-muted">Đang tải...</p>
        ) : entries.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-muted">Chưa có lượt can thiệp nào</p>
        ) : (
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[880px] text-[14.5px]">
              <thead>
                <tr className="border-b border-subtle text-left text-[13px] text-muted">
                  <th className="px-1 pb-2.5 font-medium">#</th>
                  <th className="px-1 pb-2.5 font-medium">Thời điểm</th>
                  <th className="px-1 pb-2.5 font-medium">Loại</th>
                  <th className="px-1 pb-2.5 font-medium">Biển số</th>
                  <th className="px-1 pb-2.5 font-medium">Người xử lý</th>
                  <th className="px-1 pb-2.5 font-medium">Lý do</th>
                  <th className="px-1 pb-2.5 font-medium">IP</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <AuditRow key={entry.id} entry={entry} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

function AuditRow({ entry }: { entry: GateAuditLogEntry }) {
  const risky = entry.action === 'BARRIER_OPENED_LOCALLY' || entry.action === 'MANUAL_CHECKOUT';
  return (
    <tr className="border-b border-subtle align-top last:border-0">
      <td className="px-1 py-2.5 text-muted tabular-nums">{entry.chainSeq}</td>
      <td className="px-1 py-2.5 whitespace-nowrap text-body tabular-nums">{formatDateTime(entry.occurredAt)}</td>
      <td className="px-1 py-2.5">
        <Chip tone={risky ? 'warning' : 'neutral'}>{entry.actionLabel}</Chip>
      </td>
      <td className="px-1 py-2.5">{entry.plate ? <PlateTag plate={entry.plate} size="sm" /> : '-'}</td>
      <td className="px-1 py-2.5 font-medium text-main">
        {entry.operatorName ?? (entry.action === 'BARRIER_OPENED_LOCALLY' ? 'Không rõ' : 'Nút ở chốt bảo vệ')}
      </td>
      <td className="px-1 py-2.5 text-body">
        {[entry.reasonLabel, entry.identityProofLabel && `đối chiếu ${entry.identityProofLabel}`, entry.note]
          .filter(Boolean)
          .join(', ') || '-'}
      </td>
      <td className="px-1 py-2.5 text-muted tabular-nums">{entry.ipAddress ?? '-'}</td>
    </tr>
  );
}

function ChainStatus({ chain }: { chain: GateAuditChainStatus }) {
  if (chain.ok) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-[18px] bg-success/10 px-4 py-3 text-[14px] text-success">
        <span className="font-semibold">Nhật ký toàn vẹn</span>
        <span className="text-body">
          {chain.checked} dòng, kiểm lúc {formatDateTime(chain.verifiedAt)}
        </span>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-[18px] bg-danger/10 px-4 py-3 text-[14px] text-danger">
      <span className="font-semibold">Nhật ký đã bị sửa từ dòng #{chain.brokenAt?.chainSeq ?? '?'}</span>
      <span className="text-body">{chain.brokenAt?.reason}</span>
    </div>
  );
}
