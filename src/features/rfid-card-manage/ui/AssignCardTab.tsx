import { useState } from "react";
import { clsx } from "clsx";
import { useQueryClient } from "@tanstack/react-query";
import { useRfidCardLookup } from "../libs/use-rfid-card-lookup";
import { useAccountSearch } from "../libs/use-account-search";
import { useAssignRfidCard } from "../libs/use-assign-rfid-card";
import { Avatar } from "@shared/ui/Avatar";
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
          <p className="px-1 text-[13px] text-muted">Đang tra cứu thẻ…</p>
        )}

        {isFree === true && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-success/10 px-4 py-3 text-[14px] font-medium text-success">
            <Icon
              name="check"
              size={17}
              strokeWidth={2.4}
              className="shrink-0"
            />
            <span>Thẻ đang tự do, có thể gán cho tài khoản bên dưới.</span>
          </div>
        )}

        {isFree === false && card?.owner && (
          <div className="flex flex-col gap-2 rounded-2xl bg-danger/10 px-4 py-3 text-[14px] text-danger">
            <div className="flex items-start gap-2.5">
              <Icon
                name="alert"
                size={17}
                strokeWidth={2}
                className="mt-px shrink-0"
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
              className="ml-[27px] self-start rounded-full bg-danger/12 px-3 py-1 text-[13px] font-semibold transition-colors hover:bg-danger/20"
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

            {isSearching && <p className="px-1 text-[13px] text-muted">Đang tìm…</p>}

            {!isSearching &&
              searchTerm.trim().length >= 2 &&
              results.length === 0 && (
                <p className="px-1 text-[13px] text-muted">
                  Không tìm thấy tài khoản phù hợp.
                </p>
              )}

            {results.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {results.map((account) => {
                  const isSelected = selectedAccount?.id === account.id;
                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => handleSelectAccount(account)}
                      aria-pressed={isSelected}
                      className={clsx(
                        "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors duration-150",
                        isSelected
                          ? "bg-brand-soft"
                          : "bg-main/[0.035] hover:bg-main/[0.06]",
                      )}
                    >
                      <Avatar name={account.fullName ?? account.email} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium tracking-[-.01em] text-main">
                          {account.fullName ?? account.email}
                        </span>
                        <span className="mt-0.5 block truncate text-[13px] text-muted">
                          {account.email}
                          {account.phoneNumber
                            ? `, ${account.phoneNumber}`
                            : ""}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-[12px] font-semibold text-muted">
                        {ROLE_LABELS[account.role]}
                      </span>
                      <span
                        className={clsx(
                          "grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full",
                          isSelected
                            ? "bg-brand text-on-brand"
                            : "border-[1.5px] border-faint",
                        )}
                      >
                        {isSelected && (
                          <Icon name="check" size={13} strokeWidth={3} />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {selectedAccount && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-brand-soft px-4 py-3 text-[14px] text-main">
            <Icon
              name="check"
              size={17}
              strokeWidth={2.4}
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
            className="flex items-start gap-2.5 rounded-2xl bg-danger/10 px-4 py-3 text-[14px] font-medium text-danger"
            role="alert"
          >
            <Icon
              name="alert"
              size={17}
              strokeWidth={2}
              className="mt-px shrink-0"
            />
            <span>{errorMessage}</span>
          </div>
        )}

        {result && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-success/10 px-4 py-3 text-[14px] text-success">
            <Icon
              name="check"
              size={17}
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
          size="lg"
          fullWidth
          isLoading={isLoading}
          disabled={!isFree || !selectedAccount || isLoading}
        >
          Gán thẻ
        </Button>
      </form>
    </Panel>
  );
}
