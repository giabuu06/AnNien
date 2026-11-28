import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronRight,
  GraduationCap,
  HeartHandshake,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/annhien';
import { SafeImage } from '../SafeImage';
import {
  BrandLogoMark,
  EASE_SMOOTH,
  MotionAuraHalo,
  SPRING_GENTLE,
  StaggerGroup,
  StaggerItem,
} from '../shared/AnNienMotion';
import { PWAInstallButton } from '../shared/PWAInstallButton';

interface WelcomeAuthScreenProps {
  mode: 'login' | 'onboarding' | 'admin_gate';
  onEnterDemo: () => void;
  onSelectRole: (role: UserRole) => Promise<void>;
  onOpenAdminPin: () => void;
}

const ONBOARDING_ROLES: Array<{
  id: UserRole;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  accentBg: string;
  accentText: string;
  requiresPin?: boolean;
}> = [
  {
    id: 'senior',
    title: 'Người cao tuổi',
    desc: 'Chữ siêu lớn, Locket giọng nói 2 chiều, nhắc thuốc 1 chạm & SOS 3 giây.',
    icon: UserRound,
    accentBg: 'bg-[#FFF1E8]',
    accentText: 'text-[#C84B1B]',
  },
  {
    id: 'family',
    title: 'Con cháu (Gia đình)',
    desc: 'Theo dõi sức khỏe, AI tóm tắt tuần, đặt 2h miễn phí & thanh toán VietQR.',
    icon: Users,
    accentBg: 'bg-[#EEF6EF]',
    accentText: 'text-[#2E7D32]',
  },
  {
    id: 'volunteer',
    title: 'Cộng tác viên Sinh viên (CTV)',
    desc: 'Nhận mọi ca bình đẳng, 3h đầu tuần tự tính công ích, GPS thật & 5 hạng CTV (40%–70%).',
    icon: GraduationCap,
    accentBg: 'bg-[#FBF3E4]',
    accentText: 'text-[#9A6E2F]',
  },
  {
    id: 'admin',
    title: 'Quản trị viên (Admin)',
    desc: 'Tài chính hòa vốn, đối soát VietQR, duyệt chi CTV & trung tâm SOS.',
    icon: ShieldCheck,
    accentBg: 'bg-[#EFECE6]',
    accentText: 'text-[#231F1C]',
  },
];

export const WelcomeAuthScreen: React.FC<WelcomeAuthScreenProps> = ({
  mode,
  onEnterDemo,
  onSelectRole,
  onOpenAdminPin,
}) => {
  const { user, authError, signInWithGoogle, signOut } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [savingRole, setSavingRole] = useState<UserRole | null>(null);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const handleRolePick = async (role: UserRole) => {
    setSavingRole(role);
    try {
      await onSelectRole(role);
    } finally {
      setSavingRole(null);
    }
  };

  if (mode === 'admin_gate') {
    return (
      <div className="h-full flex flex-col justify-between bg-[#FAF9F6] px-5 py-6 overflow-y-auto no-scrollbar">
        <StaggerGroup className="space-y-5 pt-4">
          <StaggerItem className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogoMark size="sm" surface="light" alt="Logo An Niên" />
              <span className="font-editorial text-xl font-bold text-[#231F1C]">
                An Niên
              </span>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="min-h-[38px] px-3 rounded-xl bg-[#EFEAE2] text-xs font-bold text-[#231F1C] flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Đăng xuất</span>
            </button>
          </StaggerItem>

          <StaggerItem className="card-elevated rounded-3xl p-5 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#231F1C] text-[#F5C689] mx-auto flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-editorial text-xl font-bold text-[#231F1C]">
              Khu vực Quản trị viên được bảo vệ
            </h1>
            <p className="text-xs text-[#615A52] leading-relaxed">
              Tài khoản <strong>{user?.email}</strong> đang lưu vai trò Quản trị viên. Vui lòng nhập mã PIN bảo mật 6 chữ số để mở khóa phiên làm việc hôm nay.
            </p>
            <button
              type="button"
              onClick={onOpenAdminPin}
              className="w-full min-h-[48px] rounded-xl bg-[#231F1C] hover:bg-[#3A332E] text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-[#F5C689]" />
              <span>Nhập mã PIN Quản trị</span>
            </button>
          </StaggerItem>

          <StaggerItem className="space-y-2">
            <p className="text-xs font-bold text-[#615A52] px-1">
              Hoặc chuyển sang vai trò người dùng khác:
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['senior', 'family', 'volunteer'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={savingRole !== null}
                  onClick={() => void handleRolePick(r)}
                  className="min-h-[44px] rounded-xl bg-white border border-[#E5DDD0] text-xs font-bold text-[#231F1C] hover:bg-[#FAF4EC] whitespace-nowrap"
                >
                  {r === 'senior' ? 'Người cao tuổi' : r === 'family' ? 'Con cháu' : 'CTV'}
                </button>
              ))}
            </div>
          </StaggerItem>
        </StaggerGroup>

        <p className="text-[11px] text-center text-[#7D756B] pt-4">
          Mã PIN được xác thực hoàn toàn trên máy chủ bảo mật An Niên
        </p>
      </div>
    );
  }

  if (mode === 'onboarding') {
    return (
      <div className="h-full flex flex-col bg-[#FAF9F6] overflow-y-auto no-scrollbar px-5 py-6">
        <StaggerGroup className="flex flex-col flex-1" staggerDelay={0.05}>
          <StaggerItem className="flex items-center justify-between gap-2 pb-4 border-b border-[#EAE2D6]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-[#E2D9CB] shrink-0">
                <SafeImage
                  src={user?.photoURL || ''}
                  alt={user?.displayName || 'Người dùng'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#8A7152] truncate">
                  Xin chào, {user?.displayName || 'bạn'}
                </p>
                <p className="text-xs font-bold text-[#231F1C] truncate">
                  {user?.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="min-h-[38px] px-2.5 rounded-xl bg-[#EFEAE2] text-[11px] font-bold text-[#231F1C] flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Thoát</span>
            </button>
          </StaggerItem>

          <StaggerItem className="py-5 space-y-1.5">
            <h1 className="font-editorial text-2xl font-bold text-[#231F1C] leading-snug">
              Chọn vai trò của bạn trên An Niên
            </h1>
            <p className="text-xs text-[#615A52] leading-relaxed">
              Ứng dụng sẽ ghi nhớ và mở thẳng đúng giao diện của bạn ở các lần sau. Bạn vẫn có thể đổi vai trò trong mục Tài khoản.
            </p>
          </StaggerItem>

          <div className="space-y-2.5 flex-1">
            {ONBOARDING_ROLES.map((item) => {
              const Icon = item.icon;
              const isBusy = savingRole === item.id;
              return (
                <StaggerItem key={item.id}>
                  <motion.button
                    type="button"
                    disabled={savingRole !== null}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{ duration: 0.16, ease: EASE_SMOOTH }}
                    onClick={() => void handleRolePick(item.id)}
                    className="w-full min-h-[76px] text-left bg-white hover:bg-[#FFFBF6] rounded-2xl border border-[#E6DDD0] p-3.5 flex items-center gap-3 shadow-[0_4px_14px_-10px_rgba(35,31,28,0.18)]"
                  >
                    <div
                      className={`w-11 h-11 rounded-xl ${item.accentBg} ${item.accentText} flex items-center justify-center shrink-0`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Icon className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-extrabold text-[#231F1C] truncate">
                          {item.title}
                        </span>
                        {item.requiresPin && (
                          <Lock className="w-3.5 h-3.5 text-[#8A7152] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11.5px] text-[#615A52] leading-snug mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#9C9489] shrink-0" />
                  </motion.button>
                </StaggerItem>
              );
            })}
          </div>

          <StaggerItem>
            <p className="text-[11px] text-center text-[#7D756B] pt-4">
              Thanh chuyển 4 vai trò demo đã được ẩn để giao diện gọn gàng như ứng dụng thực tế.
            </p>
          </StaggerItem>
        </StaggerGroup>
      </div>
    );
  }

  // Default: mode === 'login'
  return (
    <div className="h-full flex flex-col justify-between bg-[#FAF9F6] px-5 py-6 overflow-y-auto no-scrollbar">
      <StaggerGroup className="space-y-6 pt-3" staggerDelay={0.055}>
        {/* Brand Lockup with Warm Subtle Blooming Aura */}
        <StaggerItem className="flex flex-col items-center text-center space-y-3">
          <div className="relative flex items-center justify-center">
            <MotionAuraHalo />
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.78 }}
              animate={{ opacity: [0, 0.48, 0], scale: [0.82, 1.32, 1.44] }}
              transition={{ duration: 1.15, ease: EASE_SMOOTH }}
              className="absolute w-20 h-20 rounded-3xl border border-[#B08347]/45 pointer-events-none"
            />
            <BrandLogoMark
              size="lg"
              surface="light"
              alt="Logo An Niên"
              showAuraOnMount
              interactive
            />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-editorial text-3xl font-bold tracking-tight text-[#231F1C]">
              An Niên
            </h1>
            <p className="text-xs font-semibold text-[#8A7152]">
              Chăm sóc tinh thần · Bạn đồng hành tuổi vàng
            </p>
          </div>
        </StaggerItem>

        {/* Concise Trust Highlights (unboxed clean rows, zero static pills) */}
        <StaggerItem>
          <div className="bg-white rounded-2xl border border-[#E6DDD0] divide-y divide-[#F1EAE0] shadow-[0_6px_18px_-14px_rgba(35,31,28,0.2)]">
            <div className="px-4 py-3 flex items-start gap-3">
              <HeartHandshake className="w-5 h-5 text-[#C84B1B] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-extrabold text-[#231F1C]">
                  Ưu đãi 2 giờ miễn phí mỗi tuần cho Người cao tuổi
                </p>
                <p className="text-[11px] text-[#615A52] mt-0.5 leading-snug">
                  0đ hoàn toàn · An Niên tài trợ bảo hiểm mini 2.000đ/buổi.
                </p>
              </div>
            </div>
            <div className="px-4 py-3 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-extrabold text-[#231F1C]">
                  An toàn hai chiều & Check-in GPS thực tế
                </p>
                <p className="text-[11px] text-[#615A52] mt-0.5 leading-snug">
                  Sinh viên xác minh 100%, không dùng tiền mặt, nút SOS 3 giây.
                </p>
              </div>
            </div>
          </div>
        </StaggerItem>

        {authError && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_SMOOTH }}
            className="text-xs font-semibold text-[#D32F2F] bg-[#FDECEC] border border-[#D32F2F]/20 rounded-xl px-3.5 py-2.5 text-center"
          >
            {authError}
          </motion.p>
        )}

        {/* Primary CTA: Real User Sign In */}
        <StaggerItem className="space-y-2.5">
          <motion.button
            type="button"
            disabled={signingIn}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.985 }}
            transition={SPRING_GENTLE}
            onClick={handleGoogleSignIn}
            className="w-full min-h-[52px] rounded-2xl bg-[#231F1C] hover:bg-[#3A332E] disabled:opacity-60 text-[#FAF9F6] text-sm font-bold flex items-center justify-center gap-2.5 shadow-[0_12px_24px_-10px_rgba(35,31,28,0.45)] whitespace-nowrap"
          >
            {signingIn ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#F5C689]" />
                <span>Đang mở đăng nhập Google...</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4 text-[#F5C689]" />
                <span>Đăng nhập bằng Google</span>
              </>
            )}
          </motion.button>

          <p className="text-[11px] text-center text-[#615A52]">
            Đăng nhập để vào thẳng vai trò của bạn & đồng bộ dữ liệu Cloud SQL
          </p>
        </StaggerItem>
      </StaggerGroup>

      {/* Bottom Secondary Controls: PWA Install + Demo Presentation Mode */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.2, ease: EASE_SMOOTH }}
        className="space-y-2.5 pt-5 border-t border-[#EAE2D6] mt-4"
      >
        <PWAInstallButton variant="full" alwaysShowGuideFallback />

        <button
          type="button"
          onClick={onEnterDemo}
          className="w-full min-h-[46px] rounded-xl bg-white hover:bg-[#F5EFE6] border border-[#DDD3C4] text-[#231F1C] text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4 text-[#B08347]" />
          <span>Xem thử 4 vai trò (Chế độ Demo)</span>
        </button>
      </motion.div>
    </div>
  );
};
