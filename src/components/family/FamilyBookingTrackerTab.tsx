import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  History,
  MapPin,
  Navigation,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  Smile,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CompanionProfile,
  CompanionShift,
  PaymentTransaction,
  ShiftReport,
} from '../../types/annhien';
import { SafeImage } from '../SafeImage';
import {
  AnimatedBottomSheet,
  AnimatedTabPanel,
  SPRING_SNAPPY,
} from '../shared/AnNienMotion';

type HistoryFilter = 'all' | 'active' | 'completed';
const HISTORY_FILTER_ORDER: readonly HistoryFilter[] = ['all', 'active', 'completed'];

interface FamilyBookingTrackerTabProps {
  shifts: CompanionShift[];
  companions: CompanionProfile[];
  payments: PaymentTransaction[];
  reports: ShiftReport[];
  elderLocationText: string;
  onOpenReceipt: (paymentId: string) => void;
  onQuickRebook: (companionId: string, activities: string[]) => void;
  onGoToBookNew: () => void;
  onCopySuccess: (label: string) => void;
}

interface UnifiedBookingHistoryItem {
  id: string;
  shiftId: string;
  companionId: string;
  companionName: string;
  companionAvatar: string;
  companionUniversity?: string;
  dateLabel: string;
  timeRange: string;
  durationHours: number;
  activities: string[];
  status: 'available' | 'upcoming' | 'checked_in' | 'completed';
  isFreeWeeklyQuota?: boolean;
  checkedInAt?: string;
  checkedOutAt?: string;
  checkinLat?: number;
  checkinLng?: number;
  checkinAccuracyM?: number;
  checkinDistanceM?: number;
  paymentCode?: string;
  paymentStatus?: 'pending_verification' | 'verified';
  linkedPayment?: PaymentTransaction;
  linkedReport?: ShiftReport;
}

const ELDER_HOME_COORDS = { lat: 10.7758, lng: 106.6889 };

function computeCtvPinPosition(shift: CompanionShift | null): {
  x: number;
  y: number;
  isLiveGps: boolean;
} {
  // Home pin sits at (148, 88) in viewBox 360x176
  if (!shift) {
    return { x: 148, y: 88, isLiveGps: false };
  }
  if (shift.status === 'checked_in') {
    if (shift.checkinLat != null && shift.checkinLng != null) {
      // Map small lat/lng delta around Quận 3 home to readable SVG offsets
      const dLng = shift.checkinLng - ELDER_HOME_COORDS.lng;
      const dLat = shift.checkinLat - ELDER_HOME_COORDS.lat;
      // Scale ~1km -> ~85px, clamped inside safe viewport margin
      const dx = Math.max(-95, Math.min(110, dLng * 8500));
      const dy = Math.max(-50, Math.min(54, -dLat * 8500));
      // Keep minimum visual offset if right on top of home so both pins stay legible
      const distPx = Math.hypot(dx, dy);
      if (distPx < 16) {
        return { x: 168, y: 80, isLiveGps: true };
      }
      return {
        x: Math.round(148 + dx),
        y: Math.round(88 + dy),
        isLiveGps: true,
      };
    }
    return { x: 168, y: 80, isLiveGps: false };
  }
  // Upcoming / en-route visual position along Đ. Nguyễn Đình Chiểu
  return { x: 244, y: 120, isLiveGps: false };
}

function getStatusMeta(status: UnifiedBookingHistoryItem['status']) {
  switch (status) {
    case 'checked_in':
      return {
        label: 'Đang đồng hành · Đã Check-in GPS',
        shortLabel: 'Đang đồng hành',
        toneClass: 'text-[#2E7D32]',
        stepIndex: 2,
      };
    case 'upcoming':
      return {
        label: 'CTV đã nhận lịch · Sắp tới',
        shortLabel: 'Sắp tới',
        toneClass: 'text-[#C84B1B]',
        stepIndex: 1,
      };
    case 'completed':
      return {
        label: 'Đã hoàn thành & có báo cáo',
        shortLabel: 'Hoàn thành',
        toneClass: 'text-[#2E7D32]',
        stepIndex: 3,
      };
    default:
      return {
        label: 'Đã đặt lịch · Đang chờ CTV xác nhận',
        shortLabel: 'Chờ xác nhận',
        toneClass: 'text-[#9A6E2F]',
        stepIndex: 0,
      };
  }
}

function moodText(mood: ShiftReport['mood']) {
  if (mood === 'happy') return 'Vui vẻ, phấn khởi';
  if (mood === 'calm') return 'Bình thường, êm dịu';
  return 'Hơi mệt, cần nghỉ ngơi';
}

const STATUS_STEPS = ['Đã đặt', 'Đã nhận', 'Check-in GPS', 'Hoàn thành'] as const;

export const FamilyBookingTrackerTab: React.FC<FamilyBookingTrackerTabProps> = ({
  shifts,
  companions,
  payments,
  reports,
  elderLocationText,
  onOpenReceipt,
  onQuickRebook,
  onGoToBookNew,
  onCopySuccess,
}) => {
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');
  const [viewingReport, setViewingReport] = useState<ShiftReport | null>(null);

  const companionById = useMemo(() => {
    const map = new Map<string, CompanionProfile>();
    for (const comp of companions) {
      map.set(comp.id, comp);
    }
    return map;
  }, [companions]);

  // All shifts belonging to Ông Mai Thái Sơn's household
  const familyShifts = useMemo(
    () =>
      shifts.filter(
        (s) =>
          s.elderName.includes('Mai Thái Sơn') || s.elderName.includes('Nguyễn Văn Ba')
      ),
    [shifts]
  );

  // Primary active / upcoming shift for live status + GPS map
  const primaryActiveShift = useMemo(() => {
    return (
      familyShifts.find((s) => s.status === 'checked_in') ??
      familyShifts.find((s) => s.status === 'upcoming') ??
      familyShifts.find((s) => s.status === 'available') ??
      null
    );
  }, [familyShifts]);

  const primaryCompanion = useMemo(() => {
    if (!primaryActiveShift) return null;
    return companionById.get(primaryActiveShift.companionId) ?? companions[0] ?? null;
  }, [primaryActiveShift, companionById, companions]);

  const primaryLinkedPayment = useMemo(() => {
    if (!primaryActiveShift) return undefined;
    return payments.find(
      (p) =>
        p.shiftId === primaryActiveShift.id ||
        (primaryActiveShift.paymentCode &&
          p.paymentCode === primaryActiveShift.paymentCode)
    );
  }, [primaryActiveShift, payments]);

  // Unified chronological history combining household shifts + historical completed reports
  const bookingHistory = useMemo<UnifiedBookingHistoryItem[]>(() => {
    const shiftIdsInList = new Set<string>();
    const items: UnifiedBookingHistoryItem[] = familyShifts.map((shift) => {
      shiftIdsInList.add(shift.id);
      const comp = companionById.get(shift.companionId) ?? companions[0];
      const linkedPayment = payments.find(
        (p) =>
          p.shiftId === shift.id ||
          (shift.paymentCode && p.paymentCode === shift.paymentCode)
      );
      const linkedReport = reports.find((r) => r.shiftId === shift.id);
      return {
        id: `hist-shift-${shift.id}`,
        shiftId: shift.id,
        companionId: shift.companionId,
        companionName: comp?.name ?? 'Cộng tác viên An Niên',
        companionAvatar: comp?.avatar ?? '',
        companionUniversity: comp?.university,
        dateLabel: shift.dateLabel,
        timeRange: shift.timeRange,
        durationHours: shift.durationHours || 2,
        activities: shift.activities,
        status: shift.status,
        isFreeWeeklyQuota: shift.isFreeWeeklyQuota,
        checkedInAt: shift.checkedInAt,
        checkedOutAt: shift.checkedOutAt,
        checkinLat: shift.checkinLat,
        checkinLng: shift.checkinLng,
        checkinAccuracyM: shift.checkinAccuracyM,
        checkinDistanceM: shift.checkinDistanceM,
        paymentCode: shift.paymentCode,
        paymentStatus: shift.paymentStatus,
        linkedPayment,
        linkedReport,
      };
    });

    // Include completed historical reports whose shift predates current active shifts
    for (const rep of reports) {
      const isHousehold =
        rep.elderName.includes('Mai Thái Sơn') || rep.elderName.includes('Nguyễn Văn Ba');
      if (!isHousehold || shiftIdsInList.has(rep.shiftId)) continue;
      const comp =
        (rep.companionId ? companionById.get(rep.companionId) : undefined) ??
        companions.find((c) => c.name === rep.companionName) ??
        companions[0];
      items.push({
        id: `hist-rep-${rep.id}`,
        shiftId: rep.shiftId,
        companionId: comp?.id ?? 'ctv-minh-anh',
        companionName: rep.companionName,
        companionAvatar: rep.companionAvatar || comp?.avatar || '',
        companionUniversity: comp?.university,
        dateLabel: rep.submittedAt,
        timeRange: `${rep.durationHours} giờ đồng hành`,
        durationHours: rep.durationHours,
        activities: rep.completedActivities,
        status: 'completed',
        linkedReport: rep,
      });
    }

    // Sort active/checked_in first, then upcoming, then available, then completed
    const rank: Record<UnifiedBookingHistoryItem['status'], number> = {
      checked_in: 0,
      upcoming: 1,
      available: 2,
      completed: 3,
    };
    return items.sort((a, b) => rank[a.status] - rank[b.status]);
  }, [familyShifts, reports, payments, companionById, companions]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'active') {
      return bookingHistory.filter((item) => item.status !== 'completed');
    }
    if (historyFilter === 'completed') {
      return bookingHistory.filter((item) => item.status === 'completed');
    }
    return bookingHistory;
  }, [bookingHistory, historyFilter]);

  const activeStatusMeta = primaryActiveShift
    ? getStatusMeta(primaryActiveShift.status)
    : null;
  const ctvPin = useMemo(
    () => computeCtvPinPosition(primaryActiveShift),
    [primaryActiveShift]
  );

  const handleCopyGpsCoords = async (lat: number, lng: number) => {
    const coordStr = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(coordStr);
      onCopySuccess(`tọa độ GPS (${coordStr})`);
    } catch {
      onCopySuccess(`tọa độ GPS (${coordStr})`);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Primary Focus: Live CTV Status Card */}
      <section className="card-elevated rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#231F1C] flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-[#2E7D32]" />
            <span>Trạng thái CTV hiện tại</span>
          </h2>
          {primaryActiveShift && activeStatusMeta && (
            <span
              className={`text-xs font-extrabold whitespace-nowrap ${activeStatusMeta.toneClass}`}
            >
              {activeStatusMeta.shortLabel}
            </span>
          )}
        </div>

        {primaryActiveShift && primaryCompanion && activeStatusMeta ? (
          <>
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-[#E6DDD0] shrink-0">
                <SafeImage
                  src={primaryCompanion.avatar}
                  alt={primaryCompanion.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-extrabold text-[#231F1C] truncate">
                  {primaryCompanion.name}
                </p>
                <p className="text-xs text-[#615A52] truncate mt-0.5">
                  {primaryCompanion.university} · {primaryActiveShift.dateLabel} ·{' '}
                  <span className="tabular-nums font-semibold text-[#231F1C]">
                    {primaryActiveShift.timeRange}
                  </span>
                </p>
                <p className="text-[11px] text-[#615A52] mt-1 leading-snug">
                  Hoạt động: {primaryActiveShift.activities.join(' · ')}
                </p>
              </div>
            </div>

            {/* 4-Step Clean Progress Stepper */}
            <div className="pt-2 border-t border-[#F0EAE0]">
              <div className="grid grid-cols-4 gap-1">
                {STATUS_STEPS.map((stepLabel, idx) => {
                  const reached = idx <= activeStatusMeta.stepIndex;
                  const current = idx === activeStatusMeta.stepIndex;
                  return (
                    <div key={stepLabel} className="flex flex-col items-center text-center">
                      <div className="w-full flex items-center">
                        <div
                          className={`h-0.5 flex-1 ${
                            idx === 0
                              ? 'bg-transparent'
                              : idx <= activeStatusMeta.stepIndex
                                ? 'bg-[#2E7D32]'
                                : 'bg-[#E5DDD0]'
                          }`}
                        />
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 transition-colors ${
                            reached
                              ? current && primaryActiveShift.status !== 'completed'
                                ? 'bg-[#FF8A5B] text-white'
                                : 'bg-[#2E7D32] text-white'
                              : 'bg-[#EFEAE2] text-[#8E867B]'
                          }`}
                        >
                          {reached ? <Check className="w-3 h-3 stroke-[3]" /> : idx + 1}
                        </div>
                        <div
                          className={`h-0.5 flex-1 ${
                            idx === STATUS_STEPS.length - 1
                              ? 'bg-transparent'
                              : idx < activeStatusMeta.stepIndex
                                ? 'bg-[#2E7D32]'
                                : 'bg-[#E5DDD0]'
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[10px] mt-1.5 leading-tight whitespace-nowrap ${
                          reached ? 'font-extrabold text-[#231F1C]' : 'font-medium text-[#8E867B]'
                        }`}
                      >
                        {stepLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Safety & Payment Summary Line */}
            <div className="pt-2 border-t border-[#F0EAE0] flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className={`font-bold ${activeStatusMeta.toneClass}`}>
                  {primaryActiveShift.status === 'checked_in'
                    ? `Đã Check-in GPS lúc ${primaryActiveShift.checkedInAt}`
                    : activeStatusMeta.label}
                </p>
                <p className="text-[11px] text-[#615A52] flex items-center gap-1 mt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" />
                  <span className="truncate">
                    {primaryActiveShift.isFreeWeeklyQuota
                      ? 'Ưu đãi 2h miễn phí · BH mini 2 chiều đã bật'
                      : primaryActiveShift.paymentStatus === 'verified'
                        ? 'Đã đối soát thanh toán · BH mini 2 chiều đã bật'
                        : 'Chờ Admin đối soát QR · BH mini 2 chiều đã bật'}
                  </span>
                </p>
              </div>
              {primaryLinkedPayment && (
                <button
                  type="button"
                  onClick={() => onOpenReceipt(primaryLinkedPayment.id)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#FAF7F2] hover:bg-[#EFEAE2] border border-[#E2D9CB] text-xs font-bold text-[#231F1C] whitespace-nowrap shrink-0"
                >
                  Xem biên lai
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="py-3 text-center space-y-2.5">
            <p className="text-xs text-[#615A52] leading-relaxed">
              Hiện chưa có lịch đồng hành nào đang diễn ra hoặc sắp tới cho Ông Mai Thái Sơn.
            </p>
            <button
              type="button"
              onClick={onGoToBookNew}
              className="min-h-[44px] px-4 rounded-xl bg-[#FF8A5B] hover:bg-[#E26B3B] text-white text-xs font-extrabold transition-colors"
            >
              Đặt lịch Bạn đồng hành ngay
            </button>
          </div>
        )}
      </section>

      {/* 2. Visual Area Map & Real CTV GPS Location */}
      <section className="card-elevated rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#F0EAE0] flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#231F1C] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#FF8A5B]" />
            <span>Vị trí CTV & Vùng an toàn</span>
          </h2>
          <span className="text-[11px] font-bold text-[#615A52] tabular-nums whitespace-nowrap">
            {primaryActiveShift?.status === 'checked_in'
              ? primaryActiveShift.checkinLat != null
                ? 'GPS thực tế'
                : 'Đã có mặt'
              : primaryActiveShift
                ? 'Chờ Check-in'
                : 'Quận 3, TP.HCM'}
          </span>
        </div>

        <div className="relative h-44 bg-[#EFEBE3] overflow-hidden">
          <svg
            viewBox="0 0 360 176"
            className="w-full h-full"
            aria-label="Bản đồ khu vực hiển thị nhà Người cao tuổi và vị trí CTV"
          >
            <rect width="360" height="176" fill="#EFEBE1" />
            <path d="M254,12 L348,12 L348,76 L274,76 Z" fill="#DCEAD8" rx="10" />
            <text
              x="301"
              y="48"
              fontSize="9"
              fill="#4A6B4A"
              textAnchor="middle"
              fontWeight="700"
            >
              CV Tao Đàn
            </text>
            {/* Roads */}
            <line x1="0" y1="60" x2="360" y2="60" stroke="#FFFFFF" strokeWidth="10" />
            <line x1="0" y1="122" x2="360" y2="122" stroke="#FFFFFF" strokeWidth="9" />
            <line x1="92" y1="0" x2="92" y2="176" stroke="#FFFFFF" strokeWidth="8" />
            <line x1="212" y1="0" x2="212" y2="176" stroke="#FFFFFF" strokeWidth="10" />
            <text x="150" y="63" fontSize="8" fill="#8C8478" fontWeight="600">
              Đ. Võ Văn Tần
            </text>
            <text x="150" y="125" fontSize="8" fill="#8C8478" fontWeight="600">
              Đ. Nguyễn Đình Chiểu
            </text>

            {/* Safe home zone circle */}
            <circle
              cx="148"
              cy="88"
              r="38"
              fill="#2E7D32"
              fillOpacity="0.1"
              stroke="#2E7D32"
              strokeOpacity="0.45"
              strokeDasharray="4 3"
            />

            {/* Route / tether line between CTV pin and Home pin */}
            {primaryActiveShift && (
              <line
                x1="148"
                y1="88"
                x2={ctvPin.x}
                y2={ctvPin.y}
                stroke={
                  primaryActiveShift.status === 'checked_in' ? '#2E7D32' : '#B08347'
                }
                strokeWidth="2.5"
                strokeDasharray="4 3"
              />
            )}

            {/* Home Pin (Ông Mai Thái Sơn) */}
            <circle cx="148" cy="88" r="11" fill="#FF8A5B" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="148" cy="88" r="3.5" fill="#FFFFFF" />
            <rect x="98" y="102" width="100" height="17" rx="6" fill="#231F1C" fillOpacity="0.86" />
            <text
              x="148"
              y="113.5"
              fontSize="8.5"
              fill="#FAF9F6"
              textAnchor="middle"
              fontWeight="700"
            >
              Nhà Ông Sơn
            </text>

            {/* CTV Pin */}
            {primaryActiveShift && (
              <>
                <circle
                  cx={ctvPin.x}
                  cy={ctvPin.y}
                  r="11"
                  fill={
                    primaryActiveShift.status === 'checked_in' ? '#2E7D32' : '#B08347'
                  }
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <circle cx={ctvPin.x} cy={ctvPin.y} r="3.5" fill="#FFFFFF" />
                <rect
                  x={Math.max(8, Math.min(252, ctvPin.x - 48))}
                  y={Math.max(8, ctvPin.y - 31)}
                  width="96"
                  height="17"
                  rx="6"
                  fill={
                    primaryActiveShift.status === 'checked_in' ? '#2E7D32' : '#8A632C'
                  }
                />
                <text
                  x={Math.max(56, Math.min(300, ctvPin.x))}
                  y={Math.max(19.5, ctvPin.y - 19.5)}
                  fontSize="8.5"
                  fill="#FFFFFF"
                  textAnchor="middle"
                  fontWeight="700"
                >
                  {primaryActiveShift.status === 'checked_in'
                    ? 'CTV · Đã đến'
                    : 'CTV · Sắp đến'}
                </text>
              </>
            )}
          </svg>
        </div>

        {/* Real GPS Telemetry Readout below map */}
        <div className="p-4 space-y-2.5 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-[#231F1C] truncate">{elderLocationText}</p>
              <p className="text-[11px] text-[#615A52] mt-0.5 leading-snug">
                {primaryActiveShift?.status === 'checked_in'
                  ? primaryActiveShift.checkinLat != null &&
                    primaryActiveShift.checkinLng != null
                    ? `CTV ${primaryCompanion?.name ?? ''} đã xác thực vị trí GPS thật tại nhà lúc ${primaryActiveShift.checkedInAt}.`
                    : `CTV ${primaryCompanion?.name ?? ''} đã Check-in lúc ${primaryActiveShift.checkedInAt}.`
                  : primaryActiveShift
                    ? 'Tọa độ GPS thực tế sẽ tự động hiển thị ngay khi CTV đến nhà và bấm Check-in.'
                    : 'Ông Sơn đang nghỉ ngơi trong vùng an toàn quanh nhà.'}
              </p>
            </div>
          </div>

          {primaryActiveShift?.status === 'checked_in' &&
            primaryActiveShift.checkinLat != null &&
            primaryActiveShift.checkinLng != null && (
              <div className="pt-2.5 border-t border-[#F0EAE0] space-y-2">
                <div className="grid grid-cols-3 gap-2 tabular-nums">
                  <div>
                    <p className="text-[10.5px] text-[#615A52]">Giờ Check-in</p>
                    <p className="font-extrabold text-[#2E7D32] mt-0.5">
                      {primaryActiveShift.checkedInAt || 'Vừa xong'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10.5px] text-[#615A52]">Sai số GPS</p>
                    <p className="font-extrabold text-[#231F1C] mt-0.5">
                      {primaryActiveShift.checkinAccuracyM != null
                        ? `±${primaryActiveShift.checkinAccuracyM}m`
                        : 'Chính xác'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10.5px] text-[#615A52]">Cách nhà Ông</p>
                    <p className="font-extrabold text-[#231F1C] mt-0.5">
                      {primaryActiveShift.checkinDistanceM != null
                        ? primaryActiveShift.checkinDistanceM >= 1000
                          ? `${(primaryActiveShift.checkinDistanceM / 1000).toFixed(1)} km`
                          : `${primaryActiveShift.checkinDistanceM}m`
                        : 'Tại nhà'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#F5F0E8]">
                  <p className="font-mono text-[11px] font-semibold text-[#231F1C] tabular-nums truncate">
                    {primaryActiveShift.checkinLat.toFixed(5)},{' '}
                    {primaryActiveShift.checkinLng.toFixed(5)}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyGpsCoords(
                        primaryActiveShift.checkinLat!,
                        primaryActiveShift.checkinLng!
                      )
                    }
                    className="min-h-[36px] px-2.5 rounded-lg bg-[#F5F0E8] hover:bg-[#EAE2D6] text-[11px] font-bold text-[#231F1C] flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Sao chép tọa độ</span>
                  </button>
                </div>
              </div>
            )}
        </div>
      </section>

      {/* 3. Booking History with Filter + Receipt + Report + Quick Rebook */}
      <section className="card-elevated rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#231F1C] flex items-center gap-1.5">
            <History className="w-4 h-4 text-[#B08347]" />
            <span>Lịch sử đặt Bạn đồng hành</span>
          </h2>
          <span className="text-[11px] font-semibold text-[#615A52] tabular-nums">
            {filteredHistory.length} buổi
          </span>
        </div>

        {/* Interactive Filter Segmented Control */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFEAE2] rounded-xl">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'active', label: 'Sắp tới / Đang tới' },
              { id: 'completed', label: 'Đã xong' },
            ] as const
          ).map((opt) => {
            const isSelected = historyFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setHistoryFilter(opt.id)}
                className={`relative min-h-[36px] px-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap truncate ${
                  isSelected ? 'text-[#231F1C]' : 'text-[#615A52]'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="family-history-filter-bg"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatedTabPanel
          tabKey={historyFilter}
          tabOrder={HISTORY_FILTER_ORDER}
          className=""
        >
        {filteredHistory.length === 0 ? (
          <p className="text-xs text-[#615A52] py-5 text-center">
            Chưa có lịch đặt nào trong mục này.
          </p>
        ) : (
          <div className="divide-y divide-[#F0EAE0]">
            {filteredHistory.map((item) => {
              const meta = getStatusMeta(item.status);
              return (
                <article
                  key={item.id}
                  className="py-3.5 first:pt-1 last:pb-1 space-y-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#E6DDD0] shrink-0 mt-0.5">
                      <SafeImage
                        src={item.companionAvatar}
                        alt={item.companionName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-xs font-extrabold text-[#231F1C] truncate">
                          {item.companionName}
                        </h3>
                        <span className="text-[11px] font-bold text-[#615A52] tabular-nums shrink-0">
                          {item.durationHours} giờ
                        </span>
                      </div>
                      <p className="text-[11px] text-[#615A52] tabular-nums mt-0.5 truncate">
                        {item.dateLabel} · {item.timeRange}
                      </p>
                      <p
                        className={`text-[11px] font-bold flex items-center gap-1 mt-1 ${meta.toneClass}`}
                      >
                        {item.status === 'completed' || item.status === 'checked_in' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">
                          {item.status === 'checked_in' && item.checkedInAt
                            ? `Đang đồng hành · Check-in ${item.checkedInAt}`
                            : meta.label}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#4A433C] mt-1 leading-snug">
                        Hoạt động: {item.activities.join(' · ')}
                      </p>
                      {item.isFreeWeeklyQuota && (
                        <p className="text-[11px] font-semibold text-[#2E7D32] mt-0.5">
                          Suất ưu đãi 2h miễn phí/tuần · 0đ
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Direct Actions Row: Receipt, Report, Quick Rebook */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {item.linkedPayment && (
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(item.linkedPayment!.id)}
                        className="min-h-[38px] px-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EFEAE2] border border-[#E2D9CB] text-[11px] font-bold text-[#231F1C] flex items-center gap-1 whitespace-nowrap"
                      >
                        <ReceiptText className="w-3.5 h-3.5 text-[#B08347]" />
                        <span>Xem biên lai</span>
                      </button>
                    )}

                    {item.linkedReport && (
                      <button
                        type="button"
                        onClick={() => setViewingReport(item.linkedReport!)}
                        className="min-h-[38px] px-2.5 rounded-xl bg-[#F4FAF4] hover:bg-[#E7F4E7] border border-[#2E7D32]/25 text-[11px] font-bold text-[#2E7D32] flex items-center gap-1 whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Xem báo cáo</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onQuickRebook(item.companionId, item.activities)}
                      className="min-h-[38px] px-2.5 rounded-xl bg-[#231F1C] hover:bg-[#3A332E] text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ml-auto"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#F5C689]" />
                      <span>Đặt lại nhanh</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        </AnimatedTabPanel>
      </section>

      {/* 4. Payment Receipts Archive */}
      <section className="card-elevated rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#231F1C] flex items-center gap-1.5">
            <ReceiptText className="w-4 h-4 text-[#B08347]" />
            <span>Biên lai VietQR & Ưu đãi 0đ</span>
          </h2>
          <span className="text-[11px] font-semibold text-[#615A52] tabular-nums">
            {payments.length} giao dịch
          </span>
        </div>

        {payments.length === 0 ? (
          <p className="text-xs text-[#615A52]">
            Biên lai điện tử VietQR và mã bảo hiểm mini sẽ hiển thị tại đây ngay khi bạn đặt lịch.
          </p>
        ) : (
          <div className="divide-y divide-[#F0EAE0]">
            {payments.map((tx) => {
              const isVerified = tx.status === 'verified';
              const isFreeQuota =
                tx.method === 'free_weekly_quota' ||
                tx.paymentMode === 'free_weekly_quota';
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onOpenReceipt(tx.id)}
                  className="w-full min-h-[54px] py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-[#FAF7F2]/70 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#231F1C] truncate">
                      {tx.packageName} · {tx.companionName}
                    </p>
                    <p className="text-[11px] text-[#615A52] tabular-nums mt-0.5 truncate">
                      {tx.paymentCode} · {tx.createdAt}
                    </p>
                    <p
                      className={`text-[11px] font-bold mt-0.5 ${
                        isVerified ? 'text-[#2E7D32]' : 'text-[#B08347]'
                      }`}
                    >
                      {isFreeQuota
                        ? 'Ưu đãi 0đ · An Niên tài trợ BH 2.000đ'
                        : isVerified
                          ? 'Đã đối soát · Bảo hiểm đã kích hoạt'
                          : 'Chờ Admin đối soát VietQR'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-extrabold tabular-nums ${
                        isFreeQuota ? 'text-[#2E7D32]' : 'text-[#231F1C]'
                      }`}
                    >
                      {isFreeQuota ? '0đ' : `${tx.totalAmount.toLocaleString('vi-VN')}đ`}
                    </p>
                    <span className="text-[11px] font-bold text-[#E26B3B]">
                      Xem biên lai
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Completed Shift Report Bottom Sheet */}
      <AnimatedBottomSheet
        open={Boolean(viewingReport)}
        onClose={() => setViewingReport(null)}
        ariaLabel="Chi tiết báo cáo cuối buổi đồng hành"
        positionClass="fixed sm:absolute"
        sheetClassName="w-full max-h-[82%] bg-[#FAF9F6] rounded-t-[28px] border-t border-[#E6DDD0] shadow-2xl flex flex-col overflow-hidden"
      >
        {viewingReport && (
          <>
            <div className="pt-2.5 pb-1 bg-white flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-[#DDD5C9]" aria-hidden="true" />
            </div>
            <div className="px-4 pb-3 pt-1 bg-white border-b border-[#EAE2D6] flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="text-sm font-extrabold text-[#231F1C]">
                  Báo cáo tinh thần cuối buổi
                </h3>
                <p className="text-[11px] text-[#615A52]">
                  CTV {viewingReport.companionName} · {viewingReport.submittedAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F3EFE8] flex items-center justify-center"
                aria-label="Đóng báo cáo cuối buổi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs overflow-y-auto no-scrollbar">
              <div className="bg-white rounded-2xl border border-[#E7DFD3] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#615A52]">Tâm trạng Người cao tuổi</span>
                  <span className="font-extrabold text-[#2E7D32] flex items-center gap-1">
                    <Smile className="w-4 h-4" />
                    <span>{moodText(viewingReport.mood)}</span>
                  </span>
                </div>
                <div className="pt-2 border-t border-[#F0EAE0] flex items-center justify-between gap-2">
                  <span className="text-[#615A52]">Thời lượng đồng hành</span>
                  <span className="font-bold text-[#231F1C] tabular-nums">
                    {viewingReport.durationHours} giờ
                  </span>
                </div>
                <div className="pt-2 border-t border-[#F0EAE0] space-y-1">
                  <span className="text-[#615A52] block">Hoạt động đã hoàn thành</span>
                  <p className="font-bold text-[#231F1C]">
                    {viewingReport.completedActivities.join(' · ')}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#F0EAE0] space-y-1">
                  <span className="text-[#615A52] block">Ghi chú từ CTV</span>
                  <p className="text-[#231F1C] leading-relaxed bg-[#FAF8F4] rounded-xl p-3 border border-[#EFEAE2]">
                    “{viewingReport.note}”
                  </p>
                </div>
              </div>

              {viewingReport.familyRating && (
                <div className="bg-[#F4FAF4] rounded-2xl border border-[#2E7D32]/25 p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#2E7D32]">
                      Đánh giá của gia đình
                    </span>
                    <span className="flex items-center gap-0.5 text-[#E26B3B] font-extrabold tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#FF8A5B] text-[#FF8A5B]" />
                      {viewingReport.familyRating}/5
                    </span>
                  </div>
                  {viewingReport.familyThankYou && (
                    <p className="text-[#3F5F42] leading-snug">
                      “{viewingReport.familyThankYou}”
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setViewingReport(null)}
                  className="min-h-[44px] rounded-xl bg-[#EFEAE2] text-[#231F1C] text-xs font-extrabold"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const compId =
                      viewingReport.companionId ||
                      companions.find((c) => c.name === viewingReport.companionName)?.id ||
                      companions[0]?.id ||
                      'ctv-minh-anh';
                    const acts = viewingReport.completedActivities;
                    setViewingReport(null);
                    onQuickRebook(compId, acts);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#231F1C] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#F5C689]" />
                  <span>Đặt lại CTV này</span>
                </button>
              </div>
            </div>
          </>
        )}
      </AnimatedBottomSheet>
    </div>
  );
};
