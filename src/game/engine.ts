import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMPUS_NPCS } from '../data/npcs';
import { SAFETY_SCENARIOS, SCENARIO_MAP, ScenarioId } from '../data/scenarios';
import { soundEngine } from './audio';
import {
  animateStudentRig,
  createStudentCharacter,
  createWaypointArrow,
  StudentRig,
} from './models';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import { buildSchoolCampus, CampusWorld } from './world';

export type GameMode = 'title' | 'playing' | 'modal' | 'paused' | 'victory';

export interface HudSnapshot {
  zoneName: string;
  floor: 1 | 2;
  hp: number;
  stamina: number;
  alertStars: number;
  warningMessage: string | null;
  nearbyScenarioId: ScenarioId | null;
  nearbyNpcId: string | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  isSprinting: boolean;
  activeWaypointId: ScenarioId | null;
  waypointDistance: number | null;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onTriggerScenario: (
    scenarioId: ScenarioId,
    triggerMode: 'accident' | 'inspect',
    accidentCause?: string,
  ) => void;
  onTalkNpc: (npcId: string) => void;
  onContextLost?: () => void;
}

// Module-scope reusable scratch math (zero GC in render loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _dummyMat = new THREE.Matrix4();
const _dummyQuat = new THREE.Quaternion();
const _dummyPos = new THREE.Vector3();
const _dummyScale = new THREE.Vector3();
const _tmpColor = new THREE.Color();

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  colorHex: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class CampusGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTexturePack;
  private world: CampusWorld;
  private playerRig: StudentRig;
  private isSoftwareGl: boolean;
  private isMobileViewport: boolean;

  private mode: GameMode = 'title';
  private completedSet = new Set<ScenarioId>();
  private activeWaypointId: ScenarioId | null = 'hallway';

  // Player kinematic state
  private playerPos = new THREE.Vector3(0, 0, 14.5);
  private playerVelY = 0;
  private playerYaw = Math.PI; // Facing North (-Z) toward main building
  private isGrounded = true;
  private hp = 100;
  private stamina = 100;
  private alertStars = 0;

  // Risk meters for indirect accident experience
  private stairSprintTimer = 0;
  private hallwaySprintTimer = 0;
  private puddleSlipTimer = 0;
  private warningMessage: string | null = null;
  private warningFlashTimer = 0;
  private lastWarningBeep = 0;
  private tumbleTimer = 0;
  private accidentCooldown = 0;

  // Game feel: hitstop & camera shake
  private hitstopTimer = 0;
  private shakeIntensity = 0;

  // Third-person diorama camera state (wide overview by default so map fits at a glance!)
  private camYaw = 0; // 0 => camera behind player looking North (-Z)
  private camPitch = 0.72;
  private cameraZoomMode: 'wide' | 'close' = 'wide';
  private customZoomOffset = 0;
  private camCurrentPos = new THREE.Vector3(0, 13.5, 29);
  private camCurrentLook = new THREE.Vector3(0, 0.8, 13);
  private isDraggingCamera = false;
  private dragPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private waypointArrow: THREE.Group;

  // Inputs (separated continuous held vs edge-triggered)
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private touchSprint = false;
  private jumpRequested = false;
  private interactRequested = false;

  // Pooled particles (InstancedMesh)
  private particles: Particle[] = [];
  private particleMesh: THREE.InstancedMesh;
  private readonly maxParticles = 72;

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private hudEmitAccum = 0;
  private nearbyScenarioId: ScenarioId | null = null;
  private nearbyNpcId: string | null = null;
  private envTex: THREE.Texture | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.isMobileViewport =
      window.innerWidth < 820 || 'ontouchstart' in window;

    // 1. WebGL2 Renderer with Software-WebGL Guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const maxDpr = this.isMobileViewport ? 1.5 : 2.0;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr),
    );
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // WebGL context loss guard
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onContextLost?.();
    });

    // 2. Scene, Sky & Atmospheric Fog
    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xc2e0f9);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog(0xc2e0f9, 58, 168);

    // 3. Camera (clean architectural diorama FOV)
    this.camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.15,
      260,
    );

    // 4. Mandatory Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    pmrem.dispose();

    // 5. Warm/Cool 3-Point Daylight Rig (Single shadow caster for mobile 60fps)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x8d7b68, 0.92);
    hemi.position.set(0, 50, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4df, 1.75);
    sun.position.set(42, 60, 48);
    sun.castShadow = !this.isSoftwareGl;
    const shadowSize = this.isMobileViewport ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 175;
    const d = 62;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);

    const rimFill = new THREE.DirectionalLight(0xbfe0ff, 0.42);
    rimFill.position.set(-34, 24, -36);
    this.scene.add(rimFill);

    // 6. Procedural Textures & Campus World
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.world = buildSchoolCampus(this.scene, this.textures, maxAniso);

    // 7. Player Character (Safety Patrol Leader with Blue Blazer & Yellow Patrol Armband)
    this.playerRig = createStudentCharacter(
      {
        jacketColor: 0x1d4ed8,
        pantsColor: 0x1e293b,
        hairColor: 0x18181b,
        tieColor: 0xf59e0b,
        backpackColor: 0x0f172a,
        isPatrolLeader: true,
      },
      this.textures.contactShadow,
    );
    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.group);

    // Grounded golden waypoint pointer around mini-me's feet
    this.waypointArrow = createWaypointArrow();
    this.waypointArrow.position.set(this.playerPos.x, 0.06, this.playerPos.z);
    this.scene.add(this.waypointArrow);

    // 8. Pooled InstancedMesh Particle System (water splash, dust, sparks, confetti)
    const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.maxParticles);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 1,
        colorHex: 0xffffff,
      });
      _dummyMat.makeTranslation(0, -50, 0);
      this.particleMesh.setMatrixAt(i, _dummyMat);
      this.particleMesh.setColorAt(i, _tmpColor.setHex(0xffffff));
    }
    this.scene.add(this.particleMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTimestamp = performance.now();
    this.tick(this.lastTimestamp);
  }

  // =========================================================
  // PUBLIC API FOR REACT SHELL
  // =========================================================
  public setMode(mode: GameMode) {
    this.mode = mode;
    if (mode !== 'playing') {
      this.keys.clear();
      this.joyX = 0;
      this.joyY = 0;
      this.touchSprint = false;
      this.isDraggingCamera = false;
    }
    if (mode === 'playing') {
      this.tumbleTimer = 0;
      this.stairSprintTimer = 0;
      this.hallwaySprintTimer = 0;
      this.puddleSlipTimer = 0;
      this.warningMessage = null;
      this.world.setPlayerFloorView(this.playerPos.y >= 2.25 ? 2 : 1, false);
    } else if (mode === 'title') {
      this.world.setPlayerFloorView(1, true);
    }
  }

  public setTouchJoystick(x: number, y: number) {
    this.joyX = x;
    this.joyY = y;
  }

  public setTouchSprint(active: boolean) {
    this.touchSprint = active;
  }

  public triggerJump() {
    if (this.mode === 'playing') {
      this.jumpRequested = true;
    }
  }

  public triggerInteract() {
    if (this.mode === 'playing') {
      this.interactRequested = true;
    }
  }

  public resetCameraBehindPlayer() {
    this.camYaw = this.playerYaw + Math.PI;
    this.camPitch = this.cameraZoomMode === 'wide' ? 0.72 : 0.44;
    this.customZoomOffset = 0;
  }

  public toggleCameraZoom(): 'wide' | 'close' {
    this.cameraZoomMode = this.cameraZoomMode === 'wide' ? 'close' : 'wide';
    this.customZoomOffset = 0;
    this.camPitch = this.cameraZoomMode === 'wide' ? 0.72 : 0.44;
    return this.cameraZoomMode;
  }

  public markScenarioCompleted(id: ScenarioId) {
    this.completedSet.add(id);
    this.world.setScenarioResolved(id, true);
    this.hp = Math.min(100, this.hp + 20);
    this.alertStars = 0;
    this.tumbleTimer = 0;
    this.accidentCooldown = 2.0;

    // Celebration confetti burst around player!
    const confettiPalette = [0xfacc15, 0x38bdf8, 0x34d399, 0xf472b6, 0xf97316];
    for (let i = 0; i < 28; i++) {
      this.spawnParticle(
        this.playerPos.x,
        this.playerPos.y + 1.8,
        this.playerPos.z,
        (Math.random() - 0.5) * 6.5,
        2.5 + Math.random() * 4.5,
        (Math.random() - 0.5) * 6.5,
        0.9 + Math.random() * 0.6,
        1.1,
        confettiPalette[i % confettiPalette.length],
      );
    }

    // Prefer next incomplete mission on the current floor first!
    const currentFloor: 1 | 2 = this.playerPos.y >= 2.25 ? 2 : 1;
    const nextSameFloor = SAFETY_SCENARIOS.find(
      (s) => !this.completedSet.has(s.id) && s.floor === currentFloor,
    );
    const nextAny = SAFETY_SCENARIOS.find((s) => !this.completedSet.has(s.id));
    this.activeWaypointId = (nextSameFloor ?? nextAny)?.id ?? null;
    this.emitHud();
  }

  public setWaypoint(id: ScenarioId | null) {
    this.activeWaypointId = id;
    this.emitHud();
  }

  public healPlayerFull() {
    this.hp = 100;
    this.alertStars = 0;
    soundEngine.playCorrect();
    for (let i = 0; i < 16; i++) {
      this.spawnParticle(
        this.playerPos.x + (Math.random() - 0.5) * 0.9,
        this.playerPos.y + 0.6 + Math.random() * 0.8,
        this.playerPos.z + (Math.random() - 0.5) * 0.9,
        (Math.random() - 0.5) * 1.4,
        1.8 + Math.random() * 1.8,
        (Math.random() - 0.5) * 1.4,
        0.75,
        0.95,
        0x34d399,
      );
    }
    this.emitHud();
  }

  public teleportNearScenario(id: ScenarioId) {
    const sc = SCENARIO_MAP[id];
    if (!sc) return;
    let tx = sc.position.x;
    let ty = sc.position.y;
    let tz = sc.position.z + 2.1;

    if (id === 'stairs' || id === 'stairs_push') {
      tx = -25.8;
      ty = 0;
      tz = -2.2;
    } else if (id === 'stairs_rail') {
      tx = -25.0;
      ty = 2.1;
      tz = -15.6;
    } else if (id === 'restroom') {
      tx = 22.0;
      ty = 0;
      tz = -9.5;
    } else if (id === 'classroom') {
      tx = -3.8;
      ty = 0;
      tz = -12.5;
    } else if (id === 'window' || id === 'f2_drop' || id === 'f2_screen') {
      tx = sc.position.x - 1.8;
      ty = 4.2;
      tz = 0.6;
    } else if (id === 'f2_art' || id === 'f2_library') {
      tx = sc.position.x;
      ty = 4.2;
      tz = -7.0;
    } else if (id === 'hallway' || id === 'hallway_door' || id === 'hallway_locker') {
      tx = sc.position.x + 1.8;
      ty = 0;
      tz = 0.2;
    } else if (id === 'gate_crosswalk') {
      tx = 0;
      ty = 0;
      tz = 44.8;
    } else if (sc.category === 'cafeteria') {
      tx = -37.5;
      ty = 0;
      tz = -10.0;
    } else if (sc.category === 'science_lab') {
      tx = 37.8;
      ty = 0;
      tz = -11.5;
    } else if (id === 'yard_goal') {
      tx = -28.0;
      ty = 0;
      tz = 26.2;
    }

    this.playerPos.set(tx, ty, tz);
    this.playerVelY = 0;
    this.isGrounded = true;
    this.activeWaypointId = id;
    this.playerYaw = Math.atan2(sc.position.x - tx, sc.position.z - tz);
    this.camYaw = 0;
    this.camCurrentPos.set(tx, ty + 12.5, tz + 14.5);
    this.world.setPlayerFloorView(ty >= 2.25 ? 2 : 1, false);
    this.emitHud();
  }

  public resetFullGame() {
    this.completedSet.clear();
    SAFETY_SCENARIOS.forEach((sc) => this.world.setScenarioResolved(sc.id, false));
    this.playerPos.set(0, 0, 14.5);
    this.playerVelY = 0;
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.72;
    this.cameraZoomMode = 'wide';
    this.customZoomOffset = 0;
    this.hp = 100;
    this.stamina = 100;
    this.alertStars = 0;
    this.tumbleTimer = 0;
    this.activeWaypointId = 'hallway';
    this.warningMessage = null;
    this.world.setPlayerFloorView(1, false);
    this.emitHud();
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();
    this.world.dispose();
    this.textures.dispose();
    this.envTex?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  // =========================================================
  // INPUT & WINDOW EVENTS
  // =========================================================
  private onKeyDown = (e: KeyboardEvent) => {
    if (this.mode !== 'playing') return;
    const code = e.code;
    this.keys.add(code);
    if (code === 'Space') {
      e.preventDefault();
      this.jumpRequested = true;
    }
    if (code === 'KeyF' || code === 'Enter') {
      e.preventDefault();
      this.interactRequested = true;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onWindowBlur = () => {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.touchSprint = false;
    this.isDraggingCamera = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'playing') return;
    // Ignore clicks on UI buttons above canvas
    if (e.target !== this.renderer.domElement) return;
    soundEngine.unlock();
    this.isDraggingCamera = true;
    this.dragPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDraggingCamera || e.pointerId !== this.dragPointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    this.camYaw -= dx * 0.0055;
    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch + dy * 0.004,
      0.24,
      1.12,
    );
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing') return;
    this.customZoomOffset = THREE.MathUtils.clamp(
      this.customZoomOffset + e.deltaY * 0.012,
      -6.5,
      9.0,
    );
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerId === this.dragPointerId) {
      this.isDraggingCamera = false;
      this.dragPointerId = null;
    }
  };

  private onResize = () => {
    const w = this.container.clientWidth;
    const h = Math.max(this.container.clientHeight, 1);
    this.isMobileViewport = window.innerWidth < 820 || 'ontouchstart' in window;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const maxDpr = this.isMobileViewport ? 1.5 : 2.0;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr),
    );
    this.renderer.setSize(w, h);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  private unbindEvents() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener(
      'pointerdown',
      this.onPointerDown,
    );
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }

  // =========================================================
  // MAIN SIMULATION LOOP (GPU rAF / Software-GL fenceSync)
  // =========================================================
  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (now: number) => {
    if (this.disposed) return;

    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
    } else {
      this.elapsedTime += dt;
      this.updateAmbientWorld(dt);
      this.updateParticles(dt);

      if (this.mode === 'title') {
        this.updateTitleCamera(dt);
      } else if (this.mode === 'playing') {
        this.updatePlaying(dt);
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick(performance.now()));
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateTitleCamera(dt: number) {
    this.world.setPlayerFloorView(1, true);
    this.waypointArrow.visible = false;
    // Cinematic GTA-style sweeping aerial tour of Expanded Hanbit School Campus
    const angle = this.elapsedTime * 0.15;
    const radius = 44;
    _camDesired.set(
      Math.sin(angle) * radius,
      18.0 + Math.sin(angle * 2) * 2.2,
      12 + Math.cos(angle) * 30,
    );
    _lookTarget.set(0, 1.8, 3.0);
    this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, _camDesired.x, 3, dt);
    this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, _camDesired.y, 3, dt);
    this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, _camDesired.z, 3, dt);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(_lookTarget);
  }

  private updateAmbientWorld(dt: number) {
    const t = this.elapsedTime;

    // Wave school flags gently
    this.world.flags.forEach((flag, idx) => {
      flag.rotation.y = Math.sin(t * 2.8 + idx) * 0.18;
    });

    // Rotate & bob active GTA mission beacons
    SAFETY_SCENARIOS.forEach((sc) => {
      const b = this.world.beacons[sc.id];
      if (!b || !b.group.visible) return;
      b.chevron.rotation.y = t * 2.2;
      b.chevron.position.y = 2.75 + Math.sin(t * 3.4) * 0.24;
      const pulseScale = 1 + Math.sin(t * 4.0) * 0.08;
      b.ring.scale.set(pulseScale, pulseScale, 1);
    });

    // Animate Restroom leaking water stream & puddle shimmer
    if (this.world.waterStream.visible) {
      const s = 0.94 + Math.sin(t * 14) * 0.08;
      this.world.waterStream.scale.set(s, 1, s);
      const ps = 0.96 + Math.sin(t * 2.2) * 0.05;
      this.world.waterPuddle.scale.set(ps, ps, 1);

      if (Math.random() < dt * 10) {
        this.spawnParticle(
          28.8 + (Math.random() - 0.5) * 0.2,
          0.25,
          -9.5 + (Math.random() - 0.5) * 0.2,
          -0.6 - Math.random() * 1.1,
          1.2 + Math.random() * 1.2,
          (Math.random() - 0.5) * 1.2,
          0.45,
          0.65,
          0x38bdf8,
        );
      }
    }

    // Animate Classroom electrical outlet sparks
    if (!this.completedSet.has('classroom')) {
      const flicker = Math.sin(t * 26) > 0.25;
      this.world.classroomSparkMesh.visible = flicker;
      this.world.classroomSparkMesh.rotation.y = t * 8;
      this.world.classroomSparkLight.intensity = flicker ? 2.4 : 0.4;
    }

    // Animate Science Lab alcohol lamp flame
    if (this.world.labFlameMesh.visible) {
      const fs = 0.9 + Math.sin(t * 18) * 0.16;
      this.world.labFlameMesh.scale.set(fs, 1 + Math.cos(t * 22) * 0.2, fs);
    }

    // Animate Hazard NPCs performing risky vs resolved behaviors
    const stairsNpc = this.world.hazardNpcs.stairs;
    if (stairsNpc && stairsNpc.rig.group.visible) {
      if (!stairsNpc.resolved) {
        const cycle = (Math.sin(t * 2.6) + 1) * 0.5;
        stairsNpc.rig.group.position.z = -6.8 - cycle * 4.5;
        stairsNpc.rig.group.position.y = this.world.getFloorHeightAt(
          stairsNpc.rig.group.position.x,
          stairsNpc.rig.group.position.z,
          1.0,
        );
        stairsNpc.rig.group.rotation.y = Math.cos(t * 2.6) > 0 ? Math.PI : 0;
        animateStudentRig(stairsNpc.rig, t, 0.95, false);
      } else {
        stairsNpc.rig.group.position.set(-24.2, 0.85, -8.0);
        stairsNpc.rig.group.rotation.y = 0;
        animateStudentRig(stairsNpc.rig, t, 0, false);
      }
    }

    const rocksNpc = this.world.hazardNpcs.rocks;
    if (rocksNpc && rocksNpc.rig.group.visible) {
      if (!rocksNpc.resolved) {
        const throwPhase = (t * 0.7) % 1;
        rocksNpc.rig.group.rotation.y = 0.65;
        animateStudentRig(rocksNpc.rig, t, 0, false);
        rocksNpc.rig.rightArm.rotation.x =
          throwPhase < 0.25 ? -2.4 * (throwPhase / 0.25) : -0.4;
        const arcT = Math.max(0, (throwPhase - 0.22) / 0.78);
        this.world.thrownRock.position.set(
          -17.8 + arcT * 9.5,
          1.3 + Math.sin(arcT * Math.PI) * 3.8 - arcT * 1.1,
          33.0 - arcT * 7.5,
        );
        this.world.thrownRock.rotation.x += dt * 8;
      } else {
        rocksNpc.rig.group.rotation.y = 0.2;
        animateStudentRig(rocksNpc.rig, t, 0, false);
      }
    }

    const hallwayNpc = this.world.hazardNpcs.hallway;
    if (hallwayNpc && hallwayNpc.rig.group.visible) {
      if (!hallwayNpc.resolved) {
        const ox = Math.sin(t * 3.8) * 1.9;
        hallwayNpc.rig.group.position.set(-6.5 + ox, 0, -0.5);
        hallwayNpc.rig.group.rotation.y = Math.cos(t * 3.8) > 0 ? Math.PI / 2 : -Math.PI / 2;
        animateStudentRig(hallwayNpc.rig, t, 0.9, false);

        if (hallwayNpc.extraRig) {
          hallwayNpc.extraRig.group.position.set(-5.3 - ox * 0.8, 0, 0.7);
          hallwayNpc.extraRig.group.rotation.y =
            Math.cos(t * 3.8) > 0 ? -Math.PI / 2 : Math.PI / 2;
          animateStudentRig(hallwayNpc.extraRig, t + 0.4, 0.85, false);
        }
      } else {
        hallwayNpc.rig.group.position.set(-7.6, 0, -0.8);
        hallwayNpc.rig.group.rotation.y = 0.3;
        animateStudentRig(hallwayNpc.rig, t, 0, false);
        if (hallwayNpc.extraRig) {
          hallwayNpc.extraRig.group.position.set(-5.8, 0, -0.8);
          hallwayNpc.extraRig.group.rotation.y = -0.3;
          animateStudentRig(hallwayNpc.extraRig, t, 0, false);
        }
      }
    }

    const winNpc = this.world.hazardNpcs.window;
    if (winNpc && winNpc.rig.group.visible) {
      if (!winNpc.resolved) {
        winNpc.rig.group.position.set(4.0, 4.2, 3.02);
        winNpc.rig.group.rotation.y = 0;
        animateStudentRig(winNpc.rig, t, 0, false);
        winNpc.rig.bodyPivot.rotation.x = 0.48 + Math.sin(t * 3.2) * 0.1;
      } else {
        winNpc.rig.group.position.set(4.0, 4.2, 1.3);
        winNpc.rig.group.rotation.y = Math.PI;
        animateStudentRig(winNpc.rig, t, 0, false);
      }
    }

    // Gentle idle animations & proximity speech bubbles for hazard NPCs
    const playerFloor: 1 | 2 = this.playerPos.y >= 2.25 ? 2 : 1;
    Object.values(this.world.hazardNpcs).forEach((npc) => {
      if (!npc.rig.group.visible) return;
      if (
        npc.id !== 'stairs' &&
        npc.id !== 'rocks' &&
        npc.id !== 'hallway' &&
        npc.id !== 'window'
      ) {
        animateStudentRig(npc.rig, t, 0, false);
      }
      if (npc.speechBubble) {
        const dist = Math.hypot(
          this.playerPos.x - npc.rig.group.position.x,
          this.playerPos.z - npc.rig.group.position.z,
        );
        const showBubble =
          this.mode !== 'title' &&
          !npc.resolved &&
          npc.floor === playerFloor &&
          dist < 12.0;
        npc.speechBubble.visible = showBubble;
        if (showBubble) {
          npc.speechBubble.position.y = 2.15 + Math.sin(t * 3.4 + npc.basePos.x) * 0.08;
        }
      }
    });

    // Interactive Story NPCs: warm waving when player approaches + proximity speech bubbles
    Object.values(this.world.storyNpcs).forEach((sNpc) => {
      if (!sNpc.rig.group.visible) return;
      animateStudentRig(sNpc.rig, t + sNpc.basePos.x * 0.13, 0, false);

      const dx = this.playerPos.x - sNpc.basePos.x;
      const dz = this.playerPos.z - sNpc.basePos.z;
      const dist = Math.hypot(dx, dz);
      const onSameFloor = sNpc.floor === playerFloor;

      // Turn warmly toward player & wave when nearby
      const targetYaw =
        this.mode !== 'title' && onSameFloor && dist < 6.5
          ? Math.atan2(dx, dz)
          : sNpc.baseYaw;
      let yawDiff = targetYaw - sNpc.rig.group.rotation.y;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      sNpc.rig.group.rotation.y += yawDiff * Math.min(1, dt * 6);

      if (this.mode !== 'title' && onSameFloor && dist < 5.5) {
        sNpc.rig.rightArm.rotation.x = -2.35;
        sNpc.rig.rightArm.rotation.z = -0.35 + Math.sin(t * 8.5) * 0.28;
      } else {
        sNpc.rig.rightArm.rotation.z = 0;
      }

      // Gently pulse ground talk ring
      const s = 1 + Math.sin(t * 2.8 + sNpc.basePos.z) * 0.07;
      sNpc.talkRing.scale.set(s, 1, s);

      // Show speech bubble dynamically within comfortable reading distance
      const showBubble =
        this.mode !== 'title' && onSameFloor && dist < 13.8;
      sNpc.speechBubble.visible = showBubble;
      if (showBubble) {
        sNpc.speechBubble.position.y = 2.22 + Math.sin(t * 2.9 + sNpc.basePos.x) * 0.07;
      }
    });
  }

  private updatePlaying(dt: number) {
    if (this.accidentCooldown > 0) this.accidentCooldown -= dt;
    if (this.warningFlashTimer > 0) {
      this.warningFlashTimer -= dt;
      if (this.warningFlashTimer <= 0) this.warningMessage = null;
    }

    // Keyboard camera yaw rotate (Q/E)
    if (this.keys.has('KeyQ')) this.camYaw += 1.9 * dt;
    if (this.keys.has('KeyE')) this.camYaw -= 1.9 * dt;

    // Combine keyboard + mobile joystick input
    let inX = this.joyX;
    let inZ = this.joyY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;

    const inputMag = Math.min(1, Math.hypot(inX, inZ));
    const wantsSprint =
      (this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.touchSprint) &&
      inputMag > 0.25 &&
      this.stamina > 4;

    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 14 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 36 * dt);
    }

    // Movement relative to camera yaw (snappy, effortless Mini-Me agility!)
    _forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    _right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    _moveDir.set(0, 0, 0);

    if (inputMag > 0.08 && this.tumbleTimer <= 0) {
      _moveDir
        .addScaledVector(_right, inX)
        .addScaledVector(_forward, -inZ)
        .normalize();

      const moveSpeed = (wantsSprint ? 13.2 : 8.4) * inputMag;
      const nextX = this.playerPos.x + _moveDir.x * moveSpeed * dt;
      const nextZ = this.playerPos.z + _moveDir.z * moveSpeed * dt;

      // Axis-separated AABB collision resolution (smooth wall sliding)
      if (!this.collidesAt(nextX, this.playerPos.y, this.playerPos.z)) {
        this.playerPos.x = nextX;
      }
      if (!this.collidesAt(this.playerPos.x, this.playerPos.y, nextZ)) {
        this.playerPos.z = nextZ;
      }

      // Smoothly rotate character toward movement direction
      const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 15);
    }

    // Jump & vertical gravity with multi-floor & staircase height resolution
    const floorY = this.world.getFloorHeightAt(
      this.playerPos.x,
      this.playerPos.z,
      this.playerPos.y,
    );

    if (this.jumpRequested && this.isGrounded && this.tumbleTimer <= 0) {
      this.playerVelY = 6.2;
      this.isGrounded = false;
      soundEngine.playJump();
    }
    this.jumpRequested = false;

    if (!this.isGrounded || this.playerPos.y > floorY + 0.06) {
      this.playerVelY -= 18.5 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= floorY) {
        this.playerPos.y = floorY;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
    } else {
      // Smoothly stick to stair incline while walking up/down
      this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, floorY, 24, dt);
      this.isGrounded = true;
    }

    // Clamp to expanded outer campus bounds (includes West Playground, East Gym & South School Zone)
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -53.5, 53.5);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -18.5, 51.6);

    // Zone & Surface detection
    const zone = this.world.getZoneAt(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
    );

    if (inputMag > 0.12 && this.isGrounded && this.tumbleTimer <= 0) {
      soundEngine.playFootstep(zone.surface, wantsSprint);
      if (wantsSprint && zone.surface === 'sand' && Math.random() < dt * 14) {
        this.spawnParticle(
          this.playerPos.x,
          this.playerPos.y + 0.1,
          this.playerPos.z,
          (Math.random() - 0.5) * 1.4,
          0.6 + Math.random() * 0.7,
          (Math.random() - 0.5) * 1.4,
          0.42,
          0.9,
          0xd8b589,
        );
      }
    }

    // =========================================================
    // LIVE INDIRECT ACCIDENT DETECTION (GTA-style Risk & Slip!)
    // =========================================================
    if (this.accidentCooldown <= 0 && this.tumbleTimer <= 0) {
      let currentStars = 0;

      // 1) Running on Stairs -> Slip & Fall Accident!
      if (zone.isStairs && wantsSprint) {
        this.stairSprintTimer += dt;
        currentStars = Math.max(currentStars, this.stairSprintTimer > 0.35 ? 3 : 2);
        this.setWarning('⚠️ 계단에서 뛰고 있습니다! 미끄러질 위험이 매우 높습니다!');
        if (this.stairSprintTimer >= 0.85) {
          this.triggerLiveAccident(
            'stairs',
            '계단에서 빠르게 뛰다가 발을 헛디뎌 미끄러졌습니다!',
          );
          return;
        }
      } else {
        this.stairSprintTimer = Math.max(0, this.stairSprintTimer - dt * 2.2);
      }

      // 2) Running in Indoor Hallway -> Collision / Trip Accident!
      if (zone.isHallway && wantsSprint) {
        this.hallwaySprintTimer += dt;
        currentStars = Math.max(currentStars, this.hallwaySprintTimer > 0.55 ? 2 : 1);
        this.setWarning('⚠️ 복도에서 뛰고 있습니다! 교실 문·친구와 충돌 위험!');
        if (this.hallwaySprintTimer >= 1.35) {
          this.triggerLiveAccident(
            'hallway',
            '복도에서 뛰어가다 갑자기 열린 문과 친구를 피하지 못해 넘어졌습니다!',
          );
          return;
        }
      } else {
        this.hallwaySprintTimer = Math.max(0, this.hallwaySprintTimer - dt * 1.8);
      }

      // 3) Sprinting on Wet Restroom Puddle -> Hydroplane Slip!
      if (zone.isWetPuddle && wantsSprint) {
        this.puddleSlipTimer += dt;
        currentStars = Math.max(currentStars, 3);
        this.setWarning('⚠️ 물이 고인 화장실 바닥입니다! 뛰면 크게 미끄러집니다!');
        if (this.puddleSlipTimer >= 0.45) {
          this.triggerLiveAccident(
            'restroom',
            '수도꼭지에서 넘친 물웅덩이를 밟고 크게 미끄러졌습니다!',
          );
          return;
        }
      } else {
        this.puddleSlipTimer = Math.max(0, this.puddleSlipTimer - dt * 2.5);
      }

      this.alertStars = currentStars;
    }

    // Update Player 3D Rig & Grounded Waypoint Arrow
    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.rotation.y = this.playerYaw;
    const speedRatio = inputMag > 0.08 ? (wantsSprint ? 1.0 : 0.52) : 0;
    animateStudentRig(
      this.playerRig,
      this.elapsedTime,
      speedRatio,
      !this.isGrounded,
      this.tumbleTimer > 0 ? 1 : 0,
    );

    // Strictly hide 2F architecture & 2F missions while on 1F; reveal cleanly on 2F!
    const currentFloor: 1 | 2 = this.playerPos.y >= 2.25 ? 2 : 1;
    this.world.setPlayerFloorView(currentFloor, false);

    // Update golden feet compass arrow toward active mission (or staircase if on another floor!)
    if (this.activeWaypointId && !this.completedSet.has(this.activeWaypointId)) {
      const target = SCENARIO_MAP[this.activeWaypointId];
      if (target) {
        const navX =
          target.floor !== currentFloor
            ? currentFloor === 1
              ? -25.8
              : -19.9
            : target.position.x;
        const navZ =
          target.floor !== currentFloor ? -4.2 : target.position.z;
        const dx = navX - this.playerPos.x;
        const dz = navZ - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        this.waypointArrow.visible = dist > 2.2;
        this.waypointArrow.position.set(
          this.playerPos.x,
          this.playerPos.y + 0.07,
          this.playerPos.z,
        );
        this.waypointArrow.rotation.y = Math.atan2(dx, dz);
      } else {
        this.waypointArrow.visible = false;
      }
    } else {
      this.waypointArrow.visible = false;
    }

    // Check Nearby Active Mission Scenario (STRICTLY on the player's current floor!)
    let foundNear: ScenarioId | null = null;
    let bestDist = Infinity;
    for (const sc of SAFETY_SCENARIOS) {
      if (this.completedSet.has(sc.id)) continue;
      if (sc.floor !== currentFloor) continue;
      const dy = Math.abs(this.playerPos.y - sc.position.y);
      if (dy > 2.2) continue;
      const dist = Math.hypot(
        this.playerPos.x - sc.position.x,
        this.playerPos.z - sc.position.z,
      );
      if (dist <= sc.radius && dist < bestDist) {
        bestDist = dist;
        foundNear = sc.id;
      }
    }

    // Check Nearby Interactive Story NPC (STRICTLY on the player's current floor!)
    let foundNpc: string | null = null;
    let bestNpcDist = Infinity;
    for (const npc of CAMPUS_NPCS) {
      if (npc.floor !== currentFloor) continue;
      const dy = Math.abs(this.playerPos.y - npc.position.y);
      if (dy > 2.2) continue;
      const dist = Math.hypot(
        this.playerPos.x - npc.position.x,
        this.playerPos.z - npc.position.z,
      );
      if (dist <= 3.1 && dist < bestNpcDist) {
        bestNpcDist = dist;
        foundNpc = npc.id;
      }
    }

    // Pick whichever interactive target is closer so F-key prompt is crystal clear
    if (foundNear && foundNpc) {
      if (bestNpcDist < bestDist) {
        this.nearbyScenarioId = null;
        this.nearbyNpcId = foundNpc;
      } else {
        this.nearbyScenarioId = foundNear;
        this.nearbyNpcId = null;
      }
    } else {
      this.nearbyScenarioId = foundNear;
      this.nearbyNpcId = foundNpc;
    }

    // Edge-triggered Interact action
    if (this.interactRequested) {
      this.interactRequested = false;
      if (this.nearbyScenarioId) {
        soundEngine.playUiClick();
        this.callbacks.onTriggerScenario(this.nearbyScenarioId, 'inspect');
        return;
      }
      if (this.nearbyNpcId) {
        soundEngine.playUiClick();
        this.callbacks.onTalkNpc(this.nearbyNpcId);
        return;
      }
    }

    // Update Third-Person GTA Camera with Smart Indoor Pull-In & Shake
    this.updateChaseCamera(dt, wantsSprint);

    // Throttled HUD snapshot emit (~20 Hz so React stays super light!)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud(zone.name, wantsSprint);
    }
  }

  private setWarning(msg: string) {
    this.warningMessage = msg;
    this.warningFlashTimer = 0.7;
    if (this.elapsedTime - this.lastWarningBeep > 0.45) {
      this.lastWarningBeep = this.elapsedTime;
      soundEngine.playWarningTick();
    }
  }

  private triggerLiveAccident(id: ScenarioId, cause: string) {
    this.tumbleTimer = 1.2;
    this.hitstopTimer = 0.065; // Crisp 65ms impact hitstop
    this.shakeIntensity = 0.45;
    this.hp = Math.max(25, this.hp - 25);
    this.alertStars = 3;
    this.stairSprintTimer = 0;
    this.hallwaySprintTimer = 0;
    this.puddleSlipTimer = 0;
    this.accidentCooldown = 2.5;
    soundEngine.playAccidentImpact();

    // Impact particle burst
    const pColor = id === 'restroom' ? 0x38bdf8 : 0xfbbf24;
    for (let i = 0; i < 18; i++) {
      this.spawnParticle(
        this.playerPos.x,
        this.playerPos.y + 0.6,
        this.playerPos.z,
        (Math.random() - 0.5) * 5.2,
        1.6 + Math.random() * 2.8,
        (Math.random() - 0.5) * 5.2,
        0.55,
        0.95,
        pColor,
      );
    }

    this.emitHud();
    this.callbacks.onTriggerScenario(id, 'accident', cause);
  }

  private updateChaseCamera(dt: number, isSprinting: boolean) {
    // Elevated Diorama Overview Camera: shows entire campus zones at a glance without indoor clipping!
    const baseDist = this.cameraZoomMode === 'wide' ? 18.5 : 9.8;
    const targetDist = THREE.MathUtils.clamp(
      baseDist + this.customZoomOffset,
      7.5,
      28.0,
    );

    const horizDist = Math.cos(this.camPitch) * targetDist;
    const vertOffset = Math.sin(this.camPitch) * targetDist + 1.1;

    _camDesired.set(
      this.playerPos.x + Math.sin(this.camYaw) * horizDist,
      this.playerPos.y + vertOffset,
      this.playerPos.z + Math.cos(this.camYaw) * horizDist,
    );

    // Exponential damping for smooth diorama tracking
    this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, _camDesired.x, 9, dt);
    this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, _camDesired.y, 9, dt);
    this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, _camDesired.z, 9, dt);

    // Subtle FOV widen during sprint
    const targetFov = isSprinting ? 52 : 48;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // Decaying camera shake
    let sx = 0;
    let sy = 0;
    if (this.shakeIntensity > 0.005) {
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 8, dt);
    }

    this.camera.position.set(
      this.camCurrentPos.x + sx,
      this.camCurrentPos.y + sy,
      this.camCurrentPos.z,
    );

    _lookTarget.set(
      this.playerPos.x,
      this.playerPos.y + 0.72,
      this.playerPos.z,
    );
    this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, _lookTarget.x, 14, dt);
    this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, _lookTarget.y, 14, dt);
    this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, _lookTarget.z, 14, dt);
    this.camera.lookAt(this.camCurrentLook);
  }

  private collidesAt(x: number, y: number, z: number): boolean {
    const r = 0.33;
    const feetY = y + 0.22;
    const headY = y + 1.18;
    for (let i = 0; i < this.world.colliders.length; i++) {
      const c = this.world.colliders[i];
      if (headY <= c.minY || feetY >= c.maxY) continue;
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    size: number,
    colorHex: number,
  ) {
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = vx;
        p.vy = vy;
        p.vz = vz;
        p.life = maxLife;
        p.maxLife = maxLife;
        p.size = size;
        p.colorHex = colorHex;
        this.particleMesh.setColorAt(i, _tmpColor.setHex(colorHex));
        if (this.particleMesh.instanceColor) {
          this.particleMesh.instanceColor.needsUpdate = true;
        }
        return;
      }
    }
  }

  private updateParticles(dt: number) {
    let dirty = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummyMat.makeTranslation(0, -50, 0);
        this.particleMesh.setMatrixAt(i, _dummyMat);
        continue;
      }
      p.vy -= 9.2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      const s = p.size * ratio;
      _dummyPos.set(p.x, p.y, p.z);
      _dummyScale.set(s, s, s);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      this.particleMesh.setMatrixAt(i, _dummyMat);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private emitHud(zoneOverride?: string, isSprinting = false) {
    const zoneName =
      zoneOverride ??
      this.world.getZoneAt(this.playerPos.x, this.playerPos.y, this.playerPos.z)
        .name;

    let waypointDistance: number | null = null;
    if (this.activeWaypointId) {
      const target = SCENARIO_MAP[this.activeWaypointId];
      if (target) {
        waypointDistance = Math.round(
          Math.hypot(
            this.playerPos.x - target.position.x,
            this.playerPos.z - target.position.z,
          ),
        );
      }
    }

    this.callbacks.onHudUpdate({
      zoneName,
      floor: this.playerPos.y >= 2.25 ? 2 : 1,
      hp: Math.round(this.hp),
      stamina: Math.round(this.stamina),
      alertStars: this.alertStars,
      warningMessage: this.warningMessage,
      nearbyScenarioId: this.nearbyScenarioId,
      nearbyNpcId: this.nearbyNpcId,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      cameraYaw: this.camYaw,
      isSprinting,
      activeWaypointId: this.activeWaypointId,
      waypointDistance,
    });
  }
}
