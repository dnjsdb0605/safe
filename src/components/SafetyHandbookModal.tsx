import { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  MapPin,
  Navigation,
  Shield,
  X,
} from 'lucide-react';
import {
  SAFETY_SCENARIOS,
  ScenarioCategory,
  ScenarioId,
} from '../data/scenarios';
import { soundEngine } from '../game/audio';

interface SafetyHandbookModalProps {
  completedIds: ScenarioId[];
  activeWaypointId: ScenarioId | null;
  score: number;
  onSelectWaypoint: (id: ScenarioId) => void;
  onTeleportToScenario: (id: ScenarioId) => void;
  onReviewScenario: (id: ScenarioId) => void;
  onClose: () => void;
}

type FilterKey = 'all' | 'todo' | 'floor2' | ScenarioCategory;

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: '전체 (40)' },
  { key: 'todo', label: '미완료' },
  { key: 'stairs_hall', label: '계단·복도' },
  { key: 'outdoor_gym', label: '운동장·체육' },
  { key: 'restroom_nurse', label: '화장실·보건' },
  { key: 'classroom', label: '1층 교실' },
  { key: 'cafeteria', label: '급식실' },
  { key: 'science_lab', label: '과학실' },
  { key: 'floor2', label: '2층 구역' },
  { key: 'school_zone', label: '정문·통학로' },
];

export function SafetyHandbookModal({
  completedIds,
  activeWaypointId,
  score,
  onSelectWaypoint,
  onTeleportToScenario,
  onReviewScenario,
  onClose,
}: SafetyHandbookModalProps) {
  const [filter, setFilter] = useState<FilterKey>('all');

  const filtered = SAFETY_SCENARIOS.filter((sc) => {
    if (filter === 'all') return true;
    if (filter === 'todo') return !completedIds.includes(sc.id);
    if (filter === 'floor2') return sc.floor === 2;
    return sc.category === filter;
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-3 sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-4">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-amber-400" />
            <div>
              <h2 className="font-display text-xl text-white sm:text-2xl">
                캠퍼스 안전 수첩 · 40대 사고 체험 지도
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>
                  해결한 사고 구역{' '}
                  <strong className="font-mono-num text-emerald-400">
                    {completedIds.length} / {SAFETY_SCENARIOS.length}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  안전 점수{' '}
                  <strong className="font-mono-num text-amber-400">
                    {score.toLocaleString()} PT
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
            aria-label="안전 수첩 닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Zone & Floor Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-slate-950/70 px-4 py-2.5">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setFilter(tab.key);
                }}
                className={`rounded-md px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Mission Grid */}
        <div className="edu-scroll grid gap-3 overflow-y-auto p-4 sm:grid-cols-2 lg:grid-cols-3 sm:p-5">
          {filtered.map((sc) => {
            const done = completedIds.includes(sc.id);
            const isTarget = activeWaypointId === sc.id;

            return (
              <div
                key={sc.id}
                className={`flex flex-col justify-between rounded-lg border p-3.5 transition-colors ${
                  done
                    ? 'border-emerald-500/35 bg-emerald-950/20'
                    : isTarget
                      ? 'border-amber-400/70 bg-slate-800/80'
                      : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5 truncate">
                      <span
                        className="font-mono-num font-bold"
                        style={{ color: done ? '#34d399' : sc.accentColor }}
                      >
                        {sc.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">
                        {sc.zoneName} ({sc.floor}F)
                      </span>
                    </div>
                    {done && (
                      <span className="inline-flex shrink-0 items-center gap-1 font-bold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        완료
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 text-sm font-bold leading-snug text-white">
                    {sc.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {sc.injuryRisk}
                  </p>
                </div>

                <div className="mt-3.5 flex items-center gap-2">
                  {!done ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onSelectWaypoint(sc.id);
                          onClose();
                        }}
                        className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-100 hover:border-amber-400 hover:text-amber-300"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        <span>안내</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onTeleportToScenario(sc.id);
                          onClose();
                        }}
                        className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-md bg-amber-400 px-2.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>바로 이동</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onReviewScenario(sc.id);
                      }}
                      className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-900/60"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>안전 수칙 복습 ({sc.badgeName})</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
