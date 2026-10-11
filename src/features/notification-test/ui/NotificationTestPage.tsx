import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { http } from '@shared/data-access/http.service';
import { API_ENDPOINTS } from '@shared/constants/api.constants';
import { Icon, Panel } from '@shared/ui/layout';
import { Avatar } from '@shared/ui/Avatar';
import { Field, SearchInput, Select, TextInput, Textarea } from '@shared/ui/form/fields';
import { Button } from '@shared/ui/Button';
import { Spinner } from '@shared/ui/LoadingSpinner';
import type { UserResponseDto } from '@shared/models/user.model';

type Feedback = { tone: 'success' | 'danger'; text: string } | null;

// ============================================================
// NotificationTestPage - chọn người nhận rồi gửi thông báo đẩy (Admin)
// ============================================================
export function NotificationTestPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState('SYSTEM_ANNOUNCEMENT');
  // Báo kết quả ngay trong form thay cho alert() của trình duyệt (hộp xám lệch hẳn giao diện)
  const [feedback, setFeedback] = useState<Feedback>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['auth', 'users'],
    queryFn: async () => {
      const res = await http.get<UserResponseDto[]>(API_ENDPOINTS.users.list);
      return res; // http.get unboxes the envelope via interceptor
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (payload: { userIds: number[]; title: string; body: string; type: string }) => {
      const res = await http.post<{ status: string }>(API_ENDPOINTS.notification.send, payload);
      return res;
    },
    onSuccess: () => {
      setFeedback({ tone: 'success', text: `Đã gửi thông báo tới ${selectedUserIds.length} người dùng.` });
      setSelectedUserIds([]);
      setTitle('');
      setBody('');
    },
    onError: (err) => {
      setFeedback({ tone: 'danger', text: 'Có lỗi xảy ra: ' + (err as Error).message });
    },
  });

  const filteredUsers = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return users.filter(
      (u) =>
        u.fullName?.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.reputationPoint?.toString().includes(term)
    );
  }, [users, searchTerm]);

  const toggleUser = (id: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUserIds.length === 0) {
      setFeedback({ tone: 'danger', text: 'Vui lòng chọn ít nhất 1 người dùng.' });
      return;
    }
    if (!title.trim() || !body.trim()) {
      setFeedback({ tone: 'danger', text: 'Vui lòng nhập đầy đủ tiêu đề và nội dung.' });
      return;
    }
    setFeedback(null);
    sendMutation.mutate({ userIds: selectedUserIds, title, body, type });
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 lg:flex-row">
      <Panel
        title="Chọn người dùng"
        aside={
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[12.5px] font-semibold text-brand tabular-nums">
            Đã chọn {selectedUserIds.length}
          </span>
        }
        className="min-w-0 flex-1"
      >
        <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Tìm theo tên, email, điểm uy tín…" />
        <div className="-mx-2 mt-3 max-h-[500px] overflow-y-auto">
          {isLoading ? (
            <div className="flex justify-center py-10 text-muted">
              <Spinner size={22} />
            </div>
          ) : filteredUsers.length === 0 ? (
            <p className="py-10 text-center text-[15px] text-muted">Không tìm thấy người dùng phù hợp.</p>
          ) : (
            <ul className="flex flex-col">
              {filteredUsers.map((user) => {
                const selected = selectedUserIds.includes(user.id);
                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleUser(user.id)}
                      className={clsx(
                        'flex w-full items-center gap-3 rounded-[14px] px-2 py-2.5 text-left transition-colors duration-150',
                        selected ? 'bg-brand-soft' : 'hover:bg-main/[0.04]',
                      )}
                    >
                      <span
                        aria-hidden
                        className={clsx(
                          'grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full transition-colors duration-200',
                          selected ? 'bg-brand text-on-brand' : 'border-[1.5px] border-faint',
                        )}
                      >
                        {selected && <Icon name="check" size={13} strokeWidth={3} />}
                      </span>
                      <Avatar name={user.fullName || user.email} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium tracking-[-.01em] text-main">
                          {user.fullName || '(Chưa có tên)'}
                        </span>
                        <span className="mt-0.5 block truncate text-[13px] text-muted">{user.email}</span>
                      </span>
                      <span className="shrink-0 text-[13px] text-muted tabular-nums">
                        {user.reputationPoint ?? 100} điểm
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Panel>

      <Panel title="Soạn thông báo" className="w-full lg:w-[400px]">
        <form onSubmit={handleSend} className="flex flex-col gap-4">
          <Field label="Tiêu đề" htmlFor="nt-title">
            <TextInput id="nt-title" placeholder="Nhập tiêu đề…" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>

          <Field label="Nội dung" htmlFor="nt-body">
            <Textarea
              id="nt-body"
              rows={4}
              placeholder="Nhập nội dung…"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </Field>

          <Field label="Loại thông báo" htmlFor="nt-type">
            <Select id="nt-type" aria-label="Loại thông báo" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="SYSTEM_ANNOUNCEMENT">Hệ thống</option>
              <option value="SESSION_STARTED">Bắt đầu phiên đỗ</option>
              <option value="SESSION_COMPLETED">Hoàn tất phiên đỗ</option>
              <option value="PAYMENT_SUCCESS">Thanh toán thành công</option>
              <option value="PAYMENT_FAILED">Thanh toán thất bại</option>
              <option value="WALLET_TOPUP_SUCCESS">Nạp tiền ví</option>
            </Select>
          </Field>

          {feedback && (
            <div
              role={feedback.tone === 'danger' ? 'alert' : 'status'}
              className={clsx(
                'flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[14px] font-medium',
                feedback.tone === 'success' ? 'bg-success/12 text-success' : 'bg-danger/10 text-danger',
              )}
            >
              <Icon name={feedback.tone === 'success' ? 'check' : 'alert'} size={17} strokeWidth={2.2} className="mt-px shrink-0" />
              {feedback.text}
            </div>
          )}

          <Button type="submit" size="lg" fullWidth isLoading={sendMutation.isPending} leftIcon={<Icon name="bell" size={18} />}>
            {selectedUserIds.length > 0 ? `Gửi tới ${selectedUserIds.length} người dùng` : 'Gửi thông báo'}
          </Button>
        </form>
      </Panel>
    </div>
  );
}
