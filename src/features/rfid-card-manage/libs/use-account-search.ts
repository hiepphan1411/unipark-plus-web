import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { authService } from '@shared/services/auth.service';

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 350;

// ============================================================
// useAccountSearch Hook - tìm tương đối tài khoản theo họ tên/email/SĐT
// (map GET /auth/search-accounts), debounce theo từ khoá gõ tay.
// ============================================================
export function useAccountSearch(term: string) {
  const [debouncedTerm, setDebouncedTerm] = useState(term);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedTerm(term), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [term]);

  const trimmed = debouncedTerm.trim();

  const { data, isFetching } = useQuery({
    queryKey: ['auth', 'search-accounts', trimmed],
    queryFn: () => authService.searchAccounts(trimmed),
    enabled: trimmed.length >= MIN_QUERY_LENGTH,
  });

  return {
    results: trimmed.length >= MIN_QUERY_LENGTH ? (data ?? []) : [],
    isSearching: isFetching,
  };
}
