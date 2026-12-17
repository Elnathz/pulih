"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface VantaFogCanvasProps {
  /** Intensity of the subtle mist currents over the primary Forest Green surface. */
  intensity?: number;
  className?: string;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform vec3 uBase;
  uniform vec3 uMid;
  uniform vec3 uHighlight;
  uniform vec3 uWarm;
  uniform float uIntensity;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p = rot * p * 1.95;
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 uv = (vUv - 0.5) * aspect + 0.5;
    float t = uTime * 0.11;

    vec2 drift = (uPointer - 0.5) * 0.18;
    vec2 q = vec2(
      fbm(uv * 1.6 + vec2(t, t * 0.45) + drift),
      fbm(uv * 1.6 + vec2(-t * 0.5, t * 0.7) - drift * 0.6)
    );
    float f = fbm(uv * 2.05 + q * 1.35 + vec2(t * 0.35, -t * 0.2));

    vec3 color = mix(uBase, uMid, smoothstep(0.18, 0.78, f) * uIntensity);
    float ridge = smoothstep(0.54, 0.92, f * q.x * 1.45);
    color = mix(color, uHighlight, ridge * 0.34 * uIntensity);

    float warmGlow = smoothstep(0.62, 0.96, q.y * (1.0 - uv.y * 0.45));
    color = mix(color, uWarm, warmGlow * 0.14 * uIntensity);

    gl_FragColor = vec4(color, 1.0);
  }
`;

function readTokenHex(tokenName: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const val = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(tokenName)
    .trim();
  return val || fallback;
}

/**
 * Custom Vanta-inspired slow fog shader built directly on Three.js r187+.
 * Avoids legacy Vanta.js (which crashes past Three.js r134), reads Pulih
 * semantic `:root` tokens at mount, pauses when offscreen, and renders a
 * single still frame under `prefers-reduced-motion: reduce`.
 */
export function VantaFogCanvas({
  intensity = 0.85,
  className,
}: VantaFogCanvasProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const container = hostRef.current;
    if (!container || typeof window === "undefined") return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let disposed = false;
    let rafId = 0;
    let isVisible = true;
    let cleanup: (() => void) | undefined;

    async function boot() {
      const THREE = await import("three");
      if (disposed || !hostRef.current) return;

      const host = hostRef.current;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: false,
          powerPreference: "low-power",
        });
      } catch {
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const primaryColor = new THREE.Color(readTokenHex("--primary", "#184735"));
      const midColor = primaryColor.clone().offsetHSL(0.008, -0.04, 0.08);
      const highlightColor = new THREE.Color(
        readTokenHex("--accent", "#d6e8dd"),
      )
        .lerp(primaryColor, 0.58);
      const warmColor = new THREE.Color(readTokenHex("--warm-cta", "#8e4a1f"))
        .lerp(primaryColor, 0.42);

      const targetPointer = new THREE.Vector2(0.5, 0.5);
      const currentPointer = new THREE.Vector2(0.5, 0.5);

      const uniforms = {
        uTime: { value: 1.4 },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uPointer: { value: currentPointer },
        uBase: { value: primaryColor },
        uMid: { value: midColor },
        uHighlight: { value: highlightColor },
        uWarm: { value: warmColor },
        uIntensity: { value: intensity },
      };

      const geometry = new THREE.PlaneGeometry(2, 2);
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms,
        depthWrite: false,
        depthTest: false,
      });

      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const syncSize = () => {
        const rect = host.getBoundingClientRect();
        const width = Math.max(1, Math.floor(rect.width));
        const height = Math.max(1, Math.floor(rect.height));
        renderer.setSize(width, height, false);
        uniforms.uResolution.value.set(width, height);
      };

      syncSize();

      const resizeObserver =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(syncSize)
          : undefined;
      resizeObserver?.observe(host);

      const intersectionObserver =
        typeof IntersectionObserver !== "undefined"
          ? new IntersectionObserver(
              (entries) => {
                isVisible = entries.some((entry) => entry.isIntersecting);
              },
              { threshold: 0.05 },
            )
          : undefined;
      intersectionObserver?.observe(host);

      const onPointerMove = (event: PointerEvent) => {
        const rect = host.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = 1 - (event.clientY - rect.top) / rect.height;
        if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
          targetPointer.set(nx, ny);
        }
      };

      if (!reducedMotion) {
        window.addEventListener("pointermove", onPointerMove, { passive: true });
      }

      const startTime = performance.now();
      const renderFrame = (now: number) => {
        if (disposed) return;
        if (isVisible) {
          uniforms.uTime.value = 1.4 + (now - startTime) * 0.001;
          currentPointer.lerp(targetPointer, 0.035);
          renderer.render(scene, camera);
        }
        rafId = window.requestAnimationFrame(renderFrame);
      };

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }

      cleanup = () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        window.removeEventListener("pointermove", onPointerMove);
        resizeObserver?.disconnect();
        intersectionObserver?.disconnect();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    void boot();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [intensity]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    />
  );
}
