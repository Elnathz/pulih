"use client";

import * as React from "react";
import * as THREE from "three";

export type BreathPhase = 0 | 1 | 2;

export interface BreathTick {
  phase: BreathPhase;
  session: 1 | 2 | 3;
  second: number;
  durationSec: number;
}

interface JedaBreathingOrb3DProps {
  paused?: boolean;
  onTick?: (tick: BreathTick) => void;
  onReady?: () => void;
  onUnavailable?: () => void;
}

const CYCLE_SECONDS = 10;

function computeBreathState(elapsedSec: number): BreathTick & { scale: number } {
  const session = ((Math.floor(elapsedSec / CYCLE_SECONDS) % 3) + 1) as 1 | 2 | 3;
  const t = elapsedSec % CYCLE_SECONDS;

  if (t < 4) {
    // 0s..4s: Tarik pelan (smooth ease-in-out 0.84 -> 1.14)
    const p = t / 4;
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
    return {
      phase: 0,
      session,
      second: Math.min(4, Math.floor(t) + 1),
      durationSec: 4,
      scale: 0.84 + eased * 0.3,
    };
  }
  if (t < 6) {
    // 4s..6s: Tahan sebentar
    return {
      phase: 1,
      session,
      second: Math.min(2, Math.floor(t - 4) + 1),
      durationSec: 2,
      scale: 1.14,
    };
  }
  // 6s..10s: Hembuskan (smooth ease-in-out 1.14 -> 0.84)
  const p = (t - 6) / 4;
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
  return {
    phase: 2,
    session,
    second: Math.min(4, Math.floor(t - 6) + 1),
    durationSec: 4,
    scale: 1.14 - eased * 0.3,
  };
}

/**
 * Calm Three.js smooth organic breathing orb synced to a 10-second gentle
 * rhythm (inhale 4s -> hold 2s -> exhale 4s) cycling through 3 sessions.
 * Uses indexed high-segment `SphereGeometry` for silky smooth shading.
 */
export default function JedaBreathingOrb3D({
  paused = false,
  onTick,
  onReady,
  onUnavailable,
}: JedaBreathingOrb3DProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const pausedRef = React.useRef(paused);

  React.useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      onUnavailable?.();
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onUnavailable?.();
      return;
    }

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 220;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0, 5.1);

    const ambient = new THREE.AmbientLight(0xd6e8dd, 1.15);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfcf9f2, 2.2);
    keyLight.position.set(-3.2, 4.0, 4.8);
    scene.add(keyLight);

    const sageRim = new THREE.DirectionalLight(0x8fd6b4, 1.9);
    sageRim.position.set(4.0, -2.5, -2.5);
    scene.add(sageRim);

    const warmFill = new THREE.PointLight(0xe5a474, 1.45, 12);
    warmFill.position.set(2.4, 1.8, 2.8);
    scene.add(warmFill);

    const group = new THREE.Group();
    scene.add(group);

    // Indexed SphereGeometry keeps vertex normals seamlessly smooth (no low-poly facets)
    const coreGeo = new THREE.SphereGeometry(0.95, 64, 64);
    const posAttr = coreGeo.attributes.position;
    const baseCoords = new Float32Array(posAttr.array.length);
    baseCoords.set(posAttr.array as Float32Array);

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6e8dd,
      emissive: 0x184735,
      emissiveIntensity: 0.3,
      roughness: 0.18,
      metalness: 0.06,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    group.add(coreMesh);

    const outerRingGeo = new THREE.TorusGeometry(1.38, 0.018, 20, 88);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0xfcf9f2,
      transparent: true,
      opacity: 0.44,
      roughness: 0.25,
      metalness: 0.1,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.set(1.15, 0.35, 0);
    group.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(1.18, 0.014, 20, 76);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0xe6a87c,
      transparent: true,
      opacity: 0.36,
      roughness: 0.3,
      metalness: 0.15,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.set(-0.85, 0.65, 0.3);
    group.add(innerRing);

    onReady?.();

    let hoverX = 0;
    let hoverY = 0;

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      hoverY = ((event.clientX - rect.left) / rect.width - 0.5) * 0.55;
      hoverX = ((event.clientY - rect.top) / rect.height - 0.5) * 0.4;
    }

    function onPointerLeave() {
      hoverX = 0;
      hoverY = 0;
    }

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, Math.round(entry.contentRect.width));
      const h = Math.max(160, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastKey = "";
    let scrollBias = 0;
    let elapsed = 0;
    let lastFrameMs = performance.now();

    function syncScrollBias() {
      if (!container || window.innerWidth < 768) {
        scrollBias = 0;
        return;
      }
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const center = rect.top + rect.height * 0.5;
      scrollBias = Math.max(-1, Math.min(1, (center - vh * 0.5) / (vh * 0.7)));
    }

    syncScrollBias();
    window.addEventListener("scroll", syncScrollBias, { passive: true });
    window.addEventListener("resize", syncScrollBias, { passive: true });

    function animate(now: number) {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.1, Math.max(0, (now - lastFrameMs) * 0.001));
      lastFrameMs = now;
      if (pausedRef.current) {
        return;
      }
      elapsed += dt;
      const state = computeBreathState(elapsed);

      const tickKey = `${state.session}-${state.phase}-${state.second}`;
      if (tickKey !== lastKey) {
        lastKey = tickKey;
        onTick?.({
          phase: state.phase,
          session: state.session,
          second: state.second,
          durationSec: state.durationSec,
        });
      }

      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = baseCoords[i];
        const by = baseCoords[i + 1];
        const bz = baseCoords[i + 2];
        const wave =
          Math.sin(bx * 2.1 + elapsed * 0.95) *
            Math.cos(by * 2.0 - elapsed * 0.85) *
            0.045 +
          Math.sin(bz * 2.5 + elapsed * 0.75) * 0.024;
        const factor = 1 + wave;
        arr[i] = bx * factor;
        arr[i + 1] = by * factor;
        arr[i + 2] = bz * factor;
      }
      posAttr.needsUpdate = true;
      coreGeo.computeVertexNormals();

      coreMesh.scale.setScalar(state.scale);
      coreMesh.rotation.y = elapsed * 0.2 + scrollBias * 0.65;
      coreMesh.rotation.x = Math.sin(elapsed * 0.32) * 0.12 - scrollBias * 0.18;

      const ringScale = 0.92 + (state.scale - 0.84) * 0.55;
      outerRing.scale.setScalar(ringScale);
      outerRing.rotation.z = elapsed * 0.14 + scrollBias * 0.5;
      outerRing.rotation.x = 1.15 + Math.sin(elapsed * 0.36) * 0.1 + scrollBias * 0.25;

      innerRing.scale.setScalar(ringScale * 0.98);
      innerRing.rotation.z = -elapsed * 0.18 - scrollBias * 0.4;
      innerRing.rotation.y = 0.65 + Math.cos(elapsed * 0.32) * 0.14 - scrollBias * 0.2;

      group.rotation.x += (hoverX - scrollBias * 0.14 - group.rotation.x) * 0.06;
      group.rotation.y += (hoverY + scrollBias * 0.35 - group.rotation.y) * 0.06;

      renderer.render(scene, camera);
    }

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", syncScrollBias);
      window.removeEventListener("resize", syncScrollBias);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      coreGeo.dispose();
      coreMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onReady, onTick, onUnavailable]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Visualisasi 3D ritme napas Jeda yang mengembang dan mengempis perlahan."
      className="h-full w-full"
    />
  );
}
