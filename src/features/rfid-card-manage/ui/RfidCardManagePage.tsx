import { useState } from "react";
import { SegmentedControl } from "@shared/ui/Chip";
import { AssignCardTab } from "./AssignCardTab";
import { RevokeCardTab } from "./RevokeCardTab";
import { CardListTab, HistoryTab } from "./CardListTab";

type ManageTab = "list" | "assign" | "revoke" | "history";

// ============================================================
// RfidCardManagePage - "Quản lý thẻ RFID": danh sách, gán, hủy, lịch sử gán thẻ
// ============================================================
export function RfidCardManagePage() {
  const [activeTab, setActiveTab] = useState<ManageTab>("list");
  const [revokeCardUid, setRevokeCardUid] = useState("");
  const [historyCardUid, setHistoryCardUid] = useState("");

  const handleGoToRevoke = (cardUid: string) => {
    setRevokeCardUid(cardUid);
    setActiveTab("revoke");
  };

  const handleOpenHistory = (cardUid: string) => {
    setHistoryCardUid(cardUid);
    setActiveTab("history");
  };

  return (
    <div className="flex flex-col gap-5">
      <SegmentedControl
        value={activeTab}
        onChange={(tab) => {
          if (tab === "history") setHistoryCardUid("");
          setActiveTab(tab);
        }}
        options={[
          { value: "list", label: "Danh sách thẻ" },
          { value: "assign", label: "Gán thẻ" },
          { value: "revoke", label: "Hủy thẻ" },
          { value: "history", label: "Lịch sử thẻ" },
        ]}
      />

      {activeTab === "list" && <CardListTab onOpenHistory={handleOpenHistory} />}
      {activeTab === "assign" && (
        <div className="mx-auto w-full max-w-3xl">
          <AssignCardTab onGoToRevoke={handleGoToRevoke} />
        </div>
      )}
      {activeTab === "revoke" && (
        <div className="mx-auto w-full max-w-3xl">
          <RevokeCardTab initialCardUid={revokeCardUid} />
        </div>
      )}
      {activeTab === "history" && <HistoryTab cardUid={historyCardUid} onClearCard={() => setHistoryCardUid("")} />}
    </div>
  );
}
