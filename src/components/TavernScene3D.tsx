import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ActiveMission, CardColor, GamePhase, HatId, PlayedCard, PlayerPublicView } from '../../shared/types';
import { CARD_BACK_MAP, FELT_THEME_MAP, type CardBackId, type FeltThemeId } from '../lib/profile';

export type TableViewMode = 'bar3d' | 'topdown';

interface TavernScene3DProps {
  viewMode: TableViewMode;
  opponents: PlayerPublicView[];
  myId: string;
  currentTrick: PlayedCard[];
  phase: GamePhase;
  currentTurnPlayerId: string | null;
  lastTrickWinnerId: string | null;
  trickNumber: number;
  activeMission: ActiveMission | null;
  feltTheme?: FeltThemeId;
  cardBack?: CardBackId;
}

// Module-level reusable math helpers (zero GC inside animation loop)
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _tmpPos = new THREE.Vector3();
const _tmpColor = new THREE.Color();

const CARD_BG: Record<CardColor, { outer: string; inner: string; border: string }> = {
  green: { outer: '#188a65', inner: '#137253', border: '#0c4a35' },
  blue: { outer: '#228bc4', inner: '#1a71a1', border: '#104969' },
  amber: { outer: '#dca01d', inner: '#bd8613', border: '#7c5609' },
  brown: { outer: '#2c1d1a', inner: '#211513', border: '#120b09' },
  joker: { outer: '#2b1710', inner: '#1f100b', border: '#f5c419' },
};

export function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeWoodTexture(baseHex: string, grainHex: string, planks = 6, maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,210,160,0.04)';
    ctx.fillRect(0, y0, 512, plankH);

    ctx.strokeStyle = grainHex;
    for (let i = 0; i < 40; i++) {
      ctx.globalAlpha = 0.08 + Math.random() * 0.14;
      ctx.lineWidth = 0.8 + Math.random() * 1.6;
      const fy = y0 + (i / 40) * plankH;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      for (let x = 0; x <= 512; x += 64) {
        const wave = Math.sin(x * 0.015 + i * 0.7 + p * 2.1) * (1.5 + Math.random() * 2);
        ctx.lineTo(x, fy + wave);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#0f0704';
    ctx.fillRect(0, y0, 512, 2.5);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeFeltTexture(feltTheme: FeltThemeId = 'emerald', maxAniso = 4): THREE.CanvasTexture {
  const theme = FELT_THEME_MAP[feltTheme] ?? FELT_THEME_MAP.emerald;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 260);
  grad.addColorStop(0, theme.centerHex);
  grad.addColorStop(0.75, theme.midHex);
  grad.addColorStop(1, theme.edgeHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,245,215,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  ctx.strokeStyle = theme.ringHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 212, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = theme.ringHex;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 138, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 195, 256 + Math.sin(a) * 195);
    ctx.lineTo(256 + Math.cos(a) * 212, 256 + Math.sin(a) * 212);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeCardBackTexture(cardBack: CardBackId = 'classic', maxAniso = 4): THREE.CanvasTexture {
  const theme = CARD_BACK_MAP[cardBack] ?? CARD_BACK_MAP.classic;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = theme.bgHex;
  ctx.fillRect(0, 0, 256, 384);

  ctx.strokeStyle = theme.borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 356);

  ctx.strokeStyle = theme.borderHex;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 200, 328);
  ctx.globalAlpha = 1;

  if (cardBack === 'wave') {
    for (const wy of [120, 192, 264]) {
      ctx.strokeStyle = wy === 192 ? theme.accentHex : theme.borderHex;
      ctx.lineWidth = wy === 192 ? 12 : 7;
      ctx.beginPath();
      ctx.moveTo(34, wy);
      ctx.quadraticCurveTo(80, wy - 32, 128, wy);
      ctx.quadraticCurveTo(176, wy + 32, 222, wy);
      ctx.stroke();
    }
    ctx.fillStyle = theme.bgHex;
    ctx.strokeStyle = theme.badgeHex;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 192, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.badgeHex;
    ctx.beginPath();
    ctx.arc(128, 192, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tribal diamond motif
    ctx.beginPath();
    ctx.moveTo(128, 66);
    ctx.lineTo(202, 192);
    ctx.lineTo(128, 318);
    ctx.lineTo(54, 192);
    ctx.closePath();
    ctx.strokeStyle = theme.borderHex;
    ctx.lineWidth = 6;
    ctx.stroke();

    if (cardBack === 'chili' || cardBack === 'gold') {
      ctx.fillStyle = theme.accentHex;
      ctx.globalAlpha = 0.72;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = theme.accentHex;
    ctx.beginPath();
    ctx.arc(128, 192, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.badgeHex;
    ctx.beginPath();
    ctx.arc(128, 192, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeCardFaceTexture(
  color: CardColor,
  label: string,
  isJoker: boolean,
  maxAniso = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const st = CARD_BG[color] ?? CARD_BG.brown;

  ctx.fillStyle = st.border;
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = st.outer;
  ctx.fillRect(10, 10, 236, 364);

  ctx.fillStyle = st.inner;
  ctx.fillRect(22, 22, 212, 340);

  // Subtle geometric diamond watermark
  ctx.strokeStyle = 'rgba(251,246,236,0.14)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 46);
  ctx.lineTo(206, 192);
  ctx.lineTo(128, 338);
  ctx.lineTo(50, 192);
  ctx.closePath();
  ctx.stroke();

  if (isJoker) {
    // Bold stylized flaming crown + Tiki face
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(64, 146);
    ctx.quadraticCurveTo(88, 62, 128, 42);
    ctx.quadraticCurveTo(168, 62, 192, 146);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f5c419';
    ctx.beginPath();
    ctx.moveTo(86, 144);
    ctx.quadraticCurveTo(106, 86, 128, 70);
    ctx.quadraticCurveTo(150, 86, 170, 144);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fbf6ec';
    ctx.strokeStyle = '#1c100c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(74, 130, 108, 126, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(105, 174, 11, 0, Math.PI * 2);
    ctx.arc(151, 174, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1c100c';
    ctx.fillRect(94, 210, 68, 22);
    ctx.fillStyle = '#fbf6ec';
    for (let x = 98; x < 158; x += 14) {
      ctx.fillRect(x, 214, 10, 14);
    }

    ctx.font = '800 34px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5c419';
    ctx.fillText('JOKER', 128, 294);
    ctx.font = '800 50px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fbf6ec';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#1c100c';
    ctx.strokeText(label, 128, 336);
    ctx.fillText(label, 128, 336);
  } else {
    // Corner numbers
    ctx.font = '800 40px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1c100c';
    ctx.fillStyle = '#fbf6ec';
    ctx.strokeText(label, 30, 28);
    ctx.fillText(label, 30, 28);

    ctx.save();
    ctx.translate(226, 356);
    ctx.rotate(Math.PI);
    ctx.strokeText(label, 0, 0);
    ctx.fillText(label, 0, 0);
    ctx.restore();

    // Big bold center value
    ctx.font = '800 132px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#1c100c';
    ctx.strokeText(label, 128, 198);
    ctx.fillStyle = '#fbf6ec';
    ctx.fillText(label, 128, 198);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildCandleGroup(
  waxMat: THREE.MeshStandardMaterial,
  brassMat: THREE.MeshStandardMaterial,
  flameMat: THREE.MeshBasicMaterial,
  height = 0.42,
): { group: THREE.Group; flame: THREE.Mesh } {
  const group = new THREE.Group();
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.04, 18), brassMat);
  saucer.position.y = 0.02;
  group.add(saucer);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.018, 8, 22), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  group.add(rim);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, height, 16), waxMat);
  pillar.position.y = 0.04 + height / 2;
  pillar.castShadow = true;
  group.add(pillar);

  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.05, 6),
    new THREE.MeshBasicMaterial({ color: 0x1a120d }),
  );
  wick.position.y = 0.04 + height + 0.025;
  group.add(wick);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 10), flameMat);
  flame.position.y = 0.04 + height + 0.095;
  group.add(flame);

  return { group, flame };
}

function buildTankard(woodMat: THREE.MeshStandardMaterial, brassMat: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.42, 14), woodMat);
  body.position.y = 0.21;
  body.castShadow = true;
  group.add(body);

  const bandTop = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.016, 8, 18), brassMat);
  bandTop.rotation.x = Math.PI / 2;
  bandTop.position.y = 0.34;
  group.add(bandTop);

  const bandBot = new THREE.Mesh(new THREE.TorusGeometry(0.184, 0.016, 8, 18), brassMat);
  bandBot.rotation.x = Math.PI / 2;
  bandBot.position.y = 0.09;
  group.add(bandBot);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16, Math.PI), brassMat);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.18, 0.22, 0);
  group.add(handle);

  const foam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.05, 14),
    new THREE.MeshStandardMaterial({ color: 0xe6d3a7, roughness: 0.9 }),
  );
  foam.position.y = 0.4;
  group.add(foam);
  return group;
}

function buildRumBottle(labelMat: THREE.MeshStandardMaterial, corkMat: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b1f0d,
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.56, 16), glassMat);
  base.position.y = 0.28;
  base.castShadow = true;
  group.add(base);

  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.17, 0.22, 16), glassMat);
  shoulder.position.y = 0.67;
  group.add(shoulder);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.065, 0.22, 14), glassMat);
  neck.position.y = 0.89;
  group.add(neck);

  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.09, 12), corkMat);
  cork.position.y = 1.02;
  group.add(cork);

  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.181, 0.26, 16, 1, true, -0.9, 1.8), labelMat);
  label.position.y = 0.29;
  group.add(label);
  return group;
}

function buildLantern(brassMat: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.8, 8), brassMat);
  cord.position.y = 1.4;
  group.add(cord);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.42, 18), brassMat);
  group.add(cap);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd27d }),
  );
  bulb.position.y = -0.18;
  group.add(bulb);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.035, 8, 24), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.2;
  group.add(rim);
  return group;
}

interface CharacterRig {
  playerId: string;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  turnRing: THREE.Mesh;
  tokenGroup: THREE.Group;
  seatPos: THREE.Vector3;
  handPos: THREE.Vector3;
  baseColor: string;
  lastPilis: number;
  basePhase: number;
  hopTime: number;
}

export function buildHat3D(hat: HatId, uniMat: THREE.MeshStandardMaterial): THREE.Group | null {
  if (!hat || hat === 'none') return null;
  const g = new THREE.Group();
  // Head center is at y = 1.44, radius = 0.38 (top at y = 1.82)
  g.position.set(0, 1.72, 0);

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d1917, roughness: 0.65 });
  const redBandMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xd8c8b0, roughness: 0.92 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x7a4c25, roughness: 0.68 });
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xe3bf64, roughness: 0.86 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c419, roughness: 0.3, metalness: 0.78 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbf6ec, roughness: 0.85 });

  switch (hat) {
    case 'cap': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.37, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        uniMat,
      );
      dome.position.y = -0.16;
      g.add(dome);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.34), uniMat);
      brim.position.set(0, -0.14, 0.3);
      brim.rotation.x = 0.14;
      g.add(brim);
      break;
    }
    case 'tophat': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.055, 22), darkMat);
      brim.position.y = 0.0;
      g.add(brim);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.11, 20), redBandMat);
      band.position.y = 0.08;
      g.add(band);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.58, 20), darkMat);
      crown.position.y = 0.38;
      g.add(crown);
      break;
    }
    case 'ushanka': {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.36, 16), leatherMat);
      top.position.y = 0.05;
      g.add(top);
      const frontFur = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.16), furMat);
      frontFur.position.set(0, 0.03, 0.32);
      g.add(frontFur);
      const leftFlap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.28), furMat);
      leftFlap.position.set(-0.36, -0.16, 0.02);
      leftFlap.rotation.z = 0.18;
      g.add(leftFlap);
      const rightFlap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.28), furMat);
      rightFlap.position.set(0.36, -0.16, 0.02);
      rightFlap.rotation.z = -0.18;
      g.add(rightFlap);
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), redBandMat);
      star.position.set(0, 0.04, 0.41);
      g.add(star);
      break;
    }
    case 'cowboy': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 22), leatherMat);
      brim.scale.set(1.05, 1, 1.18);
      brim.position.y = -0.02;
      g.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.38, 18), leatherMat);
      crown.position.y = 0.18;
      g.add(crown);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.345, 0.08, 18), darkMat);
      band.position.y = 0.04;
      g.add(band);
      break;
    }
    case 'beret': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), redBandMat);
      cap.scale.set(1.12, 0.36, 1.06);
      cap.position.set(-0.06, 0.02, -0.02);
      cap.rotation.z = 0.18;
      g.add(cap);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 6), darkMat);
      stem.position.set(-0.08, 0.18, -0.02);
      stem.rotation.z = 0.25;
      g.add(stem);
      break;
    }
    case 'crown': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.24, 16), goldMat);
      base.position.y = 0.08;
      g.add(base);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 6), goldMat);
        spike.position.set(Math.sin(a) * 0.25, 0.27, Math.cos(a) * 0.25);
        g.add(spike);
      }
      break;
    }
    case 'beanie': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        uniMat,
      );
      dome.position.y = -0.15;
      g.add(dome);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.085, 10, 22), whiteMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.13;
      g.add(cuff);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), whiteMat);
      pom.position.y = 0.24;
      g.add(pom);
      break;
    }
    case 'straw': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.68, 0.045, 24), strawMat);
      brim.position.y = -0.02;
      g.add(brim);
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.28, 20), strawMat);
      dome.position.y = 0.13;
      g.add(dome);
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.345, 0.08, 20), redBandMat);
      ribbon.position.y = 0.04;
      g.add(ribbon);
      break;
    }
    case 'pirate': {
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), darkMat);
      crown.position.y = -0.14;
      g.add(crown);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 0.055, 3), darkMat);
      brim.position.y = -0.04;
      brim.rotation.y = Math.PI / 6;
      g.add(brim);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.026, 6, 3), goldMat);
      trim.rotation.x = Math.PI / 2;
      trim.rotation.z = Math.PI / 6;
      trim.position.y = 0.01;
      g.add(trim);
      const frontBadge = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), whiteMat);
      frontBadge.position.set(0, 0.06, 0.34);
      g.add(frontBadge);
      break;
    }
    case 'viking': {
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.34, metalness: 0.72 });
      const hornMat = new THREE.MeshStandardMaterial({ color: 0xefe6d3, roughness: 0.65 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.39, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), steelMat);
      dome.position.y = -0.13;
      g.add(dome);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.05, 8, 22), darkMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = -0.1;
      g.add(band);
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.46, 10), hornMat);
        horn.position.set(side * 0.44, 0.14, 0.02);
        horn.rotation.z = -side * 0.85;
        horn.rotation.x = 0.22;
        g.add(horn);
      }
      break;
    }
    case 'wizard': {
      const purpleMat = new THREE.MeshStandardMaterial({ color: 0x5b21b6, roughness: 0.72 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.66, 0.045, 22), purpleMat);
      brim.position.y = -0.02;
      g.add(brim);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.34, 0.08, 20), goldMat);
      band.position.y = 0.03;
      g.add(band);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.88, 18), purpleMat);
      cone.position.set(-0.04, 0.44, -0.04);
      cone.rotation.z = 0.14;
      cone.rotation.x = -0.1;
      g.add(cone);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.065), goldMat);
      star.position.set(0.09, 0.42, 0.18);
      g.add(star);
      break;
    }
    case 'halo': {
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.22,
        metalness: 0.55,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 12, 32), haloMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.36;
      g.add(ring);
      break;
    }
    case 'chef': {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.26, 20), whiteMat);
      band.position.y = 0.08;
      g.add(band);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), whiteMat);
        puff.position.set(Math.cos(a) * 0.16, 0.3, Math.sin(a) * 0.16);
        g.add(puff);
      }
      const centerPuff = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10), whiteMat);
      centerPuff.position.y = 0.36;
      g.add(centerPuff);
      break;
    }
  }
  return g;
}

function createSimpleCharacter(
  player: PlayerPublicView,
  seatAngle: number,
  brassMat: THREE.MeshStandardMaterial,
  _skinMat: THREE.MeshStandardMaterial,
  eyeMat: THREE.MeshBasicMaterial,
  piliMat: THREE.MeshStandardMaterial,
): CharacterRig {
  const group = new THREE.Group();
  const radius = 4.65;
  const sx = Math.sin(seatAngle) * radius;
  const sz = -Math.cos(seatAngle) * radius;
  const seatPos = new THREE.Vector3(sx, 0, sz);

  // Position on the felt edge directly in front of this player
  const handPos = new THREE.Vector3(Math.sin(seatAngle) * 2.55, 0.06, -Math.cos(seatAngle) * 2.55);

  group.position.set(sx, -0.58, sz);
  group.lookAt(0, -0.58, 0);

  // Single uniform matte-satin color for the entire minimalist character
  const uniMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(player.avatarColor),
    roughness: 0.42,
    metalness: 0.06,
  });

  // Subtle base plate beneath character
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.6, 0.12, 18), brassMat);
  basePlate.position.y = 0.06;
  group.add(basePlate);

  // Glowing golden ring for active turn indicator
  const turnRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.048, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xf5c419, transparent: true, opacity: 0 }),
  );
  turnRing.rotation.x = Math.PI / 2;
  turnRing.position.y = 0.16;
  group.add(turnRing);

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Rounded pawn torso (uni color)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.48, 1.0, 20), uniMat);
  torso.position.y = 0.62;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Spherical stylized head (same uni color, no collar, no antenna)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), uniMat);
  head.position.y = 1.44;
  head.castShadow = true;
  bodyGroup.add(head);

  // Two clean dark bead eyes facing the center of the table
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), eyeMat);
  leftEye.position.set(-0.125, 1.46, 0.34);
  bodyGroup.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), eyeMat);
  rightEye.position.set(0.125, 1.46, 0.34);
  bodyGroup.add(rightEye);

  // Selected hat perched on top of the uni-color head
  const hatMesh = buildHat3D(player.hat, uniMat);
  if (hatMesh) {
    bodyGroup.add(hatMesh);
  }

  // Simple little hands (same uni color)
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), uniMat);
  leftHand.position.set(-0.34, 0.78, 0.42);
  bodyGroup.add(leftHand);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), uniMat);
  rightHand.position.set(0.34, 0.78, 0.42);
  bodyGroup.add(rightHand);

  // Red Pili token stack placed on the table right in front of the character
  const tokenGroup = new THREE.Group();
  tokenGroup.position.set(0.62, 0.62, 1.38);
  group.add(tokenGroup);

  const rig: CharacterRig = {
    playerId: player.id,
    group,
    bodyGroup,
    turnRing,
    tokenGroup,
    seatPos,
    handPos,
    baseColor: player.avatarColor,
    lastPilis: -1,
    basePhase: seatAngle * 1.9,
    hopTime: 0,
  };
  updateCharacterTokens(rig, player.pilis, piliMat);
  return rig;
}

function updateCharacterTokens(rig: CharacterRig, pilis: number, piliMat: THREE.MeshStandardMaterial) {
  if (rig.lastPilis === pilis) return;
  rig.lastPilis = pilis;
  while (rig.tokenGroup.children.length > 0) {
    const child = rig.tokenGroup.children.pop()!;
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
    }
  }
  const count = Math.min(10, Math.max(0, pilis));
  for (let i = 0; i < count; i++) {
    const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.042, 14), piliMat);
    chip.position.set((i % 2) * 0.015, 0.02 + i * 0.044, 0);
    rig.tokenGroup.add(chip);
  }
}

interface TableCardMesh {
  playerId: string;
  mesh: THREE.Mesh;
  faceTex: THREE.CanvasTexture;
  glowRing: THREE.Mesh;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  targetRotY: number;
  progress: number;
  cardKey: string;
  isHidden: boolean;
}

export const TavernScene3D: React.FC<TavernScene3DProps> = ({
  viewMode,
  opponents,
  myId,
  currentTrick,
  phase,
  currentTurnPlayerId,
  lastTrickWinnerId,
  trickNumber,
  activeMission,
  feltTheme = 'emerald',
  cardBack = 'classic',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    viewMode,
    opponents,
    myId,
    currentTrick,
    phase,
    currentTurnPlayerId,
    lastTrickWinnerId,
    trickNumber,
    activeMission,
    feltTheme,
    cardBack,
  });

  useEffect(() => {
    stateRef.current = {
      viewMode,
      opponents,
      myId,
      currentTrick,
      phase,
      currentTurnPlayerId,
      lastTrickWinnerId,
      trickNumber,
      activeMission,
      feltTheme,
      cardBack,
    };
  }, [viewMode, opponents, myId, currentTrick, phase, currentTurnPlayerId, lastTrickWinnerId, trickNumber, activeMission, feltTheme, cardBack]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x160d09);
    scene.fog = new THREE.FogExp2(0x160d09, 0.048);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      45,
      (mount.clientWidth || window.innerWidth) / (mount.clientHeight || window.innerHeight),
      0.1,
      60,
    );
    camera.position.set(0, 4.45, 7.15);
    camera.lookAt(0, 0.15, -0.55);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Shared procedural materials
    const tableWoodTex = makeWoodTexture('#3a2013', '#160b05', 8, maxAniso);
    const floorWoodTex = makeWoodTexture('#1f120b', '#0d0704', 10, maxAniso);
    floorWoodTex.repeat.set(4, 4);
    let appliedFeltTheme: FeltThemeId = stateRef.current.feltTheme;
    let appliedCardBack: CardBackId = stateRef.current.cardBack;
    let feltTex = makeFeltTexture(appliedFeltTheme, maxAniso);
    let cardBackTex = makeCardBackTexture(appliedCardBack, maxAniso);

    const oakMat = new THREE.MeshStandardMaterial({ map: tableWoodTex, roughness: 0.56, metalness: 0.05 });
    const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x24130b, roughness: 0.72, metalness: 0.04 });
    const floorMat = new THREE.MeshStandardMaterial({ map: floorWoodTex, roughness: 0.85, metalness: 0.02 });
    const feltMat = new THREE.MeshStandardMaterial({
      map: feltTex,
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xb98b3e, roughness: 0.34, metalness: 0.86 });
    const waxMat = new THREE.MeshStandardMaterial({
      color: 0xf4e3be,
      roughness: 0.65,
      emissive: 0x552a08,
      emissiveIntensity: 0.25,
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    const labelMat = new THREE.MeshStandardMaterial({ color: 0xe6d3a7, roughness: 0.88 });
    const corkMat = new THREE.MeshStandardMaterial({ color: 0x9b6b3e, roughness: 0.9 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2dfc4, roughness: 0.68, metalness: 0.02 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a120d });
    const piliMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.1 });
    const cardEdgeMat = new THREE.MeshStandardMaterial({ color: 0xf5efe2, roughness: 0.8 });
    const cardBackMat = new THREE.MeshStandardMaterial({ map: cardBackTex, roughness: 0.6 });

    // Lighting rig
    const hemiLight = new THREE.HemisphereLight(0x60709e, 0x2c170b, 0.65);
    scene.add(hemiLight);

    const keySpot = new THREE.SpotLight(0xffbe70, 78, 24, Math.PI / 2.8, 0.6, 1.45);
    keySpot.position.set(0, 5.8, 0.4);
    keySpot.target.position.set(0, 0, -0.3);
    if (!isSoftwareGl) {
      keySpot.castShadow = true;
      keySpot.shadow.mapSize.width = 1024;
      keySpot.shadow.mapSize.height = 1024;
      keySpot.shadow.bias = -0.0005;
      keySpot.shadow.normalBias = 0.02;
    }
    scene.add(keySpot);
    scene.add(keySpot.target);

    const rimLight = new THREE.DirectionalLight(0x7c95c9, 0.62);
    rimLight.position.set(-4, 4.5, -7);
    scene.add(rimLight);

    // Tavern floor & back bar silhouettes
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.35;
    floor.receiveShadow = true;
    scene.add(floor);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(32, 13), darkOakMat);
    backWall.position.set(0, 3.2, -10.5);
    scene.add(backWall);

    for (const bx of [-6.8, -2.3, 2.3, 6.8]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 13, 0.36), oakMat);
      pillar.position.set(bx, 3.2, -10.3);
      scene.add(pillar);
    }
    const barShelf = new THREE.Mesh(new THREE.BoxGeometry(16, 0.22, 0.9), oakMat);
    barShelf.position.set(0, 1.45, -9.8);
    scene.add(barShelf);
    const barCounter = new THREE.Mesh(new THREE.BoxGeometry(17, 1.5, 1.3), oakMat);
    barCounter.position.set(0, -1.6, -8.2);
    scene.add(barCounter);

    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue;
      const bH = 0.65 + (Math.abs(i * 17) % 5) * 0.12;
      const col = i % 3 === 0 ? 0x6b2f10 : i % 2 === 0 ? 0x1e4d32 : 0x5c1f1a;
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, bH, 10),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.1 }),
      );
      bottle.position.set(i * 1.15, 1.56 + bH / 2, -9.75);
      scene.add(bottle);
    }

    // THE TAVERN TABLE
    const tableGroup = new THREE.Group();
    const tabletop = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.02, 0.28, 36), oakMat);
    tabletop.position.y = -0.14;
    tabletop.receiveShadow = true;
    tabletop.castShadow = true;
    tableGroup.add(tabletop);

    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(4.06, 0.18, 12, 40), darkOakMat);
    outerRim.rotation.x = Math.PI / 2;
    outerRim.position.y = 0.04;
    tableGroup.add(outerRim);

    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(3.26, 0.05, 10, 44), brassMat);
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = 0.03;
    tableGroup.add(brassRing);

    const felt = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.25, 0.04, 44), feltMat);
    felt.position.y = 0.015;
    felt.receiveShadow = true;
    tableGroup.add(felt);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 2.2, 16), darkOakMat);
    pedestal.position.y = -1.25;
    tableGroup.add(pedestal);

    // Brass rivets around rim
    const rivetGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const rivets = new THREE.InstancedMesh(rivetGeo, brassMat, 16);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 4.06, 0.19, Math.sin(a) * 4.06);
      dummy.scale.set(1, 0.6, 1);
      dummy.updateMatrix();
      rivets.setMatrixAt(i, dummy.matrix);
    }
    rivets.computeBoundingSphere();
    tableGroup.add(rivets);
    scene.add(tableGroup);

    // Overhead swinging lantern
    const lantern = buildLantern(brassMat);
    lantern.position.set(0, 5.25, -0.2);
    scene.add(lantern);

    // Candles & props seated around outer rim (clear of characters)
    const c1 = buildCandleGroup(waxMat, brassMat, flameMat, 0.42);
    c1.group.position.set(-3.55, 0.01, 1.35);
    scene.add(c1.group);
    const c1Light = new THREE.PointLight(0xff9d3b, 5.2, 5.5, 2);
    c1Light.position.set(-3.55, 0.65, 1.35);
    scene.add(c1Light);

    const c2 = buildCandleGroup(waxMat, brassMat, flameMat, 0.34);
    c2.group.position.set(3.52, 0.01, 1.4);
    scene.add(c2.group);
    const c2Light = new THREE.PointLight(0xff9d3b, 4.8, 5.2, 2);
    c2Light.position.set(3.52, 0.56, 1.4);
    scene.add(c2Light);

    const tankard = buildTankard(oakMat, brassMat);
    tankard.position.set(2.98, 0.01, 2.25);
    tankard.rotation.y = -0.6;
    scene.add(tankard);

    const rumBottle = buildRumBottle(labelMat, corkMat);
    rumBottle.position.set(-3.12, 0.01, 2.15);
    rumBottle.rotation.y = 0.5;
    scene.add(rumBottle);

    // Dynamic groups for 3D characters, mission felt FX & cards laid directly on the felt
    const charactersGroup = new THREE.Group();
    scene.add(charactersGroup);
    const cardsGroup = new THREE.Group();
    scene.add(cardsGroup);

    // Subtle diegetic mission animations right on the green baize felt
    const missionFxGroup = new THREE.Group();
    missionFxGroup.position.y = 0.041;
    scene.add(missionFxGroup);

    // 1) Rotating slim curved arrows (pass_one, pass_hand, base_pass_x, base_pass_all)
    const dirArrowsGroup = new THREE.Group();
    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0xf5c419,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arrowArcGeo = new THREE.RingGeometry(2.02, 2.095, 18, 1, -0.34, 0.58);
    const arrowHeadShape = new THREE.Shape();
    arrowHeadShape.moveTo(0, 0.16);
    arrowHeadShape.lineTo(-0.11, -0.05);
    arrowHeadShape.lineTo(0.11, -0.05);
    arrowHeadShape.closePath();
    const arrowHeadGeo = new THREE.ShapeGeometry(arrowHeadShape);
    const arrowMeshes: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const seg = new THREE.Group();
      seg.rotation.y = a;
      const arc = new THREE.Mesh(arrowArcGeo, arrowMat);
      arc.rotation.x = -Math.PI / 2;
      seg.add(arc);
      const head = new THREE.Mesh(arrowHeadGeo, arrowMat);
      head.rotation.x = -Math.PI / 2;
      head.position.set(Math.cos(0.24) * 2.057, 0.001, -Math.sin(0.24) * 2.057);
      head.rotation.z = 0.24;
      seg.add(head);
      dirArrowsGroup.add(seg);
      arrowMeshes.push(seg);
    }
    dirArrowsGroup.visible = false;
    missionFxGroup.add(dirArrowsGroup);

    // 2) Subtle breathing felt ring (inverted values / double pilis / first-last penalty / simultaneous / escalade / visible)
    const fxRingGeo = new THREE.RingGeometry(1.94, 2.02, 64);
    const fxRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fxRing = new THREE.Mesh(fxRingGeo, fxRingMat);
    fxRing.rotation.x = -Math.PI / 2;
    missionFxGroup.add(fxRing);

    const fxRingInnerGeo = new THREE.RingGeometry(1.36, 1.41, 64);
    const fxRingInnerMat = new THREE.MeshBasicMaterial({
      color: 0xf5c419,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fxRingInner = new THREE.Mesh(fxRingInnerGeo, fxRingInnerMat);
    fxRingInner.rotation.x = -Math.PI / 2;
    missionFxGroup.add(fxRingInner);

    // 3) Small rising/inward chevrons for Escalade
    const chevronsGroup = new THREE.Group();
    const chevronMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const chevGeo = new THREE.ShapeGeometry(arrowHeadShape);
    const chevrons: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const m = new THREE.Mesh(chevGeo, chevronMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = -a - Math.PI / 2;
      m.scale.setScalar(0.85);
      m.userData.baseAngle = a;
      chevronsGroup.add(m);
      chevrons.push(m);
    }
    chevronsGroup.visible = false;
    missionFxGroup.add(chevronsGroup);

    const characterRigs = new Map<string, CharacterRig>();
    let lastOppSignature = '';

    const tableCardMeshes = new Map<string, TableCardMesh>();
    const cardGeo = new THREE.BoxGeometry(0.56, 0.02, 0.82);
    const glowRingGeo = new THREE.RingGeometry(0.42, 0.52, 32);

    function clearTableCards() {
      for (const tc of tableCardMeshes.values()) {
        cardsGroup.remove(tc.mesh);
        cardsGroup.remove(tc.glowRing);
        tc.faceTex.dispose();
        if (Array.isArray(tc.mesh.material)) {
          tc.mesh.material.forEach((m) => {
            if (m !== cardEdgeMat && m !== cardBackMat) m.dispose();
          });
        }
      }
      tableCardMeshes.clear();
    }

    function syncCharacters() {
      const { opponents: opps } = stateRef.current;
      const sig = opps.map((o) => `${o.id}:${o.avatarColor}:${o.hat ?? 'none'}`).join('|');
      if (sig === lastOppSignature) {
        // Just update Pili token stacks
        for (const opp of opps) {
          const rig = characterRigs.get(opp.id);
          if (rig) updateCharacterTokens(rig, opp.pilis, piliMat);
        }
        return;
      }

      lastOppSignature = sig;
      while (charactersGroup.children.length > 0) {
        charactersGroup.remove(charactersGroup.children[0]);
      }
      characterRigs.clear();

      const count = opps.length;
      if (count === 0) return;

      // Distribute characters evenly along the opposite semicircular arc (-68deg to +68deg)
      const spread = count === 1 ? 0 : Math.min(2.35, 0.72 * (count - 1));
      opps.forEach((opp, idx) => {
        const angle = count === 1 ? 0 : -spread / 2 + (idx / (count - 1)) * spread;
        const rig = createSimpleCharacter(opp, angle, brassMat, skinMat, eyeMat, piliMat);
        characterRigs.set(opp.id, rig);
        charactersGroup.add(rig.group);
      });
    }

    function syncTrickCards() {
      const { currentTrick: trick, myId: selfId, phase: ph } = stateRef.current;
      if (ph !== 'TRICK_PLAY' && ph !== 'TRICK_RESULT') {
        if (tableCardMeshes.size > 0) clearTableCards();
        return;
      }

      const activeIds = new Set(trick.map((t) => t.playerId));
      // Remove cards no longer in trick (new trick started)
      for (const [pid, tc] of tableCardMeshes.entries()) {
        if (!activeIds.has(pid)) {
          cardsGroup.remove(tc.mesh);
          cardsGroup.remove(tc.glowRing);
          tc.faceTex.dispose();
          if (Array.isArray(tc.mesh.material)) {
            tc.mesh.material.forEach((m) => {
              if (m !== cardEdgeMat && m !== cardBackMat) m.dispose();
            });
          }
          tableCardMeshes.delete(pid);
        }
      }

      // Compute neat landed spots on the green baize felt
      trick.forEach((pc, idx) => {
        const isHidden = Boolean(pc.hidden && pc.playerId !== selfId);
        const label = pc.card.isJoker ? String(pc.declaredValue) : String(pc.card.value);
        const cardKey = `${pc.card.id}:${label}:${isHidden ? 'H' : 'V'}`;

        const rig = characterRigs.get(pc.playerId);
        let landX = 0;
        let landZ = 0;
        let targetRotY = 0;

        if (pc.playerId === selfId) {
          landX = 0;
          landZ = 0.88;
          targetRotY = 0.03;
        } else if (rig) {
          // Place card naturally on the felt in front of that player's seat
          const dir = rig.seatPos.clone().normalize();
          landX = dir.x * 1.05;
          landZ = dir.z * 0.96;
          targetRotY = Math.atan2(dir.x, dir.z) * -0.22 + ((idx % 2 === 0 ? 1 : -1) * 0.06);
        } else {
          const a = (idx / Math.max(1, trick.length)) * Math.PI * 2;
          landX = Math.sin(a) * 0.85;
          landZ = Math.cos(a) * 0.72;
        }

        const existing = tableCardMeshes.get(pc.playerId);
        if (existing && existing.cardKey === cardKey) {
          existing.targetPos.set(landX, 0.055 + idx * 0.012, landZ);
          existing.targetRotY = targetRotY;
          return;
        }

        // Remove stale mesh if card flipped from hidden -> revealed in simultaneous mode
        if (existing) {
          cardsGroup.remove(existing.mesh);
          cardsGroup.remove(existing.glowRing);
          existing.faceTex.dispose();
          if (Array.isArray(existing.mesh.material)) {
            existing.mesh.material.forEach((m) => {
              if (m !== cardEdgeMat && m !== cardBackMat) m.dispose();
            });
          }
          tableCardMeshes.delete(pc.playerId);
        }

        const faceTex = isHidden
          ? makeCardBackTexture(stateRef.current.cardBack, maxAniso)
          : makeCardFaceTexture(pc.card.color, label, pc.card.isJoker, maxAniso);
        const topMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.48, metalness: 0.04 });

        const mesh = new THREE.Mesh(cardGeo, [
          cardEdgeMat,
          cardEdgeMat,
          topMat,
          cardBackMat,
          cardEdgeMat,
          cardEdgeMat,
        ]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const startPos =
          pc.playerId === selfId
            ? new THREE.Vector3(0, 1.35, 3.85)
            : rig
              ? new THREE.Vector3(rig.handPos.x, 1.1, rig.handPos.z)
              : new THREE.Vector3(0, 1.6, 0);

        mesh.position.copy(startPos);
        mesh.rotation.set(0.45, targetRotY, 0);
        cardsGroup.add(mesh);

        const glowRing = new THREE.Mesh(
          glowRingGeo,
          new THREE.MeshBasicMaterial({
            color: 0xf5c419,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0,
          }),
        );
        glowRing.rotation.x = -Math.PI / 2;
        glowRing.position.set(landX, 0.042, landZ);
        cardsGroup.add(glowRing);

        tableCardMeshes.set(pc.playerId, {
          playerId: pc.playerId,
          mesh,
          faceTex,
          glowRing,
          startPos,
          targetPos: new THREE.Vector3(landX, 0.055 + idx * 0.012, landZ),
          targetRotY,
          progress: 0,
          cardKey,
          isHidden,
        });
      });
    }

    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const st = stateRef.current;

      if (st.feltTheme !== appliedFeltTheme) {
        appliedFeltTheme = st.feltTheme;
        const old = feltTex;
        feltTex = makeFeltTexture(appliedFeltTheme, maxAniso);
        feltMat.map = feltTex;
        feltMat.needsUpdate = true;
        old.dispose();
      }
      if (st.cardBack !== appliedCardBack) {
        appliedCardBack = st.cardBack;
        const old = cardBackTex;
        cardBackTex = makeCardBackTexture(appliedCardBack, maxAniso);
        cardBackMat.map = cardBackTex;
        cardBackMat.needsUpdate = true;
        old.dispose();
      }

      syncCharacters();
      syncTrickCards();

      // Gentle lantern sway & candle flicker
      lantern.rotation.z = Math.sin(t * 0.5) * 0.022;
      lantern.rotation.x = Math.cos(t * 0.38) * 0.014;
      const f1 = 0.88 + Math.sin(t * 9.1) * 0.08 + Math.cos(t * 14.3) * 0.05;
      const f2 = 0.9 + Math.cos(t * 8.0) * 0.07 + Math.sin(t * 12.8) * 0.05;
      c1Light.intensity = 5.2 * f1;
      c2Light.intensity = 4.8 * f2;
      c1.flame.scale.set(1, 0.9 + f1 * 0.18, 1);
      c2.flame.scale.set(1, 0.9 + f2 * 0.18, 1);

      // Animate little characters around the table
      for (const rig of characterRigs.values()) {
        const isTurn =
          (st.phase === 'BETTING' || st.phase === 'TRICK_PLAY') &&
          st.currentTurnPlayerId === rig.playerId;
        const isWinner = st.phase === 'TRICK_RESULT' && st.lastTrickWinnerId === rig.playerId;

        const breath = Math.sin(t * 2.1 + rig.basePhase) * 0.032;
        if (isWinner) {
          rig.hopTime += dt * 9;
          rig.bodyGroup.position.y = Math.abs(Math.sin(rig.hopTime)) * 0.28;
        } else {
          rig.hopTime = 0;
          rig.bodyGroup.position.y = breath;
        }

        rig.bodyGroup.rotation.z = Math.sin(t * 1.15 + rig.basePhase) * 0.035;
        const ringMat = rig.turnRing.material as THREE.MeshBasicMaterial;
        const targetOp = isWinner ? 0.95 : isTurn ? 0.72 + Math.sin(t * 5) * 0.2 : 0;
        ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, targetOp, 6, dt);
        _tmpColor.setHex(isWinner ? 0x4ade80 : 0xf5c419);
        ringMat.color.copy(_tmpColor);
      }

      // Animate 3D cards flying from players and slapping flat onto the green felt!
      for (const tc of tableCardMeshes.values()) {
        if (tc.progress < 1) {
          tc.progress = Math.min(1, tc.progress + dt * 3.1);
          const ease = 1 - Math.pow(1 - tc.progress, 3);
          _tmpPos.lerpVectors(tc.startPos, tc.targetPos, ease);
          // Subtle physical arc height during toss
          _tmpPos.y += Math.sin(tc.progress * Math.PI) * 0.48;
          tc.mesh.position.copy(_tmpPos);
          tc.mesh.rotation.x = THREE.MathUtils.lerp(0.55, 0, ease);
          tc.mesh.rotation.y = THREE.MathUtils.lerp(tc.targetRotY * 0.4, tc.targetRotY, ease);
          tc.mesh.rotation.z = THREE.MathUtils.lerp(0.12, 0, ease);
        } else {
          tc.mesh.position.lerp(tc.targetPos, Math.min(1, dt * 8));
        }

        const isWinCard = st.phase === 'TRICK_RESULT' && st.lastTrickWinnerId === tc.playerId;
        const gMat = tc.glowRing.material as THREE.MeshBasicMaterial;
        gMat.opacity = THREE.MathUtils.damp(gMat.opacity, isWinCard ? 0.9 : 0, 7, dt);
        tc.glowRing.position.set(tc.mesh.position.x, 0.044, tc.mesh.position.z);
        if (isWinCard) {
          tc.mesh.position.y = tc.targetPos.y + Math.sin(t * 7) * 0.025 + 0.06;
        }
      }

      // Subtle, tasteful animated Mission indicators directly on the green felt
      const m = st.activeMission;
      const showMissionFx = Boolean(m) && st.phase !== 'LOBBY' && st.phase !== 'GAME_OVER';
      const mId = m?.id;
      const isPassMission =
        showMissionFx &&
        (mId === 'pass_one' || mId === 'pass_hand' || mId === 'base_pass_x' || mId === 'base_pass_all');

      dirArrowsGroup.visible = isPassMission;
      if (isPassMission && m?.direction) {
        // Flip chevron orientation cleanly for left vs right
        const dirSign = m.direction === 'left' ? 1 : -1;
        dirArrowsGroup.scale.x = dirSign;
        dirArrowsGroup.rotation.y += dt * 0.42 * dirSign;
        arrowMat.opacity = 0.36 + Math.sin(t * 2.4) * 0.14;
      }

      chevronsGroup.visible = showMissionFx && mId === 'escalade';
      if (chevronsGroup.visible) {
        chevronMat.opacity = 0.3 + Math.sin(t * 2.8) * 0.14;
        chevrons.forEach((c, idx) => {
          const wave = ((t * 0.65 + idx * 0.25) % 1);
          const r = 2.2 - wave * 0.55;
          const a = c.userData.baseAngle as number;
          c.position.set(Math.cos(a) * r, 0.002, Math.sin(a) * r);
        });
      }

      let targetOuterOp = 0;
      let targetInnerOp = 0;
      if (showMissionFx) {
        if (mId === 'base_inverted_values') {
          fxRingMat.color.setHex(0x38bdf8);
          fxRingInnerMat.color.setHex(0x818cf8);
          targetOuterOp = 0.24 + Math.sin(t * 1.8) * 0.08;
          targetInnerOp = 0.16 + Math.cos(t * 1.8) * 0.07;
          const s = 1 + Math.sin(t * 1.2) * 0.025;
          fxRing.scale.setScalar(s);
          fxRingInner.scale.setScalar(2 - s);
        } else if (mId === 'double_pilis' || mId === 'base_first_last_penalty') {
          fxRingMat.color.setHex(0xef4444);
          targetOuterOp = 0.22 + Math.sin(t * 2.6) * 0.1;
          fxRing.scale.setScalar(1 + Math.sin(t * 2.2) * 0.02);
        } else if (mId === 'simultaneous') {
          const p = (t * 0.48) % 1;
          fxRingMat.color.setHex(0x2dd4bf);
          fxRing.scale.setScalar(1.16 - p * 0.48);
          targetOuterOp = Math.sin(p * Math.PI) * 0.34;
        } else if (mId === 'visible_cards' || mId === 'base_visible_all' || mId === 'base_memory_3s') {
          fxRingMat.color.setHex(0xf5c419);
          targetOuterOp = 0.16 + Math.sin(t * 2.1) * 0.06;
          fxRing.scale.setScalar(1.04);
        } else {
          fxRing.scale.setScalar(1);
          fxRingInner.scale.setScalar(1);
        }
      }
      fxRingMat.opacity = THREE.MathUtils.damp(fxRingMat.opacity, targetOuterOp, 5, dt);
      fxRingInnerMat.opacity = THREE.MathUtils.damp(fxRingInnerMat.opacity, targetInnerOp, 5, dt);

      // Calm, steady automatic breathing camera (never jumps between players!)
      if (st.viewMode === 'bar3d') {
        const swayX = Math.sin(t * 0.2) * 0.34;
        const swayY = 4.45 + Math.sin(t * 0.16) * 0.08;
        const swayZ = 7.25 + Math.cos(t * 0.14) * 0.16;
        _camTarget.set(swayX, swayY, swayZ);
        _lookTarget.set(0, 0.22, -0.55);
      } else {
        _camTarget.set(Math.sin(t * 0.14) * 0.15, 8.6, 1.45);
        _lookTarget.set(0, 0, -0.15);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTarget.x, 2.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTarget.y, 2.2, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTarget.z, 2.2, dt);
      camera.lookAt(_lookTarget);

      // Hide overhead lantern in top-down view so it never obstructs the table
      lantern.visible = st.viewMode === 'bar3d' && camera.position.y < 6.1;

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      clearTableCards();
      arrowArcGeo.dispose();
      arrowHeadGeo.dispose();
      chevGeo.dispose();
      fxRingGeo.dispose();
      fxRingInnerGeo.dispose();
      arrowMat.dispose();
      chevronMat.dispose();
      fxRingMat.dispose();
      fxRingInnerMat.dispose();
      tableWoodTex.dispose();
      floorWoodTex.dispose();
      feltTex.dispose();
      cardBackTex.dispose();
      cardGeo.dispose();
      glowRingGeo.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#160d09]"
      aria-hidden="true"
    />
  );
};
