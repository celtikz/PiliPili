import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { HatId } from '../../shared/types';
import { FELT_THEME_MAP, type FeltThemeId } from '../lib/profile';
import { buildHat3D, detectSoftwareWebGL } from './TavernScene3D';

interface CharacterPreview3DProps {
  color: string;
  hat: HatId;
  feltTheme?: FeltThemeId;
  className?: string;
}

function disposeGroup(group: THREE.Group, skipMaterial: THREE.Material) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => {
          if (m !== skipMaterial) m.dispose();
        });
      } else if (obj.material && obj.material !== skipMaterial) {
        obj.material.dispose();
      }
    }
  });
}

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  color,
  hat,
  feltTheme = 'emerald',
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ color, hat, feltTheme });
  const dragRef = useRef({
    dragging: false,
    lastX: 0,
    yaw: 0.28,
    velocity: 0,
    pauseTimer: 0,
  });

  useEffect(() => {
    propsRef.current = { color, hat, feltTheme };
  }, [color, hat, feltTheme]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = mount.clientWidth || 240;
    const height = mount.clientHeight || 240;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 1.85, 4.9);
    camera.lookAt(0, 1.08, 0);

    // Warm tavern lighting matching the main game table
    const hemi = new THREE.HemisphereLight(0x8ea0c8, 0x3b1f10, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffcf8b, 2.2);
    keyLight.position.set(2.8, 4.2, 3.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7c95c9, 0.95);
    rimLight.position.set(-3.2, 2.8, -3.5);
    scene.add(rimLight);

    // Materials matching TavernScene3D.createSimpleCharacter
    const uniMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(propsRef.current.color),
      roughness: 0.42,
      metalness: 0.06,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xb98b3e,
      roughness: 0.34,
      metalness: 0.86,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: 0x2a1811,
      roughness: 0.7,
      metalness: 0.05,
    });
    const initialFeltHex = FELT_THEME_MAP[propsRef.current.feltTheme]?.pedestalHex ?? 0x164a32;
    const feltMat = new THREE.MeshStandardMaterial({
      color: initialFeltHex,
      roughness: 0.92,
      metalness: 0.0,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a120d });

    // Little tavern pedestal stage
    const stageGroup = new THREE.Group();
    const feltDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.06, 0.08, 36), feltMat);
    feltDisc.position.y = -0.04;
    stageGroup.add(feltDisc);

    const brassTrim = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.035, 10, 42), brassMat);
    brassTrim.rotation.x = Math.PI / 2;
    brassTrim.position.y = -0.02;
    stageGroup.add(brassTrim);

    const woodBase = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.18, 0.18, 36), darkWoodMat);
    woodBase.position.y = -0.17;
    stageGroup.add(woodBase);
    scene.add(stageGroup);

    // Character turntable root (identical silhouette to TavernScene3D)
    const characterRoot = new THREE.Group();
    scene.add(characterRoot);

    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.6, 0.12, 24), brassMat);
    basePlate.position.y = 0.06;
    characterRoot.add(basePlate);

    const bodyGroup = new THREE.Group();
    characterRoot.add(bodyGroup);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.48, 1.0, 26), uniMat);
    torso.position.y = 0.62;
    bodyGroup.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 22), uniMat);
    head.position.y = 1.44;
    bodyGroup.add(head);

    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), eyeMat);
    leftEye.position.set(-0.125, 1.46, 0.34);
    bodyGroup.add(leftEye);

    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), eyeMat);
    rightEye.position.set(0.125, 1.46, 0.34);
    bodyGroup.add(rightEye);

    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 12), uniMat);
    leftHand.position.set(-0.34, 0.78, 0.42);
    bodyGroup.add(leftHand);

    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 12), uniMat);
    rightHand.position.set(0.34, 0.78, 0.42);
    bodyGroup.add(rightHand);

    let currentHatMesh: THREE.Group | null = null;
    let appliedHat: HatId | null = null;
    let hatPopTime = 0;

    function syncHat() {
      const targetHat = propsRef.current.hat;
      if (targetHat === appliedHat) return;
      if (currentHatMesh) {
        bodyGroup.remove(currentHatMesh);
        disposeGroup(currentHatMesh, uniMat);
        currentHatMesh = null;
      }
      appliedHat = targetHat;
      const next = buildHat3D(targetHat, uniMat);
      if (next) {
        next.scale.setScalar(0.65);
        bodyGroup.add(next);
        currentHatMesh = next;
        hatPopTime = 0;
      }
    }

    syncHat();

    const targetColor = new THREE.Color(propsRef.current.color);
    const targetFeltColor = new THREE.Color(initialFeltHex);

    const resizeObserver = new ResizeObserver(() => {
      const w = mount.clientWidth || 240;
      const h = mount.clientHeight || 240;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(mount);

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
          frameId = window.setTimeout(cb, 65);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      // Smoothly transition uni color & felt pedestal theme
      targetColor.set(propsRef.current.color);
      uniMat.color.lerp(targetColor, Math.min(1, dt * 12));
      targetFeltColor.setHex(FELT_THEME_MAP[propsRef.current.feltTheme]?.pedestalHex ?? 0x164a32);
      feltMat.color.lerp(targetFeltColor, Math.min(1, dt * 8));

      // Swap hat instantaneously with subtle pop-in animation
      syncHat();
      if (currentHatMesh && currentHatMesh.scale.x < 0.999) {
        hatPopTime += dt * 7;
        const s = THREE.MathUtils.lerp(currentHatMesh.scale.x, 1, Math.min(1, dt * 12));
        currentHatMesh.scale.setScalar(s > 0.995 ? 1 : s);
        currentHatMesh.position.y = 1.72 + Math.sin(Math.min(Math.PI, hatPopTime)) * 0.08;
      } else if (currentHatMesh) {
        currentHatMesh.position.y = 1.72;
      }

      // Gentle breathing idle motion
      bodyGroup.position.y = Math.sin(t * 2.2) * 0.025;
      bodyGroup.rotation.z = Math.sin(t * 1.1) * 0.025;

      // Turn-table rotation: drag momentum or calm idle rotation
      const d = dragRef.current;
      if (!d.dragging) {
        if (Math.abs(d.velocity) > 0.002) {
          d.yaw += d.velocity * dt;
          d.velocity *= Math.pow(0.08, dt);
        } else if (d.pauseTimer > 0) {
          d.pauseTimer = Math.max(0, d.pauseTimer - dt);
        } else {
          d.yaw += dt * 0.42;
        }
      }
      characterRoot.rotation.y = d.yaw;

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      if (currentHatMesh) {
        disposeGroup(currentHatMesh, uniMat);
      }
      stageGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      characterRoot.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      uniMat.dispose();
      brassMat.dispose();
      darkWoodMat.dispose();
      feltMat.dispose();
      eyeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.dragging = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.velocity = 0;
    dragRef.current.pauseTimer = 1.8;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    dragRef.current.yaw += dx * 0.012;
    dragRef.current.velocity = dx * 0.25;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.dragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      ref={mountRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative cursor-grab active:cursor-grabbing select-none touch-none ${className}`}
      aria-label="Aperçu 3D de votre personnage — glissez pour tourner"
      title="Glissez pour faire tourner"
    />
  );
};
