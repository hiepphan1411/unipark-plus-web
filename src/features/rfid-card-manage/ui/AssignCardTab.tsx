import { useState } from "react";
import { clsx } from "clsx";
import { useQueryClient } from "@tanstack/react-query";
import { useRfidCardLookup } from "../libs/use-rfid-card-lookup";
import { useAccountSearch } from "../libs/use-account-search";
import { useAssignRfidCard } from "../libs/use-assign-rfid-card";
import { accountInitials } from "../libs/account-initials";
import { Input } from "@shared/ui/Input";
import { Button } from "@shared/ui/Button";
import { Icon, Panel } from "@shared/ui/layout";
import { ROLE_LABELS } from "@shared/models/user.model";
import type { AccountSearchResultDto } from "@shared/models/user.model";

interface AssignCardTabProps {
  /** Chuyển sang tab Hủy thẻ, mang theo sẵn UID đang nhập dở ở đây */
  onGoToRevoke: (cardUid: string) => void;
}

// ============================================================
// AssignCardTab - map GET /vehicle-checkin/rfid-cards/:cardUid (tra cứu) +
// GET /auth/search-accounts + POST /vehicle-checkin/rfid-cards/assign.
// ============================================================
export function AssignCardTab({ onGoToRevoke }: AssignCardTabProps) {
  const [cardUid, setCardUid] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAccount, setSelectedAccount] =
    useState<AccountSearchResultDto | null>(null);

  const trimmedUid = cardUid.trim();
  const queryClient = useQueryClient();
  const { card, isLooking } = useRfidCardLookup(cardUid);
  const { results, isSearching } = useAccountSearch(searchTerm);
  const { assign, result, isLoading, errorMessage, reset } =
    useAssignRfidCard();

  // null = chưa rõ (chưa nhập / đang tra cứu), true = có thể gán, false = đã có chủ khác
  const isFree =
    trimmedUid.length === 0 || isLooking || !card ? null : card.owner === null;

  const handleCardUidChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCardUid(e.target.value);
    setSelectedAccount(null);
    setSearchTerm("");
    reset();
  };

  const handleSelectAccount = (account: AccountSearchResultDto) => {
    setSelectedAccount(account);
    reset();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFree || !selectedAccount) return;
    assign(
      { cardUid: trimmedUid, userId: selectedAccount.id },
      {
        onSuccess: () =>
          queryClient.invalidateQueries({
            queryKey: ["vehicle-checkin", "rfid-card-lookup", trimmedUid],
          }),
      },
    );
  };

  return (
    <Panel>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          id="rfid-card-uid"
          label="UID thẻ RFID"
          placeholder="Vd: A1B2C3D4"
          value={cardUid}
          onChange={handleCardUidChange}
        />

        {trimmedUid.length > 0 && isLooking && (
          <p className="text-xs text-muted">Đang tra cứu thẻ…</p>
        )}

        {isFree === true && (
          <div className="flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 p-3 text-sm text-success">
            <Icon
              name="check"
              size={16}
              strokeWidth={2.2}
              className="shrink-0"
            />
            <span>Thẻ đang tự do, có thể gán cho tài khoản bên dưới.</span>
          </div>
        )}

        {isFree === false && card?.owner && (
          <div className="flex flex-col gap-2 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger">
            <div className="flex items-start gap-2.5">
              <Icon
                name="bell"
                size={16}
                strokeWidth={2}
                className="mt-0.5 shrink-0"
              />
              <span>
                Thẻ này đang được gán cho{" "}
                <strong>{card.owner.fullName ?? card.owner.email}</strong> (
                {card.owner.email}). Cần hủy thẻ này trước mới gán được cho tài
                khoản khác.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onGoToRevoke(trimmedUid)}
              className="self-start text-xs font-semibold underline underline-offset-2"
            >
              Sang tab Hủy thẻ
            </button>
          </div>
        )}

        {isFree === true && (
          <div className="flex flex-col gap-2.5">
            <Input
              id="rfid-account-search"
              label="Tìm tài khoản (họ tên, email hoặc số điện thoại)"
              placeholder="Nhập tối thiểu 2 ký tự…"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setSelectedAccount(null);
              }}
            />

            {isSearching && <p className="text-xs text-muted">Đang tìm…</p>}

            {!isSearching &&
              searchTerm.trim().length >= 2 &&
              results.length === 0 && (
                <p className="text-xs text-muted">
                  Không tìm thấy tài khoản phù hợp.
                </p>
              )}

            {results.length > 0 && (
              <div className="flex flex-col gap-2">
                {results.map((account) => {
                  const isSelected = selectedAccount?.id === account.id;
                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => handleSelectAccount(account)}
                      className={clsx(
                        "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors duration-150",
                        isSelected
                          ? "border-brand bg-brand-soft"
                          : "border-subtle bg-accent",
                      )}
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand">
                        {accountInitials(account.fullName ?? account.email)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-main">
                          {account.fullName ?? account.email}
                        </span>
                        <span className="block truncate text-xs text-muted">
                          {account.email}
                          {account.phoneNumber
                            ? ` · ${account.phoneNumber}`
                            : ""}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-[11px] font-medium text-muted">
                        {ROLE_LABELS[account.role]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {selectedAccount && (
          <div className="flex items-center gap-2 rounded-lg border border-brand/30 bg-brand-soft p-3 text-sm text-main">
            <Icon
              name="check"
              size={16}
              strokeWidth={2.2}
              className="shrink-0 text-brand"
            />
            <span>
              Sẽ gán thẻ cho:{" "}
              <strong>
                {selectedAccount.fullName ?? selectedAccount.email}
              </strong>
            </span>
          </div>
        )}

        {errorMessage && (
          <div
            className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
            role="alert"
          >
            <Icon
              name="bell"
              size={16}
              strokeWidth={2}
              className="mt-0.5 shrink-0"
            />
            <span>{errorMessage}</span>
          </div>
        )}

        {result && (
          <div className="flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 p-4 text-sm text-success">
            <Icon
              name="check"
              size={16}
              strokeWidth={2.4}
              className="shrink-0"
            />
            <span>
              Đã gán thẻ <strong>{result.cardUid}</strong> cho{" "}
              <strong>
                {result.assignedUserFullName ?? result.assignedUserEmail}
              </strong>
              .
            </span>
          </div>
        )}

        <Button
          type="submit"
          isLoading={isLoading}
          disabled={!isFree || !selectedAccount || isLoading}
        >
          Gán thẻ
        </Button>
      </form>
    </Panel>
  );
}
