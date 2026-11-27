import * as THREE from 'three';

export interface ProceduralTexturePack {
  sandTrack: THREE.CanvasTexture;
  basketballCourt: THREE.CanvasTexture;
  terrazzoFloor: THREE.CanvasTexture;
  woodFloor: THREE.CanvasTexture;
  restroomTile: THREE.CanvasTexture;
  stairTread: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  chalkboard: THREE.CanvasTexture;
  plazaPaver: THREE.CanvasTexture;
  grassLawn: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

/** Korean school terrazzo hallway tile ("도끼다시") */
function createTerrazzoCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#E6E2D8';
  ctx.fillRect(0, 0, 512, 512);

  // Mineral speckles
  const chips = ['#B8B1A3', '#9E978B', '#F4F1EA', '#C7B89E', '#7F868F'];
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = chips[i % chips.length];
    const x = (i * 97) % 512;
    const y = (i * 193 + (i % 7) * 31) % 512;
    const sz = 1.5 + (i % 4);
    ctx.fillRect(x, y, sz, sz * 0.8);
  }

  // Brass expansion grid lines
  ctx.strokeStyle = 'rgba(138, 126, 98, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 509, 509);
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  // Centerline guide stripe subtle sheen
  return c;
}

/** Warm classroom wooden floorboards */
function createWoodCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#C79B6B';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const shade = (row % 3 - 1) * 10;
    ctx.fillStyle = `rgb(${199 + shade}, ${152 + shade}, ${102 + shade})`;
    ctx.fillRect(0, row * plankH, 512, plankH - 2);

    // Grain lines
    ctx.strokeStyle = 'rgba(110, 68, 32, 0.14)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gy = row * plankH + 8 + g * 9;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + 3, 340, gy - 3, 512, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(92, 58, 28, 0.45)';
    ctx.fillRect(0, (row + 1) * plankH - 2, 512, 2);
    const joinX = ((row * 173 + 90) % 420) + 40;
    ctx.fillRect(joinX, row * plankH, 2, plankH);
  }
  return c;
}

/** Restroom blue-and-white ceramic grid */
function createRestroomTileCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const step = 64;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const alt = (x + y) % 2 === 0;
      ctx.fillStyle = alt ? '#EAF4FB' : '#CEE6F5';
      ctx.fillRect(x * step, y * step, step, step);
      ctx.strokeStyle = '#9BC0D9';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * step + 1, y * step + 1, step - 2, step - 2);
    }
  }
  return c;
}

/** Stair tread with yellow anti-slip safety nosing */
function createStairTreadCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#D5D2CA';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle grip dots
  ctx.fillStyle = 'rgba(80, 82, 88, 0.16)';
  for (let y = 20; y < 190; y += 20) {
    for (let x = 16; x < 500; x += 24) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // High-visibility yellow safety strip at step edge
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, 204, 512, 42);
  ctx.fillStyle = '#1E293B';
  for (let x = -40; x < 540; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 246);
    ctx.lineTo(x + 18, 246);
    ctx.lineTo(x + 34, 204);
    ctx.lineTo(x + 16, 204);
    ctx.closePath();
    ctx.fill();
  }
  return c;
}

/** Schoolyard warm sandy clay ground */
function createSandTrackCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#D8B589';
  ctx.fillRect(0, 0, 512, 512);

  const tones = ['#CFA777', '#E3C69E', '#C3996A', '#DFBC92'];
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = tones[i % tones.length];
    const x = (i * 131 + (i % 13) * 19) % 512;
    const y = (i * 257 + (i % 17) * 23) % 512;
    ctx.fillRect(x, y, 3, 2);
  }
  return c;
}

/** Painted basketball court */
function createBasketballCourtCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Outer apron
  ctx.fillStyle = '#2E6B5E';
  ctx.fillRect(0, 0, 512, 1024);

  // Inner court
  ctx.fillStyle = '#C96B4B';
  ctx.fillRect(36, 40, 440, 944);

  // White court markings
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 8;
  ctx.strokeRect(36, 40, 440, 944);

  // Half-court line & center circle
  ctx.beginPath();
  ctx.moveTo(36, 512);
  ctx.lineTo(476, 512);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 512, 72, 0, Math.PI * 2);
  ctx.stroke();

  // Keys & 3pt arcs
  ctx.fillStyle = '#285D52';
  ctx.fillRect(172, 40, 168, 170);
  ctx.fillRect(172, 814, 168, 170);
  ctx.strokeRect(172, 40, 168, 170);
  ctx.strokeRect(172, 814, 168, 170);

  ctx.beginPath();
  ctx.arc(256, 120, 185, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 904, 185, 1.12 * Math.PI, 1.88 * Math.PI);
  ctx.stroke();

  return c;
}

/** Warm Korean school exterior brick facade */
function createBrickWallCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#E5D7C3';
  ctx.fillRect(0, 0, 512, 512);

  const brickW = 64;
  const brickH = 28;
  const palette = ['#CFA586', '#C69978', '#D7B294', '#BE8F6F'];

  for (let row = 0; row < 19; row++) {
    const offset = (row % 2) * (brickW / 2);
    for (let col = -1; col < 9; col++) {
      const x = col * brickW + offset;
      const y = row * brickH;
      ctx.fillStyle = palette[(row * 7 + col * 3 + 12) % palette.length];
      ctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
    }
  }
  return c;
}

/** Classroom chalkboard with Korean safety slogan */
function createChalkboardCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Deep matte school chalkboard green
  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#1D4635');
  grad.addColorStop(1, '#16382A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle chalk dust smudge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.fillRect(80, 90, 860, 320);

  // Wood frame border
  ctx.strokeStyle = '#9A6B3E';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 1002, 490);

  // Chalk writing
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 56px "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1학년 1반 · 오늘의 안전 약속', 512, 130);

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(160, 162);
  ctx.lineTo(864, 162);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '500 36px "Noto Sans KR", sans-serif';
  ctx.fillStyle = '#FDE68A';
  ctx.fillText('1. 복도와 계단에서는 절대 뛰지 않기', 170, 238);
  ctx.fillStyle = '#BAE6FD';
  ctx.fillText('2. 화장실 수도꼭지 사용 후 꼭 잠그기', 170, 305);
  ctx.fillStyle = '#FCA5A5';
  ctx.fillText('3. 젖은 손으로 콘센트 만지지 않기', 170, 372);
  ctx.fillStyle = '#BBF7D0';
  ctx.fillText('4. 사고 발생 시 즉시 선생님·보건실 알림!', 170, 438);

  return c;
}

/** Paved plaza tiles */
function createPlazaPaverCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#C9CDD4';
  ctx.fillRect(0, 0, 512, 512);

  const sz = 64;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const shade = ((x * 5 + y * 3) % 3) * 6;
      ctx.fillStyle = `rgb(${202 + shade}, ${205 + shade}, ${210 + shade})`;
      ctx.fillRect(x * sz + 2, y * sz + 2, sz - 4, sz - 4);
    }
  }
  return c;
}

/** Lush grass lawn for campus perimeter */
function createGrassCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#62934E';
  ctx.fillRect(0, 0, 512, 512);

  const shades = ['#548541', '#6FA15A', '#4D7B3B', '#7AAC64'];
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = shades[i % shades.length];
    const x = (i * 137) % 512;
    const y = (i * 223 + (i % 11) * 19) % 512;
    ctx.fillRect(x, y, 2, 5);
  }
  return c;
}

/** Soft radial contact shadow */
function createContactShadowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 15, 28, 0.58)');
  grad.addColorStop(0.55, 'rgba(10, 15, 28, 0.24)');
  grad.addColorStop(1, 'rgba(10, 15, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

/** Generates a crisp Korean room plaque or campus sign texture */
export function createSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 20, 160);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 156);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 58px "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 266, subtitle ? 64 : 82);

  if (subtitle) {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
    ctx.font = '600 28px "Noto Sans KR", sans-serif';
    ctx.fillText(subtitle, 266, 122);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

/** Crisp comic-style 3D floating speech bubble CanvasTexture for NPCs */
export function createSpeechBubbleTexture(
  text: string,
  accentColor: string,
  variant: 'chat' | 'alert' = 'chat',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 148;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, c.width, c.height);

  // Rounded speech bubble path
  const x = 14;
  const y = 12;
  const w = 484;
  const h = 96;
  const r = 28;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(280, y + h);
  ctx.lineTo(256, y + h + 28);
  ctx.lineTo(232, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  // Fill & Border
  ctx.fillStyle = variant === 'alert' ? '#FEF3C7' : '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = variant === 'alert' ? '#EA580C' : accentColor;
  ctx.stroke();

  // Left indicator dot/icon
  ctx.fillStyle = variant === 'alert' ? '#DC2626' : accentColor;
  ctx.beginPath();
  ctx.arc(48, y + h / 2, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(variant === 'alert' ? '!' : '···', 48, y + h / 2 + 1);

  // Speech text (auto-fit font size cleanly)
  ctx.fillStyle = '#0F172A';
  const fontSize = text.length > 18 ? 24 : text.length > 14 ? 27 : 30;
  ctx.font = `800 ${fontSize}px "Noto Sans KR", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 74, y + h / 2 + 1, 404);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(
  maxAnisotropy: number,
): ProceduralTexturePack {
  const sandTrack = finalizeTexture(createSandTrackCanvas(), maxAnisotropy, 10, 7);
  const basketballCourt = finalizeTexture(
    createBasketballCourtCanvas(),
    maxAnisotropy,
    1,
    1,
  );
  const terrazzoFloor = finalizeTexture(
    createTerrazzoCanvas(),
    maxAnisotropy,
    14,
    3,
  );
  const woodFloor = finalizeTexture(createWoodCanvas(), maxAnisotropy, 5, 4);
  const restroomTile = finalizeTexture(
    createRestroomTileCanvas(),
    maxAnisotropy,
    5,
    5,
  );
  const stairTread = finalizeTexture(createStairTreadCanvas(), maxAnisotropy, 2, 1);
  const brickWall = finalizeTexture(createBrickWallCanvas(), maxAnisotropy, 8, 2);
  const chalkboard = finalizeTexture(createChalkboardCanvas(), maxAnisotropy, 1, 1);
  const plazaPaver = finalizeTexture(createPlazaPaverCanvas(), maxAnisotropy, 12, 3);
  const grassLawn = finalizeTexture(createGrassCanvas(), maxAnisotropy, 28, 28);
  const contactShadow = finalizeTexture(
    createContactShadowCanvas(),
    maxAnisotropy,
    1,
    1,
    false,
  );
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  const all = [
    sandTrack,
    basketballCourt,
    terrazzoFloor,
    woodFloor,
    restroomTile,
    stairTread,
    brickWall,
    chalkboard,
    plazaPaver,
    grassLawn,
    contactShadow,
  ];

  return {
    sandTrack,
    basketballCourt,
    terrazzoFloor,
    woodFloor,
    restroomTile,
    stairTread,
    brickWall,
    chalkboard,
    plazaPaver,
    grassLawn,
    contactShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
