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

    ctx.fillStyle = "#e3f0eb";
    ctx.beginPath();
    ctx.roundRect(216, 134, 28, 76, 14);
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(268, 134, 28, 76, 14);
    ctx.fill();

    ctx.strokeStyle = "#e3f0eb";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(212, 232);
    ctx.quadraticCurveTo(256, 254, 300, 232);
    ctx.stroke();

    ctx.fillStyle = "#e3f0eb";
    ctx.font =
      '600 62px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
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
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, "rgba(24, 71, 53, 0.24)");
    grad.addColorStop(0.55, "rgba(24, 71, 53, 0.09)");
    grad.addColorStop(1, "rgba(24, 71, 53, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Interactive Three.js 3D smartphone displaying static `/illustrations/app-screen.png`.
 * Renders on demand only during user interaction (hover, drag-to-orbit, or in-view
 * scroll tilt) with zero autoplay and complete pause once settled or scrolled offscreen.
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
        powerPreference: "default",
      });
    } catch {
      onUnavailable?.();
      return;
    }

    const width = Math.max(100, container.clientWidth || 420);
    const height = Math.max(180, container.clientHeight || 560);
    const maxDpr = window.innerWidth < 768 ? 1.75 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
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
      bevelSegments: 4,
      curveSegments: 14,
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
    const bezelGeo = new THREE.ShapeGeometry(bezelShape, 14);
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
    const backGeo = new THREE.ShapeGeometry(backShape, 14);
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
      bevelSegments: 2,
      curveSegments: 10,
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

    const lensRingGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18);
    lensRingGeo.rotateX(Math.PI / 2);
    const lensRingMat = new THREE.MeshStandardMaterial({
      color: 0x0b0f0d,
      metalness: 0.85,
      roughness: 0.15,
    });
    const lensGlassGeo = new THREE.CircleGeometry(0.1, 16);
    const lensGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1a382d,
      metalness: 0.9,
      roughness: 0.08,
    });
    const lensTrimGeo = new THREE.TorusGeometry(0.145, 0.01, 10, 22);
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

    const backLogoTex = createPulihBackLogoTexture();
    backLogoTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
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

    // 5. High-res rounded 2-frame scroll-triggered app screen (GPU UV slide, zero autoplay)
    const screenShape = createRoundedRectShape(SCREEN_W, SCREEN_H, SCREEN_R);
    const screenGeo = new THREE.ShapeGeometry(screenShape, 14);
    normalizeShapeUVs(screenGeo, SCREEN_W, SCREEN_H);
    const screenUniforms = {
      uTex1: { value: null as THREE.Texture | null },
      uTex2: { value: null as THREE.Texture | null },
      uHasTex1: { value: 0 },
      uHasTex2: { value: 0 },
      uScroll: { value: 0 },
    };
    const screenMat = new THREE.ShaderMaterial({
      uniforms: screenUniforms,
      toneMapped: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex1;
        uniform sampler2D uTex2;
        uniform float uHasTex1;
        uniform float uHasTex2;
        uniform float uScroll;
        varying vec2 vUv;

        void main() {
          if (uHasTex1 < 0.5) {
            gl_FragColor = vec4(0.988, 0.976, 0.949, 1.0);
            return;
          }
          const float topBar = 0.916;
          const float bottomBar = 0.078;
          const float span = topBar - bottomBar;

          if (vUv.y >= topBar || vUv.y <= bottomBar || uHasTex2 < 0.5 || uScroll <= 0.001) {
            gl_FragColor = texture2D(uTex1, vUv);
            return;
          }

          float t = (vUv.y - bottomBar) / span;
          float p = clamp(uScroll, 0.0, 1.0);
          float shifted = t - p;
          if (shifted >= 0.0) {
            vec2 uv1 = vec2(vUv.x, bottomBar + shifted * span);
            gl_FragColor = texture2D(uTex1, uv1);
          } else {
            vec2 uv2 = vec2(vUv.x, bottomBar + (shifted + 1.0) * span);
            gl_FragColor = texture2D(uTex2, uv2);
          }
        }
      `,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.z = BODY_D / 2 + BEVEL + 0.006;
    rig.add(screenMesh);
    disposables.push(screenGeo, screenMat);

    // Dynamic island pill
    const islandShape = createRoundedRectShape(0.5, 0.12, 0.06);
    const islandGeo = new THREE.ShapeGeometry(islandShape, 10);
    const islandMat = new THREE.MeshBasicMaterial({ color: 0x0b0d0c });
    const islandMesh = new THREE.Mesh(islandGeo, islandMat);
    islandMesh.position.set(
      0,
      SCREEN_H / 2 - 0.125,
      BODY_D / 2 + BEVEL + 0.011,
    );
    rig.add(islandMesh);
    disposables.push(islandGeo, islandMat);

    // 6. Quiet background 3D depth accents
    const sageRingGeo = new THREE.TorusGeometry(0.46, 0.055, 14, 32);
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

    const terracottaOrbGeo = new THREE.SphereGeometry(0.24, 20, 20);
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

    // Cinematic in-viewport 3D motion (60fps while visible, hard-stopped with
    // 0 WebGL draw calls as soon as Hero leaves the viewport or tab is hidden).
    let cancelled = false;
    let rafId = 0;
    let returnTimerId: number | undefined;
    let isInViewport = true;
    let isTabVisible = !document.hidden;
    const startedAt = performance.now();

    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let returningToRest = false;
    let hoverX = 0;
    let hoverY = 0;
    let scrollRatio = 0;
    let screenScrollTarget = 0;
    let screenScrollCurrent = 0;

    rig.rotation.set(BASE_ROT_X, BASE_ROT_Y, BASE_ROT_Z);

    function stopLoop() {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function renderStep(now: number) {
      rafId = 0;
      if (cancelled || !isInViewport || !isTabVisible) return;

      const elapsed = (now - startedAt) * 0.001;

      if (!isDragging && returningToRest) {
        dragOffsetX *= 0.94;
        dragOffsetY *= 0.94;
        if (Math.abs(dragOffsetX) < 0.0008 && Math.abs(dragOffsetY) < 0.0008) {
          dragOffsetX = 0;
          dragOffsetY = 0;
          returningToRest = false;
        }
      }

      const idleFloat = Math.sin(elapsed * 1.05) * 0.1;
      const idleSwayY = Math.sin(elapsed * 0.65) * 0.11;
      const idleSwayX = Math.cos(elapsed * 0.48) * 0.032;

      const scrollRotY = scrollRatio * 0.85;
      const scrollRotX = -scrollRatio * 0.16;

      const targetX = BASE_ROT_X + idleSwayX + hoverX + dragOffsetX + scrollRotX;
      const targetY = BASE_ROT_Y + idleSwayY + hoverY + dragOffsetY + scrollRotY;
      const targetCamZ = baseCamZ - scrollRatio * 0.65;

      const ease = isDragging ? 0.22 : 0.09;
      rig.rotation.x += (targetX - rig.rotation.x) * ease;
      rig.rotation.y += (targetY - rig.rotation.y) * ease;
      rig.rotation.z =
        BASE_ROT_Z + Math.sin(elapsed * 0.55) * 0.014 - scrollRatio * 0.04;
      rig.position.y = idleFloat - scrollRatio * 0.18;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;

      sageRing.position.y =
        1.38 + Math.sin(elapsed * 0.8 + 0.8) * 0.1 + scrollRatio * 0.65;
      sageRing.rotation.z = 0.2 + elapsed * 0.12 + scrollRatio * 0.7;
      terracottaOrb.position.y =
        -1.25 + Math.cos(elapsed * 0.9) * 0.09 - scrollRatio * 0.52;

      const shadowScale = 1 - idleFloat * 0.4;
      shadowMesh.scale.set(shadowScale, shadowScale, 1);

      screenScrollCurrent += (screenScrollTarget - screenScrollCurrent) * 0.14;
      if (Math.abs(screenScrollTarget - screenScrollCurrent) < 0.0005) {
        screenScrollCurrent = screenScrollTarget;
      }
      screenUniforms.uScroll.value = screenScrollCurrent;

      renderer.render(scene, camera);

      if (!cancelled && isInViewport && isTabVisible) {
        rafId = window.requestAnimationFrame(renderStep);
      }
    }

    function requestRender() {
      if (cancelled || !isInViewport || !isTabVisible) return;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(renderStep);
      }
    }

    // Load 2 crisp 1440x3072 HD screen frames (static default, scroll-triggered GPU slide).
    const loader = new THREE.TextureLoader();
    const configureScreenTexture = (texture: THREE.Texture) => {
      texture.colorSpace = THREE.NoColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      disposables.push(texture);
    };

    loader.load(
      "/illustrations/app-screen.png?v=7",
      (texture) => {
        if (cancelled) {
          texture.dispose();
          return;
        }
        configureScreenTexture(texture);
        screenUniforms.uTex1.value = texture;
        screenUniforms.uHasTex1.value = 1;
        onReady?.();
        requestRender();

        loader.load("/illustrations/app-screen-2.jpg?v=1", (tex2) => {
          if (cancelled) {
            tex2.dispose();
            return;
          }
          configureScreenTexture(tex2);
          screenUniforms.uTex2.value = tex2;
          screenUniforms.uHasTex2.value = 1;
          requestRender();
        });
      },
      undefined,
      () => {
        if (!cancelled) onUnavailable?.();
      },
    );

    function onPointerDown(event: PointerEvent) {
      isDragging = true;
      returningToRest = false;
      if (returnTimerId !== undefined) {
        window.clearTimeout(returnTimerId);
        returnTimerId = undefined;
      }
      lastX = event.clientX;
      lastY = event.clientY;
      setDragging(true);
      try {
        renderer.domElement.setPointerCapture(event.pointerId);
      } catch {
        // Ignore pointer capture errors on synthetic events.
      }
      requestRender();
    }

    function onPointerMove(event: PointerEvent) {
      if (!isInViewport) return;
      if (isDragging) {
        const dx = event.clientX - lastX;
        const dy = event.clientY - lastY;
        lastX = event.clientX;
        lastY = event.clientY;
        dragOffsetY += dx * 0.011;
        dragOffsetX = Math.max(-0.52, Math.min(0.52, dragOffsetX + dy * 0.008));
        requestRender();
      } else if (event.pointerType === "mouse") {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const nx = (event.clientX - rect.left) / rect.width - 0.5;
          const ny = (event.clientY - rect.top) / rect.height - 0.5;
          hoverY = nx * 0.22;
          hoverX = ny * 0.12;
          requestRender();
        }
      }
    }

    function onPointerUp(event: PointerEvent) {
      if (!isDragging) return;
      isDragging = false;
      setDragging(false);
      try {
        renderer.domElement.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore release errors.
      }
      returnTimerId = window.setTimeout(() => {
        returningToRest = true;
        requestRender();
      }, 1800);
    }

    function onPointerLeave() {
      if (hoverX === 0 && hoverY === 0) return;
      hoverX = 0;
      hoverY = 0;
      requestRender();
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
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.75 : 2),
      );
      renderer.setSize(w, h, false);
      requestRender();
    });
    resizeObserver.observe(container);

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const visibleNow = entries.some((entry) => entry.isIntersecting);
              isInViewport = visibleNow;
              if (!visibleNow) {
                stopLoop();
              } else {
                requestRender();
              }
            },
            { threshold: 0.01 },
          )
        : undefined;
    intersectionObserver?.observe(container);

    function onVisibilityChange() {
      isTabVisible = !document.hidden;
      if (!isTabVisible) {
        stopLoop();
      } else {
        requestRender();
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    function syncScrollRatio() {
      if (!isInViewport) return;
      const nextScreenScroll = Math.max(
        0,
        Math.min(1, window.scrollY / Math.max(240, window.innerHeight * 0.4)),
      );
      const nextRatio =
        window.innerWidth < 768
          ? 0
          : Math.max(
              0,
              Math.min(1, window.scrollY / Math.max(420, window.innerHeight * 0.85)),
            );
      if (
        Math.abs(nextRatio - scrollRatio) > 0.002 ||
        Math.abs(nextScreenScroll - screenScrollTarget) > 0.002
      ) {
        scrollRatio = nextRatio;
        screenScrollTarget = nextScreenScroll;
        requestRender();
      }
    }

    syncScrollRatio();
    window.addEventListener("scroll", syncScrollRatio, { passive: true });
    window.addEventListener("resize", syncScrollRatio, { passive: true });

    requestRender();

    return () => {
      cancelled = true;
      stopLoop();
      if (returnTimerId !== undefined) window.clearTimeout(returnTimerId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("scroll", syncScrollRatio);
      window.removeEventListener("resize", syncScrollRatio);
      intersectionObserver?.disconnect();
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
