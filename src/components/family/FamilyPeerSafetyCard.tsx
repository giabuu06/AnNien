import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAnNhien } from '../../context/AnNhienContext';
import { SAFETY_REPORT_REASONS } from '../../data/initialData';
import { PeerFriend } from '../../types/annhien';

export const FamilyPeerSafetyCard: React.FC = () => {
  const {
    peerPrivacy,
    peerDirectory,
    peerFriends,
    peerSuggestions,
    reviewPeerFriendByFamily,
    suggestPeerToSenior,
    reportSuspiciousPeer,
    setConnectionsSheetOpen,
  } = useAnNhien();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [showSuggestPicker, setShowSuggestPicker] = useState(false);
  const [suggestNote, setSuggestNote] = useState('');
  const [reportingFriend, setReportingFriend] = useState<PeerFriend | null>(null);
  const [reportReason, setReportReason] = useState(SAFETY_REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');

  const unreviewedFriends = useMemo(
    () =>
      peerFriends.filter(
        (f) => f.familyReviewStatus === 'unreviewed' && f.verificationStatus !== 'blocked'
      ),
    [peerFriends]
  );

  const activeFriends = useMemo(
    () =>
      peerFriends.filter(
        (f) => f.familyReviewStatus !== 'blocked' && f.verificationStatus !== 'blocked'
      ),
    [peerFriends]
  );

  const blockedCount = useMemo(
    () =>
      peerFriends.filter(
        (f) => f.familyReviewStatus === 'blocked' || f.verificationStatus === 'blocked'
      ).length,
    [peerFriends]
  );

  const suggestablePeers = useMemo(() => {
    const existingFriendIds = new Set(peerFriends.map((f) => f.peerId));
    const pendingSugIds = new Set(
      peerSuggestions.filter((s) => s.status === 'pending').map((s) => s.peerId)
    );
    return peerDirectory.filter(
      (d) =>
        d.verificationStatus === 'verified' &&
        !existingFriendIds.has(d.peerId) &&
        !pendingSugIds.has(d.peerId)
    );
  }, [peerDirectory, peerFriends, peerSuggestions]);

  const handleVerifySafe = async (friendId: string) => {
    setBusyId(friendId);
    try {
      await reviewPeerFriendByFamily(friendId, 'family_verified');
    } finally {
      setBusyId(null);
    }
  };

  const handleBlockAndReport = async () => {
    if (!reportingFriend) return;
    setBusyId(reportingFriend.id);
    try {
      await reportSuspiciousPeer({
        targetPeerId: reportingFriend.peerId,
        targetName: reportingFriend.name,
        targetArea: reportingFriend.area,
        reportedByRole: 'family',
        reason: reportReason,
        details: reportDetails.trim() || reportReason,
        blockImmediately: true,
      });
      setReportingFriend(null);
      setReportDetails('');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="card-elevated rounded-2xl p-4 space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-[#231F1C] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#2E7D32] shrink-0" />
            <span>An toàn Kết bạn Đồng niên</span>
          </h2>
          <p className="text-[11px] text-[#615A52] mt-0.5 tabular-nums">
            {peerPrivacy.hideFromStrangerSearch ? 'Đã ẩn tìm kiếm lạ' : 'Cần bật Ẩn tìm kiếm lạ'} ·{' '}
            {activeFriends.length} bạn đồng niên
            {blockedCount > 0 ? ` · ${blockedCount} đã chặn` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConnectionsSheetOpen(true)}
          className="min-h-[34px] px-2.5 rounded-lg bg-[#F5F0E8] hover:bg-[#EAE2D6] text-xs font-bold text-[#231F1C] whitespace-nowrap shrink-0"
        >
          Xem chi tiết
        </button>
      </div>

      {/* Live Notification Banner when Senior adds a new peer via QR */}
      {unreviewedFriends.length > 0 && (
        <div className="rounded-xl bg-[#FFF6EC] border border-[#F0CFAF] p-3 space-y-2.5">
          <div className="flex items-start gap-2">
            <Users className="w-4 h-4 text-[#C84B1B] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#9A3812] tabular-nums">
                Ông Sơn vừa có {unreviewedFriends.length} bạn đồng niên mới
              </p>
              <p className="text-[11px] text-[#6B4A35] mt-0.5 leading-relaxed">
                Ông vẫn có thể gửi lời chào thoại bình thường. Anh Bửu xem qua để xác nhận quen biết hoặc chặn từ xa nếu thấy bất thường.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {unreviewedFriends.map((friend) => (
              <div
                key={friend.id}
                className="rounded-xl bg-white border border-[#EFE1D0] p-3 space-y-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#231F1C] truncate">
                    {friend.name} ({friend.age} tuổi)
                  </p>
                  <p className="text-[11px] text-[#615A52] mt-0.5">
                    {friend.area} · {friend.hobbies.join(', ')}
                  </p>
                  <p className="text-[11px] font-semibold text-[#8A7152] mt-0.5">
                    {friend.connectedAtLabel}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === friend.id}
                    onClick={() => void handleVerifySafe(friend.id)}
                    className="min-h-[38px] px-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#256628] text-white text-xs font-extrabold flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    {busyId === friend.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Xác nhận an toàn</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportingFriend(friend)}
                    className="min-h-[38px] px-2.5 rounded-xl bg-[#FDF2F2] hover:bg-[#FBE2E2] border border-[#D32F2F]/25 text-[#D32F2F] text-xs font-extrabold flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Chặn & Báo cáo</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inline Remote Block & Report Form */}
      {reportingFriend && (
        <div className="rounded-xl bg-[#FFF5F5] border border-[#D32F2F]/30 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#B71C1C] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Chặn & Báo cáo {reportingFriend.name}</span>
            </p>
            <button
              type="button"
              onClick={() => setReportingFriend(null)}
              className="text-[#615A52] p-1"
              aria-label="Đóng khung báo cáo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1">
            {SAFETY_REPORT_REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => setReportReason(reason)}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-[11px] font-bold border transition-colors ${
                  reportReason === reason
                    ? 'bg-[#D32F2F] text-white border-[#D32F2F]'
                    : 'bg-white text-[#231F1C] border-[#E8D5D5]'
                }`}
              >
                {reason}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Mô tả dấu hiệu nghi ngờ gửi Admin..."
            className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#E8D5D5] text-xs text-[#231F1C] focus:outline-none focus:border-[#D32F2F]"
          />

          <button
            type="button"
            disabled={busyId === reportingFriend.id}
            onClick={() => void handleBlockAndReport()}
            className="w-full min-h-[42px] rounded-xl bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            {busyId === reportingFriend.id ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span>Chặn liên lạc ngay & Gửi Admin xử lý</span>
            )}
          </button>
        </div>
      )}

      {/* Existing Verified Peer Friends Summary */}
      {activeFriends.length > 0 && (
        <div className="divide-y divide-[#F0EAE0] border-t border-[#EFEAE2]">
          {activeFriends
            .filter((f) => f.familyReviewStatus === 'family_verified')
            .map((friend) => (
              <div
                key={friend.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#231F1C] truncate">
                    {friend.name} ({friend.age} tuổi)
                  </p>
                  <p className="text-[11px] text-[#615A52] truncate mt-0.5">
                    {friend.area} · {friend.hobbies.slice(0, 2).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold text-[#2E7D32] flex items-center gap-1 whitespace-nowrap">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đã xác nhận</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReportingFriend(friend)}
                    className="min-h-[32px] px-2 rounded-lg text-[11px] font-bold text-[#8A7152] hover:text-[#D32F2F] hover:bg-[#FDF2F2]"
                  >
                    Báo cáo
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Family Action: Suggest Verified Same-Age Peer Friends */}
      <div className="pt-1 border-t border-[#EFEAE2] space-y-2.5">
        <button
          type="button"
          onClick={() => setShowSuggestPicker((prev) => !prev)}
          className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF5ED] hover:bg-[#F1E6D6] border border-[#E6DDD0] text-xs font-extrabold text-[#231F1C] flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-[#C84B1B]" />
            <span>Gợi ý bạn đồng niên đã xác minh cho Ông Sơn</span>
          </span>
          {showSuggestPicker ? (
            <ChevronUp className="w-4 h-4 text-[#615A52]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#615A52]" />
          )}
        </button>

        {showSuggestPicker && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={suggestNote}
              onChange={(e) => setSuggestNote(e.target.value)}
              placeholder="Lời nhắn giới thiệu kèm theo cho Ông Sơn (tùy chọn)..."
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF9F6] border border-[#DDD3C4] text-xs text-[#231F1C] focus:outline-none focus:border-[#C84B1B]"
            />

            {suggestablePeers.length === 0 ? (
              <p className="text-xs text-[#615A52] text-center py-2">
                Tất cả bạn đồng niên đã xác minh trong khu vực đều đã được kết nối hoặc gợi ý cho Ông Sơn.
              </p>
            ) : (
              <div className="space-y-2">
                {suggestablePeers.map((peer) => (
                  <div
                    key={peer.peerId}
                    className="rounded-xl bg-[#FAF9F6] border border-[#E6DDD0] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#231F1C] truncate">
                        {peer.name} ({peer.age} tuổi)
                      </p>
                      <p className="text-[11px] text-[#615A52] truncate mt-0.5">
                        {peer.area} · {peer.hobbies.join(', ')}
                      </p>
                      <p className="text-[11px] text-[#2E7D32] font-semibold mt-0.5">
                        {peer.clubLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === peer.peerId}
                      onClick={async () => {
                        setBusyId(peer.peerId);
                        try {
                          await suggestPeerToSenior(peer, suggestNote);
                          setSuggestNote('');
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-[#231F1C] hover:bg-[#3A332E] text-white text-xs font-extrabold whitespace-nowrap shrink-0"
                    >
                      {busyId === peer.peerId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        'Gửi gợi ý'
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
