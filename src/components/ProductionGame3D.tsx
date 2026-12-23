import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  GameWorkerAgent,
  ProductionDomain,
  ProductionGameState,
  ProductionStationRuntime,
} from '../utils/gameSimulation';
import { stepProductionGame } from '../utils/gameSimulation';

export type GameCameraPreset = 'isometric' | 'line' | 'top' | 'follow';

export interface ProductionGame3DProps {
  gameStateRef: React.MutableRefObject<ProductionGameState>;
  isPlaying: boolean;
  speedMultiplier: number;
  cameraPreset: GameCameraPreset;
  selectedWorkerId: string | null;
  selectedStationIndex: number | null;
  soundEnabled: boolean;
  sceneRebuildKey: string;
  onHudSync: (snapshot: ProductionGameState) => void;
  onSelectWorker: (workerId: string) => void;
  onSelectStation: (stationIndex: number) => void;
  onUnitCompleted?: () => void;
}

interface WorkerRig {
  id: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  carriedItem: THREE.Group;
  carriedMat: THREE.MeshStandardMaterial;
  selectionRing: THREE.Mesh;
  boostRing: THREE.Mesh;
  labelSprite: THREE.Sprite;
}

interface StationRig {
  index: number;
  root: THREE.Group;
  progressFill: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
  animatedPart: THREE.Object3D | null;
  selectionRing: THREE.Mesh;
  signMesh: THREE.Mesh;
  lastSignKey: string;
}

// Pre-allocated scratch vectors (zero GC in render loop)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

const CAMERA_PRESETS: Record<Exclude<GameCameraPreset, 'follow'>, { pos: [number, number, number]; target: [number, number, number] }> = {
  isometric: { pos: [10.2, 13.2, 16.8], target: [0.6, 0.4, 0.4] },
  line: { pos: [0.4, 6.8, 13.4], target: [0.4, 1.0, -1.2] },
  top: { pos: [0.4, 22.0, 5.5], target: [0.4, 0.0, -0.4] },
};

const STAGE_CARGO_COLORS = ['#94a3b8', '#fb923c', '#6366f1', '#10b981', '#8b5cf6'];

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function playCompletionChime(audioCtxRef: React.MutableRefObject<AudioContext | null>, pitch = 660) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.32, now + 0.14);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  } catch {
    // Ignore audio errors if autoplay blocked
  }
}

function createWorkshopFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Crisp architectural workshop concrete floor with strong visual contrast
  ctx.fillStyle = '#c8d3e0';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle concrete tile grid
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Dedicated machine bay pad (top half)
  ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
  ctx.fillRect(46, 72, 932, 168);

  // Green pedestrian/worker production walkway strip
  ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
  ctx.fillRect(46, 250, 932, 130);

  // Safety yellow border lines
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 5;
  ctx.strokeRect(46, 250, 932, 130);

  // Flow chevrons pointing Left -> Right along walkway
  ctx.fillStyle = 'rgba(15, 118, 110, 0.25)';
  for (let x = 130; x <= 890; x += 150) {
    ctx.beginPath();
    ctx.moveTo(x, 298);
    ctx.lineTo(x + 28, 315);
    ctx.lineTo(x, 332);
    ctx.lineTo(x + 12, 315);
    ctx.closePath();
    ctx.fill();
  }

  // Dispatch bay hazard zone (bottom right)
  ctx.save();
  ctx.beginPath();
  ctx.rect(820, 392, 158, 92);
  ctx.clip();
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(820, 392, 158, 92);
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
  ctx.lineWidth = 10;
  for (let i = -100; i < 300; i += 28) {
    ctx.beginPath();
    ctx.moveTo(820 + i, 392);
    ctx.lineTo(820 + i + 60, 484);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.strokeRect(820, 392, 158, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createConveyorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 64);

  // Belt slats and yellow edge trim
  ctx.fillStyle = '#475569';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 6, 14, 52);
  }
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 256, 5);
  ctx.fillRect(0, 59, 256, 5);

  // Subtle directional arrow
  ctx.fillStyle = 'rgba(248, 250, 252, 0.35)';
  ctx.beginPath();
  ctx.moveTo(116, 18);
  ctx.lineTo(144, 32);
  ctx.lineTo(116, 46);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStationSignTexture(
  station: ProductionStationRuntime,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  // Rounded dark panel
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 160);

  // Colored top accent bar
  ctx.fillStyle = station.colorHex;
  ctx.fillRect(0, 0, 512, 22);

  // Stage code badge
  ctx.fillStyle = station.colorHex;
  ctx.fillRect(20, 42, 74, 74);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(station.code, 57, 81);

  // Station name
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(station.shortLabel.slice(0, 18), 112, 66);

  // Level & queue info
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px monospace';
  ctx.fillText(`NV.${station.level}  ·  FILA: ${station.inputQueue}  ·  OK: ${station.processedCount}`, 112, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWorkerLabelSprite(name: string, accentHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 72;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 304, 56, 16);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(8, 8, 304, 56, 16);
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(34, 36, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 16), 54, 37);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.75, 0.4, 1);
  sprite.position.set(0, 2.32, 0);
  sprite.renderOrder = 10;
  return sprite;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an articulated 14-part 3D worker character ("boneco 3D") grounded at y = 0.
 */
function buildWorkerRig(
  worker: GameWorkerAgent,
  contactShadowTex: THREE.CanvasTexture,
  castShadows: boolean,
): WorkerRig {
  const root = new THREE.Group();
  root.userData = { pickType: 'worker', workerId: worker.id };

  // Contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.018;
  root.add(shadowDisc);

  // Selection ring (hidden unless selected)
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.64, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }),
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.025;
  selectionRing.visible = false;
  root.add(selectionRing);

  // Boost ring (amber ring visible when boosted)
  const boostRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.76, 32),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }),
  );
  boostRing.rotation.x = -Math.PI / 2;
  boostRing.position.y = 0.028;
  boostRing.visible = false;
  root.add(boostRing);

  // Materials with deliberate roughness/metalness contrast
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85, metalness: 0.05 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.55, metalness: 0.15 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: worker.shirtColor, roughness: 0.72, metalness: 0.05 });
  const vestMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4, metalness: 0.12 });
  const skinMat = new THREE.MeshStandardMaterial({ color: worker.skinColor, roughness: 0.65, metalness: 0.0 });
  const darkDetailMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.2 });

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Helper to build each articulated leg pivoted at hip (y = 0.68)
  const buildLeg = (xOffset: number) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(xOffset, 0.68, 0);

    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.36, 6, 10), pantsMat);
    legMesh.position.y = -0.28;
    legMesh.castShadow = castShadows;
    hipPivot.add(legMesh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.3), bootMat);
    boot.position.set(0, -0.61, 0.04);
    boot.castShadow = castShadows;
    hipPivot.add(boot);

    return hipPivot;
  };

  const leftLegPivot = buildLeg(-0.14);
  const rightLegPivot = buildLeg(0.14);
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // Pelvis / belt
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.28), pantsMat);
  pelvis.position.y = 0.72;
  pelvis.castShadow = castShadows;
  bodyGroup.add(pelvis);

  // Torso jacket
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.54, 0.3), shirtMat);
  torso.position.y = 1.06;
  torso.castShadow = castShadows;
  bodyGroup.add(torso);

  // High-vis vest straps & chest ID badge
  const leftStrap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.315), vestMat);
  leftStrap.position.set(-0.14, 1.06, 0);
  const rightStrap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.315), vestMat);
  rightStrap.position.set(0.14, 1.06, 0);
  const beltStripe = new THREE.Mesh(new THREE.BoxGeometry(0.535, 0.07, 0.315), vestMat);
  beltStripe.position.set(0, 0.9, 0);
  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.14, 0.02),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.1 }),
  );
  badge.position.set(0.12, 1.15, 0.165);
  bodyGroup.add(leftStrap, rightStrap, beltStripe, badge);

  // Articulated arms pivoted at shoulders (y = 1.26)
  const buildArm = (xOffset: number) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(xOffset, 1.26, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 6, 10), shirtMat);
    upperArm.position.y = -0.22;
    upperArm.castShadow = castShadows;
    shoulderPivot.add(upperArm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
    hand.position.y = -0.45;
    hand.castShadow = castShadows;
    shoulderPivot.add(hand);

    return shoulderPivot;
  };

  const leftArmPivot = buildArm(-0.34);
  const rightArmPivot = buildArm(0.34);
  bodyGroup.add(leftArmPivot, rightArmPivot);

  // Head + face + domain headgear
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.4, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 10), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
  head.position.y = 0.26;
  head.castShadow = castShadows;
  headGroup.add(head);

  // Eyes (facing +Z in local space)
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), darkDetailMat);
  leftEye.position.set(-0.07, 0.28, 0.19);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), darkDetailMat);
  rightEye.position.set(0.07, 0.28, 0.19);
  headGroup.add(leftEye, rightEye);

  // Domain-specific headgear
  if (worker.hatStyle === 'hardhat') {
    const hatMat = new THREE.MeshStandardMaterial({ color: worker.accentColor, roughness: 0.25, metalness: 0.2 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hatMat);
    dome.position.y = 0.3;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 18), hatMat);
    brim.position.set(0, 0.31, 0.03);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.34), hatMat);
    ridge.position.set(0, 0.49, 0);
    headGroup.add(dome, brim, ridge);
  } else if (worker.hatStyle === 'chef') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85, metalness: 0.0 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 16), whiteMat);
    band.position.y = 0.42;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), whiteMat);
    puff.position.y = 0.56;
    headGroup.add(band, puff);
  } else if (worker.hatStyle === 'headset') {
    const bandMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.65 });
    const earMat = new THREE.MeshStandardMaterial({ color: worker.accentColor, roughness: 0.35, metalness: 0.4 });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 18, Math.PI), bandMat);
    arc.position.y = 0.28;
    const leftCup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 12), earMat);
    leftCup.rotation.z = Math.PI / 2;
    leftCup.position.set(-0.22, 0.27, 0);
    const rightCup = leftCup.clone();
    rightCup.position.x = 0.22;
    headGroup.add(arc, leftCup, rightCup);
  } else {
    const capMat = new THREE.MeshStandardMaterial({ color: worker.accentColor, roughness: 0.7, metalness: 0.05 });
    const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
    capDome.position.y = 0.31;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.2), capMat);
    visor.position.set(0, 0.32, 0.18);
    headGroup.add(capDome, visor);
  }

  // Carried product box/unit (visible when transporting between stations!)
  const carriedItem = new THREE.Group();
  carriedItem.position.set(0, 1.05, 0.48);
  const carriedMat = new THREE.MeshStandardMaterial({
    color: '#6366f1',
    roughness: 0.4,
    metalness: 0.25,
  });
  const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.34), carriedMat);
  cargoBox.castShadow = castShadows;
  const cargoStrap = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.06, 0.36),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5, metalness: 0.1 }),
  );
  carriedItem.add(cargoBox, cargoStrap);
  carriedItem.visible = false;
  bodyGroup.add(carriedItem);

  // Invisible raycast proxy box for super-reliable clicking
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 2.05, 0.9),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 1.02;
  hitProxy.userData = { pickType: 'worker', workerId: worker.id };
  root.add(hitProxy);

  const labelSprite = createWorkerLabelSprite(worker.name, worker.accentColor);
  root.add(labelSprite);

  root.position.set(worker.x, 0, worker.z);
  root.rotation.y = worker.facingY;

  return {
    id: worker.id,
    root,
    bodyGroup,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    headGroup,
    carriedItem,
    carriedMat,
    selectionRing,
    boostRing,
    labelSprite,
  };
}

/**
 * Builds 5 distinct multi-part 3D workstations (8-12 parts each) grounded at y = 0.
 */
function buildStationRig(
  station: ProductionStationRuntime,
  domain: ProductionDomain,
  maxAnisotropy: number,
  castShadows: boolean,
): StationRig {
  const root = new THREE.Group();
  root.position.set(station.position.x, 0, station.position.z);
  root.userData = { pickType: 'station', stationIndex: station.index };

  const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35, metalness: 0.78 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: station.colorHex, roughness: 0.35, metalness: 0.25 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#c08457', roughness: 0.8, metalness: 0.02 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.45,
  });

  // Ground platform pad (offset +0.02 so zero Z-fighting)
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.08, 2.5),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85, metalness: 0.05 }),
  );
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  root.add(pad);

  // Colored floor border frame
  const selectionRing = new THREE.Mesh(
    new THREE.BoxGeometry(3.38, 0.04, 2.68),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 }),
  );
  selectionRing.position.y = 0.02;
  selectionRing.visible = false;
  root.add(selectionRing);

  let animatedPart: THREE.Object3D | null = null;

  if (station.index === 0) {
    // STATION 1: Almoxarifado / Estoque (Pallet rack + stacked raw crates)
    const rackPositions = [
      [-1.15, -0.75],
      [1.15, -0.75],
      [-1.15, 0.45],
      [1.15, 0.45],
    ];
    for (const [rx, rz] of rackPositions) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.12), accentMat);
      post.position.set(rx, 1.29, rz);
      post.castShadow = castShadows;
      root.add(post);
    }
    for (const sy of [0.22, 1.25, 2.2]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.09, 1.32), steelMat);
      shelf.position.set(0, sy, -0.15);
      shelf.castShadow = castShadows;
      shelf.receiveShadow = true;
      root.add(shelf);
    }
    // Stacked raw material crates
    const crateOffsets = [
      [-0.65, 0.56, -0.15],
      [0.05, 0.56, -0.15],
      [0.72, 0.56, -0.15],
      [-0.4, 1.56, -0.15],
      [0.42, 1.56, -0.15],
    ];
    for (const [cx, cy, cz] of crateOffsets) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.62), woodMat);
      crate.position.set(cx, cy, cz);
      crate.castShadow = castShadows;
      root.add(crate);
    }
    // Barcode pedestal
    const scanner = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.05, 12), darkMetalMat);
    scanner.position.set(1.3, 0.56, 0.85);
    root.add(scanner);
  } else if (station.index === 1) {
    // STATION 2: Corte Laser CNC / Cozinha / Modelagem 3D
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.92, 1.65), darkMetalMat);
    base.position.set(0, 0.5, -0.1);
    base.castShadow = castShadows;
    base.receiveShadow = true;
    root.add(base);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 1.4), steelMat);
    hood.position.set(0, 1.42, -0.2);
    hood.castShadow = castShadows;
    root.add(hood);

    // Front safety glass / screen
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.68, 0.08), glassMat);
    win.position.set(0, 1.4, 0.52);
    root.add(win);

    // Animated laser/processing head inside chamber
    const gantryGroup = new THREE.Group();
    gantryGroup.position.set(0, 1.38, 0.05);
    const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), accentMat);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8),
      new THREE.MeshBasicMaterial({ color: domain === 'food' ? 0xf97316 : 0x38bdf8 }),
    );
    beam.position.y = -0.28;
    gantryGroup.add(headBlock, beam);
    root.add(gantryGroup);
    animatedPart = gantryGroup;

    // Side control console
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.45), accentMat);
    consoleBox.position.set(1.25, 1.15, 0.55);
    root.add(consoleBox);
  } else if (station.index === 2) {
    // STATION 3: Bancada de Montagem / Render Workstation
    for (const [lx, lz] of [
      [-1.15, -0.65],
      [1.15, -0.65],
      [-1.15, 0.55],
      [1.15, 0.55],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.9, 0.11), darkMetalMat);
      leg.position.set(lx, 0.49, lz);
      leg.castShadow = castShadows;
      root.add(leg);
    }
    const tabletop = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.12, 1.45),
      domain === 'studio3d' ? steelMat : woodMat,
    );
    tabletop.position.set(0, 0.96, -0.05);
    tabletop.castShadow = castShadows;
    tabletop.receiveShadow = true;
    root.add(tabletop);

    // Back pegboard / dual monitor riser
    const backboard = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.95, 0.1), darkMetalMat);
    backboard.position.set(0, 1.48, -0.72);
    backboard.castShadow = castShadows;
    root.add(backboard);

    const screen1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.52, 0.06),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.45, roughness: 0.2 }),
    );
    screen1.position.set(-0.55, 1.5, -0.62);
    const screen2 = screen1.clone();
    screen2.position.x = 0.55;
    root.add(screen1, screen2);

    // Animated robotic/jig assembly arm
    const armGroup = new THREE.Group();
    armGroup.position.set(0, 1.02, -0.2);
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.24, 12), accentMat);
    turret.position.y = 0.12;
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.12), steelMat);
    boom.position.set(0, 0.48, 0.18);
    boom.rotation.x = 0.45;
    armGroup.add(turret, boom);
    root.add(armGroup);
    animatedPart = armGroup;
  } else if (station.index === 3) {
    // STATION 4: Inspeção & Qualidade (Metrology Arch + Scanning Beam)
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.4), steelMat);
    table.position.set(0, 0.49, -0.1);
    table.castShadow = castShadows;
    table.receiveShadow = true;
    root.add(table);

    const leftArch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.65, 0.28), accentMat);
    leftArch.position.set(-1.05, 1.65, -0.1);
    leftArch.castShadow = castShadows;
    const rightArch = leftArch.clone();
    rightArch.position.x = 1.05;
    const topArch = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.24, 0.34), darkMetalMat);
    topArch.position.set(0, 2.42, -0.1);
    topArch.castShadow = castShadows;
    root.add(leftArch, rightArch, topArch);

    // Animated QA laser scanner bar
    const scanBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.82, 0.06, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x10b981 }),
    );
    scanBar.position.set(0, 1.45, -0.1);
    root.add(scanBar);
    animatedPart = scanBar;
  } else {
    // STATION 5: Embalagem & Expedição (Roller bed + Sealer arch + Pallet)
    const rollerBed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 1.35), darkMetalMat);
    rollerBed.position.set(0, 0.43, -0.1);
    rollerBed.castShadow = castShadows;
    rollerBed.receiveShadow = true;
    root.add(rollerBed);

    const archL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.22), accentMat);
    archL.position.set(-0.7, 1.4, -0.1);
    const archR = archL.clone();
    archR.position.x = 0.7;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 0.42), accentMat);
    archTop.position.set(0, 2.1, -0.1);
    root.add(archL, archR, archTop);

    // Animated packaging head moving up/down
    const sealerHead = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.34), steelMat);
    sealerHead.position.set(0, 1.6, -0.1);
    root.add(sealerHead);
    animatedPart = sealerHead;
  }

  // Status Beacon Light Tower
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8), darkMetalMat);
  pole.position.set(-1.32, 2.2, -0.65);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#16a34a',
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 12), beaconMat);
  beacon.position.set(-1.32, 2.6, -0.65);
  root.add(pole, beacon);

  // Overhead 3D Station Signboard
  const signTex = createStationSignTexture(station, maxAnisotropy);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.45,
    metalness: 0.1,
  });
  const signMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.82, 0.09), [
    darkMetalMat,
    darkMetalMat,
    darkMetalMat,
    darkMetalMat,
    signMat,
    darkMetalMat,
  ]);
  signMesh.position.set(0, 3.18, -0.55);
  root.add(signMesh);

  // Live 3D Progress Bar right below signboard
  const barBg = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.14, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x1e293b }),
  );
  barBg.position.set(0, 2.62, -0.52);
  root.add(barBg);

  const progressFill = new THREE.Mesh(
    new THREE.BoxGeometry(2.34, 0.1, 0.1),
    new THREE.MeshBasicMaterial({ color: station.colorHex }),
  );
  progressFill.position.set(-1.17, 2.62, -0.5);
  progressFill.scale.x = 0.001;
  root.add(progressFill);

  // Invisible raycast proxy box for station click selection
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 3.4, 2.3),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.set(0, 1.7, -0.1);
  hitProxy.userData = { pickType: 'station', stationIndex: station.index };
  root.add(hitProxy);

  return {
    index: station.index,
    root,
    progressFill,
    beaconMat,
    animatedPart,
    selectionRing,
    signMesh,
    lastSignKey: `${station.level}-${station.inputQueue}-${station.processedCount}-${station.shortLabel}`,
  };
}

export const ProductionGame3D: React.FC<ProductionGame3DProps> = ({
  gameStateRef,
  isPlaying,
  speedMultiplier,
  cameraPreset,
  selectedWorkerId,
  selectedStationIndex,
  soundEnabled,
  sceneRebuildKey,
  onHudSync,
  onSelectWorker,
  onSelectStation,
  onUnitCompleted,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Keep reactive props in refs so WebGLRenderer is never torn down unnecessarily
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speedMultiplier);
  const presetRef = useRef<GameCameraPreset>(cameraPreset);
  const selectedWorkerRef = useRef(selectedWorkerId);
  const selectedStationRef = useRef(selectedStationIndex);
  const soundEnabledRef = useRef(soundEnabled);
  const cameraTransitionActiveRef = useRef(false);
  const callbacksRef = useRef({ onHudSync, onSelectWorker, onSelectStation, onUnitCompleted });

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    presetRef.current = cameraPreset;
    cameraTransitionActiveRef.current = true;
  }, [cameraPreset]);

  useEffect(() => {
    selectedWorkerRef.current = selectedWorkerId;
  }, [selectedWorkerId]);

  useEffect(() => {
    selectedStationRef.current = selectedStationIndex;
  }, [selectedStationIndex]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    callbacksRef.current = { onHudSync, onSelectWorker, onSelectStation, onUnitCompleted };
  }, [onHudSync, onSelectWorker, onSelectStation, onUnitCompleted]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(360, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dce6f2');
    scene.fog = new THREE.Fog('#dce6f2', 26, 56);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(...CAMERA_PRESETS.isometric.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Mandatory studio environment map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const castShadows = !isSoftwareGl;

    // Warm Key + Cool Hemisphere Fill + Rim Light
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
    keyLight.position.set(14, 20, 12);
    if (castShadows) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 48;
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.6);
    rimLight.position.set(-14, 10, -10);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minDistance = 6;
    controls.maxDistance = 30;
    controls.target.set(...CAMERA_PRESETS.isometric.target);
    controls.update();

    controls.addEventListener('start', () => {
      cameraTransitionActiveRef.current = false;
    });

    // === WORKSHOP ARCHITECTURE ===
    const floorTex = createWorkshopFloorTexture(maxAnisotropy);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 14),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.08 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle exterior ground apron extending to horizon fog
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.95, metalness: 0.0 }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    scene.add(outerGround);

    // Architectural back wall & left skylight wall (open front-right for unobstructed view)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.85, metalness: 0.05 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.65 });
    const windowGlassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#e0f2fe',
      emissiveIntensity: 0.3,
      roughness: 0.15,
      metalness: 0.1,
    });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(26.2, 5.4, 0.35), wallMat);
    backWall.position.set(0, 2.7, -7.0);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.4, 14.2), wallMat);
    leftWall.position.set(-13.0, 2.7, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    // Industrial steel columns along back wall + sunlit glass window bays
    for (let x = -12; x <= 12; x += 6) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.5, 0.48), trimMat);
      col.position.set(x, 2.75, -6.82);
      col.castShadow = castShadows;
      scene.add(col);
    }
    for (const wx of [-9, -3, 3, 9]) {
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.85, 0.14), trimMat);
      winFrame.position.set(wx, 3.8, -6.78);
      const winPane = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.55, 0.18), windowGlassMat);
      winPane.position.set(wx, 3.8, -6.78);
      scene.add(winFrame, winPane);
    }

    // Wall accent baseboard stripe
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(26.0, 0.55, 0.42), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.3 }));
    baseboard.position.set(0, 0.275, -6.82);
    scene.add(baseboard);

    // Connecting Conveyor Belt behind/between stations
    const conveyorTex = createConveyorTexture(maxAnisotropy);
    const conveyorMat = new THREE.MeshStandardMaterial({
      map: conveyorTex,
      roughness: 0.65,
      metalness: 0.2,
    });
    const conveyorRailMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.78 });
    const conveyorBelt = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.12, 0.56), conveyorMat);
    conveyorBelt.position.set(0, 0.84, -3.7);
    conveyorBelt.receiveShadow = true;
    const conveyorFrame = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.16, 0.68), conveyorRailMat);
    conveyorFrame.position.set(0, 0.72, -3.7);
    scene.add(conveyorBelt, conveyorFrame);

    for (let cx = -9.2; cx <= 9.2; cx += 3.68) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.56), conveyorRailMat);
      leg.position.set(cx, 0.36, -3.7);
      scene.add(leg);
    }

    // === SHIPPING / DISPATCH PALLET ZONE (Right foreground) ===
    const palletGroup = new THREE.Group();
    palletGroup.position.set(10.2, 0, 3.4);
    const palletBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.16, 1.9),
      new THREE.MeshStandardMaterial({ color: '#b47b48', roughness: 0.85, metalness: 0.02 }),
    );
    palletBase.position.y = 0.08;
    palletBase.receiveShadow = true;
    palletGroup.add(palletBase);

    // Safety yellow bollards guarding dispatch zone
    const bollardMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35, metalness: 0.25 });
    for (const [bx, bz] of [
      [-1.35, -1.05],
      [1.35, -1.05],
      [1.35, 1.05],
    ]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.82, 10), bollardMat);
      bollard.position.set(bx, 0.41, bz);
      bollard.castShadow = castShadows;
      palletGroup.add(bollard);
    }

    // Pre-build up to 24 stacked dispatch boxes (toggled visible as units complete!)
    const dispatchBoxMeshes: THREE.Mesh[] = [];
    const dispatchBoxGeo = new THREE.BoxGeometry(0.54, 0.38, 0.46);
    const dispatchBoxMat = new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.42, metalness: 0.18 });
    for (let b = 0; b < 24; b += 1) {
      const layer = Math.floor(b / 8);
      const slot = b % 8;
      const col = slot % 4;
      const row = Math.floor(slot / 4);
      const box = new THREE.Mesh(dispatchBoxGeo, dispatchBoxMat);
      box.position.set(-0.84 + col * 0.56, 0.35 + layer * 0.4, -0.3 + row * 0.6);
      box.castShadow = castShadows;
      box.visible = false;
      palletGroup.add(box);
      dispatchBoxMeshes.push(box);
    }
    scene.add(palletGroup);

    // === BUILD 5 WORKSTATIONS ===
    const initialSnap = gameStateRef.current;
    const stationRigs: StationRig[] = initialSnap.stations.map((st) => {
      const rig = buildStationRig(st, initialSnap.domain, maxAnisotropy, castShadows);
      scene.add(rig.root);
      return rig;
    });

    // === BUILD ARTICULATED 3D WORKERS ===
    const contactShadowTex = createContactShadowTexture();
    const workerRigs = new Map<string, WorkerRig>();

    const syncWorkersToScene = (workers: GameWorkerAgent[]) => {
      const currentIds = new Set(workers.map((w) => w.id));
      // Remove stale worker rigs
      for (const [id, rig] of workerRigs.entries()) {
        if (!currentIds.has(id)) {
          scene.remove(rig.root);
          workerRigs.delete(id);
        }
      }
      // Create missing worker rigs
      for (const w of workers) {
        if (!workerRigs.has(w.id)) {
          const rig = buildWorkerRig(w, contactShadowTex, castShadows);
          scene.add(rig.root);
          workerRigs.set(w.id, rig);
        }
      }
    };
    syncWorkersToScene(initialSnap.workers);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // === RAYCASTING FOR CLICKING WORKERS & STATIONS ===
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 8) return; // Ignore orbit drags
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);

      const pickTargets: THREE.Object3D[] = [];
      for (const rig of workerRigs.values()) pickTargets.push(rig.root);
      for (const sRig of stationRigs) pickTargets.push(sRig.root);

      const hits = raycaster.intersectObjects(pickTargets, true);
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (obj.userData?.pickType === 'worker' && obj.userData.workerId) {
            callbacksRef.current.onSelectWorker(String(obj.userData.workerId));
            if (soundEnabledRef.current) playCompletionChime(audioCtxRef, 780);
            return;
          }
          if (obj.userData?.pickType === 'station' && typeof obj.userData.stationIndex === 'number') {
            callbacksRef.current.onSelectStation(obj.userData.stationIndex);
            return;
          }
          obj = obj.parent;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // === RESIZE HANDLER ===
    const resizeObserver = new ResizeObserver(() => {
      if (!mountRef.current) return;
      const w = Math.max(320, mountRef.current.clientWidth);
      const h = Math.max(360, mountRef.current.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // === CONTINUOUS GAME LOOP (with mandatory software-GL afterDraw pacing!) ===
    let disposed = false;
    let frameId = 0;
    let lastNow = performance.now();
    let hudSyncAccum = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.12, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;

      // Advance pure simulation engine when playing
      if (isPlayingRef.current) {
        const res = stepProductionGame(gameStateRef.current, dt, speedRef.current);
        gameStateRef.current = res.state;
        if (res.unitCompletedThisStep) {
          if (soundEnabledRef.current) playCompletionChime(audioCtxRef, 560);
          callbacksRef.current.onUnitCompleted?.();
        }
      }

      const snap = gameStateRef.current;

      // Sync any newly hired workers
      syncWorkersToScene(snap.workers);

      // Scroll conveyor texture smoothly
      if (isPlayingRef.current) {
        conveyorTex.offset.x -= dt * 0.55 * speedRef.current;
      }

      // Update dispatched pallet boxes
      for (let i = 0; i < dispatchBoxMeshes.length; i += 1) {
        dispatchBoxMeshes[i].visible = i < snap.dispatchedBoxes;
      }

      // Update stations visuals & animations
      const elapsed = now * 0.001;
      for (let i = 0; i < stationRigs.length; i += 1) {
        const sRig = stationRigs[i];
        const st = snap.stations[i];
        if (!st) continue;

        sRig.selectionRing.visible = selectedStationRef.current === i;
        const clampedProg = Math.max(0.001, Math.min(1, st.progress));
        sRig.progressFill.scale.x = clampedProg;
        sRig.progressFill.position.x = -1.17 + clampedProg * 1.17;

        // Beacon color: green when active, amber when idle with queue, slate when idle
        if (st.inProgress) {
          sRig.beaconMat.color.setHex(0x22c55e);
          sRig.beaconMat.emissive.setHex(0x16a34a);
        } else if (st.inputQueue > 0) {
          sRig.beaconMat.color.setHex(0xf59e0b);
          sRig.beaconMat.emissive.setHex(0xd97706);
        } else {
          sRig.beaconMat.color.setHex(0x64748b);
          sRig.beaconMat.emissive.setHex(0x334155);
        }

        // Animate machine sub-parts while processing
        if (sRig.animatedPart) {
          if (st.index === 1) {
            sRig.animatedPart.position.x = st.inProgress ? Math.sin(elapsed * 5.2) * 0.65 : 0;
          } else if (st.index === 2) {
            sRig.animatedPart.rotation.y = st.inProgress ? Math.sin(elapsed * 4.0) * 0.6 : 0;
          } else if (st.index === 3) {
            sRig.animatedPart.position.y = st.inProgress ? 1.45 + Math.sin(elapsed * 4.5) * 0.32 : 1.75;
          } else if (st.index === 4) {
            sRig.animatedPart.position.y = st.inProgress ? 1.42 + Math.sin(elapsed * 5.0) * 0.18 : 1.65;
          }
        }

        // Refresh signboard texture only when station stats change
        const nextKey = `${st.level}-${st.inputQueue}-${st.processedCount}-${st.shortLabel}`;
        if (nextKey !== sRig.lastSignKey) {
          sRig.lastSignKey = nextKey;
          const mats = sRig.signMesh.material as THREE.MeshStandardMaterial[];
          const frontMat = mats[4];
          if (frontMat) {
            frontMat.map?.dispose();
            frontMat.map = createStationSignTexture(st, maxAnisotropy);
            frontMat.needsUpdate = true;
          }
        }
      }

      // Update articulated 3D workers
      for (const w of snap.workers) {
        const rig = workerRigs.get(w.id);
        if (!rig) continue;

        rig.root.position.set(w.x, 0, w.z);
        // Smoothly damp yaw rotation
        const curY = rig.root.rotation.y;
        let diffY = w.facingY - curY;
        while (diffY > Math.PI) diffY -= Math.PI * 2;
        while (diffY < -Math.PI) diffY += Math.PI * 2;
        rig.root.rotation.y = curY + diffY * Math.min(1, dt * 12);

        rig.selectionRing.visible = selectedWorkerRef.current === w.id;
        rig.boostRing.visible = w.boostRemainingSec > 0;

        const isWalking =
          w.state === 'walk_to_station' ||
          w.state === 'carry_to_next' ||
          Math.hypot(w.targetX - w.x, w.targetZ - w.z) > 0.14;
        const isCarrying = w.carryingStage !== null;

        if (isWalking) {
          const stride = Math.sin(w.walkCycle);
          rig.leftLegPivot.rotation.x = stride * 0.62;
          rig.rightLegPivot.rotation.x = -stride * 0.62;
          rig.bodyGroup.position.y = Math.abs(Math.cos(w.walkCycle)) * 0.055;

          if (isCarrying) {
            rig.leftArmPivot.rotation.x = -1.15;
            rig.rightArmPivot.rotation.x = -1.15;
          } else {
            rig.leftArmPivot.rotation.x = -stride * 0.55;
            rig.rightArmPivot.rotation.x = stride * 0.55;
          }
        } else if (w.state === 'working') {
          rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0, 10, dt);
          rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, 0, 10, dt);
          rig.bodyGroup.position.y = Math.sin(elapsed * 6.5) * 0.015;
          // Active hands working at station bench
          rig.leftArmPivot.rotation.x = -0.95 + Math.sin(elapsed * 8.5) * 0.24;
          rig.rightArmPivot.rotation.x = -0.95 + Math.cos(elapsed * 8.5) * 0.24;
          rig.headGroup.rotation.y = Math.sin(elapsed * 2.2) * 0.12;
        } else {
          rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0, 8, dt);
          rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, 0, 8, dt);
          rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(rig.leftArmPivot.rotation.x, 0, 8, dt);
          rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(rig.rightArmPivot.rotation.x, 0, 8, dt);
          rig.bodyGroup.position.y = Math.sin(elapsed * 2.4 + w.assignedStationIndex) * 0.012;
          rig.headGroup.rotation.y = Math.sin(elapsed * 1.3 + w.assignedStationIndex) * 0.18;
        }

        rig.carriedItem.visible = isCarrying;
        if (isCarrying && w.carryingStage !== null) {
          rig.carriedMat.color.set(STAGE_CARGO_COLORS[w.carryingStage % STAGE_CARGO_COLORS.length]);
        }
      }

      // Smooth camera preset / follow worker damping
      if (presetRef.current === 'follow') {
        const targetWorker =
          snap.workers.find((w) => w.id === selectedWorkerRef.current) || snap.workers[0];
        if (targetWorker) {
          _camGoalTarget.set(targetWorker.x, 1.1, targetWorker.z);
          _camGoalPos.set(targetWorker.x + 4.8, 4.6, targetWorker.z + 5.6);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 4.2, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 4.2, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 4.2, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.0, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.0, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.0, dt);
        }
      } else if (cameraTransitionActiveRef.current) {
        const cfg = CAMERA_PRESETS[presetRef.current];
        _camGoalPos.set(...cfg.pos);
        _camGoalTarget.set(...cfg.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.5, dt);
        if (
          camera.position.distanceTo(_camGoalPos) < 0.08 &&
          controls.target.distanceTo(_camGoalTarget) < 0.08
        ) {
          cameraTransitionActiveRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Push HUD telemetry to React at ~5 Hz (never every frame to keep React lean)
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.22) {
        hudSyncAccum = 0;
        callbacksRef.current.onHudSync({ ...snap });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (!m) return;
            const std = m as THREE.MeshStandardMaterial;
            std.map?.dispose();
            m.dispose();
          });
        }
        if ((obj as THREE.Sprite).isSprite) {
          const sp = obj as THREE.Sprite;
          sp.material.map?.dispose();
          sp.material.dispose();
        }
      });
      envTarget.dispose();
      contactShadowTex.dispose();
      floorTex.dispose();
      conveyorTex.dispose();
      renderer.dispose();
    };
  }, [gameStateRef, sceneRebuildKey]);

  return (
    <div
      ref={mountRef}
      data-testid="production-game-3d-canvas"
      className="w-full h-full cursor-grab active:cursor-grabbing select-none"
    />
  );
};
