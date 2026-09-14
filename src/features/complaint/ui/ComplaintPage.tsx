import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation } from '@shared/config/i18n';
import { Panel, DataGrid, StatusBadge, Icon } from '@shared/ui/layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';

// ============================================================
// ComplaintPage — Xử lý khiếu nại vi phạm từ SV/GV
// TODO: GET /violation/complaints
// TODO: PATCH /violation/complaints/:id/accept
// TODO: PATCH /violation/complaints/:id/reject
// ============================================================

interface Complaint {
  id: number;
  complaintId: string;
  sender: string;
  senderEmail: string;
  violationRef: string;
  status: 'pending' | 'accepted' | 'rejected';
  time: string;
  content: string;
}


export function ComplaintPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [decisionReason, setDecisionReason] = useState('');

  const { data: complaintsData, isLoading } = useQuery({
    queryKey: ['complaints'],
    queryFn: () => http.get<any[]>('/reputation/complaints'),
  });

  const DEMO_COMPLAINTS: Complaint[] = (complaintsData || []).map((c: any) => ({
    id: c.id,
    complaintId: `KN-${String(c.id).padStart(3, '0')}`,
    sender: c.userName || 'N/A',
    senderEmail: 'N/A',
    violationRef: 'VP-xxx', // TBD
    status: c.status === 'resolved' ? 'accepted' : c.status === 'rejected' ? 'rejected' : 'pending',
    time: c.time || new Date().toISOString(),
    content: c.reason || '',
  }));

  const resolveMutation = useMutation({
    mutationFn: ({ id, status }: { id: number, status: string }) => 
      http.patch(`/reputation/complaints/${id}/resolve`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      setSelected(null);
    },
  });

  const columns = useMemo<DataGridColumn<Complaint>[]>(
    () => [
      { key: 'complaintId', header: t('guard.complaint.complaintId'), accessor: (r) => r.complaintId, className: 'font-mono font-semibold' },
      { key: 'sender', header: t('guard.complaint.sender'), accessor: (r) => r.sender },
      { key: 'violationRef', header: t('guard.complaint.violationRef'), accessor: (r) => r.violationRef, className: 'font-mono' },
      { key: 'time', header: t('guard.violation.time'), accessor: (r) => r.time.split(' ')[1] ?? r.time, sortable: true },
      {
        key: 'status',
        header: t('common.status'),
        render: (r) => {
          const tone = r.status === 'accepted' ? 'success' : r.status === 'rejected' ? 'danger' : 'warning';
          const label = t(`guard.complaint.status${r.status.charAt(0).toUpperCase() + r.status.slice(1)}` as 'guard.complaint.statusPending');
          return <StatusBadge tone={tone}>{label}</StatusBadge>;
        },
      },
      {
        key: 'action',
        header: '',
        render: (r) => (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setSelected(r); setDecisionReason(''); }}
            className="text-xs font-semibold text-brand hover:underline"
          >
            {t('common.viewDetail')}
          </button>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="flex flex-col gap-5">
      {!selected ? (
        isLoading ? (
          <div className="p-8 text-center text-muted">Loading complaints...</div>
        ) : (
          <Panel>
            <DataGrid
              columns={columns}
              data={DEMO_COMPLAINTS}
              rowKey={(r) => r.id}
              onRowClick={(r) => { setSelected(r); setDecisionReason(''); }}
            />
          </Panel>
        )
      ) : (
        <div className="animate-fade-in-up">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mb-4 flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
          >
            <Icon name="chevronLeft" size={16} strokeWidth={2} />
            {t('common.back')}
          </button>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Bên trái: bằng chứng gốc */}
            <Panel title={t('guard.complaint.originalEvidence')} icon="camera">
              <div className="flex aspect-video items-center justify-center rounded-xl border border-subtle bg-accent">
                <Icon name="camera" size={40} className="text-muted/30" />
              </div>
              <div className="mt-3 flex flex-col gap-1.5 text-xs">
                <span className="text-muted">{t('guard.complaint.violationRef')}: <span className="font-mono font-semibold text-body">{selected.violationRef}</span></span>
              </div>
            </Panel>

            {/* Bên phải: nội dung khiếu nại */}
            <Panel title={t('guard.complaint.complaintContent')} icon="fileText">
              <div className="mb-3 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-brand text-xs font-bold">
                    {selected.sender.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-main">{selected.sender}</p>
                    <p className="text-xs text-muted">{selected.senderEmail}</p>
                  </div>
                </div>
              </div>
              <p className="rounded-xl border border-subtle bg-accent p-3 text-sm leading-relaxed text-body">
                {selected.content}
              </p>

              {/* Quyết định — chỉ hiện khi còn pending */}
              {selected.status === 'pending' && (
                <div className="mt-4 flex flex-col gap-3">
                  <div>
                    <label htmlFor="complaint-decision" className="form-label">
                      {t('guard.complaint.decisionReason')} <span className="text-danger">*</span>
                    </label>
                    <textarea
                      id="complaint-decision"
                      value={decisionReason}
                      onChange={(e) => setDecisionReason(e.target.value)}
                      className="input-field min-h-[70px] resize-y"
                      required
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!decisionReason.trim() || resolveMutation.isPending}
                      onClick={() => resolveMutation.mutate({ id: selected.id, status: 'resolved' })}
                      className={clsx(
                        'flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold',
                        'bg-success text-white shadow-sm transition-all duration-200 hover:-translate-y-px hover:bg-success/90',
                        'disabled:opacity-50',
                      )}
                    >
                      <Icon name="check" size={16} strokeWidth={2} />
                      {t('guard.complaint.acceptComplaint')}
                    </button>
                    <button
                      type="button"
                      disabled={!decisionReason.trim() || resolveMutation.isPending}
                      onClick={() => resolveMutation.mutate({ id: selected.id, status: 'rejected' })}
                      className={clsx(
                        'flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold',
                        'bg-danger text-white shadow-sm transition-all duration-200 hover:-translate-y-px hover:bg-danger/90',
                        'disabled:opacity-50',
                      )}
                    >
                      <Icon name="close" size={16} strokeWidth={2} />
                      {t('guard.complaint.rejectComplaint')}
                    </button>
                  </div>
                  <div className="flex gap-4 text-[10px] text-muted">
                    <span>✓ {t('guard.complaint.acceptHint')}</span>
                    <span>✕ {t('guard.complaint.rejectHint')}</span>
                  </div>
                </div>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
