import { Panel, ShellButton } from '@shared/ui/layout';
import { ErrorBanner } from '@shared/ui/Chip';
import { formatDateTime } from '@shared/utils/format.utils';
import { useFaceAccessLog } from '../libs/use-face-access-log';

export function FaceAccessLogPage() {
  const { entries, isLoading, isFetching, refetch, errorMessage } = useFaceAccessLog();

  return (
    <div className="flex flex-col gap-5">
      <ErrorBanner message={errorMessage} />
      <Panel
        title="Lượt xem rõ ảnh khuôn mặt"
        subtitle="200 lượt gần nhất. Ảnh hiển thị ở cổng luôn có tên người xem và thời điểm xem."
        aside={
          <ShellButton icon="refresh" variant="surface" onClick={() => refetch()} disabled={isFetching}>
            Tải lại
          </ShellButton>
        }
      >
        {isLoading ? (
          <p className="py-6 text-center text-[14px] text-muted">Đang tải...</p>
        ) : entries.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-muted">Chưa có lượt xem nào</p>
        ) : (
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[720px] text-[14.5px]">
              <thead>
                <tr className="border-b border-subtle text-left text-[13px] text-muted">
                  <th className="px-1 pb-2.5 font-medium">Thời điểm</th>
                  <th className="px-1 pb-2.5 font-medium">Người xem</th>
                  <th className="px-1 pb-2.5 font-medium">Nội dung</th>
                  <th className="px-1 pb-2.5 font-medium">IP</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-b border-subtle align-top last:border-0">
                    <td className="px-1 py-2.5 whitespace-nowrap text-body tabular-nums">{formatDateTime(entry.time)}</td>
                    <td className="px-1 py-2.5 font-medium text-main">
                      {entry.userName ?? (entry.userId != null ? `#${entry.userId}` : '-')}
                    </td>
                    <td className="px-1 py-2.5 text-body">{entry.message}</td>
                    <td className="px-1 py-2.5 text-muted tabular-nums">{entry.ipAddress ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
