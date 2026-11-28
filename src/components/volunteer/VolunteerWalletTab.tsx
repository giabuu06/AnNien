import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useAnNhien } from '../../context/AnNhienContext';
import {
  CTV_DEFAULT_BANK,
  PRICING_CONFIG,
  VIETNAM_BANKS,
} from '../../data/initialData';
import { CTV_TIERS } from '../../lib/ctvTiers';
import {
  AnimatedBottomSheet,
  AnimatedTabPanel,
  SPRING_SNAPPY,
} from '../shared/AnNienMotion';

type TxFilter = 'all' | 'income' | 'withdraw';
const TX_FILTER_ORDER: readonly TxFilter[] = ['all', 'income', 'withdraw'];

interface UnifiedWalletTransaction {
  id: string;
  direction: 'in' | 'out';
  title: string;
  subtitle: string;
  amount: number;
  amountDisplay?: string;
  statusLabel: string;
  statusTone: 'safe' | 'gold' | 'danger';
  timeLabel: string;
  referenceCode?: string;
  bankDetail?: string;
  note?: string;
}

export const VolunteerWalletTab: React.FC = () => {
  const {
    shifts,
    payouts,
    volunteerWallet,
    volunteerTier,
    weeklyQuota,
    requestVolunteerPayout,
    refreshVolunteerWallet,
  } = useAnNhien();

  const activeTier = volunteerTier.currentTier;
  const activeHourlyRate = activeTier.ctvHourlyRate;
  const activeHourlyRateK = (activeHourlyRate / 1000).toLocaleString('vi-VN');
  const oneSessionTwoHours = activeHourlyRate * 2;
  const twoSessionsTwoHours = activeHourlyRate * 4;

  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [selectedTx, setSelectedTx] = useState<UnifiedWalletTransaction | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Withdraw Bottom Sheet State
  const [showWithdrawSheet, setShowWithdrawSheet] = useState(false);
  const [bankName, setBankName] = useState<string>(CTV_DEFAULT_BANK.bankName);
  const [accountNumber, setAccountNumber] = useState<string>(
    CTV_DEFAULT_BANK.accountNumber
  );
  const [accountHolder, setAccountHolder] = useState<string>(
    CTV_DEFAULT_BANK.accountHolder
  );
  const [amountInput, setAmountInput] = useState<string>(String(oneSessionTwoHours));
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastReceiptRef, setLastReceiptRef] = useState<{
    referenceCode: string;
    amount: number;
    bankName: string;
  } | null>(null);

  const parsedAmount = useMemo(() => {
    const digits = amountInput.replace(/[^\d]/g, '');
    return digits ? Number(digits) : 0;
  }, [amountInput]);

  // Unified transaction feed combining withdrawals and shift earnings
  const unifiedTransactions = useMemo<UnifiedWalletTransaction[]>(() => {
    const withdrawItems: UnifiedWalletTransaction[] = payouts.map((po) => ({
      id: `out-${po.id}`,
      direction: 'out',
      title: `Rút về ${po.bankName}`,
      subtitle: `${po.accountNumber} · ${po.accountHolder}`,
      amount: po.amount,
      statusLabel:
        po.status === 'paid'
          ? 'Đã chuyển khoản'
          : po.status === 'rejected'
            ? 'Từ chối · Đã hoàn ví'
            : 'Chờ duyệt chi',
      statusTone:
        po.status === 'paid'
          ? 'safe'
          : po.status === 'rejected'
            ? 'danger'
            : 'gold',
      timeLabel: po.processedAt ? `${po.createdAt} → ${po.processedAt}` : po.createdAt,
      referenceCode: po.referenceCode,
      bankDetail: `${po.bankName} · STK ${po.accountNumber} · ${po.accountHolder}`,
      note: po.note,
    }));

    const incomeItems: UnifiedWalletTransaction[] = shifts
      .filter(
        (s) =>
          s.status === 'completed' ||
          s.status === 'checked_in' ||
          s.status === 'upcoming'
      )
      .map((shift) => {
        const isCompleted = shift.status === 'completed';

        // Before completion, never expose whether the shift will be community or paid
        if (!isCompleted) {
          return {
            id: `in-${shift.id}`,
            direction: 'in',
            title: `Ca đồng hành · ${shift.elderName}`,
            subtitle: `${shift.dateLabel} · ${shift.timeRange} · ${shift.durationHours}h`,
            amount: 0,
            amountDisplay: 'Chờ quyết toán',
            statusLabel:
              shift.status === 'checked_in' ? 'Đang trong ca' : 'Chờ hoàn thành',
            statusTone: 'gold',
            timeLabel: `${shift.dateLabel} · ${shift.timeRange}`,
            referenceCode: shift.paymentCode,
            note: `Sau khi gửi báo cáo cuối buổi, hệ thống sẽ tự động phân bổ ${shift.durationHours} giờ này vào mốc 3 giờ công ích tuần (nếu chưa đủ 3h) hoặc cộng thù lao ${activeTier.name} (${activeTier.ctvSharePct}% · ${activeHourlyRate.toLocaleString('vi-VN')}đ/giờ) vào số dư khả dụng.`,
          };
        }

        // Completed shift settlement summary
        const fullPaidAmount = shift.durationHours * activeHourlyRate;
        if (shift.compensation <= 0) {
          return {
            id: `in-${shift.id}`,
            direction: 'in',
            title: `Ca đồng hành · ${shift.elderName}`,
            subtitle: `${shift.dateLabel} · ${shift.timeRange} · ${shift.durationHours}h`,
            amount: 0,
            amountDisplay: `+${shift.durationHours}h CTXH`,
            statusLabel: 'Đã tính vào 3h công ích tuần',
            statusTone: 'safe',
            timeLabel: `${shift.dateLabel} · ${shift.timeRange}`,
            referenceCode: shift.paymentCode,
            note: `Đã tự động ghi nhận +${shift.durationHours} giờ vào mốc 3 giờ công ích tuần (tích điểm CTXH).`,
          };
        }

        if (shift.compensation < fullPaidAmount && activeHourlyRate > 0) {
          const paidHours = Math.max(1, Math.round(shift.compensation / activeHourlyRate));
          const communityHours = Math.max(0, shift.durationHours - paidHours);
          return {
            id: `in-${shift.id}`,
            direction: 'in',
            title: `Ca đồng hành · ${shift.elderName}`,
            subtitle: `${shift.dateLabel} · ${shift.timeRange} · +${communityHours}h CTXH & +${paidHours}h lương`,
            amount: shift.compensation,
            statusLabel: 'Đã quyết toán (tách tự động)',
            statusTone: 'safe',
            timeLabel: `${shift.dateLabel} · ${shift.timeRange}`,
            referenceCode: shift.paymentCode,
            note: `Ca ${shift.durationHours} giờ đã tự động ghi nhận +${communityHours}h để hoàn tất mốc 3/3h công ích tuần và cộng +${shift.compensation.toLocaleString('vi-VN')}đ (${paidHours}h theo ${activeTier.name}) vào số dư Ví.`,
          };
        }

        const effectiveShiftHourly =
          shift.durationHours > 0
            ? Math.round(shift.compensation / shift.durationHours)
            : activeHourlyRate;
        const effectiveSharePct = Math.round(
          (effectiveShiftHourly / PRICING_CONFIG.hourlyRate) * 100
        );

        return {
          id: `in-${shift.id}`,
          direction: 'in',
          title: `Thù lao ca · ${shift.elderName}`,
          subtitle: `${shift.dateLabel} · ${shift.timeRange} · ${shift.durationHours}h`,
          amount: shift.compensation,
          statusLabel: 'Đã cộng vào số dư',
          statusTone: 'safe',
          timeLabel: `${shift.dateLabel} · ${shift.timeRange}`,
          referenceCode: shift.paymentCode,
          note: `Đã tự động quyết toán ${effectiveSharePct}% thù lao (${shift.durationHours}h × ${effectiveShiftHourly.toLocaleString('vi-VN')}đ/giờ = ${shift.compensation.toLocaleString('vi-VN')}đ) vào số dư khả dụng sau báo cáo cuối buổi.`,
        };
      });

    return [...withdrawItems, ...incomeItems];
  }, [payouts, shifts, activeTier.name, activeTier.ctvSharePct, activeHourlyRate]);

  const activePendingSummary = useMemo(() => {
    const active = shifts.filter(
      (s) => s.status === 'upcoming' || s.status === 'checked_in'
    );
    return {
      count: active.length,
      hours: active.reduce((sum, s) => sum + (s.durationHours || 2), 0),
    };
  }, [shifts]);

  const filteredTransactions = useMemo(() => {
    if (txFilter === 'income') {
      return unifiedTransactions.filter((t) => t.direction === 'in');
    }
    if (txFilter === 'withdraw') {
      return unifiedTransactions.filter((t) => t.direction === 'out');
    }
    return unifiedTransactions;
  }, [unifiedTransactions, txFilter]);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await refreshVolunteerWallet();
    } finally {
      setIsRefreshing(false);
    }
  };

  const openWithdrawSheet = () => {
    setFormError(null);
    const defaultVal =
      volunteerWallet.availableBalance >= oneSessionTwoHours
        ? oneSessionTwoHours
        : volunteerWallet.availableBalance;
    setAmountInput(defaultVal > 0 ? String(defaultVal) : '');
    setShowWithdrawSheet(true);
  };

  const handleSubmitWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const cleanAcc = accountNumber.replace(/\s+/g, '');
    if (!/^\d{6,24}$/.test(cleanAcc)) {
      setFormError('Số tài khoản cần gồm 6–24 chữ số.');
      return;
    }
    if (!accountHolder.trim() || accountHolder.trim().length < 2) {
      setFormError('Vui lòng nhập đầy đủ tên chủ tài khoản.');
      return;
    }
    if (parsedAmount < 50_000) {
      setFormError('Số tiền rút tối thiểu là 50.000đ.');
      return;
    }
    if (parsedAmount > volunteerWallet.availableBalance) {
      setFormError(
        `Số tiền vượt quá số dư khả dụng (${volunteerWallet.availableBalance.toLocaleString('vi-VN')}đ).`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await requestVolunteerPayout({
        bankName,
        accountNumber: cleanAcc,
        accountHolder,
        amount: parsedAmount,
      });

      if (!result.ok) {
        setFormError(result.error || 'Không thể gửi yêu cầu rút tiền lúc này.');
        return;
      }

      if (result.referenceCode) {
        setLastReceiptRef({
          referenceCode: result.referenceCode,
          amount: parsedAmount,
          bankName,
        });
      }
      setShowWithdrawSheet(false);
      setTxFilter('withdraw');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Primary Focal Anchor: Ví Thu Nhập Balance Card */}
      <section className="rounded-[24px] bg-gradient-to-br from-[#231F1C] via-[#2D2621] to-[#3B3028] text-[#FAF9F6] p-5 space-y-4 border border-[#B08347]/40 shadow-[0_14px_30px_-14px_rgba(35,31,28,0.45)]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#D8C5A8] flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-[#F5C689]" />
              <span>Ví Thu Nhập · Số dư khả dụng</span>
            </p>
            <p className="text-[32px] font-extrabold text-white tabular-nums leading-tight mt-1">
              {volunteerWallet.availableBalance.toLocaleString('vi-VN')}đ
            </p>
            <p className="text-[11px] text-[#C8BDAF] mt-0.5 tabular-nums">
              {activeTier.name} · Nhận{' '}
              <strong className="text-[#F5C689]">{activeTier.ctvSharePct}%</strong> (
              {activeHourlyRate.toLocaleString('vi-VN')}đ/giờ) · Nền tảng{' '}
              {activeTier.platformCommissionPct}%
            </p>
            <p className="text-[11px] text-[#C8BDAF] mt-0.5 tabular-nums">
              Tổng tích lũy: {volunteerWallet.totalLifetimeEarned.toLocaleString('vi-VN')}đ
              {volunteerTier.nextTier
                ? ` · Còn ${volunteerTier.hoursToNextTier}h lên ${volunteerTier.nextTier.name} (${volunteerTier.nextTier.ctvSharePct}%)`
                : ' · Đã đạt mức thù lao cao nhất (70%)'}
            </p>
            <p
              className={`text-[11px] font-bold mt-1 tabular-nums ${
                weeklyQuota.ctvPaidShiftsUnlocked ? 'text-[#9FE2A4]' : 'text-[#F5C689]'
              }`}
            >
              Công ích tuần này: {weeklyQuota.ctvCommunityHoursDone}/
              {weeklyQuota.ctvCommunityHoursTarget}h tự động ·{' '}
              {weeklyQuota.ctvPaidShiftsUnlocked
                ? `Đã đủ mốc tuần — giờ tiếp theo tính ${activeHourlyRateK}k/giờ`
                : `Còn ${weeklyQuota.ctvCommunityHoursRemaining}h đầu tự tính CTXH, sau đó ${activeHourlyRateK}k/giờ`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#F5C689] flex items-center justify-center shrink-0 transition-colors"
            aria-label="Đồng bộ số dư ví thu nhập"
            title="Đồng bộ số dư"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs tabular-nums">
          <div>
            <p className="text-[#C8BDAF] text-[11px]">Ca đang chờ quyết toán</p>
            <p className="font-extrabold text-[#F5C689] text-sm mt-0.5">
              {activePendingSummary.count} ca ({activePendingSummary.hours} giờ)
            </p>
          </div>
          <div className="border-l border-white/10 pl-3">
            <p className="text-[#C8BDAF] text-[11px]">Đã rút thành công</p>
            <p className="font-extrabold text-[#9FE2A4] text-sm mt-0.5">
              {volunteerWallet.totalWithdrawn.toLocaleString('vi-VN')}đ
            </p>
          </div>
        </div>

        {volunteerWallet.pendingWithdrawals > 0 && (
          <p className="text-[11px] font-semibold text-[#F5C689] flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>
              Đang chờ chuyển khoản:{' '}
              {volunteerWallet.pendingWithdrawals.toLocaleString('vi-VN')}đ
            </span>
          </p>
        )}

        <button
          type="button"
          onClick={openWithdrawSheet}
          disabled={volunteerWallet.availableBalance < 50_000}
          className="w-full min-h-[48px] rounded-xl bg-[#FF8A5B] hover:bg-[#E26B3B] disabled:opacity-50 active:scale-[0.98] transition-all text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm"
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Rút tiền</span>
        </button>
      </section>

      {/* Latest Payout Confirmation Banner */}
      {lastReceiptRef && (
        <section className="rounded-2xl bg-[#F4FAF4] border border-[#2E7D32]/30 p-3.5 flex items-start justify-between gap-2.5 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-extrabold text-[#2E7D32]">
                Đã tiếp nhận lệnh rút {lastReceiptRef.amount.toLocaleString('vi-VN')}đ
              </p>
              <p className="text-[#476249] mt-0.5 tabular-nums">
                Mã lệnh: <strong>{lastReceiptRef.referenceCode}</strong> ·{' '}
                {lastReceiptRef.bankName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastReceiptRef(null)}
            className="min-w-[32px] min-h-[32px] rounded-lg text-[#476249] hover:bg-[#2E7D32]/10 flex items-center justify-center shrink-0"
            aria-label="Ẩn thông báo lệnh rút"
          >
            <X className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* 2. Unified Transaction History ("Lịch sử giao dịch") */}
      <section className="card-elevated rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#231F1C] flex items-center gap-1.5">
            <ReceiptText className="w-4 h-4 text-[#B08347]" />
            <span>Lịch sử giao dịch</span>
          </h2>
          <span className="text-[11px] font-semibold text-[#615A52] tabular-nums">
            {filteredTransactions.length} giao dịch
          </span>
        </div>

        {/* Filter Segmented Control */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFEAE2] rounded-xl">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'income', label: 'Tiền vào (+)' },
              { id: 'withdraw', label: 'Rút tiền (-)' },
            ] as const
          ).map((item) => {
            const isSelected = txFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTxFilter(item.id)}
                className={`relative min-h-[36px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  isSelected ? 'text-[#231F1C]' : 'text-[#615A52]'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="volunteer-wallet-filter-bg"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatedTabPanel tabKey={txFilter} tabOrder={TX_FILTER_ORDER} className="">
        {filteredTransactions.length === 0 ? (
          <p className="text-xs text-[#615A52] py-5 text-center">
            Chưa có giao dịch nào trong mục này.
          </p>
        ) : (
          <div className="divide-y divide-[#F0EAE0]">
            {filteredTransactions.map((tx) => {
              const isIncoming = tx.direction === 'in';
              const statusColor =
                tx.statusTone === 'safe'
                  ? 'text-[#2E7D32]'
                  : tx.statusTone === 'danger'
                    ? 'text-[#D32F2F]'
                    : 'text-[#B08347]';

              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedTx(tx)}
                  className="w-full min-h-[58px] py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-2.5 text-left hover:bg-[#FAF7F2]/70 rounded-xl transition-colors"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isIncoming
                          ? 'bg-[#EBF5EC] text-[#2E7D32]'
                          : 'bg-[#FAF7F2] border border-[#EAE2D6] text-[#231F1C]'
                      }`}
                    >
                      {isIncoming ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <Building2 className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#231F1C] truncate">
                        {tx.title}
                      </p>
                      <p className="text-[11px] text-[#615A52] truncate mt-0.5">
                        {tx.subtitle}
                      </p>
                      {tx.referenceCode && (
                        <p className="text-[10.5px] font-semibold text-[#8A7152] tabular-nums mt-0.5 truncate">
                          Mã GD: {tx.referenceCode}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <p
                      className={`text-sm font-extrabold ${
                        isIncoming
                          ? tx.statusTone === 'safe'
                            ? 'text-[#2E7D32]'
                            : 'text-[#B08347]'
                          : 'text-[#231F1C]'
                      }`}
                    >
                      {tx.amountDisplay
                        ? tx.amountDisplay
                        : `${isIncoming ? '+' : '-'}${tx.amount.toLocaleString('vi-VN')}đ`}
                    </p>
                    <p
                      className={`text-[11px] font-bold flex items-center justify-end gap-1 mt-0.5 ${statusColor}`}
                    >
                      {tx.statusTone === 'safe' ? (
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                      ) : tx.statusTone === 'danger' ? (
                        <XCircle className="w-3 h-3 shrink-0" />
                      ) : (
                        <Clock className="w-3 h-3 shrink-0" />
                      )}
                      <span className="whitespace-nowrap">{tx.statusLabel}</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        </AnimatedTabPanel>
      </section>

      {/* 3. Transparent 5-Tier Payout & Automatic 3h Weekly Community Policy */}
      <section className="bg-white rounded-2xl border border-[#E7DFD3] p-4 space-y-2.5 text-xs">
        <p className="font-extrabold text-[#231F1C] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#2E7D32] shrink-0" />
          <span>
            Thù lao 5 hạng mức (40%→70%) · Công ích tự động 3h đầu tuần
          </span>
        </p>
        <p className="text-[#615A52] leading-relaxed">
          Để đảm bảo mọi Người cao tuổi đều được đối đãi công bằng, thẻ ca đồng hành ẩn nhãn công
          ích và thù lao.{' '}
          <strong className="text-[#231F1C]">
            {PRICING_CONFIG.weeklyCommunityCtvHours} giờ đồng hành đầu tiên mỗi tuần
          </strong>{' '}
          tự động tính công ích miễn phí (tích điểm CTXH); từ giờ thứ{' '}
          {PRICING_CONFIG.weeklyCommunityCtvHours + 1} trở đi tự động quyết toán theo bậc hạng
          CTV trên đơn giá {PRICING_CONFIG.hourlyRate.toLocaleString('vi-VN')}đ/giờ. Hạng hiện tại
          của bạn là <strong className="text-[#2E7D32]">{activeTier.name}</strong> (nhận{' '}
          <strong className="text-[#2E7D32]">
            {activeTier.ctvSharePct}% · {activeHourlyRate.toLocaleString('vi-VN')}đ/giờ
          </strong>
          , nền tảng {activeTier.platformCommissionPct}%).
        </p>
        <div className="grid grid-cols-5 gap-1 pt-1 border-t border-[#F0EAE0] text-center tabular-nums">
          {CTV_TIERS.map((tier) => {
            const isCurr = tier.id === activeTier.id;
            return (
              <div
                key={tier.id}
                className={`rounded-xl px-1 py-1.5 border ${
                  isCurr
                    ? 'bg-[#231F1C] text-[#FAF9F6] border-[#231F1C]'
                    : 'bg-[#FAF7F2] text-[#574E45] border-[#EAE2D6]'
                }`}
              >
                <p className="text-[10px] font-extrabold truncate">{tier.shortName}</p>
                <p
                  className={`text-[10px] font-bold mt-0.5 ${
                    isCurr ? 'text-[#F5C689]' : 'text-[#2E7D32]'
                  }`}
                >
                  {tier.ctvSharePct}%
                </p>
                <p
                  className={`text-[9.5px] ${
                    isCurr ? 'text-[#D8C5A8]' : 'text-[#7A6F63]'
                  }`}
                >
                  {(tier.ctvHourlyRate / 1000).toLocaleString('vi-VN')}k
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Transaction Detail Sheet */}
      <AnimatedBottomSheet
        open={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        ariaLabel="Chi tiết giao dịch ví thu nhập"
        sheetClassName="w-full max-h-[80%] bg-[#FAF9F6] rounded-t-[28px] border-t border-[#E6DDD0] shadow-2xl flex flex-col overflow-hidden"
      >
        {selectedTx && (
          <>
            <div className="pt-2.5 pb-1 bg-white flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-[#DDD5C9]" aria-hidden="true" />
            </div>
            <div className="px-4 pb-3 pt-1 bg-white border-b border-[#EAE2D6] flex items-center justify-between gap-2 shrink-0">
              <h3 className="text-sm font-extrabold text-[#231F1C]">Chi tiết giao dịch</h3>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F3EFE8] flex items-center justify-center"
                aria-label="Đóng chi tiết giao dịch"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs overflow-y-auto no-scrollbar">
              <div className="bg-white rounded-2xl border border-[#E7DFD3] p-4 text-center space-y-1">
                <p className="text-[#615A52] font-semibold">{selectedTx.title}</p>
                <p
                  className={`text-2xl font-extrabold tabular-nums ${
                    selectedTx.direction === 'in' ? 'text-[#2E7D32]' : 'text-[#231F1C]'
                  }`}
                >
                  {selectedTx.amountDisplay
                    ? selectedTx.amountDisplay
                    : `${selectedTx.direction === 'in' ? '+' : '-'}${selectedTx.amount.toLocaleString('vi-VN')}đ`}
                </p>
                <p
                  className={`text-xs font-bold ${
                    selectedTx.statusTone === 'safe'
                      ? 'text-[#2E7D32]'
                      : selectedTx.statusTone === 'danger'
                        ? 'text-[#D32F2F]'
                        : 'text-[#B08347]'
                  }`}
                >
                  {selectedTx.statusLabel}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E7DFD3] p-4 divide-y divide-[#F0EAE0]">
                <div className="py-2 first:pt-0 flex justify-between gap-3">
                  <span className="text-[#615A52]">Thời gian</span>
                  <span className="font-bold text-[#231F1C] text-right tabular-nums">
                    {selectedTx.timeLabel}
                  </span>
                </div>
                {selectedTx.referenceCode && (
                  <div className="py-2 flex justify-between gap-3">
                    <span className="text-[#615A52]">Mã giao dịch</span>
                    <span className="font-bold text-[#231F1C] text-right tabular-nums">
                      {selectedTx.referenceCode}
                    </span>
                  </div>
                )}
                {selectedTx.bankDetail && (
                  <div className="py-2 flex justify-between gap-3">
                    <span className="text-[#615A52] shrink-0">Tài khoản nhận</span>
                    <span className="font-bold text-[#231F1C] text-right">
                      {selectedTx.bankDetail}
                    </span>
                  </div>
                )}
                {selectedTx.note && (
                  <div className="py-2 last:pb-0 space-y-1">
                    <span className="text-[#615A52] block">Ghi chú</span>
                    <p className="font-medium text-[#231F1C] leading-relaxed">
                      {selectedTx.note}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="w-full min-h-[44px] rounded-xl bg-[#231F1C] text-white text-xs font-extrabold"
              >
                Đóng
              </button>
            </div>
          </>
        )}
      </AnimatedBottomSheet>

      {/* Withdraw Bottom Sheet ("Rút tiền" connected to Payment API) */}
      <AnimatedBottomSheet
        open={showWithdrawSheet}
        onClose={() => !isSubmitting && setShowWithdrawSheet(false)}
        ariaLabel="Rút tiền về tài khoản ngân hàng"
        sheetClassName="w-full max-h-[88%] bg-[#FAF9F6] rounded-t-[28px] border-t border-[#E6DDD0] shadow-2xl flex flex-col overflow-hidden"
      >
            <div className="pt-2.5 pb-1 bg-white flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-[#DDD5C9]" aria-hidden="true" />
            </div>

            <div className="px-4 pb-3 pt-1 bg-white border-b border-[#EAE2D6] flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="text-sm font-extrabold text-[#231F1C]">
                  Rút tiền từ Ví Thu Nhập
                </h3>
                <p className="text-[11px] text-[#2E7D32] font-semibold tabular-nums">
                  Số dư khả dụng: {volunteerWallet.availableBalance.toLocaleString('vi-VN')}đ
                </p>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowWithdrawSheet(false)}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F3EFE8] flex items-center justify-center disabled:opacity-50"
                aria-label="Đóng cửa sổ rút tiền"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitWithdraw}
              className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3.5"
            >
              <div>
                <label className="block text-xs font-bold text-[#615A52] mb-1">
                  Ngân hàng / Ví điện tử nhận tiền
                </label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full min-h-[44px] rounded-xl border border-[#DDD6CC] bg-white px-3 text-xs font-bold text-[#231F1C]"
                >
                  {VIETNAM_BANKS.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#615A52] mb-1">
                    Số tài khoản / SĐT MoMo
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Nhập số tài khoản (6–24 chữ số)"
                    className="w-full min-h-[44px] rounded-xl border border-[#DDD6CC] bg-white px-3 text-sm font-bold text-[#231F1C] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#615A52] mb-1">
                    Tên chủ tài khoản (viết hoa không dấu)
                  </label>
                  <input
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="VD: NGUYEN MINH ANH"
                    className="w-full min-h-[44px] rounded-xl border border-[#DDD6CC] bg-white px-3 text-sm font-bold text-[#231F1C] uppercase"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#615A52]">
                  Số tiền muốn rút (VNĐ)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={parsedAmount > 0 ? parsedAmount.toLocaleString('vi-VN') : ''}
                  onChange={(e) => setAmountInput(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Tối thiểu 50.000đ"
                  className="w-full min-h-[48px] rounded-xl border border-[#DDD6CC] bg-white px-3 text-lg font-extrabold text-[#E26B3B] tabular-nums"
                />

                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    {
                      label: `${oneSessionTwoHours.toLocaleString('vi-VN')}đ`,
                      value: oneSessionTwoHours,
                    },
                    {
                      label: `${twoSessionsTwoHours.toLocaleString('vi-VN')}đ`,
                      value: twoSessionsTwoHours,
                    },
                    { label: 'Rút tất cả', value: volunteerWallet.availableBalance },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={
                        isSubmitting ||
                        preset.value > volunteerWallet.availableBalance ||
                        preset.value < 50_000
                      }
                      onClick={() => setAmountInput(String(preset.value))}
                      className="min-h-[40px] rounded-xl bg-white border border-[#E2D9CB] hover:border-[#FF8A5B] disabled:opacity-40 text-xs font-bold text-[#231F1C] tabular-nums"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {formError && (
                <p className="text-xs font-bold text-[#D32F2F] bg-[#FDECEC] border border-[#D32F2F]/20 rounded-xl px-3 py-2">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] rounded-xl bg-[#2E7D32] hover:bg-[#256628] disabled:opacity-60 active:scale-[0.98] transition-all text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang gửi lệnh tới API thanh toán...</span>
                  </>
                ) : (
                  <>
                    <ArrowUpRight className="w-4 h-4" />
                    <span>
                      Xác nhận rút{' '}
                      {parsedAmount > 0 ? `${parsedAmount.toLocaleString('vi-VN')}đ` : 'tiền'}
                    </span>
                  </>
                )}
              </button>
            </form>
      </AnimatedBottomSheet>
    </div>
  );
};
