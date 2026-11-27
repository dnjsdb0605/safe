import React, { useRef, useState } from 'react';
import { ArrowUp, Footprints, Hand } from 'lucide-react';

interface TouchControlsProps {
  onJoystickMove: (x: number, y: number) => void;
  onSprintChange: (sprinting: boolean) => void;
  onJump: () => void;
  onInteract: () => void;
  canInteract: boolean;
  interactLabel: string | null;
}

export function TouchControls({
  onJoystickMove,
  onSprintChange,
  onJump,
  onInteract,
  canInteract,
  interactLabel,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);

  const maxRadius = 40;

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onJoystickMove(dx / maxRadius, dy / maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerId.current) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerId.current) return;
    e.stopPropagation();
    activePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const toggleSprint = (e: React.PointerEvent) => {
    e.stopPropagation();
    const next = !sprintLocked;
    setSprintLocked(next);
    onSprintChange(next);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-5 sm:px-6 sm:pb-6">
      {/* Left Thumb Virtual Joystick */}
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="pointer-events-auto relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-slate-500/70 bg-slate-950/70 shadow-xl"
        aria-label="이동 조이스틱"
      >
        <div className="h-14 w-14 rounded-full border border-slate-600/50" />
        <div
          className="absolute h-12 w-12 rounded-full border-2 border-amber-300 bg-amber-400/90 shadow-md"
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        />
      </div>

      {/* Right Thumb Action Buttons */}
      <div className="pointer-events-auto flex items-end gap-3">
        {canInteract && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className="flex h-16 min-w-[76px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-amber-300 bg-amber-500 px-3 text-slate-950 shadow-lg active:scale-95"
          >
            <Hand className="h-5 w-5" />
            <span className="text-[11px] font-extrabold whitespace-nowrap">
              {interactLabel ?? '확인하기'}
            </span>
          </button>
        )}

        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onPointerDown={toggleSprint}
            className={`flex h-13 w-13 flex-col items-center justify-center rounded-full border-2 shadow-lg transition-transform active:scale-95 ${
              sprintLocked
                ? 'border-orange-300 bg-orange-500 text-slate-950'
                : 'border-slate-500/80 bg-slate-950/85 text-slate-100'
            }`}
            aria-label="달리기 전환"
          >
            <Footprints className="h-4 w-4" />
            <span className="text-[10px] font-bold">
              {sprintLocked ? '뛰는중' : '달리기'}
            </span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-slate-500/80 bg-slate-950/85 text-slate-100 shadow-lg active:scale-95"
            aria-label="점프"
          >
            <ArrowUp className="h-5 w-5" />
            <span className="text-[10px] font-bold">점프</span>
          </button>
        </div>
      </div>
    </div>
  );
}
