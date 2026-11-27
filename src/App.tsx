import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Gamepad2,
  Hand,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Star,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AccidentModal } from './components/AccidentModal';
import { Minimap } from './components/Minimap';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { SafetyHandbookModal } from './components/SafetyHandbookModal';
import { TouchControls } from './components/TouchControls';
import { CAMPUS_NPCS, NPC_MAP } from './data/npcs';
import {
  SAFETY_SCENARIOS,
  SCENARIO_MAP,
  ScenarioId,
} from './data/scenarios';
import { soundEngine } from './game/audio';
import { CampusGameEngine, HudSnapshot } from './game/engine';

type ScreenState =
  | 'title'
  | 'playing'
  | 'accident'
  | 'dialogue'
  | 'handbook'
  | 'paused'
  | 'victory';

interface ActiveIncident {
  scenarioId: ScenarioId;
  triggerMode: 'accident' | 'inspect';
  accidentCause?: string;
}

const INITIAL_HUD: HudSnapshot = {
  zoneName: '안전학교 운동장',
  floor: 1,
  hp: 100,
  stamina: 100,
  alertStars: 0,
  warningMessage: null,
  nearbyScenarioId: null,
  nearbyNpcId: null,
  playerX: 0,
  playerZ: 14.5,
  playerYaw: Math.PI,
  cameraYaw: 0,
  isSprinting: false,
  activeWaypointId: 'hallway',
  waypointDistance: 15,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CampusGameEngine | null>(null);

  const [screen, setScreen] = useState<ScreenState>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [completedIds, setCompletedIds] = useState<ScenarioId[]>([]);
  const [score, setScore] = useState(0);
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [zoomMode, setZoomMode] = useState<'wide' | 'close'>('wide');
  const [touchMode, setTouchMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || window.innerWidth < 820;
  });

  const [activeIncident, setActiveIncident] = useState<ActiveIncident | null>(
    null,
  );
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [chattedNpcIds, setChattedNpcIds] = useState<string[]>([]);
  const [missionBanner, setMissionBanner] = useState<{
    title: string;
    points: number;
  } | null>(null);

  const screenRef = useRef<ScreenState>(screen);
  screenRef.current = screen;

  const completedRef = useRef<ScenarioId[]>(completedIds);
  completedRef.current = completedIds;

  // Mount Three.js WebGL2 engine ONCE in isolated container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new CampusGameEngine(container, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onTriggerScenario: (scenarioId, triggerMode, accidentCause) => {
        setActiveIncident({ scenarioId, triggerMode, accidentCause });
        setScreen('accident');
        engine.setMode('modal');
      },
      onTalkNpc: (npcId) => {
        const npc = NPC_MAP[npcId];
        if (npc?.healsPlayer) {
          engine.healPlayerFull();
        }
        setActiveNpcId(npcId);
        setScreen('dialogue');
        engine.setMode('modal');
      },
      onContextLost: () => {
        setContextLost(true);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keep engine mode synced with React screen state
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (screen === 'title') engine.setMode('title');
    else if (screen === 'playing') engine.setMode('playing');
    else if (screen === 'paused') engine.setMode('paused');
    else if (screen === 'victory') engine.setMode('victory');
    else engine.setMode('modal');
  }, [screen]);

  // Global keyboard shortcuts (Enter/Space on Title, Esc Pause, M Handbook)
  const startPatrol = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    setScreen('playing');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const current = screenRef.current;
      if (current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startPatrol();
        return;
      }
      if (e.code === 'Escape') {
        if (current === 'playing') {
          soundEngine.playUiClick();
          setScreen('paused');
        } else if (
          current === 'paused' ||
          current === 'handbook' ||
          current === 'dialogue'
        ) {
          soundEngine.playUiClick();
          setActiveNpcId(null);
          setScreen('playing');
        }
      } else if (e.code === 'KeyM') {
        if (current === 'playing') {
          soundEngine.playUiClick();
          setScreen('handbook');
        } else if (current === 'handbook') {
          soundEngine.playUiClick();
          setScreen('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [startPatrol]);

  // Auto-hide mission passed banner
  useEffect(() => {
    if (!missionBanner) return;
    const timer = window.setTimeout(() => setMissionBanner(null), 3200);
    return () => window.clearTimeout(timer);
  }, [missionBanner]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) soundEngine.playUiClick();
  };

  const handleCompleteScenario = (bonusPoints: number) => {
    if (!activeIncident) return;
    const sc = SCENARIO_MAP[activeIncident.scenarioId];
    const alreadyDone = completedIds.includes(sc.id);
    const earned = alreadyDone ? 50 : sc.rewardPoints + bonusPoints;

    const nextCompleted = alreadyDone
      ? completedIds
      : [...completedIds, sc.id];

    setCompletedIds(nextCompleted);
    setScore((prev) => prev + earned);
    engineRef.current?.markScenarioCompleted(sc.id);
    setActiveIncident(null);
    setMissionBanner({ title: `${sc.badgeName} 획득!`, points: earned });

    if (!alreadyDone && nextCompleted.length === SAFETY_SCENARIOS.length) {
      setScreen('victory');
    } else {
      setScreen('playing');
    }
  };

  const handleFinishNpcChat = (npcId: string, earnedBonus: boolean) => {
    if (earnedBonus && !chattedNpcIds.includes(npcId)) {
      const npc = NPC_MAP[npcId];
      setChattedNpcIds((prev) => [...prev, npcId]);
      setScore((prev) => prev + 30);
      if (npc) {
        setMissionBanner({
          title: `${npc.name}과 소통 완료!`,
          points: 30,
        });
      }
    }
    setActiveNpcId(null);
    setScreen('playing');
  };

  const handleResetGame = () => {
    soundEngine.playUiClick();
    setCompletedIds([]);
    setChattedNpcIds([]);
    setScore(0);
    setActiveIncident(null);
    setActiveNpcId(null);
    setMissionBanner(null);
    setZoomMode('wide');
    engineRef.current?.resetFullGame();
    setScreen('playing');
  };

  const nearbyScenario = hud.nearbyScenarioId
    ? SCENARIO_MAP[hud.nearbyScenarioId]
    : null;
  const nearbyNpc = hud.nearbyNpcId ? NPC_MAP[hud.nearbyNpcId] : null;
  const activeWaypoint = hud.activeWaypointId
    ? SCENARIO_MAP[hud.activeWaypointId]
    : null;

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      {/* Isolated WebGL2 3D Viewport Container */}
      <div
        ref={mountRef}
        className="game-viewport absolute inset-0 h-full w-full"
      />

      {/* WebGL Context Lost Graceful Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center">
          <div className="max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
            <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className="font-display mt-3 text-2xl text-white">
              그래픽 컨텍스트가 중단되었습니다
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              기기의 WebGL2 그래픽 메모리가 초기화되었습니다. 페이지를 새로고침하면
              캠퍼스 안전 체험을 다시 시작할 수 있습니다.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950"
            >
              다시 불러오기
            </button>
          </div>
        </div>
      )}

      {/* =======================================================
          TITLE SCREEN (Live 3D Campus Pan + Custom SVG Lockup)
          ======================================================= */}
      {screen === 'title' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex flex-col justify-between bg-gradient-to-r from-slate-950/88 via-slate-950/48 to-transparent p-6 sm:p-10 lg:p-14">
          {/* Top Quiet Context Line */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <span>안전학교 프로젝트 3D 캠퍼스</span>
              <span aria-hidden="true">·</span>
              <span>사고 간접 체험 · NPC 대화 및 응급 대처 교육</span>
            </div>
            <button
              type="button"
              onClick={handleToggleMute}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/85 text-slate-100 hover:border-amber-400"
              aria-label={muted ? '소리 켜기' : '음소거'}
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
          </div>

          {/* Center-Left Hero Title Lockup over Calm Scrim */}
          <div className="my-auto max-w-xl">
            {/* Bespoke Inline SVG Safety Patrol Crest */}
            <svg
              viewBox="0 0 360 72"
              className="mb-4 h-14 w-auto sm:h-16"
              aria-hidden="true"
            >
              <g>
                <path
                  d="M32 6 L58 16 L54 44 C52 56 42 63 32 67 C22 63 12 56 10 44 L6 16 Z"
                  fill="#F59E0B"
                  stroke="#0F172A"
                  strokeWidth="3"
                />
                <path
                  d="M32 13 L50 20 L47 42 C45.5 50 39 55 32 58 C25 55 18.5 50 17 42 L14 20 Z"
                  fill="#0F172A"
                />
                <path
                  d="M29 24 H35 V33 H44 V39 H35 V48 H29 V39 H20 V33 H29 Z"
                  fill="#FACC15"
                />
              </g>
              <text
                x="74"
                y="32"
                fill="#FACC15"
                fontFamily="Do Hyeon, Noto Sans KR, sans-serif"
                fontSize="24"
                letterSpacing="2"
              >
                CAMPUS SAFETY PATROL
              </text>
              <text
                x="74"
                y="56"
                fill="#E2E8F0"
                fontFamily="Noto Sans KR, sans-serif"
                fontSize="14"
                fontWeight="700"
              >
                학생 안전 순찰대 · 40대 학교 안전사고 체험
              </text>
            </svg>

            <h1 className="font-display text-4xl leading-tight text-white drop-shadow sm:text-6xl">
              학교 안전 수호대
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-200 sm:text-base">
              교실·복도·계단·화장실·급식실·과학실·체육관·놀이터·2층 구역·정문
              스쿨존까지! 캠퍼스 곳곳의 선생님·친구들과 대화하고 40가지 학교
              안전사고를 체험하며 올바른 대처법을 마스터하세요.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={startPatrol}
                className="inline-flex min-h-[52px] items-center gap-2.5 rounded-xl bg-amber-400 px-7 py-3.5 text-base font-extrabold text-slate-950 shadow-lg transition-transform hover:bg-amber-300 active:scale-95"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>순찰 시작하기</span>
              </button>
            </div>
          </div>

          {/* Single Flat Control-Hint Footer Line */}
          <div className="text-xs font-medium text-slate-300">
            {touchMode
              ? '왼쪽 조이스틱 이동 · 오른쪽 화면 드래그 시점 회전 · 버튼으로 달리기·점프·상호작용'
              : 'WASD 이동 · Shift 달리기 · 화면 드래그 시점 회전 · Space 점프 · F 상호작용 · M 안전수첩 · Esc 일시정지'}
          </div>
        </div>
      )}

      {/* =======================================================
          IN-GAME GTA-STYLE HUD (Low-Occlusion, Pointer-Events-None)
          ======================================================= */}
      {screen === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-20">
          {/* Top Bar Perimeter: Left Tools & Right GTA Score/Stars */}
          <div className="flex items-start justify-between gap-3 p-3 sm:p-4">
            {/* Top-Left Compact Controls (+ Compact Minimap on Mobile) */}
            <div className="flex flex-col gap-2">
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setScreen('handbook');
                  }}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-1.5 text-xs font-bold text-slate-100 hover:border-amber-400"
                >
                  <BookOpen className="h-4 w-4 text-amber-400" />
                  <span className="whitespace-nowrap">안전 수첩</span>
                  <span className="font-mono-num text-emerald-400">
                    {completedIds.length}/{SAFETY_SCENARIOS.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/90 text-slate-200 hover:border-amber-400"
                  aria-label={muted ? '소리 켜기' : '음소거'}
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setTouchMode((v) => !v);
                  }}
                  title="모바일 터치 조작 켜기/끄기"
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
                    touchMode
                      ? 'border-amber-400 bg-amber-400 text-slate-950'
                      : 'border-slate-700 bg-slate-950/90 text-slate-200 hover:border-amber-400'
                  }`}
                  aria-label="터치 패드 전환"
                >
                  <Gamepad2 className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    const next = engineRef.current?.toggleCameraZoom();
                    if (next) setZoomMode(next);
                  }}
                  title={zoomMode === 'wide' ? '가까이 보기' : '한눈에 보기 (넓은 시점)'}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 text-xs font-bold text-slate-200 hover:border-amber-400"
                  aria-label="시점 거리 전환"
                >
                  {zoomMode === 'wide' ? (
                    <ZoomIn className="h-4 w-4 text-amber-400" />
                  ) : (
                    <ZoomOut className="h-4 w-4 text-amber-400" />
                  )}
                  <span className="hidden whitespace-nowrap sm:inline">
                    {zoomMode === 'wide' ? '넓은 시점' : '가까이'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    engineRef.current?.resetCameraBehindPlayer();
                  }}
                  title="시점 정면 초기화"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/90 text-slate-200 hover:border-amber-400"
                  aria-label="시점 초기화"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setScreen('paused');
                  }}
                  title="일시정지 (Esc)"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/90 text-slate-200 hover:border-amber-400"
                  aria-label="일시정지"
                >
                  <Pause className="h-4 w-4" />
                </button>
              </div>

              {/* On mobile touch mode, place compact radar neatly under top-left bar so left thumb joystick stays 100% clear */}
              {touchMode && (
                <div className="origin-top-left scale-90">
                  <Minimap
                    playerX={hud.playerX}
                    playerZ={hud.playerZ}
                    playerYaw={hud.playerYaw}
                    hp={hud.hp}
                    stamina={hud.stamina}
                    floor={hud.floor}
                    zoneName={hud.zoneName}
                    completedIds={completedIds}
                    activeWaypointId={hud.activeWaypointId}
                    onOpenHandbook={() => {
                      soundEngine.playUiClick();
                      setScreen('handbook');
                    }}
                  />
                </div>
              )}
            </div>

            {/* Top-Right GTA Score + Danger Alert Stars + Waypoint Distance */}
            <div className="flex flex-col items-end gap-1.5 text-right">
              <div className="rounded-lg border border-slate-700/90 bg-slate-950/90 px-3.5 py-2 shadow-lg">
                <div className="font-mono-num text-xl font-bold leading-none text-emerald-400 sm:text-2xl">
                  {score.toLocaleString()} <span className="text-xs text-emerald-300">PT</span>
                </div>

                {/* GTA-Style Danger Alert Stars (위험 경보 등급) */}
                <div
                  className="mt-1.5 flex items-center justify-end gap-1"
                  aria-label={`위험 경보 ${hud.alertStars}단계`}
                >
                  <span className="mr-1 text-[10px] font-semibold text-slate-400">
                    위험경보
                  </span>
                  {[1, 2, 3].map((starIdx) => {
                    const active = hud.alertStars >= starIdx;
                    return (
                      <Star
                        key={starIdx}
                        className={`h-4 w-4 ${
                          active
                            ? 'fill-rose-500 text-rose-400'
                            : 'fill-slate-800 text-slate-600'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Active Objective Waypoint Readout (shows stair prompt when target is on another floor!) */}
              {activeWaypoint && !completedIds.includes(activeWaypoint.id) && (
                <div className="rounded-md border border-slate-800 bg-slate-950/90 px-3 py-1.5 text-xs text-slate-200">
                  <span className="font-bold text-amber-400">다음 목표</span>
                  <span className="mx-1.5 text-slate-500">·</span>
                  <span className="font-semibold">{activeWaypoint.shortTitle}</span>
                  <span className="mx-1.5 text-slate-500">·</span>
                  <span className="font-mono-num text-slate-300">
                    {activeWaypoint.floor !== hud.floor
                      ? `${activeWaypoint.floor}F (계단 이동)`
                      : `${activeWaypoint.floor}F · ${hud.waypointDistance ?? 0}m`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Top-Center Live Warning Telegraph (when running on stairs / hallway / wet puddle) */}
          {hud.warningMessage && (
            <div className="fixed inset-x-0 top-20 z-30 flex justify-center px-4">
              <div className="animate-banner-drop flex items-center gap-2 rounded-lg border border-rose-400 bg-rose-950/95 px-4 py-2.5 text-sm font-bold text-rose-100 shadow-xl">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                <span>{hud.warningMessage}</span>
              </div>
            </div>
          )}

          {/* Mission Passed GTA-Style Toast Banner */}
          {missionBanner && !hud.warningMessage && (
            <div className="fixed inset-x-0 top-20 z-30 flex justify-center px-4">
              <div className="animate-banner-drop rounded-xl border-2 border-amber-400 bg-slate-950/95 px-6 py-3 text-center shadow-2xl">
                <div className="font-display text-lg tracking-wide text-amber-400 sm:text-xl">
                  MISSION PASSED · {missionBanner.title}
                </div>
                <div className="font-mono-num mt-0.5 text-sm font-bold text-emerald-400">
                  안전 점수 +{missionBanner.points} PT
                </div>
              </div>
            </div>
          )}

          {/* Desktop Bottom-Left GTA Radar Minimap */}
          {!touchMode && (
            <div className="fixed bottom-4 left-4 z-20">
              <Minimap
                playerX={hud.playerX}
                playerZ={hud.playerZ}
                playerYaw={hud.playerYaw}
                hp={hud.hp}
                stamina={hud.stamina}
                floor={hud.floor}
                zoneName={hud.zoneName}
                completedIds={completedIds}
                activeWaypointId={hud.activeWaypointId}
                onOpenHandbook={() => {
                  soundEngine.playUiClick();
                  setScreen('handbook');
                }}
              />
            </div>
          )}

          {/* Bottom-Center Contextual Interaction Prompt (Scenario OR Story NPC!) */}
          {(nearbyScenario || nearbyNpc) && (
            <div
              className={`fixed inset-x-0 z-20 flex justify-center px-4 ${
                touchMode ? 'bottom-36' : 'bottom-6'
              }`}
            >
              {nearbyScenario ? (
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerInteract()}
                  className="pointer-events-auto animate-banner-drop flex min-h-[46px] items-center gap-2.5 rounded-xl border-2 border-amber-400 bg-slate-950/95 px-5 py-2.5 text-sm font-bold text-white shadow-xl hover:bg-slate-900"
                >
                  <span className="font-mono-num rounded bg-amber-400 px-2 py-0.5 text-xs font-extrabold text-slate-950">
                    {touchMode ? '터치' : 'F'}
                  </span>
                  <Hand className="h-4 w-4 text-amber-300" />
                  <span>{nearbyScenario.promptHint}</span>
                </button>
              ) : nearbyNpc ? (
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerInteract()}
                  className="pointer-events-auto animate-banner-drop flex min-h-[46px] items-center gap-2.5 rounded-xl border-2 border-sky-400 bg-slate-950/95 px-5 py-2.5 text-sm font-bold text-white shadow-xl hover:bg-slate-900"
                >
                  <span className="font-mono-num rounded bg-sky-400 px-2 py-0.5 text-xs font-extrabold text-slate-950">
                    {touchMode ? '터치' : 'F'}
                  </span>
                  <MessageCircle className="h-4 w-4 text-sky-300" />
                  <span>{nearbyNpc.name}과 대화하기</span>
                </button>
              ) : null}
            </div>
          )}

          {/* Desktop Subtle Bottom-Right Control Reminder */}
          {!touchMode && !nearbyScenario && !nearbyNpc && (
            <div className="fixed right-4 bottom-4 rounded-md border border-slate-800 bg-slate-950/85 px-3 py-1.5 text-[11px] text-slate-300">
              WASD 이동 · Shift 달리기 · 드래그 회전 · 휠 줌 · F 대화/확인 · M 안전수첩
            </div>
          )}

          {/* Mobile Touch Virtual Joystick & Buttons */}
          {touchMode && (
            <TouchControls
              onJoystickMove={(x, y) =>
                engineRef.current?.setTouchJoystick(x, y)
              }
              onSprintChange={(s) => engineRef.current?.setTouchSprint(s)}
              onJump={() => engineRef.current?.triggerJump()}
              onInteract={() => engineRef.current?.triggerInteract()}
              canInteract={Boolean(nearbyScenario || nearbyNpc)}
              interactLabel={
                nearbyScenario?.shortTitle ??
                (nearbyNpc ? `${nearbyNpc.role} 대화` : null)
              }
            />
          )}
        </div>
      )}

      {/* =======================================================
          ACCIDENT EXPERIENCE & SAFETY EDUCATION MODAL
          ======================================================= */}
      {screen === 'accident' && activeIncident && (
        <AccidentModal
          scenario={SCENARIO_MAP[activeIncident.scenarioId]}
          triggerMode={activeIncident.triggerMode}
          accidentCause={activeIncident.accidentCause}
          alreadyCompleted={completedIds.includes(activeIncident.scenarioId)}
          onComplete={handleCompleteScenario}
          onClose={() => {
            setActiveIncident(null);
            setScreen('playing');
          }}
        />
      )}

      {/* =======================================================
          INTERACTIVE CAMPUS NPC DIALOGUE PANEL
          ======================================================= */}
      {screen === 'dialogue' && activeNpcId && NPC_MAP[activeNpcId] && (
        <NpcDialogueModal
          npc={NPC_MAP[activeNpcId]}
          completedScenarioIds={completedIds}
          alreadyChatted={chattedNpcIds.includes(activeNpcId)}
          onSetWaypoint={(scenarioId) =>
            engineRef.current?.setWaypoint(scenarioId)
          }
          onFinishChat={handleFinishNpcChat}
        />
      )}

      {/* =======================================================
          SAFETY HANDBOOK / CAMPUS MISSION MAP MODAL
          ======================================================= */}
      {screen === 'handbook' && (
        <SafetyHandbookModal
          completedIds={completedIds}
          activeWaypointId={hud.activeWaypointId}
          score={score}
          onSelectWaypoint={(id) => engineRef.current?.setWaypoint(id)}
          onTeleportToScenario={(id) =>
            engineRef.current?.teleportNearScenario(id)
          }
          onReviewScenario={(id) => {
            setActiveIncident({ scenarioId: id, triggerMode: 'inspect' });
            setScreen('accident');
          }}
          onClose={() => setScreen('playing')}
        />
      )}

      {/* =======================================================
          PAUSE MODAL
          ======================================================= */}
      {screen === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl">
            <h2 className="font-display text-2xl text-white">순찰 일시정지</h2>
            <p className="mt-1 text-xs text-slate-400">
              해결한 사고 구역 {completedIds.length} / {SAFETY_SCENARIOS.length} ·
              대화한 캠퍼스 인물 {chattedNpcIds.length} / {CAMPUS_NPCS.length} ·
              현재 점수 {score.toLocaleString()} PT
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setScreen('playing');
                }}
                className="min-h-[44px] rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
              >
                계속 순찰하기
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setScreen('handbook');
                }}
                className="min-h-[44px] rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-100 hover:bg-slate-700"
              >
                안전 수첩 · 지도 열기
              </button>
              <button
                type="button"
                onClick={handleResetGame}
                className="min-h-[44px] rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-sm font-bold text-rose-200 hover:bg-rose-950/70"
              >
                처음부터 다시 체험하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================
          VICTORY MODAL (ALL 40 SAFETY BADGES EARNED!)
          ======================================================= */}
      {screen === 'victory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/88 p-4">
          <div className="edu-scroll max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border-2 border-amber-400/70 bg-slate-900 p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center gap-3">
              <Award className="h-10 w-10 shrink-0 text-amber-400" />
              <div>
                <div className="text-xs font-bold text-emerald-400">
                  모든 캠퍼스 안전 교육 완료
                </div>
                <h2 className="font-display text-2xl text-white sm:text-3xl">
                  안전학교 프로젝트 안전 마스터!
                </h2>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              학교 안팎에서 일어날 수 있는 40가지 안전사고의 위험성을 모두
              체험하고 올바른 응급 대처법과 예방 수칙을 완벽하게 익혔습니다.
            </p>

            <div className="mt-4 flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-4 py-3">
              <span className="text-sm font-semibold text-slate-300">
                최종 안전 수호 점수
              </span>
              <span className="font-mono-num text-2xl font-bold text-amber-400">
                {score.toLocaleString()} PT
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SAFETY_SCENARIOS.map((sc) => (
                <div
                  key={sc.id}
                  className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-2.5 text-xs font-bold text-emerald-200"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span className="truncate">{sc.badgeName}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={handleResetGame}
                className="min-h-[44px] rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-100 hover:bg-slate-700"
              >
                처음부터 다시하기
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setScreen('playing');
                }}
                className="min-h-[44px] rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
              >
                캠퍼스 자유 순찰 계속하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
