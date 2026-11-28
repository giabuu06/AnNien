import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  FileText,
  GraduationCap,
  Lock,
  LogOut,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  UserPlus,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useAnNhien } from '../../context/AnNhienContext';
import { useAuth } from '../../context/AuthContext';
import { formatPhoneDisplay } from '../../lib/phoneContacts';
import { UserRole } from '../../types/annhien';
import { SafeImage } from '../SafeImage';
import { AnimatedBottomSheet } from './AnNienMotion';
import { PWAInstallButton } from './PWAInstallButton';

interface AccountSettingsSheetProps {
  open: boolean;
  onClose: () => void;
  onRequestAdminPin: () => void;
}

const ROLE_LIST: Array<{
  id: UserRole;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'senior', label: 'Người cao tuổi', sub: 'Giao diện chữ lớn cho Người cao tuổi', icon: UserRound },
  { id: 'family', label: 'Con cháu (Gia đình)', sub: 'Giám sát, Locket & đặt lịch', icon: Users },
  { id: 'volunteer', label: 'CTV Sinh viên', sub: '3h công ích, GPS & 5 hạng Đồng→Kim Cương', icon: GraduationCap },
  { id: 'admin', label: 'Quản trị viên (Admin)', sub: 'Tài chính, đối soát QR & vận hành', icon: ShieldCheck },
];

export const AccountSettingsSheet: React.FC<AccountSettingsSheetProps> = ({
  open,
  onClose,
  onRequestAdminPin,
}) => {
  const {
    appMode,
    enterDemoMode,
    exitDemoMode,
    activeRole,
    selectAccountRole,
    setWordExportOpen,
    setConnectionsSheetOpen,
    myPhoneNumber,
    friends,
    incomingRequests,
    resetDemo,
    adminUnlocked,
  } = useAnNhien();
  const { user, signOut } = useAuth();
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [switchingRole, setSwitchingRole] = useState<UserRole | null>(null);

  const handleRoleSwitch = async (role: UserRole) => {
    if (role === activeRole) {
      onClose();
      return;
    }
    setSwitchingRole(role);
    try {
      await selectAccountRole(role);
      onClose();
    } finally {
      setSwitchingRole(null);
    }
  };

  return (
    <AnimatedBottomSheet
      open={open}
      onClose={onClose}
      ariaLabel="Tài khoản và Cài đặt An Niên"
      backdropClass="bg-black/50 backdrop-blur-[2px]"
      sheetClassName="w-full max-h-[88%] bg-[#FAF9F6] rounded-t-3xl border-t border-[#E6DDD0] shadow-2xl flex flex-col overflow-hidden"
    >
        <div className="w-10 h-1.5 rounded-full bg-[#D5CBBF] mx-auto mt-2.5 mb-1 shrink-0" />

        <div className="px-4 py-3 border-b border-[#EAE2D6] flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-base font-extrabold text-[#231F1C]">
              {showPrivacy ? 'Chính sách Bảo mật & Quyền riêng tư' : 'Tài khoản & Cài đặt'}
            </h2>
            <p className="text-[11px] text-[#615A52]">
              {showPrivacy
                ? 'Minh bạch dữ liệu người dùng An Niên'
                : appMode === 'demo'
                  ? 'Chế độ Xem thử 4 vai trò (Demo)'
                  : 'Chế độ Người dùng thật · Đồng bộ Cloud SQL'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => (showPrivacy ? setShowPrivacy(false) : onClose())}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#EFEAE2] flex items-center justify-center text-[#231F1C]"
            aria-label="Đóng cài đặt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 space-y-5">
          {showPrivacy ? (
            <div className="space-y-4 text-xs text-[#231F1C] leading-relaxed">
              <div className="space-y-1">
                <h3 className="font-extrabold text-sm">1. Dữ liệu tài khoản & Đăng nhập</h3>
                <p className="text-[#5C5852]">
                  An Niên sử dụng xác thực Google (Firebase Authentication) để nhận diện tài khoản (tên hiển thị, email, ảnh đại diện). Mọi dữ liệu sức khỏe, Locket, lịch hẹn và giao dịch được lưu tách biệt theo từng tài khoản trên máy chủ Cloud SQL PostgreSQL.
                </p>
              </div>
              <div className="space-y-1 border-t border-[#EAE2D6] pt-3">
                <h3 className="font-extrabold text-sm">2. Quyền định vị GPS (Chỉ dùng khi Check-in)</h3>
                <p className="text-[#5C5852]">
                  Ứng dụng chỉ yêu cầu tọa độ GPS của thiết bị tại đúng thời điểm Cộng tác viên bấm nút “Check-in GPS” tại nhà người cao tuổi để xác nhận an toàn cho gia đình và kích hoạt bảo hiểm mini 2.000đ/buổi. An Niên không theo dõi vị trí ngầm khi đóng ứng dụng.
                </p>
              </div>
              <div className="space-y-1 border-t border-[#EAE2D6] pt-3">
                <h3 className="font-extrabold text-sm">3. Micro, Ảnh Locket & Trợ lý AI</h3>
                <p className="text-[#5C5852]">
                  Ảnh chụp và lời nhắn thoại trên Locket chỉ chia sẻ giữa người cao tuổi và thành viên gia đình. Nội dung hỏi Trợ lý AI hoặc chép lời thoại được gửi qua máy chủ bảo mật của An Niên và không tiết lộ khóa bảo mật hay bán cho bên thứ ba.
                </p>
              </div>
              <div className="space-y-1 border-t border-[#EAE2D6] pt-3">
                <h3 className="font-extrabold text-sm">4. Quyền kiểm soát & Xóa dữ liệu cá nhân</h3>
                <p className="text-[#5C5852]">
                  Người dùng có thể đăng xuất bất kỳ lúc nào hoặc bấm “Đặt lại toàn bộ dữ liệu” ngay trong màn hình Tài khoản để xóa sạch lịch sử ca, Locket, tin nhắn và khôi phục trạng thái ban đầu trên máy chủ.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowPrivacy(false)}
                className="w-full min-h-[46px] rounded-xl bg-[#231F1C] text-white text-xs font-bold"
              >
                Quay lại Tài khoản
              </button>
            </div>
          ) : (
            <>
              {/* Profile Summary */}
              <div className="flex items-center gap-3 pb-4 border-b border-[#EAE2D6]">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-[#E2D9CB] bg-white shrink-0 flex items-center justify-center">
                  {user?.photoURL ? (
                    <SafeImage
                      src={user.photoURL}
                      alt={user.displayName || 'Tài khoản'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserRound className="w-6 h-6 text-[#8A7152]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[#231F1C] truncate">
                    {user?.displayName || 'Khách trải nghiệm Demo'}
                  </p>
                  <p className="text-xs text-[#615A52] truncate">
                    {user?.email || 'Chưa đăng nhập tài khoản Google'}
                  </p>
                </div>
              </div>

              {/* Family & Friend Phone Connections — Strictly for Senior & Family roles */}
              {(activeRole === 'senior' || activeRole === 'family') && (
                <div className="space-y-2">
                  <p className="text-xs font-extrabold text-[#615A52]">
                    Kết nối gia đình & Danh bạ
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      setConnectionsSheetOpen(true);
                    }}
                    className="w-full min-h-[62px] px-3.5 py-3 rounded-2xl bg-[#FFF6EE] hover:bg-[#FFECDC] border border-[#F2CEB6] flex items-center justify-between gap-3 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#C84B1B]/12 text-[#C84B1B] flex items-center justify-center shrink-0">
                        <UserPlus className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#231F1C] truncate">
                          Kết bạn qua SĐT & Gợi ý từ danh bạ
                        </p>
                        <p className="text-[11px] text-[#615A52] truncate mt-0.5 tabular-nums">
                          {myPhoneNumber
                            ? `SĐT của bạn: ${formatPhoneDisplay(myPhoneNumber)} · ${friends.length} bạn bè`
                            : `Chưa lưu SĐT · ${friends.length} bạn bè đã kết nối`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {incomingRequests.length > 0 && (
                        <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#D32F2F] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                          {incomingRequests.length}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-[#9C9489]" />
                    </div>
                  </button>
                </div>
              )}

              {/* Role Switching Section */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#615A52]">
                  Đổi vai trò hiển thị trên ứng dụng
                </p>
                <div className="divide-y divide-[#EFEAE2] bg-white rounded-2xl border border-[#E6DDD0] overflow-hidden">
                  {ROLE_LIST.map((item) => {
                    const Icon = item.icon;
                    const isCurrent = activeRole === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={switchingRole !== null}
                        onClick={() => void handleRoleSwitch(item.id)}
                        className={`w-full min-h-[56px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                          isCurrent ? 'bg-[#FAF5ED]' : 'hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isCurrent ? 'text-[#C84B1B]' : 'text-[#615A52]'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#231F1C] truncate">
                              {item.label}
                            </p>
                            <p className="text-[11px] text-[#615A52] truncate">{item.sub}</p>
                          </div>
                        </div>
                        {isCurrent ? (
                          <Check className="w-4 h-4 text-[#2E7D32] shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-[#9C9489] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* App Installation & Export Tools */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#615A52]">Ứng dụng & Tài liệu</p>
                <div className="space-y-2">
                  <PWAInstallButton variant="full" alwaysShowGuideFallback />
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      setWordExportOpen(true);
                    }}
                    className="w-full min-h-[46px] px-4 rounded-xl bg-white hover:bg-[#FAF5ED] border border-[#E6DDD0] text-xs font-bold text-[#231F1C] flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#B08347]" />
                      <span>Xuất hồ sơ chức năng dạng Word (.docx)</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#9C9489]" />
                  </button>
                </div>
              </div>

              {/* Privacy, Mode & Account Actions */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#615A52]">
                  Quyền riêng tư & Phiên làm việc
                </p>
                <div className="divide-y divide-[#EFEAE2] bg-white rounded-2xl border border-[#E6DDD0] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowPrivacy(true)}
                    className="w-full min-h-[48px] px-3.5 flex items-center justify-between text-xs font-bold text-[#231F1C] hover:bg-[#FAF9F6]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Shield className="w-4 h-4 text-[#2E7D32]" />
                      <span>Chính sách Bảo mật & Quyền riêng tư</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#9C9489]" />
                  </button>

                  {appMode === 'real' ? (
                    <button
                      type="button"
                      onClick={() => {
                        enterDemoMode();
                        onClose();
                      }}
                      className="w-full min-h-[48px] px-3.5 flex items-center justify-between text-xs font-bold text-[#231F1C] hover:bg-[#FAF9F6]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 text-[#B08347]" />
                        <span>Mở Chế độ Demo 4 vai trò (Thuyết trình)</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#9C9489]" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        exitDemoMode();
                        onClose();
                      }}
                      className="w-full min-h-[48px] px-3.5 flex items-center justify-between text-xs font-bold text-[#231F1C] hover:bg-[#FAF9F6]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 text-[#C84B1B]" />
                        <span>Thoát Demo · Quay về Chế độ Người dùng thật</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#9C9489]" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      resetDemo();
                      onClose();
                    }}
                    className="w-full min-h-[48px] px-3.5 flex items-center justify-between text-xs font-bold text-[#615A52] hover:bg-[#FAF9F6]"
                  >
                    <span className="flex items-center gap-2.5">
                      <RotateCcw className="w-4 h-4" />
                      <span>Đặt lại dữ liệu ban đầu</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#9C9489]" />
                  </button>
                </div>
              </div>

              {user && (
                <button
                  type="button"
                  onClick={async () => {
                    onClose();
                    await signOut();
                  }}
                  className="w-full min-h-[48px] rounded-xl bg-[#FDF2F2] hover:bg-[#FBE4E4] border border-[#D32F2F]/25 text-[#D32F2F] text-xs font-extrabold flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Đăng xuất tài khoản Google</span>
                </button>
              )}
            </>
          )}
        </div>
    </AnimatedBottomSheet>
  );
};
