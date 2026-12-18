"use client";

import * as React from "react";
import * as THREE from "three";

interface HeroPhone3DProps {
  onReady?: () => void;
  onUnavailable?: () => void;
}

const SCREEN_W = 1.92;
const SCREEN_H = SCREEN_W * (1920 / 900);
const SCREEN_R = 0.22;

const BODY_W = 2.08;
const BODY_H = SCREEN_H + 0.17;
const BODY_R = 0.29;
const BODY_D = 0.16;
const BEVEL = 0.032;

const BASE_ROT_X = 0.075;
const BASE_ROT_Y = -0.26;
const BASE_ROT_Z = 0.02;

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw, hh);

  shape.moveTo(-hw + cr, -hh);
  shape.lineTo(hw - cr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  shape.lineTo(hw, hh - cr);
  shape.quadraticCurveTo(hw, hh, hw - cr, hh);
  shape.lineTo(-hw + cr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  shape.lineTo(-hw, -hh + cr);
  shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);

  return shape;
}

function normalizeShapeUVs(
  geometry: THREE.ShapeGeometry,
  w: number,
  h: number,
) {
  const pos = geometry.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 1) {
    uvs[i * 2] = (pos.getX(i) + w / 2) / w;
    uvs[i * 2 + 1] = (pos.getY(i) + h / 2) / h;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

function createPulihBackLogoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);

    // Soft Sage rounded tile outline/fill matching Pulih inverse mark
    const tileX = 166;
    const tileY = 92;
    const tileSize = 180;
    const radius = 44;

    ctx.fillStyle = "rgba(227, 240, 235, 0.14)";
    ctx.strokeStyle = "rgba(227, 240, 235, 0.42)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(tileX, tileY, tileSize, tileSize, radius);
    ctx.fill();
    ctx.stroke();

    // Two rounded vertical pause bars ("Jeda")
    ctx.fillStyle = "#e3f0eb";
    ctx.beginPath();
    ctx.roundRect(216, 134, 28, 76, 14);
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(268, 134, 28, 76, 14);
    ctx.fill();

    // Calm curved breath arc underneath
    ctx.strokeStyle = "#e3f0eb";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(212, 232);
    ctx.quadraticCurveTo(256, 254, 300, 232);
    ctx.stroke();

    // Clean "Pulih" wordmark below
    ctx.fillStyle = "#e3f0eb";
    ctx.font = '600 62px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Pulih", 256, 336);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    grad.addColorStop(0, "rgba(24, 71, 53, 0.26)");
    grad.addColorStop(0.55, "rgba(24, 71, 53, 0.1)");
    grad.addColorStop(1, "rgba(24, 71, 53, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Interactive Three.js 3D smartphone displaying `/illustrations/app-screen.png`.
 * Supports pointer hover tilt and drag-to-orbit inspection while staying
 * lightweight (lazy-loaded client-only, full resource disposal on unmount).
 */
export default function HeroPhone3D({
  onReady,
  onUnavailable,
}: HeroPhone3DProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = React.useState(false);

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

    const width = Math.max(100, container.clientWidth || 420);
    const height = Math.max(180, container.clientHeight || 560);
    // Supersample at >= 2x so UI typography stays razor sharp on 100%/125% displays.
    renderer.setPixelRatio(
      Math.min(Math.max(window.devicePixelRatio || 1, 2), 2.5),
    );
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    const computeBaseCamZ = (aspect: number) => {
      const minAspect = 0.62;
      return aspect < minAspect ? 8.9 * (minAspect / Math.max(aspect, 0.36)) : 8.9;
    };
    let baseCamZ = computeBaseCamZ(width / height);
    camera.position.set(0, 0.05, baseCamZ);

    // Studio lighting tuned to Pulih palette: warm cream key + sage rim + terracotta bounce.
    const ambient = new THREE.AmbientLight(0xfffdf8, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff8eb, 2.2);
    keyLight.position.set(-4.5, 5.5, 6.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9bd3b8, 1.75);
    rimLight.position.set(5.2, 2.4, -3.8);
    scene.add(rimLight);

    const bounceLight = new THREE.DirectionalLight(0xe5a474, 0.7);
    bounceLight.position.set(1.5, -4.5, 3.2);
    scene.add(bounceLight);

    const disposables: Array<{ dispose: () => void }> = [];

    const rig = new THREE.Group();
    scene.add(rig);

    // 1. Metallic sculpted phone chassis
    const bodyShape = createRoundedRectShape(BODY_W, BODY_H, BODY_R);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: BODY_D,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 8,
      curveSegments: 24,
    });
    bodyGeo.translate(0, 0, -BODY_D / 2);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x16221c,
      metalness: 0.76,
      roughness: 0.24,
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    rig.add(bodyMesh);
    disposables.push(bodyGeo, bodyMat);

    // 2. Front dark bezel frame
    const bezelShape = createRoundedRectShape(
      BODY_W - 0.03,
      BODY_H - 0.03,
      BODY_R - 0.02,
    );
    const bezelGeo = new THREE.ShapeGeometry(bezelShape, 24);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d0c,
      metalness: 0.15,
      roughness: 0.22,
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.z = BODY_D / 2 + BEVEL + 0.002;
    rig.add(bezelMesh);
    disposables.push(bezelGeo, bezelMat);

    // 3. Matte Forest Green backplate + subtle camera module + Pulih pause emblem
    const backShape = createRoundedRectShape(
      BODY_W - 0.06,
      BODY_H - 0.06,
      BODY_R - 0.03,
    );
    const backGeo = new THREE.ShapeGeometry(backShape, 24);
    const backMat = new THREE.MeshStandardMaterial({
      color: 0x184735,
      metalness: 0.18,
      roughness: 0.42,
    });
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -(BODY_D / 2 + BEVEL + 0.002);
    rig.add(backMesh);
    disposables.push(backGeo, backMat);

    const camBumpShape = createRoundedRectShape(0.68, 0.74, 0.15);
    const camBumpGeo = new THREE.ExtrudeGeometry(camBumpShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 4,
      curveSegments: 16,
    });
    const camBumpMat = new THREE.MeshStandardMaterial({
      color: 0x123628,
      metalness: 0.32,
      roughness: 0.3,
    });
    const camBump = new THREE.Mesh(camBumpGeo, camBumpMat);
    camBump.rotation.y = Math.PI;
    camBump.position.set(0.47, BODY_H / 2 - 0.62, -(BODY_D / 2 + BEVEL + 0.002));
    rig.add(camBump);
    disposables.push(camBumpGeo, camBumpMat);

    const lensRingGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.03, 28);
    lensRingGeo.rotateX(Math.PI / 2);
    const lensRingMat = new THREE.MeshStandardMaterial({
      color: 0x0b0f0d,
      metalness: 0.85,
      roughness: 0.15,
    });
    const lensGlassGeo = new THREE.CircleGeometry(0.1, 24);
    const lensGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1a382d,
      metalness: 0.9,
      roughness: 0.08,
    });
    const lensTrimGeo = new THREE.TorusGeometry(0.145, 0.01, 16, 36);
    const lensTrimMat = new THREE.MeshStandardMaterial({
      color: 0x8ea89c,
      metalness: 0.9,
      roughness: 0.2,
    });
    for (const [lx, ly] of [
      [0.62, BODY_H / 2 - 0.44],
      [0.62, BODY_H / 2 - 0.78],
      [0.32, BODY_H / 2 - 0.61],
    ]) {
      const ring = new THREE.Mesh(lensRingGeo, lensRingMat);
      ring.position.set(lx, ly, -(BODY_D / 2 + BEVEL + 0.055));
      rig.add(ring);

      const trim = new THREE.Mesh(lensTrimGeo, lensTrimMat);
      trim.position.set(lx, ly, -(BODY_D / 2 + BEVEL + 0.07));
      rig.add(trim);

      const glass = new THREE.Mesh(lensGlassGeo, lensGlassMat);
      glass.rotation.y = Math.PI;
      glass.position.set(lx, ly, -(BODY_D / 2 + BEVEL + 0.072));
      rig.add(glass);
    }
    disposables.push(
      lensRingGeo,
      lensRingMat,
      lensTrimGeo,
      lensTrimMat,
      lensGlassGeo,
      lensGlassMat,
    );

    // Authentic Pulih emblem + wordmark centered on rear Forest Green glass
    const backLogoTex = createPulihBackLogoTexture();
    backLogoTex.anisotropy = Math.min(
      renderer.capabilities.getMaxAnisotropy(),
      16,
    );
    const backLogoGeo = new THREE.PlaneGeometry(1.18, 1.18);
    const backLogoMat = new THREE.MeshBasicMaterial({
      map: backLogoTex,
      transparent: true,
      toneMapped: false,
      depthWrite: false,
    });
    const backLogoMesh = new THREE.Mesh(backLogoGeo, backLogoMat);
    backLogoMesh.rotation.y = Math.PI;
    backLogoMesh.position.set(0, -0.04, -(BODY_D / 2 + BEVEL + 0.008));
    rig.add(backLogoMesh);
    disposables.push(backLogoTex, backLogoGeo, backLogoMat);

    // 4. Physical side buttons
    const sideBtnMat = new THREE.MeshStandardMaterial({
      color: 0x26352e,
      metalness: 0.8,
      roughness: 0.22,
    });
    const volUpGeo = new THREE.BoxGeometry(0.035, 0.34, 0.06);
    const volDownGeo = new THREE.BoxGeometry(0.035, 0.34, 0.06);
    const powerGeo = new THREE.BoxGeometry(0.035, 0.52, 0.06);

    const volUp = new THREE.Mesh(volUpGeo, sideBtnMat);
    volUp.position.set(-(BODY_W / 2 + BEVEL + 0.01), 0.92, 0);
    const volDown = new THREE.Mesh(volDownGeo, sideBtnMat);
    volDown.position.set(-(BODY_W / 2 + BEVEL + 0.01), 0.48, 0);
    const powerBtn = new THREE.Mesh(powerGeo, sideBtnMat);
    powerBtn.position.set(BODY_W / 2 + BEVEL + 0.01, 0.72, 0);
    rig.add(volUp, volDown, powerBtn);
    disposables.push(sideBtnMat, volUpGeo, volDownGeo, powerGeo);

    // 5. High-res rounded app screen
    const screenShape = createRoundedRectShape(SCREEN_W, SCREEN_H, SCREEN_R);
    const screenGeo = new THREE.ShapeGeometry(screenShape, 24);
    normalizeShapeUVs(screenGeo, SCREEN_W, SCREEN_H);
    const screenMat = new THREE.MeshBasicMaterial({
      color: 0xfcf9f2,
      toneMapped: false,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.z = BODY_D / 2 + BEVEL + 0.006;
    rig.add(screenMesh);
    disposables.push(screenGeo, screenMat);

    // Dynamic island pill
    const islandShape = createRoundedRectShape(0.5, 0.12, 0.06);
    const islandGeo = new THREE.ShapeGeometry(islandShape, 16);
    const islandMat = new THREE.MeshBasicMaterial({ color: 0x0b0d0c });
    const islandMesh = new THREE.Mesh(islandGeo, islandMat);
    islandMesh.position.set(
      0,
      SCREEN_H / 2 - 0.125,
      BODY_D / 2 + BEVEL + 0.011,
    );
    rig.add(islandMesh);
    disposables.push(islandGeo, islandMat);

    // Subtle specular glass overlay (kept ultra-light so screen text stays crisp)
    const glassGeo = new THREE.ShapeGeometry(screenShape, 24);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.025,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.position.z = BODY_D / 2 + BEVEL + 0.014;
    rig.add(glassMesh);
    disposables.push(glassGeo, glassMat);

    // 6. Quiet background 3D depth accents (far behind phone, never overlapping text)
    const sageRingGeo = new THREE.TorusGeometry(0.46, 0.055, 20, 48);
    const sageRingMat = new THREE.MeshStandardMaterial({
      color: 0xd6e8dd,
      metalness: 0.1,
      roughness: 0.45,
    });
    const sageRing = new THREE.Mesh(sageRingGeo, sageRingMat);
    sageRing.position.set(-1.55, 1.38, -1.15);
    sageRing.rotation.set(0.6, 0.45, 0.2);
    scene.add(sageRing);
    disposables.push(sageRingGeo, sageRingMat);

    const terracottaOrbGeo = new THREE.SphereGeometry(0.24, 32, 32);
    const terracottaOrbMat = new THREE.MeshStandardMaterial({
      color: 0x8e4a1f,
      metalness: 0.12,
      roughness: 0.42,
    });
    const terracottaOrb = new THREE.Mesh(terracottaOrbGeo, terracottaOrbMat);
    terracottaOrb.position.set(1.52, -1.25, -1.05);
    scene.add(terracottaOrb);
    disposables.push(terracottaOrbGeo, terracottaOrbMat);

    // 7. Procedural soft shadow underneath
    const shadowTex = createSoftShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(3.4, 1.5);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -2.52, -0.1);
    scene.add(shadowMesh);
    disposables.push(shadowTex, shadowGeo, shadowMat);

    // Load real mobile UI captures and composite a live scrolling CanvasTexture
    // (pinned top header + pinned bottom nav + smoothly auto-scrolling dashboard feed).
    let cancelled = false;
    const CANVAS_W = 960;
    const CANVAS_H = 2048;
    const TOP_CHROME_H = 176;
    const BOTTOM_CHROME_H = 148;
    const VIEWPORT_H = CANVAS_H - TOP_CHROME_H - BOTTOM_CHROME_H;

    const screenCanvas = document.createElement("canvas");
    screenCanvas.width = CANVAS_W;
    screenCanvas.height = CANVAS_H;
    const screenCtx = screenCanvas.getContext("2d");

    const canvasTexture = new THREE.CanvasTexture(screenCanvas);
    canvasTexture.colorSpace = THREE.SRGBColorSpace;
    canvasTexture.anisotropy = Math.min(
      renderer.capabilities.getMaxAnisotropy(),
      16,
    );
    canvasTexture.minFilter = THREE.LinearMipmapLinearFilter;
    canvasTexture.magFilter = THREE.LinearFilter;
    disposables.push(canvasTexture);

    let chromeImg: HTMLImageElement | null = null;
    let feedImg: HTMLImageElement | null = null;
    let lastScreenDrawMs = -1000;

    function easeInOutCubic(t: number): number {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function computeScrollProgress(elapsedSec: number): {
      ratio: number;
      moving: boolean;
    } {
      const cycle = elapsedSec % 13.0;
      if (cycle < 3.2) return { ratio: 0, moving: false };
      if (cycle < 6.4) {
        return { ratio: easeInOutCubic((cycle - 3.2) / 3.2), moving: true };
      }
      if (cycle < 9.6) return { ratio: 1, moving: false };
      return { ratio: 1 - easeInOutCubic((cycle - 9.6) / 3.4), moving: true };
    }

    function drawLiveScreen(elapsedSec: number) {
      if (!screenCtx || !chromeImg) return;

      if (!feedImg) {
        screenCtx.drawImage(chromeImg, 0, 0, CANVAS_W, CANVAS_H);
        canvasTexture.needsUpdate = true;
        return;
      }

      const maxScroll = Math.max(0, feedImg.naturalHeight - VIEWPORT_H);
      const { ratio, moving } = computeScrollProgress(elapsedSec);
      const scrollY = ratio * maxScroll;

      screenCtx.fillStyle = "#f6f7f5";
      screenCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Scrollable dashboard body clipped strictly between top bar and bottom nav.
      screenCtx.save();
      screenCtx.beginPath();
      screenCtx.rect(0, TOP_CHROME_H, CANVAS_W, VIEWPORT_H);
      screenCtx.clip();
      screenCtx.drawImage(
        feedImg,
        0,
        scrollY,
        feedImg.naturalWidth,
        VIEWPORT_H,
        0,
        TOP_CHROME_H,
        CANVAS_W,
        VIEWPORT_H,
      );

      // Calm breathing pulse ring on today's Nyala tile ("Jum 18") while top is visible.
      if (scrollY < 260) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 2.6);
        const tileX = 806;
        const tileY = TOP_CHROME_H + 828 - scrollY;
        screenCtx.strokeStyle = `rgba(24, 71, 53, ${(0.18 + pulse * 0.28).toFixed(3)})`;
        screenCtx.lineWidth = 4 + pulse * 2.5;
        screenCtx.beginPath();
        screenCtx.roundRect(tileX - 6, tileY - 6, 108, 148, 26);
        screenCtx.stroke();
      }

      // Subtle right-edge scroll thumb while auto-scrolling.
      if (moving && maxScroll > 0) {
        const trackTop = TOP_CHROME_H + 24;
        const trackH = VIEWPORT_H - 48;
        const thumbH = Math.max(120, (VIEWPORT_H / feedImg.naturalHeight) * trackH);
        const thumbY = trackTop + ratio * (trackH - thumbH);
        screenCtx.fillStyle = "rgba(24, 71, 53, 0.24)";
        screenCtx.beginPath();
        screenCtx.roundRect(CANVAS_W - 16, thumbY, 6, thumbH, 3);
        screenCtx.fill();
      }
      screenCtx.restore();

      // Pinned Top App Bar + subtle drop edge when scrolled.
      screenCtx.drawImage(
        chromeImg,
        0,
        0,
        chromeImg.naturalWidth,
        TOP_CHROME_H,
        0,
        0,
        CANVAS_W,
        TOP_CHROME_H,
      );
      if (scrollY > 8) {
        const grad = screenCtx.createLinearGradient(0, TOP_CHROME_H, 0, TOP_CHROME_H + 22);
        grad.addColorStop(0, "rgba(24, 71, 53, 0.1)");
        grad.addColorStop(1, "rgba(24, 71, 53, 0)");
        screenCtx.fillStyle = grad;
        screenCtx.fillRect(0, TOP_CHROME_H, CANVAS_W, 22);
      }

      // Pinned Bottom Mobile Navigation.
      screenCtx.drawImage(
        chromeImg,
        0,
        chromeImg.naturalHeight - BOTTOM_CHROME_H,
        chromeImg.naturalWidth,
        BOTTOM_CHROME_H,
        0,
        CANVAS_H - BOTTOM_CHROME_H,
        CANVAS_W,
        BOTTOM_CHROME_H,
      );

      canvasTexture.needsUpdate = true;
    }

    const baseImg = new window.Image();
    baseImg.decoding = "async";
    baseImg.onload = () => {
      if (cancelled) return;
      chromeImg = baseImg;
      drawLiveScreen(0);
      screenMat.map = canvasTexture;
      screenMat.color.setHex(0xffffff);
      screenMat.needsUpdate = true;
      onReady?.();
    };
    baseImg.onerror = () => {
      if (!cancelled) onUnavailable?.();
    };
    baseImg.src = "/illustrations/app-screen.png?v=6";

    const scrollFeedImg = new window.Image();
    scrollFeedImg.decoding = "async";
    scrollFeedImg.onload = () => {
      if (cancelled) return;
      feedImg = scrollFeedImg;
      drawLiveScreen(0);
    };
    scrollFeedImg.src = "/illustrations/app-screen-scroll.png?v=6";

    // Interaction state: hover tilt + smooth drag-to-orbit with gentle spring return
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let hoverX = 0;
    let hoverY = 0;
    let lastInteractAt = 0;

    rig.rotation.set(BASE_ROT_X, BASE_ROT_Y, BASE_ROT_Z);

    function onPointerDown(event: PointerEvent) {
      isDragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      lastInteractAt = performance.now();
      setDragging(true);
      try {
        renderer.domElement.setPointerCapture(event.pointerId);
      } catch {
        // Ignore pointer capture errors on synthetic events.
      }
    }

    function onPointerMove(event: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      if (isDragging) {
        const dx = event.clientX - lastX;
        const dy = event.clientY - lastY;
        lastX = event.clientX;
        lastY = event.clientY;
        dragOffsetY += dx * 0.011;
        dragOffsetX = Math.max(-0.52, Math.min(0.52, dragOffsetX + dy * 0.008));
        lastInteractAt = performance.now();
      } else if (event.pointerType === "mouse" && rect.width > 0 && rect.height > 0) {
        const nx = (event.clientX - rect.left) / rect.width - 0.5;
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        hoverY = nx * 0.24;
        hoverX = ny * 0.14;
      }
    }

    function onPointerUp(event: PointerEvent) {
      if (!isDragging) return;
      isDragging = false;
      lastInteractAt = performance.now();
      setDragging(false);
      try {
        renderer.domElement.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore release errors.
      }
    }

    function onPointerLeave() {
      hoverX = 0;
      hoverY = 0;
    }

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(100, Math.round(entry.contentRect.width));
      const h = Math.max(180, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      baseCamZ = computeBaseCamZ(camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const startTime = performance.now();
    let scrollRatio = 0;

    function syncScrollRatio() {
      if (window.innerWidth < 768) {
        scrollRatio = 0;
        return;
      }
      const span = Math.max(420, window.innerHeight * 0.85);
      scrollRatio = Math.max(0, Math.min(1, window.scrollY / span));
    }

    syncScrollRatio();
    window.addEventListener("scroll", syncScrollRatio, { passive: true });
    window.addEventListener("resize", syncScrollRatio, { passive: true });

    function animate(now: number) {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = (now - startTime) * 0.001;

      // Gently drift back toward showcase angle ~2.4s after user releases drag.
      if (!isDragging && lastInteractAt > 0 && now - lastInteractAt > 2400) {
        dragOffsetX *= 0.96;
        dragOffsetY *= 0.96;
      }

      const idleFloat = Math.sin(elapsed * 1.05) * 0.09;
      const idleSwayY = Math.sin(elapsed * 0.55) * 0.06;
      const idleSwayX = Math.cos(elapsed * 0.45) * 0.025;

      const scrollRotY = scrollRatio * 0.65;
      const scrollRotX = -scrollRatio * 0.1;

      const targetX = BASE_ROT_X + idleSwayX + hoverX + dragOffsetX + scrollRotX;
      const targetY = BASE_ROT_Y + idleSwayY + hoverY + dragOffsetY + scrollRotY;
      const targetCamZ = baseCamZ + scrollRatio * 0.25;

      rig.rotation.x += (targetX - rig.rotation.x) * 0.09;
      rig.rotation.y += (targetY - rig.rotation.y) * 0.09;
      rig.rotation.z = BASE_ROT_Z + Math.sin(elapsed * 0.55) * 0.012 - scrollRatio * 0.03;
      rig.position.y = idleFloat;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;

      sageRing.position.y =
        1.38 + Math.sin(elapsed * 0.8 + 0.8) * 0.08 + scrollRatio * 0.22;
      sageRing.rotation.z = 0.2 + elapsed * 0.12 + scrollRatio * 0.5;
      terracottaOrb.position.y =
        -1.25 + Math.cos(elapsed * 0.9) * 0.07 - scrollRatio * 0.18;

      const shadowScale = 1 - idleFloat * 0.4;
      shadowMesh.scale.set(shadowScale, shadowScale, 1);

      // Update live scrolling screen canvas at ~30fps for smooth motion with low GPU cost.
      if (chromeImg && feedImg && now - lastScreenDrawMs >= 33) {
        lastScreenDrawMs = now;
        drawLiveScreen(elapsed);
      }

      renderer.render(scene, camera);
    }

    rafId = window.requestAnimationFrame(animate);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", syncScrollRatio);
      window.removeEventListener("resize", syncScrollRatio);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onReady, onUnavailable]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Model 3D interaktif aplikasi Pulih di ponsel: Nyala, Jeda, dan ringkasan pemulihan. Geser untuk memutar."
      className={
        dragging
          ? "h-full w-full touch-pan-y cursor-grabbing select-none"
          : "h-full w-full touch-pan-y cursor-grab select-none"
      }
    />
  );
}
