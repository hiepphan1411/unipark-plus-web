import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { CreateUserPayload, ListUsersQuery, UpdateUserPayload } from '@shared/models/admin.model';

const USERS_KEY = ['admin', 'users'] as const;

// ============================================================
// Hook dữ liệu màn Quản lý tài khoản
// ============================================================
export function useUserList(query: ListUsersQuery) {
  const result = useQuery({
    queryKey: [...USERS_KEY, 'list', query],
    queryFn: () => adminService.listUsers(query),
    placeholderData: keepPreviousData,
  });
  return {
    users: result.data?.items ?? [],
    total: result.data?.total ?? 0,
    isLoading: result.isLoading,
    isFetching: result.isFetching,
    errorMessage: result.isError ? resolveApiErrorMessage(result.error) : null,
  };
}

export function useUserDetail(id: number | null) {
  const result = useQuery({
    queryKey: [...USERS_KEY, 'detail', id],
    queryFn: () => adminService.getUser(id!),
    enabled: id !== null,
  });
  return {
    user: result.data ?? null,
    isLoading: result.isLoading,
    errorMessage: result.isError ? resolveApiErrorMessage(result.error) : null,
  };
}

export function useUserMutations() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: USERS_KEY });

  const create = useMutation({ mutationFn: (payload: CreateUserPayload) => adminService.createUser(payload), onSuccess: refresh });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateUserPayload }) => adminService.updateUser(id, payload),
    onSuccess: refresh,
  });
  const setLocked = useMutation({
    mutationFn: ({ id, locked }: { id: number; locked: boolean }) => adminService.setUserLocked(id, locked),
    onSuccess: refresh,
  });

  return { create, update, setLocked };
}
