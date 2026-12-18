"use client";

import * as React from "react";
import * as THREE from "three";
import { getBreathingFrame } from "./jeda-breathing-rhythm";

interface JedaBreathingOrb3DProps {
  playing: boolean;
  getElapsedMs: () => number;
  onReady: () => void;
  onUnavailable: () => void;
}

export default function JedaBreathingOrb3D({
  playing,
  getElapsedMs,
  onReady,
  onUnavailable,
}: JedaBreathingOrb3DProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const setPlaying = React.useRef<(active: boolean) => void>(undefined);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      onUnavailable();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    camera.position.z = 5.4;
    scene.add(new THREE.AmbientLight(0xd6e8dd, 1.45));
    const key = new THREE.DirectionalLight(0xfcf9f2, 2.1);
    key.position.set(-2, 3, 4);
    scene.add(key);

    const group = new THREE.Group();
    scene.add(group);
    const orbGeometry = new THREE.SphereGeometry(0.77, 32, 24);
    const orbMaterial = new THREE.MeshStandardMaterial({
      color: 0x527564,
      roughness: 0.42,
    });
    group.add(new THREE.Mesh(orbGeometry, orbMaterial));

    const rings = [0.98, 1.25, 1.52].map((radius, index) => {
      const geometry = new THREE.RingGeometry(radius - 0.025, radius, 64);
      const material = new THREE.MeshBasicMaterial({
        color: 0xd6e8dd,
        transparent: true,
        opacity: [0.35, 0.23, 0.13][index],
      });
      const ring = new THREE.Mesh(geometry, material);
      group.add(ring);
      return ring;
    });

    function renderFrame() {
      group.scale.setScalar(getBreathingFrame(getElapsedMs()).scale);
      renderer.render(scene, camera);
    }

    const resize = () => {
      const { clientWidth, clientHeight } = container;
      if (!clientWidth || !clientHeight) return;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
      renderFrame();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    renderer.domElement.addEventListener("webglcontextlost", onUnavailable);
    setPlaying.current = (active) => {
      renderer.setAnimationLoop(active ? renderFrame : null);
      renderFrame();
    };
    resize();
    onReady();

    return () => {
      setPlaying.current = undefined;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onUnavailable);
      for (const ring of rings) {
        ring.geometry.dispose();
        ring.material.dispose();
      }
      orbGeometry.dispose();
      orbMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [getElapsedMs, onReady, onUnavailable]);

  React.useEffect(() => {
    setPlaying.current?.(playing);
  }, [playing, getElapsedMs, onReady, onUnavailable]);

  return <div ref={containerRef} className="h-full w-full" />;
}
