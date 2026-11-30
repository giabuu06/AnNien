import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  CloudSun,
  Edit3,
  Moon,
  Pill,
  Plus,
  Sun,
  Sunset,
  Trash2,
  X,
} from 'lucide-react';
import type {
  MedicationPill,
  MedicationSessionId,
  MedicationSlot,
  PillColor,
  PillShape,
} from '../../types/annhien';
import { AnimatedBottomSheet } from '../shared/AnNienMotion';
import {
  describePillAppearance,
  PILL_COLOR_OPTIONS,
  PILL_SHAPE_OPTIONS,
  PillVisual,
} from '../shared/PillVisual';

interface FamilyPillboxCardProps {
  slots: MedicationSlot[];
  onAddPill: (sessionId: MedicationSessionId, pill: Omit<MedicationPill, 'id'>) => void;
  onUpdatePill: (
    sessionId: MedicationSessionId,
    pillId: string,
    updates: Partial<Omit<MedicationPill, 'id'>>
  ) => void;
  onRemovePill: (sessionId: MedicationSessionId, pillId: string) => void;
  onUpdateSlotTime: (sessionId: MedicationSessionId, time: string) => void;
}

const SESSION_SHORT: Record<
  MedicationSessionId,
  { short: string; icon: React.ComponentType<{ className?: string }> }
> = {
  morning: { short: 'Sáng', icon: Sun },
  noon: { short: 'Trưa', icon: CloudSun },
  afternoon: { short: 'Chiều', icon: Sunset },
  evening: { short: 'Tối', icon: Moon },
};

export const FamilyPillboxCard: React.FC<FamilyPillboxCardProps> = ({
  slots,
  onAddPill,
  onUpdatePill,
  onRemovePill,
  onUpdateSlotTime,
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<MedicationSessionId>('noon');
  const [editingPillId, setEditingPillId] = useState<string | null>(null);

  // Pill form fields
  const [pillName, setPillName] = useState('');
  const [pillDosage, setPillDosage] = useState('1 viên');
  const [pillTimingNote, setPillTimingNote] = useState('Sau ăn 15 phút');
  const [pillShape, setPillShape] = useState<PillShape>('round');
  const [pillColor, setPillColor] = useState<PillColor>('white');

  const takenCount = useMemo(() => slots.filter((s) => s.taken).length, [slots]);
  const totalPills = useMemo(
    () => slots.reduce((sum, s) => sum + s.pills.length, 0),
    [slots]
  );

  const activeSlot = useMemo(
    () => slots.find((s) => s.id === selectedSession) ?? slots[0],
    [slots, selectedSession]
  );

  const resetForm = () => {
    setEditingPillId(null);
    setPillName('');
    setPillDosage('1 viên');
    setPillTimingNote('Sau ăn 15 phút');
    setPillShape('round');
    setPillColor('white');
  };

  const handleStartEditPill = (pill: MedicationPill) => {
    setEditingPillId(pill.id);
    setPillName(pill.name);
    setPillDosage(pill.dosage);
    setPillTimingNote(pill.timingNote);
    setPillShape(pill.shape);
    setPillColor(pill.color);
  };

  const handleSubmitPill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pillName.trim()) return;
    if (editingPillId) {
      onUpdatePill(selectedSession, editingPillId, {
        name: pillName.trim(),
        dosage: pillDosage.trim() || '1 viên',
        timingNote: pillTimingNote.trim() || 'Uống cùng nước ấm',
        shape: pillShape,
        color: pillColor,
      });
    } else {
      onAddPill(selectedSession, {
        name: pillName.trim(),
        dosage: pillDosage.trim() || '1 viên',
        timingNote: pillTimingNote.trim() || 'Uống cùng nước ấm',
        shape: pillShape,
        color: pillColor,
      });
    }
    resetForm();
  };

  return (
    <>
      <section className="card-elevated rounded-2xl p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.07em] text-[#8B7355] flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-[#B85A32] stroke-[1.8]" />
              <span>Hộp thuốc 4 buổi</span>
            </p>
            <h2 className="font-serif-editorial text-[17px] font-bold text-[#1F1C19] leading-tight truncate mt-0.5">
              Đơn thuốc của Ông Sơn
            </h2>
            <p className="text-[11px] text-[#5A534B] tabular-nums mt-0.5">
              Đã uống <strong className="text-[#3D6B59]">{takenCount}/4 buổi</strong> ·{' '}
              {totalPills} loại thuốc · Đồng bộ trực tiếp
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setEditorOpen(true);
            }}
            className="min-h-[36px] px-3 rounded-xl bg-[#F8F5EE] hover:bg-[#EFE9DF] border border-[#E5DDD0] text-[#1F1C19] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#B85A32] stroke-[1.8] shrink-0" />
            <span>Thêm / Sửa</span>
          </button>
        </div>

        {/* 4-Session Sync Status Grid */}
        <div className="grid grid-cols-4 gap-2 tabular-nums">
          {slots.map((slot) => {
            const meta = SESSION_SHORT[slot.id];
            const Icon = meta.icon;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => {
                  setSelectedSession(slot.id);
                  resetForm();
                  setEditorOpen(true);
                }}
                className={`rounded-xl p-2.5 border text-left space-y-1 transition-colors ${
                  slot.taken
                    ? 'bg-[#EEF4F1] border-[#C9DDD3]'
                    : 'bg-[#F8F5EE] border-[#E5DDD0] hover:border-[#CFC3B0]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <Icon
                    className={`w-3.5 h-3.5 stroke-[1.8] shrink-0 ${
                      slot.taken ? 'text-[#3D6B59]' : 'text-[#B85A32]'
                    }`}
                  />
                  {slot.taken ? (
                    <span className="w-4 h-4 rounded-full bg-[#3D6B59] text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-[#9C9286]" />
                  )}
                </div>
                <p className="text-xs font-bold text-[#1F1C19] leading-none">
                  {meta.short}
                </p>
                <p
                  className={`text-[10.5px] font-semibold leading-tight ${
                    slot.taken ? 'text-[#3D6B59]' : 'text-[#6B6257]'
                  }`}
                >
                  {slot.taken ? `Xong ${slot.takenAt ?? slot.time}` : slot.time}
                </p>
                <p className="text-[10px] text-[#6B6257] leading-none">
                  {slot.pills.length} loại thuốc
                </p>
              </button>
            );
          })}
        </div>

        {/* Compact Summary of Upcoming / Pending Pills */}
        {(() => {
          const nextPending = slots.find((s) => !s.taken && s.pills.length > 0);
          if (!nextPending) {
            return (
              <p className="text-xs font-semibold text-[#3D6B59] bg-[#EEF4F1] border border-[#C9DDD3] rounded-xl px-3 py-2">
                Ông Mai Thái Sơn đã hoàn thành đủ cả 4 buổi uống thuốc hôm nay.
              </p>
            );
          }
          return (
            <div className="rounded-xl bg-[#F8F5EE] border border-[#E5DDD0] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#1F1C19]">
                  Kế tiếp: {nextPending.label} ({nextPending.time})
                </span>
                <span className="font-semibold text-[#B85A32]">Đang chờ Ông uống</span>
              </div>
              <div className="space-y-1.5">
                {nextPending.pills.map((pill) => (
                  <div key={pill.id} className="flex items-center gap-2.5">
                    <PillVisual shape={pill.shape} color={pill.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#1F1C19] truncate">
                        {pill.name}
                      </p>
                      <p className="text-[11px] text-[#5A534B] truncate">
                        {describePillAppearance(pill.dosage, pill.shape, pill.color)} ·{' '}
                        {pill.timingNote}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* Family Prescription Manager Bottom Sheet */}
      <AnimatedBottomSheet
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          resetForm();
        }}
        ariaLabel="Quản lý đơn thuốc 4 buổi cho Ông"
        zIndexClass="z-40"
        backdropClass="bg-black/50 backdrop-blur-xs"
        sheetClassName="w-full max-h-[90%] overflow-y-auto no-scrollbar bg-[#F6F2EA] text-[#1F1C19] rounded-t-3xl p-5 space-y-4 shadow-2xl border-t border-[#E5DDD0]"
      >
        <div className="w-10 h-1.5 bg-[#D4CBBF] rounded-full mx-auto" />

        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#231F1C]">
              Quản lý Hộp Thuốc 4 Buổi
            </h3>
            <p className="text-xs text-[#615A52] mt-0.5">
              Mọi thay đổi hình dáng & màu viên thuốc sẽ đồng bộ tức thì lên máy Ông Sơn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditorOpen(false);
              resetForm();
            }}
            aria-label="Đóng quản lý đơn thuốc"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#EFEAE2] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Session Selector Tabs */}
        <div className="grid grid-cols-4 gap-1.5 bg-[#EAE4DB]/70 p-1 rounded-xl">
          {slots.map((slot) => {
            const active = slot.id === selectedSession;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => {
                  setSelectedSession(slot.id);
                  resetForm();
                }}
                className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#231F1C] shadow-xs'
                    : 'text-[#615A52] hover:text-[#231F1C]'
                }`}
              >
                {SESSION_SHORT[slot.id].short} ({slot.pills.length})
              </button>
            );
          })}
        </div>

        {/* Scheduled Time for Selected Session */}
        {activeSlot && (
          <div className="flex items-center justify-between gap-3 bg-white rounded-xl border border-[#E7DFD3] px-3.5 py-2.5">
            <div>
              <p className="text-xs font-extrabold text-[#231F1C]">
                Giờ uống {activeSlot.label}
              </p>
              <p className="text-[11px] text-[#615A52]">
                {activeSlot.taken
                  ? `Ông đã uống lúc ${activeSlot.takenAt ?? activeSlot.time}`
                  : 'Chưa uống hôm nay'}
              </p>
            </div>
            <input
              type="time"
              value={activeSlot.time}
              onChange={(e) => onUpdateSlotTime(activeSlot.id, e.target.value)}
              aria-label={`Giờ uống ${activeSlot.label}`}
              className="min-h-[38px] rounded-lg border border-[#DDD4C7] bg-[#FAF9F6] px-2.5 text-xs font-extrabold text-[#231F1C] tabular-nums"
            />
          </div>
        )}

        {/* Current Pills in Selected Session */}
        {activeSlot && (
          <div className="space-y-2">
            <p className="text-xs font-extrabold text-[#5C554C]">
              Danh sách thuốc trong {activeSlot.label} ({activeSlot.pills.length})
            </p>
            {activeSlot.pills.length === 0 ? (
              <p className="text-xs text-[#7A7167] bg-white rounded-xl border border-dashed border-[#DDD4C7] p-3 text-center">
                Chưa có thuốc nào trong {activeSlot.label}. Thêm viên thuốc bên dưới.
              </p>
            ) : (
              <div className="space-y-2">
                {activeSlot.pills.map((pill) => {
                  const isEditingThis = editingPillId === pill.id;
                  return (
                    <div
                      key={pill.id}
                      className={`rounded-xl p-3 border flex items-center gap-3 ${
                        isEditingThis
                          ? 'bg-[#FFF7EE] border-[#E26B3B]'
                          : 'bg-white border-[#E7DFD3]'
                      }`}
                    >
                      <PillVisual shape={pill.shape} color={pill.color} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-[#231F1C] truncate">
                          {pill.name}
                        </p>
                        <p className="text-[11px] font-semibold text-[#C84B1B] truncate">
                          {describePillAppearance(pill.dosage, pill.shape, pill.color)}
                        </p>
                        <p className="text-[11px] text-[#615A52] truncate">
                          {pill.timingNote}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEditPill(pill)}
                          aria-label={`Sửa ${pill.name}`}
                          className="min-w-[36px] min-h-[36px] rounded-lg bg-[#F4EFE7] hover:bg-[#EAE1D5] text-[#231F1C] flex items-center justify-center"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingPillId === pill.id) resetForm();
                            onRemovePill(activeSlot.id, pill.id);
                          }}
                          aria-label={`Xóa ${pill.name}`}
                          className="min-w-[36px] min-h-[36px] rounded-lg bg-[#FDECEC] hover:bg-[#FAD6D6] text-[#C62828] flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Add / Edit Pill Form with Visual Shape & Color Preview */}
        <form
          onSubmit={handleSubmitPill}
          className="rounded-2xl bg-white border border-[#E7DFD3] p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold text-[#231F1C]">
              {editingPillId
                ? `Chỉnh sửa thuốc (${activeSlot?.label})`
                : `Thêm thuốc vào ${activeSlot?.label}`}
            </h4>
            {editingPillId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-bold text-[#615A52] underline"
              >
                Hủy sửa
              </button>
            )}
          </div>

          {/* Live Visual Preview */}
          <div className="rounded-xl bg-[#FAF8F4] border border-[#EAE1D5] p-2.5 flex items-center gap-3">
            <PillVisual shape={pillShape} color={pillColor} size="md" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#7A7167]">
                Hiển thị trên máy Ông Sơn:
              </p>
              <p className="text-xs font-extrabold text-[#231F1C] truncate">
                {pillName.trim() || 'Tên thuốc mẫu'} ·{' '}
                <span className="text-[#C84B1B]">
                  {describePillAppearance(pillDosage || '1 viên', pillShape, pillColor)}
                </span>
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <input
              type="text"
              required
              value={pillName}
              onChange={(e) => setPillName(e.target.value)}
              placeholder="Tên thuốc (VD: Amlodipin 5mg huyết áp)"
              className="w-full min-h-[42px] rounded-xl border border-[#DDD4C7] bg-[#FAF9F6] px-3 text-xs font-semibold text-[#231F1C] focus:border-[#E26B3B] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={pillDosage}
                onChange={(e) => setPillDosage(e.target.value)}
                placeholder="Liều (VD: 1 viên)"
                className="w-full min-h-[42px] rounded-xl border border-[#DDD4C7] bg-[#FAF9F6] px-3 text-xs font-semibold text-[#231F1C] focus:border-[#E26B3B] focus:outline-none"
              />
              <input
                type="text"
                value={pillTimingNote}
                onChange={(e) => setPillTimingNote(e.target.value)}
                placeholder="Cách uống (VD: Sau ăn)"
                className="w-full min-h-[42px] rounded-xl border border-[#DDD4C7] bg-[#FAF9F6] px-3 text-xs font-semibold text-[#231F1C] focus:border-[#E26B3B] focus:outline-none"
              />
            </div>
          </div>

          {/* Shape Picker */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-[#615A52]">Hình dáng viên thuốc</p>
            <div className="grid grid-cols-3 gap-2">
              {PILL_SHAPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPillShape(opt.id)}
                  className={`min-h-[38px] rounded-xl border text-xs font-bold transition-colors ${
                    pillShape === opt.id
                      ? 'bg-[#FFF3E8] border-[#E26B3B] text-[#C84B1B]'
                      : 'bg-[#FAF9F6] border-[#E6DDD0] text-[#5C554C]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Picker */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-[#615A52]">Màu sắc viên thuốc</p>
            <div className="grid grid-cols-3 gap-2">
              {PILL_COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPillColor(opt.id)}
                  className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors ${
                    pillColor === opt.id
                      ? 'bg-[#FFF3E8] border-[#E26B3B] text-[#231F1C]'
                      : 'bg-[#FAF9F6] border-[#E6DDD0] text-[#5C554C]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border shrink-0 ${opt.swatchClass}`}
                  />
                  <span className="truncate">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#2E7D32] hover:bg-[#256628] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
          >
            {editingPillId ? (
              <>
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Lưu thay đổi viên thuốc</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Thêm vào {activeSlot?.label}</span>
              </>
            )}
          </button>
        </form>
      </AnimatedBottomSheet>
    </>
  );
};
