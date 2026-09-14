import { useState } from "react";
import { clsx } from "clsx";
import { AssignCardTab } from "./AssignCardTab";
import { RevokeCardTab } from "./RevokeCardTab";

type ManageTab = "assign" | "revoke";

// ============================================================
// RfidCardManagePage - "Quản lý thẻ RFID"
// ============================================================
export function RfidCardManagePage() {
  const [activeTab, setActiveTab] = useState<ManageTab>("assign");
  const [revokeCardUid, setRevokeCardUid] = useState("");

  const handleGoToRevoke = (cardUid: string) => {
    setRevokeCardUid(cardUid);
    setActiveTab("revoke");
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      {/* <p className="text-sm leading-relaxed text-muted">
        Dùng khi chưa có đầu đọc RFID riêng cho chức năng gán/hủy thẻ. Nhập tay UID thẻ vật lý để
        gán cho tài khoản đã đăng ký, hoặc hủy thẻ khi thẻ mất được nhặt trả lại.
      </p> */}

      <div className="inline-flex w-fit gap-1 rounded-xl border border-subtle bg-accent p-1">
        <button
          type="button"
          onClick={() => setActiveTab("assign")}
          className={clsx(
            "rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors duration-150",
            activeTab === "assign"
              ? "bg-surface text-main shadow-card"
              : "text-muted",
          )}
        >
          Gán thẻ
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("revoke")}
          className={clsx(
            "rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors duration-150",
            activeTab === "revoke"
              ? "bg-surface text-main shadow-card"
              : "text-muted",
          )}
        >
          Hủy thẻ
        </button>
      </div>

      {activeTab === "assign" ? (
        <AssignCardTab onGoToRevoke={handleGoToRevoke} />
      ) : (
        <RevokeCardTab initialCardUid={revokeCardUid} />
      )}
    </div>
  );
}
