import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { SafetyScenario } from '../data/scenarios';
import { soundEngine } from '../game/audio';

interface AccidentModalProps {
  scenario: SafetyScenario;
  triggerMode: 'accident' | 'inspect';
  accidentCause?: string;
  alreadyCompleted: boolean;
  onComplete: (bonusPoints: number) => void;
  onClose: () => void;
}

type Stage = 'briefing' | 'emergency' | 'prevention' | 'summary';

export function AccidentModal({
  scenario,
  triggerMode,
  accidentCause,
  alreadyCompleted,
  onComplete,
  onClose,
}: AccidentModalProps) {
  const [stage, setStage] = useState<Stage>('briefing');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);

  const activeQuiz =
    stage === 'emergency'
      ? scenario.emergencyQuiz
      : stage === 'prevention'
        ? scenario.preventionQuiz
        : null;

  const selectedOption =
    activeQuiz && selectedIdx !== null ? activeQuiz.options[selectedIdx] : null;

  const handleSelectOption = (idx: number) => {
    if (!activeQuiz) return;
    if (selectedOption?.isCorrect) return;
    setSelectedIdx(idx);
    const opt = activeQuiz.options[idx];
    if (opt.isCorrect) {
      soundEngine.playCorrect();
    } else {
      setMistakes((m) => m + 1);
      soundEngine.playWrong();
    }
  };

  const handleAdvance = () => {
    soundEngine.playUiClick();
    if (stage === 'briefing') {
      setStage('emergency');
      setSelectedIdx(null);
    } else if (stage === 'emergency') {
      setStage('prevention');
      setSelectedIdx(null);
    } else if (stage === 'prevention') {
      soundEngine.playMissionPassed();
      setStage('summary');
    } else {
      const bonus = mistakes === 0 ? 50 : 0;
      onComplete(bonus);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-3 sm:p-6">
      <div className="animate-banner-drop edu-scroll max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Top Dramatic GTA-Inspired Incident Strip */}
        <div
          className={`flex items-center justify-between border-b px-5 py-4 ${
            triggerMode === 'accident' && stage === 'briefing'
              ? 'border-rose-500/40 bg-rose-950/90'
              : stage === 'summary'
                ? 'border-emerald-500/40 bg-emerald-950/90'
                : 'border-slate-800 bg-slate-950'
          }`}
        >
          <div className="flex items-center gap-3">
            {stage === 'summary' ? (
              <Award className="h-6 w-6 shrink-0 text-amber-400" />
            ) : triggerMode === 'accident' ? (
              <AlertTriangle className="h-6 w-6 shrink-0 text-rose-400" />
            ) : (
              <ShieldAlert className="h-6 w-6 shrink-0 text-amber-400" />
            )}
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span className="font-mono-num font-bold text-amber-400">
                  {scenario.code}
                </span>
                <span aria-hidden="true">·</span>
                <span>{scenario.zoneName}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {triggerMode === 'accident'
                    ? '사고 간접 체험 발생'
                    : '안전 순찰 현장 점검'}
                </span>
              </div>
              <h2 className="font-display mt-0.5 text-xl tracking-wide text-white sm:text-2xl">
                {stage === 'summary'
                  ? '안전 수칙 습득 완료!'
                  : scenario.accidentTitle}
              </h2>
            </div>
          </div>

          {stage === 'briefing' && alreadyCompleted && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              닫기
            </button>
          )}
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-6">
          {/* STAGE 1: BRIEFING */}
          {stage === 'briefing' && (
            <div className="space-y-5">
              <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-4">
                <p className="text-sm font-bold text-amber-300 sm:text-base">
                  {accidentCause ?? scenario.accidentSubtitle}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">
                  {scenario.dangerDescription}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-rose-500/30 bg-rose-950/35 p-3.5">
                  <div className="text-xs font-bold text-rose-300">
                    예상되는 부상 및 피해
                  </div>
                  <div className="mt-1 text-sm font-medium text-rose-100">
                    {scenario.injuryRisk}
                  </div>
                </div>
                <div className="rounded-lg border border-sky-500/30 bg-sky-950/35 p-3.5">
                  <div className="text-xs font-bold text-sky-300">
                    교육 목표
                  </div>
                  <div className="mt-1 text-sm font-medium text-sky-100">
                    사고 발생 시 올바른 응급 대처법과 예방 수칙을 익히고 안전
                    배지를 획득하세요.
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-slate-400">
                  2단계 안전 퀴즈를 통과하면 현장이 안전하게 정리됩니다.
                </span>
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
                >
                  <span>올바른 대처법 배우기</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2 & 3: EMERGENCY & PREVENTION QUIZZES */}
          {(stage === 'emergency' || stage === 'prevention') && activeQuiz && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-bold text-amber-400">
                  {activeQuiz.stepLabel}
                </span>
                <span className="font-mono-num">
                  {stage === 'emergency' ? '1 / 2' : '2 / 2'}
                </span>
              </div>

              <h3 className="text-base font-bold leading-snug text-white sm:text-lg">
                {activeQuiz.question}
              </h3>

              <div className="space-y-2.5">
                {activeQuiz.options.map((opt, idx) => {
                  const isSelected = selectedIdx === idx;
                  let btnStyle =
                    'border-slate-700 bg-slate-800/70 text-slate-100 hover:border-amber-400/70 hover:bg-slate-800';
                  if (isSelected && opt.isCorrect) {
                    btnStyle =
                      'border-emerald-400 bg-emerald-950/80 text-emerald-100';
                  } else if (isSelected && !opt.isCorrect) {
                    btnStyle = 'border-rose-400 bg-rose-950/80 text-rose-100';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`flex min-h-[52px] w-full items-start gap-3 rounded-lg border p-3.5 text-left text-sm leading-relaxed transition-colors ${btnStyle}`}
                    >
                      <span className="font-mono-num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-950/70 text-xs font-bold text-amber-300">
                        {idx + 1}
                      </span>
                      <span className="flex-1 font-medium">{opt.text}</span>
                      {isSelected && opt.isCorrect && (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      )}
                      {isSelected && !opt.isCorrect && (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption && (
                <div
                  className={`rounded-lg border p-3.5 text-sm leading-relaxed ${
                    selectedOption.isCorrect
                      ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-100'
                      : 'border-rose-500/40 bg-rose-950/50 text-rose-100'
                  }`}
                >
                  {selectedOption.feedback}
                </div>
              )}

              <div className="flex items-center justify-end pt-1">
                {selectedOption?.isCorrect ? (
                  <button
                    type="button"
                    onClick={handleAdvance}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
                  >
                    <span>
                      {stage === 'emergency'
                        ? '예방 수칙 확인하기'
                        : '안전 배지 획득하기'}
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">
                    올바른 대처 방법을 선택하면 다음 단계로 진행됩니다.
                  </span>
                )}
              </div>
            </div>
          )}

          {/* STAGE 4: MISSION PASSED & SAFETY CHECKLIST */}
          {stage === 'summary' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-amber-400/40 bg-slate-950 p-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-9 w-9 text-amber-400" />
                  <div>
                    <div className="text-xs text-slate-400">획득한 안전 배지</div>
                    <div className="font-display text-xl text-amber-300">
                      {scenario.badgeName}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">안전 포인트</div>
                  <div className="font-mono-num text-2xl font-bold text-emerald-400">
                    +{alreadyCompleted ? 50 : scenario.rewardPoints + (mistakes === 0 ? 50 : 0)} PT
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 text-sm font-bold text-slate-200">
                  꼭 기억해야 할 핵심 안전 수칙
                </h4>
                <ul className="space-y-2">
                  {scenario.safetyRules.map((rule, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-200"
                    >
                      <span className="font-mono-num font-bold text-emerald-400">
                        0{i + 1}.
                      </span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleAdvance}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-amber-400 px-6 py-2.5 text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
                >
                  <span>캠퍼스 순찰 계속하기</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
