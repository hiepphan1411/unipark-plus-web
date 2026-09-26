import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import { API_ENDPOINTS } from '@shared/constants/api.constants';
import { Panel } from '@shared/ui/layout';
import { Input } from '@shared/ui/Input';
import { Button } from '@shared/ui/Button';
import type { UserResponseDto } from '@shared/models/user.model';

// ============================================================
// NotificationTestPage
// ============================================================
export function NotificationTestPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState('SYSTEM_ANNOUNCEMENT');

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['auth', 'users'],
    queryFn: async () => {
      const res = await http.get<UserResponseDto[]>(API_ENDPOINTS.users.list);
      return res; // http.get unboxes the envelope via interceptor
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await http.post<{ status: string }>(API_ENDPOINTS.notification.send, payload);
      return res;
    },
    onSuccess: () => {
      alert('Gửi thông báo thành công!');
      setSelectedUserIds([]);
      setTitle('');
      setBody('');
    },
    onError: (err) => {
      alert('Có lỗi xảy ra: ' + (err as Error).message);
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
      alert('Vui lòng chọn ít nhất 1 người dùng');
      return;
    }
    if (!title.trim() || !body.trim()) {
      alert('Vui lòng nhập đầy đủ tiêu đề và nội dung');
      return;
    }
    sendMutation.mutate({ userIds: selectedUserIds, title, body, type });
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col lg:flex-row gap-5">
      <Panel className="flex-1">
        <h2 className="mb-4 text-lg font-semibold text-main">Chọn Người Dùng</h2>
        <Input
          placeholder="Tìm theo tên, email, điểm uy tín..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <div className="mt-4 max-h-[500px] overflow-y-auto rounded-lg border border-subtle">
          {isLoading ? (
            <div className="p-4 text-center text-sm text-muted">Đang tải...</div>
          ) : (
            <table className="w-full text-left text-sm text-main">
              <thead className="bg-accent text-muted sticky top-0">
                <tr>
                  <th className="p-3 font-medium">Chọn</th>
                  <th className="p-3 font-medium">Họ Tên</th>
                  <th className="p-3 font-medium">Email</th>
                  <th className="p-3 font-medium">Uy Tín</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="cursor-pointer hover:bg-accent/50"
                    onClick={() => toggleUser(user.id)}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedUserIds.includes(user.id)}
                        readOnly
                        className="h-4 w-4 rounded border-subtle text-brand focus:ring-brand"
                      />
                    </td>
                    <td className="p-3">{user.fullName || '(Chưa có tên)'}</td>
                    <td className="p-3">{user.email}</td>
                    <td className="p-3">{user.reputationPoint ?? 100}</td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-muted">
                      Không tìm thấy người dùng phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </Panel>

      <Panel className="w-full lg:w-[400px]">
        <h2 className="mb-4 text-lg font-semibold text-main">Soạn Thông Báo</h2>
        <form onSubmit={handleSend} className="flex flex-col gap-4">
          <Input
            label="Tiêu đề"
            placeholder="Nhập tiêu đề..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-main">Nội dung</label>
            <textarea
              rows={4}
              className="w-full resize-none rounded-xl border border-subtle bg-transparent px-3 py-2 text-[15px] text-main placeholder:text-muted focus:border-brand focus:outline-none"
              placeholder="Nhập nội dung..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-main">Loại Thông Báo</label>
            <select
              className="w-full rounded-xl border border-subtle bg-transparent px-3 py-2 text-[15px] text-main focus:border-brand focus:outline-none"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="SYSTEM_ANNOUNCEMENT">Hệ thống (SYSTEM_ANNOUNCEMENT)</option>
              <option value="SESSION_STARTED">Bắt đầu phiên đỗ (SESSION_STARTED)</option>
              <option value="SESSION_COMPLETED">Hoàn tất phiên đỗ (SESSION_COMPLETED)</option>
              <option value="PAYMENT_SUCCESS">Thanh toán thành công (PAYMENT_SUCCESS)</option>
              <option value="PAYMENT_FAILED">Thanh toán thất bại (PAYMENT_FAILED)</option>
              <option value="WALLET_TOPUP_SUCCESS">Nạp tiền ví (WALLET_TOPUP_SUCCESS)</option>
            </select>
          </div>

          <div className="mt-2 text-sm text-muted">
            Đang chọn: <span className="font-bold text-main">{selectedUserIds.length}</span> người dùng
          </div>

          <Button type="submit" isLoading={sendMutation.isPending}>
            Gửi Thông Báo
          </Button>
        </form>
      </Panel>
    </div>
  );
}
