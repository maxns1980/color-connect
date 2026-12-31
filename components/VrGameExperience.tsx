import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import {
  BOARD_COLS,
  BOARD_ROWS,
  FALL_ANIMATION_DURATION_MS,
  TOP_SCORES_TO_DISPLAY,
} from '../constants';
import {
  Ball,
  BallColor,
  BallStyle,
  BoardState,
  HighScoreEntry,
  Position,
  SelectedBallEntity,
} from '../types';
import { BackgroundTheme } from '../lib/backgrounds';
import { ComboState } from '../lib/combo';
import { BALL_EXPLOSION_PALETTES, ExplosionBurstEvent } from '../lib/explosions';
import { GEMSTONE_PALETTES } from '../lib/gemstones';
import { HEART_PALETTES } from '../lib/hearts';
import { formatLeaderboardScore } from '../lib/leaderboard';
import { PausePhase } from '../lib/pause';
import {
  VR_BALL_HEX_COLORS,
  VR_BOARD_HEIGHT,
  VR_BOARD_POSITION,
  VR_BOARD_WIDTH,
  VR_CELL_SIZE,
  getBallSpriteUrl,
  getBoardCellLocalPosition,
  mapLocalPointToBoardCell,
} from '../lib/vrSupport';

export interface VrGameSnapshot {
  language: 'en' | 'pl';
  board: BoardState;
  selectedBalls: SelectedBallEntity[];
  hintPositions: Position[];
  animatingBalls: Map<string, { fromRow: number }>;
  burstEvents: ExplosionBurstEvent[];
  ballStyle: BallStyle;
  backgroundImageUrl: string | null;
  backgroundTheme: BackgroundTheme | null;
  score: number;
  timeLeft: number;
  comboState: ComboState;
  rankDisplay: string | null;
  gameStarted: boolean;
  isGameOver: boolean;
  isShuffling: boolean;
  pausePhase: PausePhase;
  resumeCountdown: number;
  gameMode: 'normal' | 'daily';
  dailyChallengeDate: string;
  leaderboardTab: 'overall' | 'daily';
  highScores: HighScoreEntry[];
  dailyHighScores: HighScoreEntry[];
  showNameInput: boolean;
  isCustomThemedBallStyle: boolean;
}

export interface VrGameExperienceProps {
  xrSession: XRSession;
  snapshot: VrGameSnapshot;
  onSessionEnded: () => void;
  onVrSelectStart: (row: number, col: number) => 'none' | 'start';
  onVrSelectMove: (row: number, col: number) => 'none' | 'extend' | 'backtrack';
  onVrSelectEnd: () => void;
  onStartGame: () => void;
  onStartDailyGame: () => void;
  onRestartGame: () => void;
  onPauseToggle: () => void;
  onCycleBackground: () => void;
  onToggleLeaderboardTab: () => void;
  onExitVr: () => void;
}

interface BallVisualEntry {
  key: string;
  ballId: string;
  color: BallColor;
  ballStyle: BallStyle;
  powerUpType?: 'colorBomb' | 'universalBomb';
  group: THREE.Group;
  ringMesh: THREE.Mesh | null;
  fallStartTimeMs: number;
  fallFromY: number;
  targetX: number;
  targetY: number;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface Shockwave3D {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface VrButtonEntry {
  id: string;
  label: string;
  accent: string;
  mesh: THREE.Mesh;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  onClick: () => void;
  visible: boolean;
  lastSignature: string;
}

interface ControllerSlot {
  controller: THREE.XRTargetRaySpace;
  grip: THREE.XRGripSpace;
  laserLine: THREE.Line;
  laserPositions: Float32Array;
  hitDot: THREE.Mesh;
  isSelecting: boolean;
  isBoardDragging: boolean;
  lastCellKey: string | null;
  hoveredButtonId: string | null;
}

// Reusable module-scoped math helpers (zero GC inside animation loop)
const _tempMatrix = new THREE.Matrix4();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _localHit = new THREE.Vector3();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.046);
  s.bezierCurveTo(0.015, -0.036, 0.056, -0.008, 0.056, 0.02);
  s.bezierCurveTo(0.056, 0.046, 0.028, 0.058, 0.01, 0.045);
  s.bezierCurveTo(0.004, 0.04, 0.001, 0.034, 0, 0.029);
  s.bezierCurveTo(-0.001, 0.034, -0.004, 0.04, -0.01, 0.045);
  s.bezierCurveTo(-0.028, 0.058, -0.056, 0.046, -0.056, 0.02);
  s.bezierCurveTo(-0.056, -0.008, -0.015, -0.036, 0, -0.046);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

function createRoundedBoxGeometry(size: number, radius: number): THREE.ExtrudeGeometry {
  const half = size / 2 - radius;
  const shape = new THREE.Shape();
  shape.moveTo(-half, -half - radius);
  shape.lineTo(half, -half - radius);
  shape.quadraticCurveTo(half + radius, -half - radius, half + radius, -half);
  shape.lineTo(half + radius, half);
  shape.quadraticCurveTo(half + radius, half + radius, half, half + radius);
  shape.lineTo(-half, half + radius);
  shape.quadraticCurveTo(-half - radius, half + radius, -half - radius, half);
  shape.lineTo(-half - radius, -half);
  shape.quadraticCurveTo(-half - radius, -half - radius, -half, -half - radius);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size * 0.45,
    bevelEnabled: true,
    bevelThickness: size * 0.16,
    bevelSize: radius * 0.65,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createBoardGridTexture(theme: BackgroundTheme | null): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.88)');
  grad.addColorStop(1, 'rgba(7, 11, 22, 0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (theme?.boardTint) {
    ctx.fillStyle = theme.boardTint;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const cellW = canvas.width / BOARD_COLS;
  const cellH = canvas.height / BOARD_ROWS;

  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.015)';
      ctx.fillRect(c * cellW + 3, r * cellH + 3, cellW - 6, cellH - 6);
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * cellW + 3, r * cellH + 3, cellW - 6, cellH - 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRadialGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
  grad.addColorStop(0.5, 'rgba(250, 204, 21, 0.35)');
  grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function renderButtonCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  label: string,
  accent: string,
  hovered: boolean
) {
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);

  drawRoundedRect(ctx, 8, 8, width - 16, height - 16, 28);
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  if (hovered) {
    bg.addColorStop(0, '#334155');
    bg.addColorStop(1, '#1e293b');
  } else {
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(1, '#0f172a');
  }
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.lineWidth = hovered ? 7 : 4;
  ctx.strokeStyle = hovered ? '#fde68a' : accent;
  ctx.stroke();

  ctx.fillStyle = hovered ? '#ffffff' : '#f8fafc';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, width / 2, height / 2 + 2, width - 56);
}

function formatTimeMMSS(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function pulseControllerHaptics(controller: THREE.XRTargetRaySpace, intensity: number, durationMs: number) {
  const xrInputSource = (controller as unknown as { userData: { inputSource?: XRInputSource } }).userData.inputSource;
  const actuators = xrInputSource?.gamepad?.hapticActuators;
  if (actuators && actuators.length > 0 && typeof actuators[0].pulse === 'function') {
    actuators[0].pulse(intensity, durationMs).catch(() => {});
  }
}

export const VrGameExperience: React.FC<VrGameExperienceProps> = ({
  xrSession,
  snapshot,
  onSessionEnded,
  onVrSelectStart,
  onVrSelectMove,
  onVrSelectEnd,
  onStartGame,
  onStartDailyGame,
  onRestartGame,
  onPauseToggle,
  onCycleBackground,
  onToggleLeaderboardTab,
  onExitVr,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const snapshotRef = useRef<VrGameSnapshot>(snapshot);
  snapshotRef.current = snapshot;

  const callbacksRef = useRef({
    onSessionEnded,
    onVrSelectStart,
    onVrSelectMove,
    onVrSelectEnd,
    onStartGame,
    onStartDailyGame,
    onRestartGame,
    onPauseToggle,
    onCycleBackground,
    onToggleLeaderboardTab,
    onExitVr,
  });
  callbacksRef.current = {
    onSessionEnded,
    onVrSelectStart,
    onVrSelectMove,
    onVrSelectEnd,
    onStartGame,
    onStartDailyGame,
    onRestartGame,
    onPauseToggle,
    onCycleBackground,
    onToggleLeaderboardTab,
    onExitVr,
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local-floor');
    mount.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070b14');
    scene.fog = new THREE.FogExp2('#070b14', 0.025);

    const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 60);
    camera.position.set(0, 1.6, 0);

    // Studio environment reflections for glossy spheres, gemstones, and metallic frame
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Warm/cool balanced 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight('#a5c9ff', '#1e293b', 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff6e5', 1.8);
    keyLight.position.set(2.5, 4.5, 3.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#60a5fa', 0.75);
    rimLight.position.set(-3.0, 2.5, -3.5);
    scene.add(rimLight);

    // Panoramic background dome displaying the exact active game background
    const skyGeo = new THREE.SphereGeometry(26, 36, 20);
    const skyMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#132238'),
      side: THREE.BackSide,
      fog: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // Grounded circular observatory deck beneath player
    const floorGroup = new THREE.Group();
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.78,
      metalness: 0.25,
    });
    const floorDisc = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.08, 48), floorMat);
    floorDisc.position.y = -0.04;
    floorGroup.add(floorDisc);

    const deckRingMat = new THREE.MeshStandardMaterial({
      color: '#d4af37',
      roughness: 0.28,
      metalness: 0.85,
      emissive: '#3b2f0b',
      emissiveIntensity: 0.35,
    });
    const deckRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.018, 12, 64), deckRingMat);
    deckRing.rotation.x = Math.PI / 2;
    deckRing.position.y = 0.005;
    floorGroup.add(deckRing);
    scene.add(floorGroup);

    // 3D Composite Board Group positioned directly in front of player
    const boardGroup = new THREE.Group();
    boardGroup.position.set(VR_BOARD_POSITION.x, VR_BOARD_POSITION.y, VR_BOARD_POSITION.z);
    scene.add(boardGroup);

    const framePadding = 0.07;
    const outerFrameMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.35,
      metalness: 0.75,
    });
    const outerFrame = new THREE.Mesh(
      new THREE.BoxGeometry(
        VR_BOARD_WIDTH + framePadding * 2,
        VR_BOARD_HEIGHT + framePadding * 2,
        0.06
      ),
      outerFrameMat
    );
    outerFrame.position.z = -0.035;
    boardGroup.add(outerFrame);

    const rimMat = new THREE.MeshStandardMaterial({
      color: '#f5d076',
      emissive: '#a16207',
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.85,
    });
    const rimBarH = VR_BOARD_WIDTH + framePadding * 2 + 0.024;
    const rimBarV = VR_BOARD_HEIGHT + framePadding * 2 + 0.024;
    const topRim = new THREE.Mesh(new THREE.BoxGeometry(rimBarH, 0.018, 0.072), rimMat);
    topRim.position.set(0, VR_BOARD_HEIGHT / 2 + framePadding, -0.025);
    const botRim = topRim.clone();
    botRim.position.y = -(VR_BOARD_HEIGHT / 2 + framePadding);
    const leftRim = new THREE.Mesh(new THREE.BoxGeometry(0.018, rimBarV, 0.072), rimMat);
    leftRim.position.set(-(VR_BOARD_WIDTH / 2 + framePadding), 0, -0.025);
    const rightRim = leftRim.clone();
    rightRim.position.x = VR_BOARD_WIDTH / 2 + framePadding;
    boardGroup.add(topRim, botRim, leftRim, rightRim);

    // Pedestal connecting board softly down toward floor visual anchor
    const standMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.55,
      metalness: 0.6,
    });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.72, 16), standMat);
    stand.position.set(0, -(VR_BOARD_HEIGHT / 2 + 0.39), -0.05);
    boardGroup.add(stand);

    const boardGridTexture = createBoardGridTexture(snapshotRef.current.backgroundTheme);
    boardGridTexture.anisotropy = maxAnisotropy;
    const boardBackingMat = new THREE.MeshStandardMaterial({
      map: boardGridTexture,
      roughness: 0.65,
      metalness: 0.12,
    });
    const boardBacking = new THREE.Mesh(
      new THREE.PlaneGeometry(VR_BOARD_WIDTH, VR_BOARD_HEIGHT),
      boardBackingMat
    );
    boardBacking.position.z = 0;
    boardGroup.add(boardBacking);

    // Invisible raycast plane positioned at ball center depth for crisp laser picking
    const boardHitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(VR_BOARD_WIDTH, VR_BOARD_HEIGHT),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    boardHitPlane.position.z = 0.055;
    boardGroup.add(boardHitPlane);

    // Layer containers inside boardGroup
    const ballsGroup = new THREE.Group();
    ballsGroup.position.z = 0.055;
    boardGroup.add(ballsGroup);

    const hintsGroup = new THREE.Group();
    hintsGroup.position.z = 0.012;
    boardGroup.add(hintsGroup);

    const chainGroup = new THREE.Group();
    chainGroup.position.z = 0.115;
    boardGroup.add(chainGroup);

    const effectsGroup = new THREE.Group();
    effectsGroup.position.z = 0.095;
    boardGroup.add(effectsGroup);

    // Hover reticle ring
    const hoverReticleMat = new THREE.MeshBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hoverReticle = new THREE.Mesh(
      new THREE.RingGeometry(VR_CELL_SIZE * 0.41, VR_CELL_SIZE * 0.48, 28),
      hoverReticleMat
    );
    hoverReticle.position.z = 0.018;
    hoverReticle.visible = false;
    boardGroup.add(hoverReticle);

    // Diegetic Top HUD Panel (Score, Time, Combo, Rank)
    const hudCanvas = document.createElement('canvas');
    hudCanvas.width = 1024;
    hudCanvas.height = 240;
    const hudCtx = hudCanvas.getContext('2d')!;
    const hudTexture = new THREE.CanvasTexture(hudCanvas);
    hudTexture.colorSpace = THREE.SRGBColorSpace;
    hudTexture.anisotropy = maxAnisotropy;
    const hudMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.27),
      new THREE.MeshBasicMaterial({ map: hudTexture, transparent: true })
    );
    hudMesh.position.set(0, VR_BOARD_HEIGHT / 2 + 0.255, 0.02);
    boardGroup.add(hudMesh);

    // Diegetic Left Panel (Top 3 Leaderboard)
    const lbCanvas = document.createElement('canvas');
    lbCanvas.width = 640;
    lbCanvas.height = 560;
    const lbCtx = lbCanvas.getContext('2d')!;
    const lbTexture = new THREE.CanvasTexture(lbCanvas);
    lbTexture.colorSpace = THREE.SRGBColorSpace;
    lbTexture.anisotropy = maxAnisotropy;
    const lbMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 0.58),
      new THREE.MeshBasicMaterial({ map: lbTexture, transparent: true })
    );
    lbMesh.position.set(-(VR_BOARD_WIDTH / 2 + 0.44), 0.14, 0.09);
    lbMesh.rotation.y = 0.22;
    boardGroup.add(lbMesh);

    // Diegetic Status Banner (Menu / Pause / Shuffle / Game Over)
    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 900;
    bannerCanvas.height = 420;
    const bannerCtx = bannerCanvas.getContext('2d')!;
    const bannerTexture = new THREE.CanvasTexture(bannerCanvas);
    bannerTexture.colorSpace = THREE.SRGBColorSpace;
    bannerTexture.anisotropy = maxAnisotropy;
    const bannerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.4),
      new THREE.MeshBasicMaterial({ map: bannerTexture, transparent: true })
    );
    bannerMesh.position.set(0, 0.04, 0.19);
    bannerMesh.visible = false;
    boardGroup.add(bannerMesh);

    // Interactive Laser Buttons
    const buttons: VrButtonEntry[] = [];
    const buttonMeshes: THREE.Mesh[] = [];

    const createVrButton = (
      id: string,
      width: number,
      height: number,
      position: [number, number, number],
      rotationY: number,
      accent: string,
      onClick: () => void
    ): VrButtonEntry => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = maxAnisotropy;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true })
      );
      mesh.position.set(position[0], position[1], position[2]);
      mesh.rotation.y = rotationY;
      mesh.userData.vrButtonId = id;
      boardGroup.add(mesh);
      buttonMeshes.push(mesh);

      const entry: VrButtonEntry = {
        id,
        label: '',
        accent,
        mesh,
        canvas,
        ctx,
        texture,
        onClick,
        visible: true,
        lastSignature: '',
      };
      buttons.push(entry);
      return entry;
    };

    const rightPanelX = VR_BOARD_WIDTH / 2 + 0.42;
    const btnStart = createVrButton('start', 0.56, 0.135, [rightPanelX, 0.42, 0.09], -0.22, '#f59e0b', () => {
      const s = snapshotRef.current;
      if (!s.gameStarted || s.isGameOver) callbacksRef.current.onStartGame();
      else callbacksRef.current.onRestartGame();
    });
    const btnDaily = createVrButton('daily', 0.56, 0.135, [rightPanelX, 0.24, 0.09], -0.22, '#ec4899', () => {
      callbacksRef.current.onStartDailyGame();
    });
    const btnBg = createVrButton('bg', 0.56, 0.135, [rightPanelX, 0.06, 0.09], -0.22, '#38bdf8', () => {
      callbacksRef.current.onCycleBackground();
    });
    const btnPause = createVrButton('pause', 0.56, 0.135, [rightPanelX, -0.12, 0.09], -0.22, '#22c55e', () => {
      callbacksRef.current.onPauseToggle();
    });
    const btnExit = createVrButton('exit', 0.56, 0.135, [rightPanelX, -0.34, 0.09], -0.22, '#f43f5e', () => {
      callbacksRef.current.onExitVr();
    });
    const btnLbTab = createVrButton(
      'lb-tab',
      0.56,
      0.12,
      [-(VR_BOARD_WIDTH / 2 + 0.44), -0.25, 0.09],
      0.22,
      '#a78bfa',
      () => {
        callbacksRef.current.onToggleLeaderboardTab();
      }
    );

    // Shared geometries for pooled 3D balls and effects
    const sphereGeo = new THREE.SphereGeometry(VR_CELL_SIZE * 0.37, 24, 18);
    const heartGeo = createHeartGeometry();
    const gemGeo = new THREE.OctahedronGeometry(VR_CELL_SIZE * 0.39, 0);
    const cubeGeo = createRoundedBoxGeometry(VR_CELL_SIZE * 0.68, VR_CELL_SIZE * 0.11);
    const coinGeo = new THREE.CylinderGeometry(VR_CELL_SIZE * 0.39, VR_CELL_SIZE * 0.39, 0.022, 28);
    coinGeo.rotateX(Math.PI / 2);
    const facePlaneGeo = new THREE.PlaneGeometry(VR_CELL_SIZE * 0.72, VR_CELL_SIZE * 0.72);
    const bombRingGeo = new THREE.TorusGeometry(VR_CELL_SIZE * 0.43, 0.009, 10, 32);
    const chainSegGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 10);
    const chainNodeGeo = new THREE.SphereGeometry(0.02, 10, 10);
    const particleGeo = new THREE.SphereGeometry(0.015, 8, 8);
    const shockwaveGeo = new THREE.RingGeometry(0.05, 0.075, 32);
    const glowTex = createRadialGlowTexture();
    const hintPlaneGeo = new THREE.PlaneGeometry(VR_CELL_SIZE * 0.96, VR_CELL_SIZE * 0.96);
    const hintMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const hintPool: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(hintPlaneGeo, hintMat);
      m.visible = false;
      hintsGroup.add(m);
      hintPool.push(m);
    }

    // Texture loader cache (for existing background images & PNG ball styles)
    const textureLoader = new THREE.TextureLoader();
    const spriteTextures = new Map<string, THREE.Texture>();
    const getOrLoadTexture = (url: string, onLoad?: (tex: THREE.Texture) => void): THREE.Texture => {
      const cached = spriteTextures.get(url);
      if (cached) {
        if (onLoad) onLoad(cached);
        return cached;
      }
      const tex = textureLoader.load(
        url,
        (loaded) => {
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.anisotropy = maxAnisotropy;
          if (onLoad) onLoad(loaded);
        },
        undefined,
        () => {
          // Graceful fallback handled by solid ball material underneath
        }
      );
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      spriteTextures.set(url, tex);
      return tex;
    };

    const ballVisuals = new Map<string, BallVisualEntry>();
    const particles: Particle3D[] = [];
    const shockwaves: Shockwave3D[] = [];
    const seenBurstIds = new Set<string>();
    const chainMat = new THREE.MeshBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: 0.95,
    });

    const createBallVisual = (ball: Ball, ballStyle: BallStyle): BallVisualEntry => {
      const group = new THREE.Group();
      const palette = VR_BALL_HEX_COLORS[ball.color];
      let ringMesh: THREE.Mesh | null = null;

      if (ball.powerUpType === 'universalBomb') {
        const bodyMat = new THREE.MeshStandardMaterial({
          color: '#18181b',
          roughness: 0.25,
          metalness: 0.8,
          emissive: '#7c2d12',
          emissiveIntensity: 0.55,
        });
        const body = new THREE.Mesh(sphereGeo, bodyMat);
        group.add(body);

        const tex = getOrLoadTexture('/images/bomb.png');
        const emblem = new THREE.Mesh(
          facePlaneGeo,
          new THREE.MeshBasicMaterial({ map: tex, transparent: true })
        );
        emblem.position.z = VR_CELL_SIZE * 0.39;
        group.add(emblem);

        const ringMat = new THREE.MeshBasicMaterial({ color: '#f97316' });
        ringMesh = new THREE.Mesh(bombRingGeo, ringMat);
        group.add(ringMesh);
      } else {
        const spriteUrl = getBallSpriteUrl(ballStyle, ball.color);
        if (spriteUrl) {
          const rimMatCoin = new THREE.MeshStandardMaterial({
            color: palette.base,
            emissive: palette.emissive,
            emissiveIntensity: 0.25,
            roughness: 0.28,
            metalness: 0.35,
          });
          const coin = new THREE.Mesh(coinGeo, rimMatCoin);
          group.add(coin);

          const tex = getOrLoadTexture(spriteUrl);
          const faceMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
          const face = new THREE.Mesh(facePlaneGeo, faceMat);
          face.position.z = 0.015;
          group.add(face);
        } else if (ballStyle === 'heart') {
          const hp = HEART_PALETTES[ball.color];
          const heartMat = new THREE.MeshPhysicalMaterial({
            color: hp.base,
            emissive: palette.emissive,
            emissiveIntensity: 0.18,
            roughness: 0.2,
            metalness: 0.1,
            clearcoat: 1,
            clearcoatRoughness: 0.12,
          });
          group.add(new THREE.Mesh(heartGeo, heartMat));
        } else if (ballStyle === 'gemstone') {
          const gp = GEMSTONE_PALETTES[ball.color];
          const gemMat = new THREE.MeshPhysicalMaterial({
            color: gp.table,
            emissive: palette.emissive,
            emissiveIntensity: 0.24,
            roughness: 0.12,
            metalness: 0.28,
            clearcoat: 1,
            clearcoatRoughness: 0.06,
            flatShading: true,
          });
          group.add(new THREE.Mesh(gemGeo, gemMat));
        } else if (ballStyle === 'square') {
          const sqMat = new THREE.MeshStandardMaterial({
            color: palette.base,
            emissive: palette.emissive,
            emissiveIntensity: 0.2,
            roughness: 0.24,
            metalness: 0.18,
          });
          group.add(new THREE.Mesh(cubeGeo, sqMat));
        } else {
          const ballMat = new THREE.MeshPhysicalMaterial({
            color: palette.base,
            emissive: palette.emissive,
            emissiveIntensity: 0.18,
            roughness: 0.18,
            metalness: 0.08,
            clearcoat: 1,
            clearcoatRoughness: 0.08,
          });
          group.add(new THREE.Mesh(sphereGeo, ballMat));
        }

        if (ball.powerUpType === 'colorBomb') {
          const ringMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
          ringMesh = new THREE.Mesh(bombRingGeo, ringMat);
          group.add(ringMesh);
        }
      }

      return {
        key: `${ball.id}|${ballStyle}|${ball.powerUpType ?? 'normal'}`,
        ballId: ball.id,
        color: ball.color,
        ballStyle,
        powerUpType: ball.powerUpType,
        group,
        ringMesh,
        fallStartTimeMs: 0,
        fallFromY: 0,
        targetX: 0,
        targetY: 0,
      };
    };

    const disposeBallVisual = (entry: BallVisualEntry) => {
      ballsGroup.remove(entry.group);
      entry.group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    };

    // Track current backdrop URL so sky & frame update seamlessly when user cycles backgrounds
    let lastBackdropUrl = '';
    let lastThemeId = '';
    let lastHudSig = '';
    let lastLbSig = '';
    let lastBannerSig = '';
    let lastChainSig = '';

    const updateBackdropAndTheme = (s: VrGameSnapshot) => {
      const nextUrl = s.backgroundImageUrl ?? s.backgroundTheme?.url ?? '';
      if (nextUrl && nextUrl !== lastBackdropUrl) {
        lastBackdropUrl = nextUrl;
        getOrLoadTexture(nextUrl, (tex) => {
          if (disposed || lastBackdropUrl !== nextUrl) return;
          skyMat.map = tex;
          skyMat.color.set('#ffffff');
          skyMat.needsUpdate = true;
        });
      }
      const nextThemeId = s.backgroundTheme?.id ?? 'default';
      if (nextThemeId !== lastThemeId) {
        lastThemeId = nextThemeId;
        const rimColor = s.backgroundTheme?.frameBorderColor ?? '#f5d076';
        _color.set(rimColor.startsWith('rgba') ? '#f5d076' : rimColor);
        rimMat.color.copy(_color);
        const freshTex = createBoardGridTexture(s.backgroundTheme);
        freshTex.anisotropy = maxAnisotropy;
        const oldMap = boardBackingMat.map;
        boardBackingMat.map = freshTex;
        boardBackingMat.needsUpdate = true;
        oldMap?.dispose();
      }
    };

    const spawnBursts = (s: VrGameSnapshot) => {
      for (const evt of s.burstEvents) {
        if (seenBurstIds.has(evt.id)) continue;
        seenBurstIds.add(evt.id);

        for (const b of evt.balls) {
          const pos = getBoardCellLocalPosition(b.row, b.col, VR_CELL_SIZE);
          const bp = BALL_EXPLOSION_PALETTES[b.color];
          const count = b.powerUpType ? 14 : 7;
          for (let i = 0; i < count; i++) {
            const mat = new THREE.MeshBasicMaterial({
              color: i % 2 === 0 ? bp.main : bp.light,
              transparent: true,
              opacity: 1,
            });
            const m = new THREE.Mesh(particleGeo, mat);
            m.position.set(pos.x, pos.y, 0.03);
            const theta = Math.random() * Math.PI * 2;
            const phi = (Math.random() - 0.25) * 1.4;
            const speed = (b.powerUpType ? 1.1 : 0.65) + Math.random() * 0.75;
            effectsGroup.add(m);
            particles.push({
              mesh: m,
              vx: Math.cos(theta) * speed,
              vy: Math.sin(theta) * speed * 0.8 + 0.3,
              vz: Math.abs(Math.sin(phi)) * speed * 0.9 + 0.15,
              life: 0,
              maxLife: 0.42 + Math.random() * 0.28,
            });
          }
        }

        const cPos = getBoardCellLocalPosition(evt.centerRow, evt.centerCol, VR_CELL_SIZE);
        const swMat = new THREE.MeshBasicMaterial({
          color: evt.hasUniversalBomb ? '#fb923c' : '#fde047',
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const sw = new THREE.Mesh(shockwaveGeo, swMat);
        sw.position.set(cPos.x, cPos.y, 0.06);
        effectsGroup.add(sw);
        shockwaves.push({
          mesh: sw,
          life: 0,
          maxLife: 0.45,
          maxScale: evt.hasColorBomb || evt.hasUniversalBomb ? 7.5 : evt.chainLength >= 5 ? 4.5 : 2.6,
        });
      }

      if (seenBurstIds.size > 60) {
        const activeIds = new Set(s.burstEvents.map((e) => e.id));
        for (const id of Array.from(seenBurstIds)) {
          if (!activeIds.has(id)) seenBurstIds.delete(id);
        }
      }
    };

    const drawHud = (s: VrGameSnapshot) => {
      const sig = `${s.language}|${s.score}|${s.timeLeft}|${s.comboState.multiplier}|${s.rankDisplay ?? ''}|${s.gameMode}|${s.gameStarted}`;
      if (sig === lastHudSig) return;
      lastHudSig = sig;

      hudCtx.clearRect(0, 0, hudCanvas.width, hudCanvas.height);
      drawRoundedRect(hudCtx, 8, 8, hudCanvas.width - 16, hudCanvas.height - 16, 36);
      hudCtx.fillStyle = 'rgba(10, 15, 28, 0.88)';
      hudCtx.fill();
      hudCtx.lineWidth = 4;
      hudCtx.strokeStyle = 'rgba(245, 208, 118, 0.65)';
      hudCtx.stroke();

      const isPl = s.language === 'pl';
      hudCtx.textBaseline = 'middle';

      // Score
      hudCtx.textAlign = 'left';
      hudCtx.fillStyle = '#94a3b8';
      hudCtx.font = 'bold 28px system-ui, sans-serif';
      hudCtx.fillText(isPl ? 'WYNIK' : 'SCORE', 48, 66);
      hudCtx.fillStyle = '#fef08a';
      hudCtx.font = '900 74px system-ui, sans-serif';
      hudCtx.fillText(formatLeaderboardScore(s.score, s.language), 48, 148);

      // Mode badge & combo
      hudCtx.textAlign = 'center';
      if (s.comboState.multiplier >= 2) {
        hudCtx.fillStyle = '#fb923c';
        hudCtx.font = '900 46px system-ui, sans-serif';
        hudCtx.fillText(`COMBO x${s.comboState.multiplier}`, hudCanvas.width / 2 + 24, 118);
      } else {
        hudCtx.fillStyle = s.gameMode === 'daily' ? '#f472b6' : '#cbd5e1';
        hudCtx.font = 'bold 30px system-ui, sans-serif';
        hudCtx.fillText(
          s.gameMode === 'daily'
            ? isPl
              ? 'WYZWANIE DNIA'
              : 'DAILY'
            : 'COLOR CONNECT VR',
          hudCanvas.width / 2 + 24,
          118
        );
      }
      if (s.rankDisplay) {
        hudCtx.fillStyle = '#86efac';
        hudCtx.font = 'bold 26px system-ui, sans-serif';
        hudCtx.fillText(s.rankDisplay, hudCanvas.width / 2 + 24, 178);
      }

      // Timer
      hudCtx.textAlign = 'right';
      hudCtx.fillStyle = '#94a3b8';
      hudCtx.font = 'bold 28px system-ui, sans-serif';
      hudCtx.fillText(isPl ? 'CZAS' : 'TIME', hudCanvas.width - 48, 66);
      hudCtx.fillStyle = s.timeLeft <= 10 ? '#fb7185' : '#f8fafc';
      hudCtx.font = '900 74px system-ui, sans-serif';
      hudCtx.fillText(formatTimeMMSS(s.timeLeft), hudCanvas.width - 48, 148);

      hudTexture.needsUpdate = true;
    };

    const drawLeaderboard = (s: VrGameSnapshot) => {
      const entries = (s.leaderboardTab === 'daily' ? s.dailyHighScores : s.highScores).slice(
        0,
        TOP_SCORES_TO_DISPLAY
      );
      const sig = `${s.language}|${s.leaderboardTab}|${entries.map((e) => `${e.name}:${e.score}`).join(',')}`;
      if (sig === lastLbSig) return;
      lastLbSig = sig;

      lbCtx.clearRect(0, 0, lbCanvas.width, lbCanvas.height);
      drawRoundedRect(lbCtx, 8, 8, lbCanvas.width - 16, lbCanvas.height - 16, 36);
      lbCtx.fillStyle = 'rgba(10, 15, 28, 0.88)';
      lbCtx.fill();
      lbCtx.lineWidth = 4;
      lbCtx.strokeStyle = 'rgba(167, 139, 250, 0.55)';
      lbCtx.stroke();

      lbCtx.textAlign = 'center';
      lbCtx.textBaseline = 'middle';
      lbCtx.fillStyle = '#fef08a';
      lbCtx.font = '900 38px system-ui, sans-serif';
      const title =
        s.leaderboardTab === 'daily'
          ? s.language === 'pl'
            ? `TOP 3 DZIENNY`
            : `TOP 3 DAILY`
          : 'TOP 3 HIGH SCORES';
      lbCtx.fillText(title, lbCanvas.width / 2, 72);

      lbCtx.strokeStyle = 'rgba(255,255,255,0.2)';
      lbCtx.lineWidth = 2;
      lbCtx.beginPath();
      lbCtx.moveTo(54, 118);
      lbCtx.lineTo(lbCanvas.width - 54, 118);
      lbCtx.stroke();

      const medals = ['#facc15', '#cbd5e1', '#fb923c'];
      for (let i = 0; i < 3; i++) {
        const y = 198 + i * 124;
        drawRoundedRect(lbCtx, 36, y - 46, lbCanvas.width - 72, 96, 22);
        lbCtx.fillStyle = 'rgba(30, 41, 59, 0.8)';
        lbCtx.fill();

        lbCtx.fillStyle = medals[i];
        lbCtx.font = '900 40px system-ui, sans-serif';
        lbCtx.textAlign = 'left';
        lbCtx.fillText(`${i + 1}`, 62, y + 2);

        const entry = entries[i];
        if (entry) {
          lbCtx.fillStyle = '#f8fafc';
          lbCtx.font = 'bold 34px system-ui, sans-serif';
          const shortName = entry.name.length > 10 ? `${entry.name.slice(0, 9)}…` : entry.name;
          lbCtx.fillText(shortName, 122, y + 2);

          lbCtx.fillStyle = medals[i];
          lbCtx.textAlign = 'right';
          lbCtx.font = '900 36px system-ui, sans-serif';
          lbCtx.fillText(formatLeaderboardScore(entry.score, s.language), lbCanvas.width - 58, y + 2);
        } else {
          lbCtx.fillStyle = '#64748b';
          lbCtx.font = 'bold 34px system-ui, sans-serif';
          lbCtx.fillText('—', 122, y + 2);
        }
      }

      lbTexture.needsUpdate = true;
    };

    const drawBanner = (s: VrGameSnapshot) => {
      const show = !s.gameStarted || s.isGameOver || s.pausePhase !== 'playing' || s.isShuffling;
      bannerMesh.visible = show;
      if (!show) {
        lastBannerSig = '';
        return;
      }

      const isPl = s.language === 'pl';
      let heading = '';
      let sub = '';
      if (s.isGameOver) {
        heading = isPl ? 'KONIEC GRY' : 'GAME OVER';
        sub = s.showNameInput
          ? isPl
            ? `Wynik: ${formatLeaderboardScore(s.score, s.language)} — wyjdź z VR, aby zapisać wynik`
            : `Score: ${formatLeaderboardScore(s.score, s.language)} — Exit VR to save score`
          : isPl
            ? `Wynik: ${formatLeaderboardScore(s.score, s.language)} — wyceluj w START`
            : `Score: ${formatLeaderboardScore(s.score, s.language)} — Aim at START`;
      } else if (!s.gameStarted) {
        heading = 'COLOR CONNECT VR';
        sub = isPl
          ? 'Wyceluj laserem w START • Przytrzymaj spust, by łączyć'
          : 'Aim laser at START • Hold trigger to connect';
      } else if (s.pausePhase === 'resuming') {
        heading = String(s.resumeCountdown);
        sub = isPl ? 'Wznowienie...' : 'Resuming...';
      } else if (s.pausePhase === 'paused') {
        heading = isPl ? 'PAUZA' : 'PAUSED';
        sub = isPl ? 'Wyceluj w WZNÓW' : 'Aim at RESUME';
      } else if (s.isShuffling) {
        heading = isPl ? 'TASOWANIE...' : 'SHUFFLING...';
        sub = isPl ? 'Brak możliwych ruchów' : 'No moves available';
      }

      const sig = `${heading}|${sub}`;
      if (sig === lastBannerSig) return;
      lastBannerSig = sig;

      bannerCtx.clearRect(0, 0, bannerCanvas.width, bannerCanvas.height);
      drawRoundedRect(bannerCtx, 12, 12, bannerCanvas.width - 24, bannerCanvas.height - 24, 42);
      bannerCtx.fillStyle = 'rgba(7, 11, 24, 0.9)';
      bannerCtx.fill();
      bannerCtx.lineWidth = 6;
      bannerCtx.strokeStyle = s.isGameOver ? '#f43f5e' : '#f5d076';
      bannerCtx.stroke();

      bannerCtx.textAlign = 'center';
      bannerCtx.textBaseline = 'middle';
      bannerCtx.fillStyle = '#fef08a';
      bannerCtx.font = '900 72px system-ui, sans-serif';
      bannerCtx.fillText(heading, bannerCanvas.width / 2, 162);

      bannerCtx.fillStyle = '#e2e8f0';
      bannerCtx.font = 'bold 34px system-ui, sans-serif';
      bannerCtx.fillText(sub, bannerCanvas.width / 2, 268, bannerCanvas.width - 80);
      bannerTexture.needsUpdate = true;
    };

    const updateButtons = (s: VrGameSnapshot, hoveredIds: Set<string>) => {
      const isPl = s.language === 'pl';
      btnStart.label = !s.gameStarted || s.isGameOver ? (isPl ? 'START' : 'START') : isPl ? 'RESTART' : 'RESTART';
      btnDaily.label = isPl ? 'WYZWANIE DNIA' : 'DAILY';
      btnBg.label = isPl ? 'ZMIEŃ TŁO' : 'NEXT BG';
      btnBg.visible = !s.isCustomThemedBallStyle;
      btnBg.mesh.visible = btnBg.visible;
      btnPause.label =
        s.pausePhase === 'paused' ? (isPl ? 'WZNÓW' : 'RESUME') : isPl ? 'PAUZA' : 'PAUSE';
      btnPause.visible = s.gameStarted && !s.isGameOver;
      btnPause.mesh.visible = btnPause.visible;
      btnExit.label = isPl ? 'WYJDŹ Z VR' : 'EXIT VR';
      btnLbTab.label =
        s.leaderboardTab === 'daily'
          ? isPl
            ? 'POKAŻ OGÓLNY'
            : 'SHOW OVERALL'
          : isPl
            ? 'POKAŻ DZIENNY'
            : 'SHOW DAILY';

      for (const b of buttons) {
        const hovered = hoveredIds.has(b.id);
        const sig = `${b.label}|${hovered ? '1' : '0'}`;
        if (sig !== b.lastSignature) {
          b.lastSignature = sig;
          renderButtonCanvas(b.ctx, b.canvas, b.label, b.accent, hovered);
          b.texture.needsUpdate = true;
        }
      }
    };

    const updateChainMeshes = (s: VrGameSnapshot) => {
      const sig = s.selectedBalls.map((b) => `${b.row}-${b.col}-${b.color}`).join('|');
      if (sig === lastChainSig) return;
      lastChainSig = sig;

      while (chainGroup.children.length > 0) {
        chainGroup.remove(chainGroup.children[0]);
      }

      if (s.selectedBalls.length === 0) return;

      const firstColor = VR_BALL_HEX_COLORS[s.selectedBalls[0].color].rim;
      chainMat.color.set(firstColor);

      for (let i = 0; i < s.selectedBalls.length; i++) {
        const pos = getBoardCellLocalPosition(
          s.selectedBalls[i].row,
          s.selectedBalls[i].col,
          VR_CELL_SIZE
        );
        const node = new THREE.Mesh(chainNodeGeo, chainMat);
        node.position.set(pos.x, pos.y, 0);
        chainGroup.add(node);

        if (i > 0) {
          const prevPos = getBoardCellLocalPosition(
            s.selectedBalls[i - 1].row,
            s.selectedBalls[i - 1].col,
            VR_CELL_SIZE
          );
          _vecA.set(prevPos.x, prevPos.y, 0);
          _vecB.set(pos.x, pos.y, 0);
          const dist = _vecA.distanceTo(_vecB);
          if (dist > 0.001) {
            const seg = new THREE.Mesh(chainSegGeo, chainMat);
            seg.scale.set(1, dist, 1);
            seg.position.copy(_vecA).add(_vecB).multiplyScalar(0.5);
            _vecB.sub(_vecA).normalize();
            _quat.setFromUnitVectors(_upAxis, _vecB);
            seg.quaternion.copy(_quat);
            chainGroup.add(seg);
          }
        }
      }
    };

    // Setup WebXR Controllers & Laser Beams (both hands for Quest 3)
    const raycaster = new THREE.Raycaster();
    const controllerModelFactory = new XRControllerModelFactory();
    const controllers: ControllerSlot[] = [];

    const setupController = (index: number) => {
      const controller = renderer.xr.getController(index);
      const grip = renderer.xr.getControllerGrip(index);
      grip.add(controllerModelFactory.createControllerModel(grip));
      scene.add(controller);
      scene.add(grip);

      const laserPositions = new Float32Array([0, 0, 0, 0, 0, -4]);
      const laserGeo = new THREE.BufferGeometry();
      laserGeo.setAttribute('position', new THREE.BufferAttribute(laserPositions, 3));
      const laserMat = new THREE.LineBasicMaterial({
        color: index === 0 ? '#7dd3fc' : '#fde047',
        transparent: true,
        opacity: 0.9,
      });
      const laserLine = new THREE.Line(laserGeo, laserMat);
      controller.add(laserLine);

      const hitDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.015, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#fef08a' })
      );
      hitDot.visible = false;
      scene.add(hitDot);

      const slot: ControllerSlot = {
        controller,
        grip,
        laserLine,
        laserPositions,
        hitDot,
        isSelecting: false,
        isBoardDragging: false,
        lastCellKey: null,
        hoveredButtonId: null,
      };

      controller.addEventListener('connected', (event) => {
        (controller as unknown as { userData: { inputSource?: XRInputSource } }).userData.inputSource =
          (event as unknown as { data: XRInputSource }).data;
      });
      controller.addEventListener('disconnected', () => {
        (controller as unknown as { userData: { inputSource?: XRInputSource } }).userData.inputSource =
          undefined;
        if (slot.isBoardDragging) {
          slot.isBoardDragging = false;
          slot.lastCellKey = null;
          callbacksRef.current.onVrSelectEnd();
        }
      });

      controller.addEventListener('selectstart', () => {
        slot.isSelecting = true;

        _tempMatrix.identity().extractRotation(controller.matrixWorld);
        _rayOrigin.setFromMatrixPosition(controller.matrixWorld);
        _rayDir.set(0, 0, -1).applyMatrix4(_tempMatrix).normalize();
        raycaster.set(_rayOrigin, _rayDir);

        const visibleBtnMeshes = buttons.filter((b) => b.visible).map((b) => b.mesh);
        const btnHits = raycaster.intersectObjects(visibleBtnMeshes, false);
        if (btnHits.length > 0) {
          const id = btnHits[0].object.userData.vrButtonId as string;
          const btn = buttons.find((b) => b.id === id);
          if (btn) {
            pulseControllerHaptics(controller, 0.55, 45);
            btn.onClick();
            return;
          }
        }

        const boardHits = raycaster.intersectObject(boardHitPlane, false);
        if (boardHits.length > 0) {
          _localHit.copy(boardHits[0].point);
          boardGroup.worldToLocal(_localHit);
          const cell = mapLocalPointToBoardCell(_localHit.x, _localHit.y, VR_CELL_SIZE);
          if (cell) {
            const action = callbacksRef.current.onVrSelectStart(cell.row, cell.col);
            if (action === 'start') {
              slot.isBoardDragging = true;
              slot.lastCellKey = `${cell.row}-${cell.col}`;
              pulseControllerHaptics(controller, 0.45, 35);
            }
          }
        }
      });

      controller.addEventListener('selectend', () => {
        slot.isSelecting = false;
        if (slot.isBoardDragging) {
          slot.isBoardDragging = false;
          slot.lastCellKey = null;
          callbacksRef.current.onVrSelectEnd();
        }
      });

      controllers.push(slot);
    };

    setupController(0);
    setupController(1);

    // Sync XR session end cleanly
    const handleXrEnd = () => {
      if (!disposed) {
        callbacksRef.current.onSessionEnded();
      }
    };
    xrSession.addEventListener('end', handleXrEnd);

    let lastFrameTime = performance.now();

    const syncBalls = (s: VrGameSnapshot, nowMs: number) => {
      const activeIds = new Set<string>();
      const selectedKeys = new Set(s.selectedBalls.map((b) => `${b.row}-${b.col}`));

      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          const ball = s.board[r]?.[c];
          if (!ball) continue;
          activeIds.add(ball.id);

          const pos = getBoardCellLocalPosition(r, c, VR_CELL_SIZE);
          const wantedKey = `${ball.id}|${s.ballStyle}|${ball.powerUpType ?? 'normal'}`;
          let entry = ballVisuals.get(ball.id);

          if (!entry || entry.key !== wantedKey) {
            if (entry) disposeBallVisual(entry);
            entry = createBallVisual(ball, s.ballStyle);
            entry.group.position.set(pos.x, pos.y, 0);
            ballsGroup.add(entry.group);
            ballVisuals.set(ball.id, entry);
          }

          entry.targetX = pos.x;
          entry.targetY = pos.y;

          const fallInfo = s.animatingBalls.get(ball.id);
          if (fallInfo && entry.fallStartTimeMs === 0) {
            entry.fallFromY = getBoardCellLocalPosition(fallInfo.fromRow, c, VR_CELL_SIZE).y;
            entry.fallStartTimeMs = nowMs;
          } else if (!fallInfo) {
            entry.fallStartTimeMs = 0;
          }

          let drawY = entry.targetY;
          if (entry.fallStartTimeMs > 0) {
            const t = Math.min(1, (nowMs - entry.fallStartTimeMs) / FALL_ANIMATION_DURATION_MS);
            const eased = 1 - Math.pow(1 - t, 3);
            drawY = entry.fallFromY + (entry.targetY - entry.fallFromY) * eased;
          }

          entry.group.position.set(entry.targetX, drawY, 0);

          const isSelected = selectedKeys.has(`${r}-${c}`);
          const targetScale = isSelected ? 1.16 : 1;
          entry.group.scale.setScalar(targetScale);

          if (entry.ringMesh) {
            const pulse = 1 + Math.sin(nowMs * 0.008) * 0.1;
            entry.ringMesh.scale.setScalar(pulse);
            entry.ringMesh.rotation.z = nowMs * 0.002;
          }
        }
      }

      for (const [id, entry] of Array.from(ballVisuals.entries())) {
        if (!activeIds.has(id)) {
          disposeBallVisual(entry);
          ballVisuals.delete(id);
        }
      }

      // Sync idle hints
      for (let i = 0; i < hintPool.length; i++) {
        const hp = s.hintPositions[i];
        if (hp && s.gameStarted && !s.isGameOver && s.pausePhase === 'playing') {
          const pos = getBoardCellLocalPosition(hp.row, hp.col, VR_CELL_SIZE);
          hintPool[i].position.set(pos.x, pos.y, 0);
          hintPool[i].visible = true;
          const pulse = 0.92 + Math.sin(nowMs * 0.006) * 0.12;
          hintPool[i].scale.setScalar(pulse);
        } else {
          hintPool[i].visible = false;
        }
      }
    };

    const renderLoop = (nowMs: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameTime) / 1000));
      lastFrameTime = nowMs;

      const s = snapshotRef.current;

      updateBackdropAndTheme(s);
      syncBalls(s, nowMs);
      updateChainMeshes(s);
      spawnBursts(s);
      drawHud(s);
      drawLeaderboard(s);
      drawBanner(s);

      // Update particles & shockwaves
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          effectsGroup.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
          continue;
        }
        p.vy -= 1.8 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const alpha = 1 - p.life / p.maxLife;
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
        p.mesh.scale.setScalar(0.4 + alpha * 0.8);
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life += dt;
        if (sw.life >= sw.maxLife) {
          effectsGroup.remove(sw.mesh);
          (sw.mesh.material as THREE.Material).dispose();
          shockwaves.splice(i, 1);
          continue;
        }
        const t = sw.life / sw.maxLife;
        sw.mesh.scale.setScalar(1 + t * sw.maxScale);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      }

      // Raycast both controllers for laser beams, hover reticles & active drag chaining
      const hoveredBtnIds = new Set<string>();
      let anyBoardHover = false;

      for (const slot of controllers) {
        _tempMatrix.identity().extractRotation(slot.controller.matrixWorld);
        _rayOrigin.setFromMatrixPosition(slot.controller.matrixWorld);
        _rayDir.set(0, 0, -1).applyMatrix4(_tempMatrix).normalize();
        raycaster.set(_rayOrigin, _rayDir);

        let beamLen = 4.0;
        slot.hitDot.visible = false;
        slot.hoveredButtonId = null;

        const visibleBtnMeshes = buttons.filter((b) => b.visible).map((b) => b.mesh);
        const btnHits = raycaster.intersectObjects(visibleBtnMeshes, false);
        const boardHits = raycaster.intersectObject(boardHitPlane, false);

        const closestBtn = btnHits[0];
        const closestBoard = boardHits[0];

        if (closestBtn && (!closestBoard || closestBtn.distance < closestBoard.distance)) {
          beamLen = closestBtn.distance;
          slot.hitDot.position.copy(closestBtn.point);
          slot.hitDot.visible = true;
          const btnId = closestBtn.object.userData.vrButtonId as string;
          slot.hoveredButtonId = btnId;
          hoveredBtnIds.add(btnId);
        } else if (closestBoard) {
          beamLen = closestBoard.distance;
          slot.hitDot.position.copy(closestBoard.point);
          slot.hitDot.visible = true;

          _localHit.copy(closestBoard.point);
          boardGroup.worldToLocal(_localHit);
          const cell = mapLocalPointToBoardCell(_localHit.x, _localHit.y, VR_CELL_SIZE);
          if (cell) {
            const cellPos = getBoardCellLocalPosition(cell.row, cell.col, VR_CELL_SIZE);
            hoverReticle.position.set(cellPos.x, cellPos.y, 0.018);
            hoverReticle.visible = s.gameStarted && !s.isGameOver && s.pausePhase === 'playing';
            anyBoardHover = true;

            if (slot.isSelecting && slot.isBoardDragging) {
              const key = `${cell.row}-${cell.col}`;
              if (key !== slot.lastCellKey) {
                slot.lastCellKey = key;
                const action = callbacksRef.current.onVrSelectMove(cell.row, cell.col);
                if (action === 'extend') {
                  pulseControllerHaptics(slot.controller, 0.35, 22);
                } else if (action === 'backtrack') {
                  pulseControllerHaptics(slot.controller, 0.2, 18);
                }
              }
            }
          }
        }

        slot.laserPositions[5] = -beamLen;
        (slot.laserLine.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }

      if (!anyBoardHover) {
        hoverReticle.visible = false;
      }

      updateButtons(s, hoveredBtnIds);
      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(renderLoop);

    renderer.xr.setSession(xrSession).catch((err) => {
      console.error('Failed to bind WebXR session:', err);
      if (!disposed) callbacksRef.current.onSessionEnded();
    });

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      xrSession.removeEventListener('end', handleXrEnd);
      renderer.setAnimationLoop(null);

      for (const entry of ballVisuals.values()) disposeBallVisual(entry);
      ballVisuals.clear();

      for (const tex of spriteTextures.values()) tex.dispose();
      spriteTextures.clear();

      sphereGeo.dispose();
      heartGeo.dispose();
      gemGeo.dispose();
      cubeGeo.dispose();
      coinGeo.dispose();
      facePlaneGeo.dispose();
      bombRingGeo.dispose();
      chainSegGeo.dispose();
      chainNodeGeo.dispose();
      particleGeo.dispose();
      shockwaveGeo.dispose();
      hintPlaneGeo.dispose();
      skyGeo.dispose();
      glowTex.dispose();
      hudTexture.dispose();
      lbTexture.dispose();
      bannerTexture.dispose();
      boardBackingMat.map?.dispose();
      boardBackingMat.dispose();
      envTex.dispose();

      for (const b of buttons) {
        b.texture.dispose();
        (b.mesh.material as THREE.Material).dispose();
        b.mesh.geometry.dispose();
      }

      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [xrSession]);

  return (
    <div
      ref={mountRef}
      data-testid="vr-game-experience"
      className="fixed inset-0 z-[100] bg-black"
    />
  );
};

export default VrGameExperience;
