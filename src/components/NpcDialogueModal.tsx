import { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  HeartPulse,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { CampusNpc, NpcAvatarType, NpcDialogueChoice } from '../data/npcs';
import { SCENARIO_MAP, ScenarioId } from '../data/scenarios';
import { soundEngine } from '../game/audio';

interface NpcDialogueModalProps {
  npc: CampusNpc;
  completedScenarioIds: ScenarioId[];
  alreadyChatted: boolean;
  onSetWaypoint: (scenarioId: ScenarioId) => void;
  onFinishChat: (npcId: string, earnedBonus: boolean) => void;
}

function NpcPortraitSvg({
  type,
  accent,
}: {
  type: NpcAvatarType;
  accent: string;
}) {
  const hairColor =
    type === 'principal'
      ? '#94A3B8'
      : type === 'guard'
        ? '#64748B'
        : type === 'kid'
          ? '#78350F'
          : '#1E293B';

  const shirtColor =
    type === 'nurse'
      ? '#F8FAFC'
      : type === 'nutritionist'
        ? '#FEF3C7'
        : type === 'guard'
          ? '#EAB308'
          : type === 'pe'
            ? '#0F766E'
            : type === 'science'
              ? '#E2E8F0'
              : accent;

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-14 w-14 shrink-0 rounded-xl border-2 bg-slate-950"
      style={{ borderColor: accent }}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="10" fill="#0F172A" />
      <circle cx="32" cy="30" r="24" fill={accent} opacity="0.16" />

      {/* Shoulders */}
      <path
        d="M12 64 C14 48, 22 44, 32 44 C42 44, 50 48, 52 64 Z"
        fill={shirtColor}
      />

      {/* Neck & Face */}
      <rect x="28" y="38" width="8" height="8" rx="3" fill="#F7D6BF" />
      <circle cx="32" cy="28" r="13" fill="#F7D6BF" />

      {/* Hair */}
      <path
        d="M19 26 C19 16, 45 16, 45 26 C43 21, 38 19, 32 19 C26 19, 21 21, 19 26 Z"
        fill={hairColor}
      />

      {/* Role-specific headgear / details */}
      {type === 'nurse' && (
        <g>
          <rect x="23" y="10" width="18" height="7" rx="2" fill="#FFFFFF" />
          <path d="M31 11.5 H33 V15.5 H31 Z M29.5 13 H34.5 V14.5 H29.5 Z" fill="#EF4444" />
        </g>
      )}
      {type === 'nutritionist' && (
        <path
          d="M21 16 C20 10, 26 9, 28 11 C30 8, 35 8, 37 11 C39 9, 44 10, 43 16 Z"
          fill="#FFFFFF"
        />
      )}
      {type === 'guard' && (
        <g>
          <path d="M20 18 H44 L42 12 H22 Z" fill="#1D4ED8" />
          <rect x="18" y="17" width="28" height="3" rx="1.5" fill="#0F172A" />
        </g>
      )}
      {type === 'artist' && (
        <ellipse cx="34" cy="14" rx="13" ry="5" fill="#BE123C" transform="rotate(-8 34 14)" />
      )}
      {type === 'janitor' && (
        <g>
          <path d="M20 18 H44 L42 13 H22 Z" fill="#0284C7" />
          <rect x="19" y="17" width="26" height="2.5" rx="1" fill="#38BDF8" />
        </g>
      )}

      {/* Eyes & Smile */}
      <circle cx="27" cy="28" r="1.9" fill="#0F172A" />
      <circle cx="37" cy="28" r="1.9" fill="#0F172A" />
      <path
        d="M27.5 34 Q32 37.5 36.5 34"
        fill="none"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Glasses for principal / science / librarian */}
      {(type === 'principal' || type === 'science' || type === 'librarian') && (
        <g stroke="#334155" strokeWidth="1.5" fill="none">
          <rect x="23" y="25" width="7.5" height="5.5" rx="1.5" />
          <rect x="33.5" y="25" width="7.5" height="5.5" rx="1.5" />
          <line x1="30.5" y1="27.5" x2="33.5" y2="27.5" />
        </g>
      )}

      {/* Whistle for PE teacher */}
      {type === 'pe' && (
        <g>
          <path d="M26 45 L32 54 L38 45" fill="none" stroke="#FACC15" strokeWidth="1.8" />
          <circle cx="32" cy="54.5" r="2.8" fill="#E2E8F0" />
        </g>
      )}
    </svg>
  );
}

export function NpcDialogueModal({
  npc,
  completedScenarioIds,
  alreadyChatted,
  onSetWaypoint,
  onFinishChat,
}: NpcDialogueModalProps) {
  const [selectedChoice, setSelectedChoice] = useState<NpcDialogueChoice | null>(
    null,
  );

  const relatedDone = npc.relatedScenarioId
    ? completedScenarioIds.includes(npc.relatedScenarioId)
    : false;

  const greetingText =
    relatedDone && npc.greetingAfterFix ? npc.greetingAfterFix : npc.greeting;

  const suggestedScenario = selectedChoice?.suggestWaypointId
    ? SCENARIO_MAP[selectedChoice.suggestWaypointId]
    : null;
  const suggestedPending =
    suggestedScenario && !completedScenarioIds.includes(suggestedScenario.id);

  const handleSelectChoice = (choice: NpcDialogueChoice) => {
    soundEngine.playUiClick();
    setSelectedChoice(choice);
  };

  const handleClose = () => {
    soundEngine.playUiClick();
    onFinishChat(npc.id, !alreadyChatted);
  };

  const handleAcceptWaypoint = () => {
    if (!suggestedScenario) return;
    soundEngine.playCorrect();
    onSetWaypoint(suggestedScenario.id);
    onFinishChat(npc.id, !alreadyChatted);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-end justify-center bg-slate-950/35 p-3 sm:p-5">
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 bg-slate-900 text-slate-100 shadow-2xl"
        style={{ borderColor: npc.accentColor }}
      >
        {/* Top Situation Context Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-xs text-slate-300">
            <MessageCircle
              className="h-4 w-4 shrink-0"
              style={{ color: npc.accentColor }}
            />
            <span className="font-bold text-white">{npc.zoneLabel}</span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="truncate text-slate-300">{npc.situationDesc}</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white"
            aria-label="대화 닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Portrait + Live Dialogue */}
        <div className="p-4 sm:p-5">
          <div className="flex items-start gap-3.5">
            <NpcPortraitSvg type={npc.avatarType} accent={npc.accentColor} />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl text-white sm:text-2xl">
                  {npc.name}
                </h2>
                <span
                  className="rounded-md px-2 py-0.5 text-[11px] font-bold text-slate-950"
                  style={{ backgroundColor: npc.accentColor }}
                >
                  {npc.role}
                </span>
                {npc.healsPlayer && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-950/60 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                    <HeartPulse className="h-3.5 w-3.5" />
                    안전체력 100% 회복!
                  </span>
                )}
                {!alreadyChatted && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-950/50 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                    <Sparkles className="h-3 w-3" />
                    첫 대화 +30 PT
                  </span>
                )}
              </div>

              {!selectedChoice ? (
                <p className="mt-2.5 rounded-xl border border-slate-800 bg-slate-950/85 p-3.5 text-sm leading-relaxed text-slate-100 sm:text-[15px]">
                  “{greetingText}”
                </p>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  <div className="rounded-lg border border-sky-500/30 bg-sky-950/35 px-3.5 py-2 text-xs text-sky-200 sm:text-sm">
                    <span className="mr-1.5 font-extrabold text-sky-400">
                      나:
                    </span>
                    “{selectedChoice.playerLine}”
                  </div>
                  <p className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 text-sm leading-relaxed text-white sm:text-[15px]">
                    “{selectedChoice.npcReply}”
                  </p>
                  {selectedChoice.tip && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-400/35 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <span>{selectedChoice.tip}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Choices or Follow-Up Actions */}
          {!selectedChoice ? (
            <div className="mt-4 grid grid-cols-1 gap-2">
              {npc.choices.map((choice, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectChoice(choice)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-800/85 px-4 py-2.5 text-left text-sm font-semibold text-slate-100 transition-colors hover:border-amber-400 hover:bg-slate-800"
                >
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-950 text-xs font-bold text-amber-400">
                    {idx + 1}
                  </span>
                  <span>{choice.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setSelectedChoice(null);
                }}
                className="min-h-[42px] rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                다른 질문하기
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {suggestedPending && suggestedScenario && (
                  <button
                    type="button"
                    onClick={handleAcceptWaypoint}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-950/60 px-4 py-2 text-xs font-extrabold text-amber-300 hover:bg-amber-900/70"
                  >
                    <Compass className="h-4 w-4" />
                    <span>
                      「{suggestedScenario.shortTitle}」 구역으로 안내받기
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[42px] rounded-lg bg-amber-400 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  대화 마치고 순찰 계속하기
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
