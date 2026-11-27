import { useEffect, useRef } from 'react';
import { CAMPUS_NPCS } from '../data/npcs';
import { SAFETY_SCENARIOS, ScenarioId } from '../data/scenarios';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  hp: number;
  stamina: number;
  floor: 1 | 2;
  zoneName: string;
  completedIds: ScenarioId[];
  activeWaypointId: ScenarioId | null;
  onOpenHandbook: () => void;
}

export function Minimap({
  playerX,
  playerZ,
  playerYaw,
  hp,
  stamina,
  floor,
  zoneName,
  completedIds,
  activeWaypointId,
  onOpenHandbook,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Map expanded world [-56..56] x [-20..54] into canvas
    const toMapX = (wx: number) => ((wx + 56) / 112) * w;
    const toMapY = (wz: number) => ((wz + 20) / 74) * h;

    // Grass background
    ctx.fillStyle = '#1b2b26';
    ctx.fillRect(0, 0, w, h);

    // School Zone Road (South)
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, toMapY(44.5), w, toMapY(54) - toMapY(44.5));
    ctx.fillStyle = '#7f2f2f';
    ctx.fillRect(toMapX(-22), toMapY(45.5), toMapX(22) - toMapX(-22), toMapY(52.5) - toMapY(45.5));

    // West Playground
    ctx.fillStyle = '#6c4236';
    ctx.fillRect(toMapX(-53), toMapY(12), toMapX(-37) - toMapX(-53), toMapY(38.5) - toMapY(12));

    // Schoolyard sand area
    ctx.fillStyle = '#4e4234';
    ctx.fillRect(toMapX(-36), toMapY(12), toMapX(14) - toMapX(-36), toMapY(40.5) - toMapY(12));

    // Basketball court
    ctx.fillStyle = '#255249';
    ctx.fillRect(toMapX(16), toMapY(12), toMapX(35) - toMapX(16), toMapY(39) - toMapY(12));

    // East Gymnasium
    ctx.fillStyle = '#5c4932';
    ctx.fillRect(toMapX(37.2), toMapY(12), toMapX(53.2) - toMapX(37.2), toMapY(38.5) - toMapY(12));

    // Front plaza
    ctx.fillStyle = '#3b475a';
    ctx.fillRect(toMapX(-46), toMapY(3.6), toMapX(46) - toMapX(-46), toMapY(12) - toMapY(3.6));

    // Main School Building Footprint (1F vs 2F)
    if (floor === 1) {
      ctx.fillStyle = '#263449';
      ctx.fillRect(toMapX(-46), toMapY(-17.8), toMapX(46) - toMapX(-46), toMapY(3.6) - toMapY(-17.8));
      ctx.fillStyle = '#3a4f6d';
      ctx.fillRect(toMapX(-45.5), toMapY(-3.6), toMapX(45.5) - toMapX(-45.5), toMapY(3.6) - toMapY(-3.6));

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(toMapX(-46), toMapY(-17.8), toMapX(46) - toMapX(-46), toMapY(3.6) - toMapY(-17.8));
      [-29.8, -16.8, 2.0, 14.0, 29.8].forEach((rx) => {
        ctx.beginPath();
        ctx.moveTo(toMapX(rx), toMapY(-17.8));
        ctx.lineTo(toMapX(rx), toMapY(-3.6));
        ctx.stroke();
      });

      ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
      ctx.font = 'bold 8px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('급식', toMapX(-38), toMapY(-9.5));
      ctx.fillText('계단', toMapX(-23.2), toMapY(-9.5));
      ctx.fillText('1-1', toMapX(-7.4), toMapY(-9.5));
      ctx.fillText('보건', toMapX(8.0), toMapY(-9.5));
      ctx.fillText('화장실', toMapX(22.0), toMapY(-9.5));
      ctx.fillText('과학', toMapX(38.0), toMapY(-9.5));
    } else {
      // 2F Layout Highlight
      ctx.fillStyle = '#3b2459';
      ctx.fillRect(toMapX(-30), toMapY(-3.6), toMapX(30) - toMapX(-30), toMapY(3.6) - toMapY(-3.6));
      ctx.fillRect(toMapX(-16.8), toMapY(-17.8), toMapX(30) - toMapX(-16.8), toMapY(-3.6) - toMapY(-17.8));
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(toMapX(-30), toMapY(-3.6), toMapX(30) - toMapX(-30), toMapY(3.6) - toMapY(-3.6));
      ctx.strokeRect(toMapX(-16.8), toMapY(-17.8), toMapX(30) - toMapX(-16.8), toMapY(-3.6) - toMapY(-17.8));

      ctx.fillStyle = 'rgba(243, 232, 255, 0.85)';
      ctx.font = 'bold 8px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('2F 도서관', toMapX(-5.4), toMapY(-9.5));
      ctx.fillText('2F 미술실', toMapX(18.0), toMapY(-9.5));
      ctx.fillText('2F 복도', toMapX(0), toMapY(1.2));
    }

    // Outdoor labels
    ctx.fillStyle = 'rgba(203, 213, 225, 0.65)';
    ctx.font = 'bold 8px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('놀이터', toMapX(-45), toMapY(26));
    ctx.fillText('운동장', toMapX(-10), toMapY(26));
    ctx.fillText('체육관', toMapX(45), toMapY(26));

    // Waypoint guidance line (routes to stairs if target is on the other floor!)
    if (activeWaypointId) {
      const target = SAFETY_SCENARIOS.find((s) => s.id === activeWaypointId);
      if (target && !completedIds.includes(target.id)) {
        const destX =
          target.floor !== floor ? (floor === 1 ? -25.8 : -19.9) : target.position.x;
        const destZ = target.floor !== floor ? -4.2 : target.position.z;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(toMapX(playerX), toMapY(playerZ));
        ctx.lineTo(toMapX(destX), toMapY(destZ));
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // STRICTLY draw mission blips for the CURRENT FLOOR only (zero 1F/2F confusion!)
    SAFETY_SCENARIOS.forEach((sc) => {
      if (sc.floor !== floor) return;
      const mx = toMapX(sc.position.x);
      const my = toMapY(sc.position.z);
      const done = completedIds.includes(sc.id);
      if (done) {
        ctx.beginPath();
        ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#10b981';
        ctx.fill();
        return;
      }

      const isTarget = sc.id === activeWaypointId;
      ctx.beginPath();
      ctx.arc(mx, my, isTarget ? 4.4 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = sc.accentColor;
      ctx.fill();
      ctx.lineWidth = isTarget ? 1.6 : 1.0;
      ctx.strokeStyle = isTarget ? '#fef08a' : '#0f172a';
      ctx.stroke();
    });

    // Draw interactive Story NPCs on the current floor (crisp sky-blue diamonds!)
    CAMPUS_NPCS.forEach((npc) => {
      if (npc.floor !== floor) return;
      const nx = toMapX(npc.position.x);
      const ny = toMapY(npc.position.z);
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-2.4, -2.4, 4.8, 4.8);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(-2.4, -2.4, 4.8, 4.8);
      ctx.restore();
    });

    // Player directional chevron
    const px = toMapX(playerX);
    const py = toMapY(playerZ);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.6, 5);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-4.6, 5);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }, [playerX, playerZ, playerYaw, floor, completedIds, activeWaypointId]);

  return (
    <div className="pointer-events-auto flex flex-col gap-1.5 select-none">
      <button
        type="button"
        onClick={onOpenHandbook}
        title="캠퍼스 안전 지도 열기 (M)"
        className="group relative overflow-hidden rounded-lg border-2 border-slate-700/90 bg-slate-950/90 shadow-lg transition-colors hover:border-amber-400/80"
      >
        <canvas
          ref={canvasRef}
          width={200}
          height={140}
          className="block h-[108px] w-[154px] sm:h-[136px] sm:w-[194px]"
        />
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/95 px-2 py-1 text-[11px] text-slate-200">
          <span className="truncate font-semibold">{zoneName}</span>
          <span className="font-mono-num shrink-0 text-[10px] font-bold text-amber-400">
            {floor}F
          </span>
        </div>
      </button>

      {/* Split Health & Stamina Bars right under radar */}
      <div className="grid grid-cols-2 gap-1.5 rounded-md border border-slate-800 bg-slate-950/90 p-1.5">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between text-[10px] text-slate-300">
            <span>안전체력</span>
            <span className="font-mono-num font-bold text-emerald-400">{hp}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
            <div
              className={`h-full transition-all duration-150 ${
                hp > 50 ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, hp))}%` }}
            />
          </div>
        </div>
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between text-[10px] text-slate-300">
            <span>스태미나</span>
            <span className="font-mono-num font-bold text-sky-400">{stamina}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
            <div
              className="h-full bg-sky-400 transition-all duration-100"
              style={{ width: `${Math.max(0, Math.min(100, stamina))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
