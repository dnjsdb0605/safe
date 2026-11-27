import * as THREE from 'three';
import { CAMPUS_NPCS, HAZARD_NPC_BUBBLES } from '../data/npcs';
import { SAFETY_SCENARIOS, ScenarioId } from '../data/scenarios';
import {
  createBasketballHoop,
  createCampusTree,
  createClassroomDeskSet,
  createMissionBeacon,
  createRestroomSink,
  createSoccerGoal,
  createSpeechBubbleSprite,
  createStudentCharacter,
  createTalkRing,
  createWetFloorSign,
  StudentRig,
} from './models';
import {
  createSignTexture,
  createSpeechBubbleTexture,
  ProceduralTexturePack,
} from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface HazardNpcState {
  id: ScenarioId;
  floor: 1 | 2;
  isIndoor: boolean;
  rig: StudentRig;
  extraRig?: StudentRig;
  speechBubble?: THREE.Sprite;
  basePos: THREE.Vector3;
  resolved: boolean;
}

export interface StoryNpcState {
  id: string;
  floor: 1 | 2;
  isIndoor: boolean;
  rig: StudentRig;
  talkRing: THREE.Group;
  speechBubble: THREE.Sprite;
  defaultBubbleTex: THREE.CanvasTexture;
  afterFixBubbleTex?: THREE.CanvasTexture;
  relatedScenarioId?: ScenarioId;
  basePos: THREE.Vector3;
  baseYaw: number;
}

export interface CampusWorld {
  colliders: ColliderBox[];
  beacons: Record<
    ScenarioId,
    {
      group: THREE.Group;
      ring: THREE.Mesh;
      chevron: THREE.Mesh;
      floor: 1 | 2;
      isIndoor: boolean;
    }
  >;
  hazardNpcs: Record<ScenarioId, HazardNpcState>;
  storyNpcs: Record<string, StoryNpcState>;
  waterPuddle: THREE.Mesh;
  waterStream: THREE.Mesh;
  wetFloorSign: THREE.Group;
  thrownRock: THREE.Mesh;
  classroomSparkLight: THREE.PointLight;
  classroomSparkMesh: THREE.Mesh;
  labFlameMesh: THREE.Mesh;
  flags: THREE.Mesh[];
  getFloorHeightAt: (x: number, z: number, currentY: number) => number;
  getZoneAt: (x: number, y: number, z: number) => {
    name: string;
    surface: 'sand' | 'tile' | 'wood' | 'water';
    isStairs: boolean;
    isHallway: boolean;
    isWetPuddle: boolean;
  };
  setScenarioResolved: (id: ScenarioId, resolved: boolean) => void;
  setPlayerFloorView: (floor: 1 | 2, isTitleMode: boolean) => void;
  dispose: () => void;
}

export function buildSchoolCampus(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
  maxAnisotropy: number,
): CampusWorld {
  const colliders: ColliderBox[] = [];
  const disposableTextures: THREE.Texture[] = [];
  const flags: THREE.Mesh[] = [];
  const resolvedSet = new Set<ScenarioId>();

  // Dedicated group for all 2nd-floor architecture & props (hidden completely when on 1F!)
  const floor2Group = new THREE.Group();
  scene.add(floor2Group);

  const addCollider = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    minY = 0,
    maxY = 4.0,
  ) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      minY,
      maxY,
    });
  };

  // Shared PBR Materials
  const wallOuterMat = new THREE.MeshStandardMaterial({
    map: textures.brickWall,
    roughness: 0.85,
    metalness: 0.02,
  });
  const wallInnerMat = new THREE.MeshStandardMaterial({
    color: 0xf4f1ea,
    roughness: 0.88,
    metalness: 0.0,
  });
  const concreteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.72,
    metalness: 0.05,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.82,
  });
  const woodDoorMat = new THREE.MeshStandardMaterial({
    color: 0x926036,
    roughness: 0.62,
    metalness: 0.05,
  });
  const labBenchMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.2,
  });
  const cafeTableMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.45,
    metalness: 0.05,
  });
  const bookshelfMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a26,
    roughness: 0.72,
    metalness: 0.02,
  });

  const makeBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    collide = false,
    castShadow = true,
    parent: THREE.Object3D = scene,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (collide) {
      addCollider(x, z, w, d, y - h / 2, y + h / 2);
    }
    return mesh;
  };

  const addSign = (
    title: string,
    sub: string,
    bg: string,
    acc: string,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = scene,
    rotY = 0,
  ) => {
    const tex = createSignTexture(title, sub, bg, acc, maxAnisotropy);
    disposableTextures.push(tex);
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.08),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }),
    );
    plaque.position.set(x, y, z);
    plaque.rotation.y = rotY;
    parent.add(plaque);
    return plaque;
  };

  // =========================================================
  // 1. EXPANSIVE OUTDOOR GROUND, HILLS & SCHOOL ZONE ROAD
  // =========================================================
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.MeshStandardMaterial({
      map: textures.grassLawn,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // Sidewalk outside South School Gate (z = 42..45.2)
  const sidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 3.6),
    new THREE.MeshStandardMaterial({ map: textures.plazaPaver, roughness: 0.85 }),
  );
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(0, -0.02, 43.8);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  // School Zone Road (z = 45.5..55.5) with red-amber school zone asphalt & crosswalk
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x3b4252,
    roughness: 0.9,
  });
  const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(280, 12), roadMat);
  southRoad.rotation.x = -Math.PI / 2;
  southRoad.position.set(0, -0.03, 50.5);
  southRoad.receiveShadow = true;
  scene.add(southRoad);

  // Red School Zone Safety Strip
  const schoolZoneStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 7.6),
    new THREE.MeshStandardMaterial({
      color: 0x993333,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  schoolZoneStrip.rotation.x = -Math.PI / 2;
  schoolZoneStrip.position.set(0, -0.015, 49.0);
  scene.add(schoolZoneStrip);

  // Crosswalk white zebra stripes in front of main gate
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 6.0), stripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(i * 2.1, 0.0, 49.0);
    scene.add(stripe);
  }

  // Pedestrian Traffic Light Poles flanking crosswalk
  [-7.5, 7.5].forEach((tx) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 4.4, 8),
      steelMat,
    );
    pole.position.set(tx, 2.2, 45.2);
    scene.add(pole);
    makeBox(0.5, 1.1, 0.35, labBenchMat, tx, 4.1, 45.2, false);
    const greenLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    );
    greenLamp.position.set(tx, 3.85, 45.0);
    scene.add(greenLamp);
  });

  // Bike Rack with stylized parked mini-bicycles at (13.5, 0, 44.5)
  makeBox(4.8, 0.12, 1.8, concreteTrimMat, 13.5, 0.06, 44.2, false);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const frameColors = [0xef4444, 0x3b82f6, 0x10b981];
  [11.8, 13.5, 15.2].forEach((bx, idx) => {
    const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 14), wheelMat);
    w1.position.set(bx, 0.36, 43.8);
    w1.rotation.y = Math.PI / 2;
    const w2 = w1.clone();
    w2.position.set(bx, 0.36, 44.65);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.45, 0.9),
      new THREE.MeshStandardMaterial({ color: frameColors[idx], roughness: 0.4 }),
    );
    frame.position.set(bx, 0.58, 44.22);
    scene.add(w1, w2, frame);
  });

  // Distant rolling Korean hills & neighborhood skyline
  const hillMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c47,
    roughness: 0.95,
    flatShading: true,
  });
  [
    [-95, -85, 48, 28],
    [0, -108, 66, 36],
    [98, -88, 52, 30],
    [-115, 14, 42, 24],
    [118, 20, 46, 26],
  ].forEach(([hx, hz, rad, height]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, height, 7), hillMat);
    hill.position.set(hx, height / 2 - 1, hz);
    scene.add(hill);
  });

  const aptColors = [0xd6d3d1, 0xcbd5e1, 0xe7e5e4, 0xbfd0e0];
  [
    [-86, -40, 16, 26, 12],
    [-96, 46, 16, 20, 12],
    [86, -34, 16, 30, 12],
    [94, 52, 16, 22, 12],
    [-40, 88, 20, 24, 12],
    [38, 90, 20, 28, 12],
  ].forEach(([ax, az, aw, ah, ad], idx) => {
    const apt = new THREE.Mesh(
      new THREE.BoxGeometry(aw, ah, ad),
      new THREE.MeshStandardMaterial({
        color: aptColors[idx % aptColors.length],
        roughness: 0.85,
      }),
    );
    apt.position.set(ax, ah / 2, az);
    scene.add(apt);
  });

  // =========================================================
  // 2. EXPANDED OUTDOOR CAMPUS: PLAZA, SCHOOLYARD, PLAYGROUND, COURT & GYM
  // =========================================================
  // Front Plaza (현관 앞 보도블럭 광장, expanded X = -46..+46)
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(94, 8.4),
    new THREE.MeshStandardMaterial({ map: textures.plazaPaver, roughness: 0.82 }),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.01, 7.6);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Main Sand Schoolyard (운동장 흙바닥)
  const sandField = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 29.5),
    new THREE.MeshStandardMaterial({ map: textures.sandTrack, roughness: 0.95 }),
  );
  sandField.rotation.x = -Math.PI / 2;
  sandField.position.set(-10, 0.0, 26.5);
  sandField.receiveShadow = true;
  scene.add(sandField);

  // White athletic track perimeter lines
  const trackLineMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const trackOuter = new THREE.Mesh(
    new THREE.RingGeometry(10.8, 11.15, 36),
    trackLineMat,
  );
  trackOuter.rotation.x = -Math.PI / 2;
  trackOuter.scale.set(1.9, 1.0, 1.0);
  trackOuter.position.set(-10, 0.025, 26.2);
  scene.add(trackOuter);

  const centerCircle = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 3.05, 28),
    trackLineMat,
  );
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(-10, 0.025, 26.2);
  scene.add(centerCircle);

  // Soccer Goals
  const westGoal = createSoccerGoal();
  westGoal.position.set(-32.2, 0, 26.2);
  westGoal.rotation.y = Math.PI / 2;
  scene.add(westGoal);
  addCollider(-33.0, 26.2, 1.8, 5.6, 0, 2.6);

  const eastGoal = createSoccerGoal();
  eastGoal.position.set(11.5, 0, 26.2);
  eastGoal.rotation.y = -Math.PI / 2;
  scene.add(eastGoal);
  addCollider(12.3, 26.2, 1.8, 5.6, 0, 2.6);

  // --- West Playground Zone (서쪽 놀이터: 철봉, 미끄럼틀, 모래밭) ---
  const playgroundMat = new THREE.MeshStandardMaterial({
    color: 0xd97757,
    roughness: 0.88,
  });
  const playgroundPad = new THREE.Mesh(
    new THREE.PlaneGeometry(15.5, 26.5),
    playgroundMat,
  );
  playgroundPad.rotation.x = -Math.PI / 2;
  playgroundPad.position.set(-45.0, 0.015, 25.2);
  playgroundPad.receiveShadow = true;
  scene.add(playgroundPad);

  addSign('서쪽 놀이터', 'PLAYGROUND', '#9A3412', '#FBBF24', 3.4, 0.9, -45.0, 2.2, 12.2);

  // Horizontal Bars (철봉) at (-44.5, 0, 18.0)
  [-46.2, -44.5, -42.8].forEach((bx) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), steelMat);
    p.position.set(bx, 1.05, 17.6);
    p.castShadow = true;
    scene.add(p);
  });
  const barTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 3.6, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.6 }),
  );
  barTop.rotation.z = Math.PI / 2;
  barTop.position.set(-44.5, 1.95, 17.6);
  scene.add(barTop);

  // Composite Playground Slide (미끄럼틀) at (-44.5, 0, 24.5)
  const slideMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 });
  const slidePlatform = makeBox(1.8, 1.8, 1.8, slideMat, -46.8, 0.9, 24.5, true);
  slidePlatform.receiveShadow = true;
  const chute = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.14, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25 }),
  );
  chute.position.set(-44.4, 0.95, 24.5);
  chute.rotation.z = -0.52;
  chute.castShadow = true;
  scene.add(chute);

  // Sandbox (모래밭) at (-44.5, 0, 32.5)
  makeBox(7.2, 0.28, 5.4, woodDoorMat, -44.5, 0.14, 32.5, false);
  const sandPit = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 4.8),
    new THREE.MeshStandardMaterial({ color: 0xe6c896, roughness: 0.96 }),
  );
  sandPit.rotation.x = -Math.PI / 2;
  sandPit.position.set(-44.5, 0.29, 32.5);
  scene.add(sandPit);

  // --- East Basketball Court ---
  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 27),
    new THREE.MeshStandardMaterial({
      map: textures.basketballCourt,
      roughness: 0.72,
    }),
  );
  court.rotation.x = -Math.PI / 2;
  court.position.set(26.5, 0.02, 26.2);
  court.receiveShadow = true;
  scene.add(court);

  const hoopNorth = createBasketballHoop();
  hoopNorth.position.set(26.5, 0, 13.6);
  scene.add(hoopNorth);
  addCollider(26.5, 13.5, 1.4, 1.6, 0, 3.5);

  const hoopSouth = createBasketballHoop();
  hoopSouth.position.set(26.5, 0, 38.8);
  hoopSouth.rotation.y = Math.PI;
  scene.add(hoopSouth);
  addCollider(26.5, 38.9, 1.4, 1.6, 0, 3.5);

  // --- East Gymnasium Annex (동쪽 체육관, Open-Top Cutaway Hall) ---
  const gymFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(15.5, 26.5),
    new THREE.MeshStandardMaterial({ map: textures.woodFloor, roughness: 0.42 }),
  );
  gymFloor.rotation.x = -Math.PI / 2;
  gymFloor.position.set(45.2, 0.025, 25.2);
  gymFloor.receiveShadow = true;
  scene.add(gymFloor);

  // Cutaway low gym walls with wide entrance from West (z = 21..29)
  makeBox(15.8, 2.5, 0.4, wallOuterMat, 45.2, 1.25, 12.0, true);
  makeBox(15.8, 2.5, 0.4, wallOuterMat, 45.2, 1.25, 38.5, true);
  makeBox(0.4, 2.5, 26.8, wallOuterMat, 53.1, 1.25, 25.25, true);
  makeBox(0.4, 2.5, 9.2, wallOuterMat, 37.3, 1.25, 16.6, true);
  makeBox(0.4, 2.5, 9.2, wallOuterMat, 37.3, 1.25, 33.9, true);
  addSign('안전학교 체육관', 'GYMNASIUM', '#065F46', '#34D399', 4.0, 0.95, 37.2, 2.8, 25.2, scene, -Math.PI / 2);

  // Blue Gym Safety Mats & Vaulting Box (뜀틀)
  const matMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.78 });
  makeBox(4.2, 0.16, 2.8, matMat, 45.0, 0.1, 30.2, false);
  makeBox(1.2, 1.05, 1.6, woodDoorMat, 45.0, 0.55, 27.6, true);
  makeBox(1.25, 0.16, 1.65, new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }), 45.0, 1.1, 27.6, false);

  // Morning Assembly Podium (조회대) & Flagpoles
  makeBox(6.8, 0.65, 3.0, concreteTrimMat, 0, 0.325, 8.2, true);
  makeBox(
    6.4,
    0.1,
    2.6,
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5 }),
    0,
    0.68,
    8.2,
    false,
  );
  [-6.8, 6.8].forEach((fx, idx) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 7.2, 8),
      steelMat,
    );
    pole.position.set(fx, 3.6, 7.2);
    scene.add(pole);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.1, 6, 2),
      new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0x2563eb : 0xef4444,
        roughness: 0.75,
        side: THREE.DoubleSide,
      }),
    );
    flag.position.set(fx + 0.9, 6.5, 7.2);
    scene.add(flag);
    flags.push(flag);
  });

  // Campus Perimeter Fence (OPEN Main Gate at x = -6..+6 so students can walk to the school zone crosswalk!)
  const fenceBarMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.35,
    metalness: 0.7,
  });
  // South fence with wide open gate [-6, +6]
  makeBox(48, 1.4, 0.4, fenceBarMat, -30, 0.7, 41.8, true);
  makeBox(48, 1.4, 0.4, fenceBarMat, 30, 0.7, 41.8, true);
  // Gate pillars
  makeBox(1.2, 3.4, 1.2, wallOuterMat, -6.2, 1.7, 41.8, true);
  makeBox(1.2, 3.4, 1.2, wallOuterMat, 6.2, 1.7, 41.8, true);
  addSign('안전학교 프로젝트 정문', 'SCHOOL ZONE · 스쿨존', '#1D4ED8', '#FACC15', 4.8, 0.92, 0, 3.6, 41.8);

  // Outer West / East / North Fences & South School Zone Safety Boundary
  makeBox(0.4, 1.5, 62, fenceBarMat, -54.5, 0.75, 11.5, true);
  makeBox(0.4, 1.5, 62, fenceBarMat, 54.5, 0.75, 11.5, true);
  makeBox(110, 1.5, 0.4, fenceBarMat, 0, 0.75, -19.5, true);
  // Invisible road safety boundary south of crosswalk so player stays inside school zone
  addCollider(0, 52.8, 110, 0.8, 0, 3);
  addCollider(-25, 47.0, 0.8, 12, 0, 3);
  addCollider(25, 47.0, 0.8, 12, 0, 3);

  // Perimeter Trees
  const treePositions: [number, number, number][] = [
    [-51, 39.5, 1.05],
    [-34, 39.8, 0.95],
    [-16, 39.8, 1.05],
    [16, 39.8, 1.0],
    [35, 39.8, 1.08],
    [51, 39.5, 1.1],
    [-51.5, 8, 1.0],
    [51.5, 8, 1.0],
    [-50, -10, 1.15],
    [50, -10, 1.12],
    [-62, 28, 1.25],
    [62, 24, 1.2],
  ];
  treePositions.forEach(([tx, tz, sc], idx) => {
    const tree = createCampusTree(idx);
    tree.position.set(tx, 0, tz);
    tree.scale.setScalar(sc);
    tree.rotation.y = (idx * 1.1) % (Math.PI * 2);
    scene.add(tree);
    if (Math.abs(tx) < 53.5 && tz < 41.2) {
      addCollider(tx, tz, 0.85, 0.85, 0, 3.2);
    }
  });

  // Pebble garden bed & thrown rock (Scenario: rocks)
  const pebbleBed = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.22, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.95 }),
  );
  pebbleBed.position.set(-18.5, 0.11, 35.6);
  pebbleBed.receiveShadow = true;
  scene.add(pebbleBed);

  const pebbleInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, flatShading: true }),
    32,
  );
  const _m = new THREE.Matrix4();
  for (let i = 0; i < 32; i++) {
    const px = -21.5 + (i % 8) * 0.84;
    const pz = 34.4 + Math.floor(i / 8) * 0.72;
    _m.makeTranslation(px, 0.25, pz);
    pebbleInst.setMatrixAt(i, _m);
  }
  pebbleInst.computeBoundingSphere();
  scene.add(pebbleInst);

  const thrownRock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.85,
      emissive: 0xef4444,
      emissiveIntensity: 0.35,
    }),
  );
  thrownRock.position.set(-18.0, 1.2, 31.5);
  scene.add(thrownRock);

  // =========================================================
  // 3. EXPANDED MAIN SCHOOL BUILDING — 1F (X = -46 .. +46)
  // =========================================================
  // 1F Hallway Floor (92m wide!)
  const hallwayFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(92, 7.2),
    new THREE.MeshStandardMaterial({
      map: textures.terrazzoFloor,
      roughness: 0.34,
      metalness: 0.06,
    }),
  );
  hallwayFloor.rotation.x = -Math.PI / 2;
  hallwayFloor.position.set(0, 0.02, 0);
  hallwayFloor.receiveShadow = true;
  scene.add(hallwayFloor);

  // Cafeteria Floor (1F Far-West: X = -46..-29.8)
  const cafeFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(16.4, 14.2),
    new THREE.MeshStandardMaterial({ color: 0xfaf3e6, roughness: 0.38 }),
  );
  cafeFloor.rotation.x = -Math.PI / 2;
  cafeFloor.position.set(-37.9, 0.02, -10.7);
  cafeFloor.receiveShadow = true;
  scene.add(cafeFloor);

  // Stairwell Base
  const stairBase = new THREE.Mesh(
    new THREE.PlaneGeometry(13.2, 14.2),
    new THREE.MeshStandardMaterial({ map: textures.terrazzoFloor, roughness: 0.4 }),
  );
  stairBase.rotation.x = -Math.PI / 2;
  stairBase.position.set(-23.2, 0.02, -10.7);
  stairBase.receiveShadow = true;
  scene.add(stairBase);

  // Classroom 1-1 Wood Floor
  const classroomFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(18.8, 14.2),
    new THREE.MeshStandardMaterial({ map: textures.woodFloor, roughness: 0.56 }),
  );
  classroomFloor.rotation.x = -Math.PI / 2;
  classroomFloor.position.set(-7.4, 0.02, -10.7);
  classroomFloor.receiveShadow = true;
  scene.add(classroomFloor);

  // Nurse's Office Clean Mint Floor
  const nurseFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 14.2),
    new THREE.MeshStandardMaterial({ color: 0xe6f6f0, roughness: 0.36 }),
  );
  nurseFloor.rotation.x = -Math.PI / 2;
  nurseFloor.position.set(8.0, 0.02, -10.7);
  nurseFloor.receiveShadow = true;
  scene.add(nurseFloor);

  // Restroom Checkered Tile Floor
  const restroomFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(15.8, 14.2),
    new THREE.MeshStandardMaterial({ map: textures.restroomTile, roughness: 0.2 }),
  );
  restroomFloor.rotation.x = -Math.PI / 2;
  restroomFloor.position.set(21.9, 0.02, -10.7);
  restroomFloor.receiveShadow = true;
  scene.add(restroomFloor);

  // Science Lab Cool Slate Floor (1F Far-East: X = +29.8..+46.0)
  const labFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(16.4, 14.2),
    new THREE.MeshStandardMaterial({ color: 0xdbe7f0, roughness: 0.35 }),
  );
  labFloor.rotation.x = -Math.PI / 2;
  labFloor.position.set(37.9, 0.02, -10.7);
  labFloor.receiveShadow = true;
  scene.add(labFloor);

  // --- Exterior 1F Cutaway Walls ---
  makeBox(92.4, 3.2, 0.5, wallOuterMat, 0, 1.6, -17.8, true);
  makeBox(0.5, 3.2, 21.8, wallOuterMat, -46.1, 1.6, -7.1, true);
  makeBox(0.5, 3.2, 21.8, wallOuterMat, 46.1, 1.6, -7.1, true);

  // Front South Facade (z = +3.6) with 5 wide entrances:
  // [-41,-36], [-26,-21], [-5.5,+5.5], [+20,+25], [+36,+41]
  makeBox(5.2, 2.7, 0.45, wallOuterMat, -43.6, 1.35, 3.6, true);
  makeBox(10.0, 2.7, 0.45, wallOuterMat, -31.0, 1.35, 3.6, true);
  makeBox(15.5, 2.7, 0.45, wallOuterMat, -13.25, 1.35, 3.6, true);
  makeBox(14.5, 2.7, 0.45, wallOuterMat, 12.75, 1.35, 3.6, true);
  makeBox(11.0, 2.7, 0.45, wallOuterMat, 30.5, 1.35, 3.6, true);
  makeBox(5.2, 2.7, 0.45, wallOuterMat, 43.6, 1.35, 3.6, true);

  // Main Entrance Sign (prominently visible right from the starting point!)
  makeBox(12.2, 0.35, 2.2, concreteTrimMat, 0, 3.3, 4.6, false);
  addSign('안전학교 프로젝트', 'SAFE SCHOOL PROJECT', '#1E3A5F', '#F59E0B', 7.6, 1.38, 0, 4.15, 5.4);

  // --- Interior 1F Partition Walls (z = -3.6, cutaway height 2.5m) ---
  // Cafeteria doorway at [-40, -35]
  makeBox(6.0, 2.5, 0.35, wallInnerMat, -43.0, 1.25, -3.6, true);
  makeBox(5.2, 2.5, 0.35, wallInnerMat, -32.4, 1.25, -3.6, true);
  // Stairwell wall under Flight 2
  makeBox(5.6, 2.4, 0.35, wallInnerMat, -20.0, 1.2, -3.6, true);
  // Classroom 1-1 doorways [-14.5, -11] & [-4, -0.5]
  makeBox(2.5, 2.5, 0.35, wallInnerMat, -15.75, 1.25, -3.6, true);
  makeBox(7.0, 2.5, 0.35, wallInnerMat, -7.5, 1.25, -3.6, true);
  makeBox(2.5, 2.5, 0.35, wallInnerMat, 0.75, 1.25, -3.6, true);
  // Nurse's Office doorway [+6, +10]
  makeBox(4.0, 2.5, 0.35, wallInnerMat, 4.0, 1.25, -3.6, true);
  makeBox(4.0, 2.5, 0.35, wallInnerMat, 12.0, 1.25, -3.6, true);
  // Restroom doorway [+17, +21]
  makeBox(3.0, 2.5, 0.35, wallInnerMat, 15.5, 1.25, -3.6, true);
  makeBox(8.8, 2.5, 0.35, wallInnerMat, 25.4, 1.25, -3.6, true);
  // Science Lab doorway [+35, +40]
  makeBox(5.2, 2.5, 0.35, wallInnerMat, 32.4, 1.25, -3.6, true);
  makeBox(6.0, 2.5, 0.35, wallInnerMat, 43.0, 1.25, -3.6, true);

  // Room-to-Room Divider Walls (1F North-South)
  makeBox(0.35, 3.2, 14.2, wallInnerMat, -29.8, 1.6, -10.7, true);
  makeBox(0.35, 3.2, 14.2, wallInnerMat, -16.8, 1.6, -10.7, true);
  makeBox(0.35, 2.5, 14.2, wallInnerMat, 2.0, 1.25, -10.7, true);
  makeBox(0.35, 2.5, 14.2, wallInnerMat, 14.0, 1.25, -10.7, true);
  makeBox(0.35, 2.5, 14.2, wallInnerMat, 29.8, 1.25, -10.7, true);

  // Room Signs over 1F doorways
  addSign('급식실', 'CAFETERIA', '#9D174D', '#F472B6', 3.0, 0.86, -37.5, 2.65, -3.35);
  addSign('중앙 계단 · 2층↑', 'STAIRS TO 2F', '#334155', '#F59E0B', 3.4, 0.86, -25.8, 2.65, -3.35);
  addSign('1-1 교실', 'CLASSROOM', '#1E40AF', '#38BDF8', 2.8, 0.86, -7.5, 2.65, -3.35);
  addSign('보건실', 'NURSE OFFICE', '#047857', '#34D399', 2.8, 0.86, 8.0, 2.65, -3.35);
  addSign('화장실', 'RESTROOM', '#0369A1', '#38BDF8', 2.8, 0.86, 19.0, 2.65, -3.35);
  addSign('과학실·실습실', 'SCIENCE LAB', '#155E75', '#22D3EE', 3.2, 0.86, 37.5, 2.65, -3.35);

  // =========================================================
  // 4. GRAND STAIRCASE (1F ↔ 2F, Always Visible)
  // =========================================================
  const stairMat = new THREE.MeshStandardMaterial({
    map: textures.stairTread,
    roughness: 0.65,
    metalness: 0.05,
  });

  const stepsPerFlight = 12;
  for (let i = 0; i < stepsPerFlight; i++) {
    const stepH = 2.1 / stepsPerFlight;
    const stepD = 10.0 / stepsPerFlight;
    const step1 = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, stepH, stepD + 0.04),
      stairMat,
    );
    step1.position.set(-26.1, (i + 0.5) * stepH, -4.0 - (i + 0.5) * stepD);
    step1.receiveShadow = true;
    scene.add(step1);

    const step2 = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, stepH, stepD + 0.04),
      stairMat,
    );
    step2.position.set(-19.9, 2.1 + (i + 0.5) * stepH, -14.0 + (i + 0.5) * stepD);
    step2.receiveShadow = true;
    scene.add(step2);
  }

  // Mid-Landing & Divider
  makeBox(12.5, 0.35, 3.6, concreteTrimMat, -23.25, 1.925, -15.75, false);
  makeBox(0.32, 4.4, 10.0, wallInnerMat, -23.0, 2.2, -9.0, true);

  // Stainless handrails
  const railGeo = new THREE.CylinderGeometry(0.045, 0.045, 10.3, 8);
  const rail1 = new THREE.Mesh(railGeo, steelMat);
  rail1.position.set(-23.35, 2.0, -9.0);
  rail1.rotation.x = Math.PI / 2 - Math.atan2(2.1, 10.0);
  scene.add(rail1);

  const rail2 = new THREE.Mesh(railGeo, steelMat);
  rail2.position.set(-22.65, 4.1, -9.0);
  rail2.rotation.x = Math.PI / 2 + Math.atan2(2.1, 10.0);
  scene.add(rail2);

  // =========================================================
  // 5. SECOND FLOOR WING (floor2Group — ONLY VISIBLE ON 2F!)
  // =========================================================
  // 2F Corridor Deck (X = -30..+30, Z = -3.6..+3.6, Y = 4.2)
  const floor2Corridor = new THREE.Mesh(
    new THREE.BoxGeometry(60.0, 0.28, 7.4),
    new THREE.MeshStandardMaterial({ map: textures.terrazzoFloor, roughness: 0.35 }),
  );
  floor2Corridor.position.set(0, 4.06, 0);
  floor2Corridor.receiveShadow = true;
  floor2Group.add(floor2Corridor);

  // 2F North Wing Floor (Library & Art Room above 1F Classroom/Nurse/Restroom: X = -16.8..+30.0, Z = -17.8..-3.6)
  const floor2LibraryFloor = new THREE.Mesh(
    new THREE.BoxGeometry(22.8, 0.28, 14.2),
    new THREE.MeshStandardMaterial({ map: textures.woodFloor, roughness: 0.55 }),
  );
  floor2LibraryFloor.position.set(-5.4, 4.06, -10.7);
  floor2LibraryFloor.receiveShadow = true;
  floor2Group.add(floor2LibraryFloor);

  const floor2ArtFloor = new THREE.Mesh(
    new THREE.BoxGeometry(24.0, 0.28, 14.2),
    new THREE.MeshStandardMaterial({ color: 0xfef9f2, roughness: 0.4 }),
  );
  floor2ArtFloor.position.set(18.0, 4.06, -10.7);
  floor2ArtFloor.receiveShadow = true;
  floor2Group.add(floor2ArtFloor);

  // 2F Perimeter Safety Railings & Cutaway Walls (colliders exist only at Y = 4.0..7.5!)
  makeBox(60.0, 1.05, 0.28, concreteTrimMat, 0, 4.72, 3.55, false, true, floor2Group);
  addCollider(0, 3.65, 60.4, 0.5, 4.0, 8.0);
  addCollider(-30.0, 0, 0.5, 7.6, 4.0, 8.0);
  addCollider(30.0, -7.1, 0.5, 22.0, 4.0, 8.0);
  addCollider(6.6, -17.8, 47.0, 0.5, 4.0, 8.0);
  addCollider(-16.8, -10.7, 0.5, 14.4, 4.0, 8.0);

  // 2F North outer wall & room divider
  makeBox(46.8, 2.5, 0.35, wallOuterMat, 6.6, 5.45, -17.8, false, true, floor2Group);
  makeBox(0.35, 2.5, 14.2, wallInnerMat, 6.0, 5.45, -10.7, false, true, floor2Group);
  addCollider(6.0, -10.7, 0.4, 14.2, 4.0, 8.0);
  makeBox(0.35, 2.5, 14.2, wallInnerMat, -16.8, 5.45, -10.7, false, true, floor2Group);
  makeBox(0.35, 2.5, 21.6, wallOuterMat, 30.0, 5.45, -7.1, false, true, floor2Group);
  makeBox(0.35, 2.5, 7.4, wallOuterMat, -30.0, 5.45, 0, false, true, floor2Group);

  // 2F Corridor Back Partition Wall along z = -3.6
  // Leaves openings at: Staircase [-22.8,-17.0], Library [-10.5,-5.5], Art Studio [+18.5,+23.5]
  makeBox(7.0, 2.4, 0.32, wallInnerMat, -26.5, 5.4, -3.6, false, true, floor2Group);
  addCollider(-26.5, -3.6, 7.0, 0.4, 4.0, 8.0);
  makeBox(6.4, 2.4, 0.32, wallInnerMat, -13.7, 5.4, -3.6, false, true, floor2Group);
  addCollider(-13.7, -3.6, 6.4, 0.4, 4.0, 8.0);
  makeBox(24.0, 2.4, 0.32, wallInnerMat, 6.5, 5.4, -3.6, false, true, floor2Group);
  addCollider(6.5, -3.6, 24.0, 0.4, 4.0, 8.0);
  makeBox(6.5, 2.4, 0.32, wallInnerMat, 26.75, 5.4, -3.6, false, true, floor2Group);
  addCollider(26.75, -3.6, 6.5, 0.4, 4.0, 8.0);

  // 2F Top Handrail along South Window Overlook
  const topRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 60.0, 8),
    steelMat,
  );
  topRail.rotation.z = Math.PI / 2;
  topRail.position.set(0, 5.35, 3.55);
  floor2Group.add(topRail);

  // 2F Signs
  addSign('2층 도서관', 'LIBRARY', '#4C1D95', '#C084FC', 3.2, 0.85, -8.0, 6.75, -3.35, floor2Group);
  addSign('2층 복도 · 창문·난간 추락 주의', '2F CORRIDOR', '#581C87', '#E879F9', 5.2, 0.9, 4.0, 6.75, -3.35, floor2Group);
  addSign('2층 미술실', 'ART STUDIO', '#6B21A8', '#F472B6', 3.2, 0.85, 21.0, 6.75, -3.35, floor2Group);

  // 2F Library Bookshelves & Reading Tables
  [-14.0, -10.5, -3.5, 1.5].forEach((bx) => {
    makeBox(1.2, 2.2, 4.4, bookshelfMat, bx, 5.3, -14.5, false, true, floor2Group);
    addCollider(bx, -14.5, 1.2, 4.4, 4.1, 7.0);
  });
  makeBox(4.2, 0.78, 1.6, cafeTableMat, -7.5, 4.6, -7.8, false, true, floor2Group);
  addCollider(-7.5, -7.8, 4.2, 1.6, 4.1, 5.5);

  // 2F Art Studio Tables & Colorful Canvases
  [12.5, 21.0, 26.5].forEach((ax, idx) => {
    makeBox(3.4, 0.8, 1.6, cafeTableMat, ax, 4.6, -13.5, false, true, floor2Group);
    addCollider(ax, -13.5, 3.4, 1.6, 4.1, 5.5);
    const canvasPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.9, 0.08),
      new THREE.MeshStandardMaterial({
        color: [0xf472b6, 0x38bdf8, 0xfacc15][idx],
        roughness: 0.6,
      }),
    );
    canvasPanel.position.set(ax, 5.35, -16.8);
    floor2Group.add(canvasPanel);
  });

  // =========================================================
  // 6. 1F INTERIOR FURNISHINGS & HAZARD PROPS
  // =========================================================

  // --- 1F Cafeteria (급식실) ---
  // Serving counter along North wall
  makeBox(12.5, 0.95, 1.4, steelMat, -38.0, 0.48, -16.4, true);
  // 4 Dining Tables
  [-42.2, -34.2].forEach((tx) => {
    [-12.2, -7.8].forEach((tz) => {
      makeBox(4.2, 0.75, 1.35, cafeTableMat, tx, 0.38, tz, true);
    });
  });
  // Spilled soup visual puddle near tray return
  const soupSpill = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 18),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.12,
      transparent: true,
      opacity: 0.72,
    }),
  );
  soupSpill.rotation.x = -Math.PI / 2;
  soupSpill.position.set(-33.5, 0.04, -6.8);
  scene.add(soupSpill);

  // --- 1F Classroom 1-1 ---
  const chalkboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.1, 5.2),
    new THREE.MeshStandardMaterial({ map: textures.chalkboard, roughness: 0.72 }),
  );
  chalkboard.position.set(-16.52, 1.55, -10.5);
  scene.add(chalkboard);
  makeBox(0.95, 0.96, 1.6, woodDoorMat, -14.2, 0.48, -10.5, true);

  [-11.5, -8.5, -5.5].forEach((dx) => {
    [-13.5, -10.5, -7.5].forEach((dz) => {
      const desk = createClassroomDeskSet();
      desk.position.set(dx, 0, dz);
      desk.rotation.y = -Math.PI / 2;
      scene.add(desk);
      addCollider(dx, dz, 0.98, 1.08, 0, 1.1);
    });
  });

  // Electrical Outlet + Spilled Water + Spark (Scenario: classroom)
  makeBox(0.14, 0.32, 0.45, concreteTrimMat, 1.75, 0.72, -12.5, false);
  const classroomSparkMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  classroomSparkMesh.position.set(1.58, 0.72, -12.5);
  scene.add(classroomSparkMesh);
  const classroomSparkLight = new THREE.PointLight(0xfacc15, 2.0, 5.5);
  classroomSparkLight.position.set(1.3, 0.9, -12.5);
  scene.add(classroomSparkLight);

  // --- 1F Nurse's Office ---
  const bedMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.85 });
  [5.2, 10.6].forEach((bx) => {
    makeBox(1.5, 0.55, 2.6, bedMat, bx, 0.275, -14.2, true);
    makeBox(1.45, 0.18, 1.7, blanketMat, bx, 0.62, -13.8, false);
  });
  makeBox(0.9, 0.25, 0.08, new THREE.MeshStandardMaterial({ color: 0xef4444 }), 8.0, 2.1, -17.45, false);
  makeBox(0.25, 0.9, 0.08, new THREE.MeshStandardMaterial({ color: 0xef4444 }), 8.0, 2.1, -17.45, false);

  // --- 1F Restroom ---
  const stallMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.45 });
  for (let i = 0; i < 3; i++) {
    const sx = 16.5 + i * 3.4;
    makeBox(0.14, 2.1, 2.8, stallMat, sx, 1.05, -16.1, true);
    makeBox(3.1, 1.9, 0.12, stallMat, sx + 1.65, 0.95, -14.7, true);
  }
  [-6.8, -9.5, -12.2].forEach((sz, idx) => {
    const sink = createRestroomSink(idx === 1);
    sink.position.set(29.1, 0, sz);
    sink.rotation.y = -Math.PI / 2;
    scene.add(sink);
    addCollider(29.0, sz, 0.9, 0.9, 0, 1.2);
  });

  const waterStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.08, 0.95, 10),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.08,
      transparent: true,
      opacity: 0.78,
    }),
  );
  waterStream.position.set(28.85, 0.62, -9.5);
  scene.add(waterStream);

  const waterPuddle = new THREE.Mesh(
    new THREE.CircleGeometry(3.1, 28),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.06,
      metalness: 0.35,
      transparent: true,
      opacity: 0.56,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  waterPuddle.rotation.x = -Math.PI / 2;
  waterPuddle.position.set(25.8, 0.045, -9.5);
  scene.add(waterPuddle);

  const wetFloorSign = createWetFloorSign();
  wetFloorSign.position.set(23.5, 0, -9.5);
  wetFloorSign.visible = false;
  scene.add(wetFloorSign);

  // --- 1F Science Lab (과학실) ---
  [34.5, 41.5].forEach((lx) => {
    [-14.2, -9.5].forEach((lz) => {
      makeBox(3.6, 0.86, 1.35, labBenchMat, lx, 0.43, lz, true);
    });
  });
  // Animated Alcohol Lamp Flame (extinguishes when lab_heat is resolved!)
  const labFlameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.52, 8),
    new THREE.MeshBasicMaterial({ color: 0xf97316 }),
  );
  labFlameMesh.position.set(35.8, 1.15, -14.2);
  scene.add(labFlameMesh);

  // --- 1F Hallway Props (Lockers, Drinking Fountain, Fire Cabinet) ---
  const lockerMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    roughness: 0.42,
    metalness: 0.35,
  });
  [-12, -9.5, 11.5, 14.0].forEach((lx) => {
    makeBox(2.1, 1.55, 0.55, lockerMat, lx, 0.78, 3.05, true);
  });
  // Drinking fountain outside restroom
  makeBox(1.4, 0.85, 0.55, steelMat, 21.5, 0.425, -3.2, true);
  // Fire extinguisher red cabinet
  makeBox(
    0.75,
    1.35,
    0.32,
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 }),
    3.6,
    0.72,
    -3.22,
    true,
  );

  // =========================================================
  // 7. ALL 40 MISSION BEACONS & FLOOR-AWARE MINI-ME NPCs
  // =========================================================
  const beacons = {} as CampusWorld['beacons'];
  const hazardNpcs = {} as CampusWorld['hazardNpcs'];

  // Select key landmark scenarios to spawn lively Mini-Me NPC students (keeps mobile FPS super smooth!)
  const npcScenarioIds = new Set<string>([
    'stairs',
    'stairs_rail',
    'hallway',
    'hallway_door',
    'rocks',
    'yard_goal',
    'yard_bars',
    'gym_mat',
    'restroom',
    'class_chair',
    'cafe_soup',
    'cafe_chopsticks',
    'lab_heat',
    'lab_cutter',
    'window',
    'f2_drop',
    'f2_art',
    'f2_library',
    'gate_crosswalk',
    'gate_phone',
  ]);

  const jacketPalette = [
    0x1e3a8a, 0x991b1b, 0x0369a1, 0xc2410c, 0x6b21a8, 0x0f766e, 0xbe185d, 0x374151,
  ];

  SAFETY_SCENARIOS.forEach((sc, idx) => {
    const beacon = createMissionBeacon(sc.accentColor);
    beacon.group.position.set(sc.position.x, sc.position.y, sc.position.z);
    // Initially hide 2F beacons when starting on 1F!
    beacon.group.visible = sc.floor === 1;
    scene.add(beacon.group);

    beacons[sc.id] = {
      ...beacon,
      floor: sc.floor,
      isIndoor: sc.isIndoor,
    };

    if (npcScenarioIds.has(sc.id)) {
      const rig = createStudentCharacter(
        {
          jacketColor: jacketPalette[idx % jacketPalette.length],
          pantsColor: 0x1e293b,
          hairColor: idx % 2 === 0 ? 0x1c1917 : 0x3f2e26,
          tieColor: idx % 3 === 0 ? 0xfacc15 : 0xf43f5e,
          backpackColor: 0x334155,
        },
        textures.contactShadow,
      );

      const npcPos = new THREE.Vector3(sc.position.x, sc.position.y, sc.position.z);
      if (sc.id === 'restroom') npcPos.set(27.2, 0, -11.4);
      else if (sc.id === 'window') npcPos.set(4.0, 4.2, 3.05);
      else if (sc.id === 'stairs') npcPos.set(-25.8, 1.05, -9.0);
      else if (sc.id === 'rocks') npcPos.set(-18.2, 0, 33.4);
      else if (sc.id === 'hallway') npcPos.set(-6.8, 0, -0.3);
      else npcPos.x += 0.9;

      rig.group.position.copy(npcPos);
      rig.group.visible = sc.floor === 1;
      scene.add(rig.group);

      let extraRig: StudentRig | undefined;
      if (sc.id === 'hallway') {
        extraRig = createStudentCharacter(
          {
            jacketColor: 0x0f766e,
            pantsColor: 0x1e293b,
            hairColor: 0x1f2937,
            tieColor: 0xf43f5e,
            backpackColor: 0x1e40af,
          },
          textures.contactShadow,
        );
        extraRig.group.position.set(-5.2, 0, 0.5);
        extraRig.group.rotation.y = -Math.PI * 0.75;
        scene.add(extraRig.group);
      }

      let speechBubble: THREE.Sprite | undefined;
      const bubbleLine = HAZARD_NPC_BUBBLES[sc.id];
      if (bubbleLine) {
        const bTex = createSpeechBubbleTexture(bubbleLine, sc.accentColor, 'alert');
        disposableTextures.push(bTex);
        speechBubble = createSpeechBubbleSprite(bTex);
        speechBubble.position.set(0, 2.15, 0);
        rig.group.add(speechBubble);
      }

      hazardNpcs[sc.id] = {
        id: sc.id,
        floor: sc.floor,
        isIndoor: sc.isIndoor,
        rig,
        extraRig,
        speechBubble,
        basePos: npcPos.clone(),
        resolved: false,
      };
    }
  });

  // =========================================================
  // 7B. INTERACTIVE CAMPUS STORY / ROLEPLAY NPCs (12 CHARACTERS)
  // =========================================================
  const storyNpcs: Record<string, StoryNpcState> = {};

  CAMPUS_NPCS.forEach((npc) => {
    const rig = createStudentCharacter(
      {
        jacketColor: npc.style.jacketColor,
        pantsColor: npc.style.pantsColor,
        hairColor: npc.style.hairColor,
        tieColor: npc.style.tieColor,
        backpackColor: npc.style.backpackColor,
        skinColor: npc.style.skinColor,
      },
      textures.contactShadow,
    );
    rig.group.position.set(npc.position.x, npc.position.y, npc.position.z);
    rig.group.rotation.y = npc.facingYaw;
    rig.group.visible = npc.floor === 1;
    scene.add(rig.group);

    const talkRingObj = createTalkRing(npc.accentColor);
    talkRingObj.group.position.set(npc.position.x, npc.position.y, npc.position.z);
    talkRingObj.group.visible = npc.floor === 1;
    scene.add(talkRingObj.group);

    const defaultBubbleTex = createSpeechBubbleTexture(
      npc.ambientBubble,
      npc.accentColor,
      'chat',
    );
    disposableTextures.push(defaultBubbleTex);

    let afterFixBubbleTex: THREE.CanvasTexture | undefined;
    if (npc.ambientBubbleAfterFix) {
      afterFixBubbleTex = createSpeechBubbleTexture(
        npc.ambientBubbleAfterFix,
        '#10b981',
        'chat',
      );
      disposableTextures.push(afterFixBubbleTex);
    }

    const speechBubble = createSpeechBubbleSprite(defaultBubbleTex);
    speechBubble.position.set(0, 2.2, 0);
    rig.group.add(speechBubble);

    storyNpcs[npc.id] = {
      id: npc.id,
      floor: npc.floor,
      isIndoor: npc.isIndoor,
      rig,
      talkRing: talkRingObj.group,
      speechBubble,
      defaultBubbleTex,
      afterFixBubbleTex,
      relatedScenarioId: npc.relatedScenarioId,
      basePos: new THREE.Vector3(npc.position.x, npc.position.y, npc.position.z),
      baseYaw: npc.facingYaw,
    };
  });

  // =========================================================
  // 8. FLOOR HEIGHT, ZONE DETECTION & STRICT FLOOR VISIBILITY
  // =========================================================
  const getFloorHeightAt = (x: number, z: number, currentY: number): number => {
    // Stairwell Flight 1: X in [-29.4, -23.1], Z in [-14.2, -3.8]
    if (x >= -29.4 && x <= -23.1 && z <= -3.8 && z >= -14.2) {
      const t = THREE.MathUtils.clamp((-3.8 - z) / 10.2, 0, 1);
      return t * 2.1;
    }
    // Mid-Landing: X in [-29.4, -17.0], Z in [-17.5, -14.0]
    if (x >= -29.4 && x <= -17.0 && z < -14.0 && z >= -17.6) {
      return 2.1;
    }
    // Stairwell Flight 2: X in [-22.9, -17.0], Z in [-14.2, -3.6]
    if (x >= -22.9 && x <= -17.0 && z <= -3.6 && z >= -14.2) {
      const t = THREE.MathUtils.clamp((z - -14.0) / 10.2, 0, 1);
      return 2.1 + t * 2.1;
    }
    // 2F Corridor + 2F Library + 2F Art Studio
    if (currentY >= 2.65) {
      // Corridor
      if (x >= -30.0 && x <= 30.0 && z >= -3.7 && z <= 3.7) return 4.2;
      // 2F North Rooms (Library & Art Studio)
      if (x >= -16.8 && x <= 30.0 && z >= -17.8 && z <= -3.5) return 4.2;
    }
    return 0;
  };

  const getZoneAt = (x: number, y: number, z: number) => {
    if (y >= 3.0) {
      if (z < -3.6 && x < 6.0) {
        return {
          name: '2층 도서관',
          surface: 'wood' as const,
          isStairs: false,
          isHallway: false,
          isWetPuddle: false,
        };
      }
      if (z < -3.6 && x >= 6.0) {
        return {
          name: '2층 미술실',
          surface: 'tile' as const,
          isStairs: false,
          isHallway: false,
          isWetPuddle: false,
        };
      }
      return {
        name: '2층 복도 · 창가',
        surface: 'tile' as const,
        isStairs: false,
        isHallway: true,
        isWetPuddle: false,
      };
    }

    if (x >= -29.4 && x <= -17.0 && z <= -3.8 && z >= -17.6) {
      return {
        name: '중앙 계단',
        surface: 'tile' as const,
        isStairs: true,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    if (x < -29.8 && z <= -3.6 && z >= -17.8) {
      return {
        name: '1층 급식실',
        surface: 'tile' as const,
        isStairs: false,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    if (x >= -16.8 && x <= 2.0 && z <= -3.6 && z >= -17.8) {
      return {
        name: '1-1 교실',
        surface: 'wood' as const,
        isStairs: false,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    if (x > 2.0 && x <= 14.0 && z <= -3.6 && z >= -17.8) {
      return {
        name: '보건실',
        surface: 'tile' as const,
        isStairs: false,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    if (x > 14.0 && x <= 29.8 && z <= -3.6 && z >= -17.8) {
      const dx = x - 25.8;
      const dz = z - -9.5;
      const inPuddle =
        !resolvedSet.has('restroom') && dx * dx + dz * dz < 3.1 * 3.1;
      return {
        name: '1층 화장실',
        surface: inPuddle ? ('water' as const) : ('tile' as const),
        isStairs: false,
        isHallway: false,
        isWetPuddle: inPuddle,
      };
    }
    if (x > 29.8 && z <= -3.6 && z >= -17.8) {
      return {
        name: '1층 과학실',
        surface: 'tile' as const,
        isStairs: false,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    if (x >= -46.0 && x <= 46.0 && z > -3.6 && z <= 3.7) {
      return {
        name: '1층 중앙 복도',
        surface: 'tile' as const,
        isStairs: false,
        isHallway: true,
        isWetPuddle: false,
      };
    }
    if (z >= 41.8) {
      return {
        name: '정문 · 스쿨존 통학로',
        surface: 'tile' as const,
        isStairs: false,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    if (x < -36.5 && z >= 12) {
      return {
        name: '서쪽 놀이터',
        surface: 'sand' as const,
        isStairs: false,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    if (x >= 37 && z >= 12) {
      return {
        name: '동쪽 체육관',
        surface: 'wood' as const,
        isStairs: false,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    if (x >= 16 && z >= 12) {
      return {
        name: '동쪽 농구코트',
        surface: 'tile' as const,
        isStairs: false,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    if (z <= 11.5) {
      return {
        name: '본관 앞 광장',
        surface: 'tile' as const,
        isStairs: false,
        isHallway: false,
        isWetPuddle: false,
      };
    }
    return {
      name: '안전학교 운동장',
      surface: 'sand' as const,
      isStairs: false,
      isHallway: false,
      isWetPuddle: false,
    };
  };

  let currentViewFloor: 1 | 2 = 1;
  let currentTitleMode = true;

  const refreshVisibility = () => {
    // 2F architecture is completely hidden when playing on 1F so 1F is 100% unobstructed and zero confusion!
    floor2Group.visible = currentTitleMode || currentViewFloor === 2;

    SAFETY_SCENARIOS.forEach((sc) => {
      const done = resolvedSet.has(sc.id);
      const b = beacons[sc.id];
      if (b) {
        if (done) {
          b.group.visible = false;
        } else if (currentTitleMode) {
          b.group.visible = sc.floor === 1;
        } else if (currentViewFloor === 1) {
          // On 1F: strictly hide ALL 2F missions!
          b.group.visible = sc.floor === 1;
        } else {
          // On 2F: show ONLY 2F missions (hide 1F indoor missions to stay crystal clear!)
          b.group.visible = sc.floor === 2;
        }
      }

      const npc = hazardNpcs[sc.id];
      if (npc) {
        const showNpc =
          currentTitleMode
            ? sc.floor === 1
            : currentViewFloor === 1
              ? sc.floor === 1
              : sc.floor === 2 || !sc.isIndoor;
        npc.rig.group.visible = showNpc;
        if (npc.extraRig) npc.extraRig.group.visible = showNpc;
        if (npc.speechBubble) {
          npc.speechBubble.visible = showNpc && !done && !currentTitleMode;
        }
      }
    });

    // Strict 1F / 2F visibility for interactive Story NPCs
    Object.values(storyNpcs).forEach((sNpc) => {
      const showStoryNpc =
        currentTitleMode
          ? sNpc.floor === 1
          : currentViewFloor === 1
            ? sNpc.floor === 1
            : sNpc.floor === 2 || !sNpc.isIndoor;
      sNpc.rig.group.visible = showStoryNpc;
      sNpc.talkRing.visible =
        showStoryNpc && !currentTitleMode && sNpc.floor === currentViewFloor;
      if (!showStoryNpc || currentTitleMode) {
        sNpc.speechBubble.visible = false;
      }
    });
  };

  const setPlayerFloorView = (floor: 1 | 2, isTitleMode: boolean) => {
    if (floor === currentViewFloor && isTitleMode === currentTitleMode) return;
    currentViewFloor = floor;
    currentTitleMode = isTitleMode;
    refreshVisibility();
  };

  const setScenarioResolved = (id: ScenarioId, resolved: boolean) => {
    if (resolved) resolvedSet.add(id);
    else resolvedSet.delete(id);

    if (hazardNpcs[id]) {
      hazardNpcs[id].resolved = resolved;
    }
    if (id === 'restroom') {
      waterStream.visible = !resolved;
      waterPuddle.visible = !resolved;
      wetFloorSign.visible = resolved;
    }
    if (id === 'rocks') {
      thrownRock.visible = !resolved;
    }
    if (id === 'classroom') {
      classroomSparkMesh.visible = !resolved;
      classroomSparkLight.intensity = resolved ? 0 : 2.0;
    }
    if (id === 'lab_heat') {
      labFlameMesh.visible = !resolved;
    }
    if (id === 'cafe_spill') {
      soupSpill.visible = !resolved;
    }

    // Update any Story NPC whose ambient speech bubble reacts to this scenario!
    Object.values(storyNpcs).forEach((sNpc) => {
      if (sNpc.relatedScenarioId === id && sNpc.afterFixBubbleTex) {
        const mat = sNpc.speechBubble.material as THREE.SpriteMaterial;
        mat.map = resolved ? sNpc.afterFixBubbleTex : sNpc.defaultBubbleTex;
        mat.needsUpdate = true;
      }
    });

    refreshVisibility();
  };

  refreshVisibility();

  return {
    colliders,
    beacons,
    hazardNpcs,
    storyNpcs,
    waterPuddle,
    waterStream,
    wetFloorSign,
    thrownRock,
    classroomSparkLight,
    classroomSparkMesh,
    labFlameMesh,
    flags,
    getFloorHeightAt,
    getZoneAt,
    setScenarioResolved,
    setPlayerFloorView,
    dispose: () => {
      disposableTextures.forEach((t) => t.dispose());
    },
  };
}
