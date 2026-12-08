import React, { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock,
  Compass,
  Stamp,
} from 'lucide-react';
import { REALMS, RealmItem } from '../data/realms';
import { SoundscapeEngine } from '../utils/audioEngine';
import { DanqingLab, HuafuLab } from './labs/HuafuDanqingLabs';
import { LiyuanLab, MythLab } from './labs/LiyuanMythLabs';
import { SuishiLab, YingzaoLab } from './labs/SuishiYingzaoLabs';
import { BaigongLab, ZhenxiuLab } from './labs/ZhenxiuBaigongLabs';

interface RealmPavilionModalProps {
  realm: RealmItem;
  activeSub: string;
  originAct: 2 | 5;
  soundscape: SoundscapeEngine | null;
  unlockedSeals: string[];
  onUnlockSeal: (code: string) => void;
  onOpenCapsule: () => void;
  onOpenVault: () => void;
  onSelectSub: (sub: string) => void;
  onSwitchRealm: (realm: RealmItem) => void;
  onClose: () => void;
  disableEsc?: boolean;
}

export const RealmPavilionModal: React.FC<RealmPavilionModalProps> = ({
  realm,
  activeSub,
  originAct,
  soundscape,
  unlockedSeals,
  onUnlockSeal,
  onOpenCapsule,
  onOpenVault,
  onSelectSub,
  onSwitchRealm,
  onClose,
  disableEsc = false,
}) => {
  const dossier = realm.subDossiers[activeSub] ?? realm.subDossiers[realm.subs[0]];
  const isSealUnlocked = unlockedSeals.includes(realm.code);

  useEffect(() => {
    if (disableEsc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, disableEsc]);

  const handleUnlockCurrent = () => {
    onUnlockSeal(realm.code);
  };

  const renderSignatureLab = () => {
    switch (realm.code) {
      case 'huafu':
        return <HuafuLab onUnlockSeal={handleUnlockCurrent} />;
      case 'danqing':
        return <DanqingLab onUnlockSeal={handleUnlockCurrent} />;
      case 'liyuan':
        return <LiyuanLab soundscape={soundscape} onUnlockSeal={handleUnlockCurrent} />;
      case 'myth':
        return <MythLab onUnlockSeal={handleUnlockCurrent} />;
      case 'suishi':
        return <SuishiLab onUnlockSeal={handleUnlockCurrent} />;
      case 'yingzao':
        return <YingzaoLab onUnlockSeal={handleUnlockCurrent} />;
      case 'zhenxiu':
        return <ZhenxiuLab onUnlockSeal={handleUnlockCurrent} />;
      case 'baigong':
        return <BaigongLab onUnlockSeal={handleUnlockCurrent} />;
      default:
        return null;
    }
  };

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-[150] overflow-y-auto bg-[#0B0A09] text-[#F4EFE6]"
      role="dialog"
      aria-modal="true"
      aria-label={`${realm.name} · ${dossier.title}`}
    >
      {/* Top Curatorial Bar with Persistent Capsule & Seal Vault Access */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#D4B278]/20 bg-[#0B0A09] px-6 py-4 md:px-12">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2.5 whitespace-nowrap text-xs tracking-[0.22em] text-[#D4B278] transition-colors hover:text-[#F4EFE6]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{originAct === 5 ? '返回八方大殿 · 穹宇重楼' : '返回八境长廊'}</span>
        </button>

        <div className="hidden items-center gap-3 font-mono-sc text-[11px] tracking-[0.2em] text-[#F4EFE6]/60 xl:flex">
          <span>{realm.accessionCode}</span>
          <span aria-hidden="true">·</span>
          <span>{realm.dynastySpan}</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCapsule}
            className="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#D4B278]/30 px-3 py-1.5 text-xs tracking-[0.16em] text-[#F4EFE6]/85 transition-colors hover:border-[#D4B278] hover:text-[#D4B278]"
          >
            <Clock className="h-3.5 w-3.5 text-[#D4B278]" />
            <span className="hidden sm:inline">时空胶囊</span>
          </button>

          <button
            type="button"
            onClick={onOpenVault}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-xs tracking-[0.16em] transition-colors ${
              isSealUnlocked
                ? 'border-[#B5312A] bg-[#B5312A]/18 text-[#F4EFE6] hover:bg-[#B5312A]/28'
                : 'border-[#D4B278]/35 text-[#D4B278] hover:border-[#D4B278]'
            }`}
          >
            {isSealUnlocked ? (
              <Check className="h-3.5 w-3.5 text-[#E14A42]" />
            ) : (
              <Stamp className="h-3.5 w-3.5 text-[#D4B278]" />
            )}
            <span>
              {isSealUnlocked
                ? `已集【${realm.sealChar}】印 · ${unlockedSeals.length}/8`
                : `互动集印 · ${unlockedSeals.length}/8`}
            </span>
          </button>
        </div>
      </div>

      {/* Main Pavilion Container */}
      <div className="mx-auto max-w-[1280px] px-6 py-10 md:px-12 md:py-12">
        {/* Realm Masthead */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#D4B278]/20 pb-7">
          <div>
            <div className="flex items-center gap-3 font-mono-sc text-xs tracking-[0.26em] text-[#D4B278]">
              <span className="grid h-6 w-6 place-items-center border border-[#B5312A] text-[11px] font-semibold text-[#B5312A]">
                {realm.sealChar}
              </span>
              <span>
                REALM {realm.id} / {realm.enName} PAVILION
              </span>
              <span aria-hidden="true">·</span>
              <span>{realm.dynastySpan}</span>
            </div>
            <h1 className="mt-3 text-4xl font-light tracking-[0.26em] text-[#F4EFE6] md:text-5xl">
              {realm.name}
              <span className="ml-4 text-base font-normal tracking-[0.2em] text-[#D4B278]">
                {realm.motto}
              </span>
            </h1>
          </div>

          <p className="max-w-xl text-sm leading-7 tracking-[0.04em] text-[#F4EFE6]/74">
            {realm.overview}
          </p>
        </div>

        {/* SECTION 1: Bespoke "一境一交互" Interactive Laboratory */}
        <div className="mt-8">{renderSignatureLab()}</div>

        {/* SECTION 2: 2-Column Curatorial Archival Plate + 3 Sub-Exhibition Dossiers */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left visual plate & accession table */}
          <div className="lg:col-span-4">
            <div className="relative aspect-[4/5] w-full overflow-hidden border border-[#D4B278]/25 bg-[#12100E]">
              {realm.imageUrl ? (
                <img
                  src={realm.imageUrl}
                  alt={`${realm.name}典藏主视觉`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full flex-col items-center justify-center p-10 text-center"
                  style={{
                    background: `radial-gradient(circle at 50% 38%, ${realm.color}66 0%, #141112 58%, #08080A 100%)`,
                  }}
                >
                  <div className="grid h-20 w-20 place-items-center border border-[#D4B278]/50 text-4xl font-light text-[#F4EFE6]">
                    {realm.sealChar}
                  </div>
                  <p className="mt-6 text-xl tracking-[0.34em] text-[#F4EFE6]">{realm.name}</p>
                  <p className="mt-2 text-xs tracking-[0.24em] text-[#D4B278]">{realm.motto}</p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/55 to-transparent p-5">
                <div className="font-mono-sc text-[10px] tracking-[0.22em] text-[#D4B278]">
                  {realm.accessionCode}
                </div>
              </div>
            </div>

            <dl className="mt-6 divide-y divide-[#D4B278]/15 border-y border-[#D4B278]/15 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <dt className="tracking-[0.16em] text-[#F4EFE6]/55">断代跨度</dt>
                <dd className="text-[#F4EFE6]/90">{realm.dynastySpan}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="tracking-[0.16em] text-[#F4EFE6]/55">代表传统色</dt>
                <dd className="inline-flex items-center gap-2 font-mono-sc text-[#F4EFE6]/90">
                  <span
                    className="inline-block h-2.5 w-2.5 border border-white/25"
                    style={{ backgroundColor: realm.color }}
                  />
                  {realm.color}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="tracking-[0.16em] text-[#F4EFE6]/55">本境篆印</dt>
                <dd className={isSealUnlocked ? 'text-[#E14A42]' : 'text-[#D4B278]/75'}>
                  {isSealUnlocked ? `已获【${realm.sealChar}】朱砂印` : '完成上方互动即可解锁'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right 3 Sub-Exhibition Curatorial Dossiers */}
          <div className="flex flex-col justify-between lg:col-span-8">
            <div>
              <div className="mb-3 text-xs tracking-[0.24em] text-[#F4EFE6]/55">
                专题分支 · SELECT SUB-EXHIBITION
              </div>
              <div className="flex flex-wrap gap-3">
                {realm.subs.map((sub, idx) => {
                  const active = sub === dossier.title;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => onSelectSub(sub)}
                      className={`whitespace-nowrap border px-5 py-2.5 text-sm tracking-[0.18em] transition-colors ${
                        active
                          ? 'border-[#D4B278] bg-[#D4B278]/15 text-[#F4EFE6]'
                          : 'border-[#F4EFE6]/15 bg-transparent text-[#F4EFE6]/65 hover:border-[#D4B278]/50 hover:text-[#F4EFE6]'
                      }`}
                    >
                      <span className="mr-2 font-mono-sc text-[11px] text-[#D4B278]">
                        0{idx + 1}
                      </span>
                      {sub}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 border border-[#D4B278]/20 bg-[#12100E] p-7">
                <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#D4B278]/15 pb-4">
                  <h2 className="text-2xl font-normal tracking-[0.2em] text-[#F4EFE6]">
                    {dossier.title}
                  </h2>
                  <span className="font-mono-sc text-xs tracking-[0.16em] text-[#D4B278]">
                    {dossier.era}
                  </span>
                </div>

                <p className="mt-4 text-[15px] leading-8 text-[#F4EFE6]/82">{dossier.summary}</p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {dossier.keyElements.map((item, i) => (
                    <div
                      key={item}
                      className="flex items-start gap-3 border border-[#F4EFE6]/10 bg-[#0B0A09] px-4 py-3 text-sm text-[#F4EFE6]/85"
                    >
                      <span className="font-mono-sc text-xs text-[#D4B278]">0{i + 1}.</span>
                      <span className="leading-6 tracking-[0.04em]">{item}</span>
                    </div>
                  ))}
                </div>

                <blockquote className="mt-7 border-y border-[#D4B278]/20 py-4 text-sm leading-8 tracking-[0.06em] text-[#D4B278]/92">
                  「 {dossier.curatorialNote} 」
                </blockquote>
              </div>
            </div>

            {/* Bottom Eight-Realm Quick Switcher */}
            <div className="mt-8 border-t border-[#D4B278]/20 pt-5">
              <div className="mb-3 flex items-center gap-2 text-xs tracking-[0.22em] text-[#F4EFE6]/50">
                <Compass className="h-3.5 w-3.5 text-[#D4B278]" />
                <span>切换其余八境展厅</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {REALMS.map((r) => {
                  const isCurrent = r.code === realm.code;
                  const rUnlocked = unlockedSeals.includes(r.code);
                  return (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => onSwitchRealm(r)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-3.5 py-2 text-xs tracking-[0.18em] transition-colors ${
                        isCurrent
                          ? 'border-[#D4B278] text-[#D4B278]'
                          : 'border-[#F4EFE6]/12 text-[#F4EFE6]/65 hover:border-[#D4B278]/50 hover:text-[#F4EFE6]'
                      }`}
                    >
                      <span className="font-mono-sc text-[10px] opacity-70">{r.id}</span>
                      <span>{r.name}</span>
                      {rUnlocked && (
                        <span className="text-[10px] text-[#E14A42]" title="已解锁篆印">
                          印
                        </span>
                      )}
                      {!isCurrent && <ArrowUpRight className="h-3 w-3 opacity-60" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
