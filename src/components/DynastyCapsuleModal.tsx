import React, { useEffect, useState } from 'react';
import { ArrowRight, Clock, X } from 'lucide-react';
import { DYNASTY_ERAS } from '../data/dynasties';
import { REALMS } from '../data/realms';

interface DynastyCapsuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToRealm: (realmCode: string, sub?: string) => void;
  unlockedSeals?: string[];
}

export const DynastyCapsuleModal: React.FC<DynastyCapsuleModalProps> = ({
  isOpen,
  onClose,
  onJumpToRealm,
  unlockedSeals = [],
}) => {
  const [eraIndex, setEraIndex] = useState(3); // Default to 两宋风雅
  const [selectedRealmCode, setSelectedRealmCode] = useState<string>('danqing');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setEraIndex((prev) => Math.min(DYNASTY_ERAS.length - 1, prev + 1));
      }
      if (e.key === 'ArrowLeft') {
        setEraIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const era = DYNASTY_ERAS[eraIndex] ?? DYNASTY_ERAS[0];
  const activeRealm = REALMS.find((r) => r.code === selectedRealmCode) ?? REALMS[0];
  const activeSlice = era.slices[activeRealm.code] ?? Object.values(era.slices)[0];
  const borderClass = era.isLightTheme
    ? 'border-[#1A1916]/12'
    : 'border-[#D4B278]/14';

  return (
    <div
      data-ui-interactive="true"
      role="dialog"
      aria-modal="true"
      aria-label="朝代时空胶囊"
      className="animate-silk-modal fixed inset-0 z-[170] flex flex-col overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: era.atmosphereBg,
        backgroundImage: `radial-gradient(ellipse 65% 40% at 50% 0%, ${era.accentColor}${era.isLightTheme ? '18' : '22'} 0%, transparent 72%)`,
        color: era.textColor,
      }}
    >
      {/* Top Bar */}
      <div
        className={`flex shrink-0 items-center justify-between gap-4 border-b px-6 py-4 backdrop-blur-md md:px-12 ${borderClass}`}
      >
        <div className="flex items-center gap-3">
          <Clock className="h-4 w-4" style={{ color: era.accentColor }} />
          <span className="text-sm tracking-[0.28em]">朝代时空胶囊</span>
          <span
            className="hidden text-xs tracking-[0.16em] sm:inline"
            style={{ color: era.mutedText }}
          >
            · 八境同代历史断代对照
          </span>
        </div>

        <div className="flex items-center gap-5">
          <span
            className="hidden text-xs tracking-[0.18em] md:inline"
            style={{ color: era.accentColor }}
          >
            {era.name} · {era.span}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭朝代时空胶囊"
            className={`inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs tracking-[0.16em] transition-opacity hover:opacity-80 ${borderClass}`}
          >
            <X className="h-3.5 w-3.5" />
            <span>返回展厅</span>
          </button>
        </div>
      </div>

      {/* Scrollable Main Exhibition Area */}
      <div className="flex-1 overflow-y-auto px-6 py-8 md:px-12 md:py-10">
        <div key={era.id} className="animate-silk-content mx-auto max-w-[1280px]">
          {/* Era Spirit Hero */}
          <div className={`border-b pb-7 ${borderClass}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <div
                  className="text-xs tracking-[0.24em]"
                  style={{ color: era.accentColor }}
                >
                  第 0{eraIndex + 1} 纪元 · {era.span}
                </div>
                <h2 className="mt-2 text-3xl font-light tracking-[0.26em] md:text-5xl">
                  {era.name}
                  <span
                    className="ml-4 text-base font-normal tracking-[0.2em] md:text-xl"
                    style={{ color: era.accentColor }}
                  >
                    {era.spiritTitle}
                  </span>
                </h2>
              </div>

              <div
                className="text-xs tracking-[0.2em]"
                style={{ color: era.mutedText }}
              >
                {era.keywords.join(' · ')}
              </div>
            </div>

            <p
              className="mt-4 max-w-3xl text-sm leading-7 tracking-[0.05em] md:text-[15px]"
              style={{ color: era.mutedText }}
            >
              {era.spiritQuote}
            </p>
          </div>

          {/* Focal Cultural Slice + 8-Realm Synchronized Strip */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Focal Slice Card */}
            <div
              key={`${era.id}-${activeRealm.code}`}
              className={`animate-silk-content flex flex-col justify-between rounded-[6px] border p-7 shadow-xl md:p-9 lg:col-span-7 ${borderClass}`}
              style={{ backgroundColor: era.surfaceBg }}
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="grid h-8 w-8 place-items-center rounded-[3px] border text-sm font-semibold"
                      style={{
                        borderColor: era.accentColor,
                        color: era.accentColor,
                      }}
                    >
                      {activeRealm.sealChar}
                    </span>
                    <div>
                      <div
                        className="text-xs tracking-[0.18em]"
                        style={{ color: era.accentColor }}
                      >
                        {activeRealm.id} · {activeRealm.name} · {activeSlice.tag}
                      </div>
                      <div
                        className="text-xs tracking-[0.12em]"
                        style={{ color: era.mutedText }}
                      >
                        对应专题：{activeSlice.targetSub}
                      </div>
                    </div>
                  </div>
                  <span
                    className="text-xs tracking-[0.16em]"
                    style={{ color: era.mutedText }}
                  >
                    {era.name}
                  </span>
                </div>

                <h3 className="mt-6 text-2xl font-normal tracking-[0.2em] md:text-3xl">
                  {activeSlice.headline}
                </h3>

                <div
                  className={`mt-4 border-y py-3 text-xs tracking-[0.14em] ${borderClass}`}
                  style={{ color: era.accentColor }}
                >
                  代表遗存与典范：{activeSlice.artifact}
                </div>

                <p
                  className="mt-5 text-[15px] leading-8 tracking-[0.04em]"
                  style={{ color: era.mutedText }}
                >
                  {activeSlice.commentary}
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToRealm(activeRealm.code, activeSlice.targetSub);
                  }}
                  className="inline-flex items-center gap-2.5 rounded-[4px] px-6 py-3 text-xs font-medium tracking-[0.2em] shadow-md transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: era.accentColor,
                    color: era.isLightTheme ? '#F6F0E4' : '#0B0A09',
                  }}
                >
                  <span>
                    穿越至【{activeRealm.name} · {activeSlice.targetSub}】深度互动
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <span
                  className="text-xs tracking-[0.12em]"
                  style={{ color: era.mutedText }}
                >
                  方向键 ← / → 切换朝代
                </span>
              </div>
            </div>

            {/* 8-Realm Synchronized Cross-Section Grid */}
            <div className="grid grid-cols-2 gap-3 lg:col-span-5">
              {REALMS.map((realm) => {
                const slice = era.slices[realm.code];
                const isSelected = realm.code === activeRealm.code;
                const hasSeal = unlockedSeals.includes(realm.code);
                return (
                  <button
                    key={realm.code}
                    type="button"
                    onClick={() => setSelectedRealmCode(realm.code)}
                    className={`flex flex-col justify-between rounded-[5px] border p-4 text-left transition-all duration-200 ${borderClass}`}
                    style={{
                      backgroundColor: isSelected
                        ? era.isLightTheme
                          ? 'rgba(46, 90, 88, 0.11)'
                          : 'rgba(212, 178, 120, 0.11)'
                        : era.surfaceBg,
                      borderColor: isSelected ? era.accentColor : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium tracking-[0.16em]">
                        <span>
                          {realm.id} {realm.name}
                        </span>
                        {hasSeal && (
                          <span
                            className="seal-badge px-1 text-[9px] leading-tight"
                            title="已解锁本境篆印"
                          >
                            印
                          </span>
                        )}
                      </span>
                      <span
                        className="text-[11px] tracking-[0.1em]"
                        style={{ color: era.accentColor }}
                      >
                        {slice.tag}
                      </span>
                    </div>
                    <div
                      className="mt-2.5 line-clamp-2 text-xs leading-5 tracking-[0.04em]"
                      style={{ color: era.mutedText }}
                    >
                      {slice.headline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Fixed Gilded Historical Timeline Ruler (鎏金历史光阴标尺) */}
      <div
        className={`shrink-0 border-t px-6 py-5 md:px-12 ${borderClass}`}
        style={{ backgroundColor: era.surfaceBg }}
      >
        <div className="mx-auto max-w-[1280px]">
          <div className="relative flex items-center">
            <input
              type="range"
              min={0}
              max={DYNASTY_ERAS.length - 1}
              step={1}
              value={eraIndex}
              onChange={(e) => setEraIndex(Number(e.target.value))}
              aria-label="拖拽滑动历史光阴标尺切换朝代"
              className="gilded-range w-full cursor-pointer"
              style={{
                background: `linear-gradient(to right, ${era.accentColor} 0%, ${era.accentColor} ${(eraIndex / (DYNASTY_ERAS.length - 1)) * 100}%, ${era.isLightTheme ? 'rgba(26,25,22,0.16)' : 'rgba(244,239,230,0.16)'} ${(eraIndex / (DYNASTY_ERAS.length - 1)) * 100}%, ${era.isLightTheme ? 'rgba(26,25,22,0.16)' : 'rgba(244,239,230,0.16)'} 100%)`,
              }}
            />
          </div>

          <div className="mt-3.5 grid grid-cols-5 gap-2">
            {DYNASTY_ERAS.map((item, idx) => {
              const active = idx === eraIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEraIndex(idx)}
                  className="group flex flex-col items-center text-center transition-opacity"
                >
                  <span
                    className="text-xs tracking-[0.16em] md:text-sm"
                    style={{
                      color: active ? era.accentColor : era.mutedText,
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    {item.name}
                  </span>
                  <span
                    className="mt-0.5 hidden font-mono-sc text-[10px] tracking-[0.1em] sm:inline"
                    style={{ color: era.mutedText }}
                  >
                    {item.span}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
