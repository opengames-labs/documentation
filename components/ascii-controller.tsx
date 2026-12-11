"use client";

import { useEffect, useRef, useState } from "react";
import { CONTROLLER_ASCII } from "./ascii-controller-fallback";

const STICK_TILT = 0.42;
const BASE_PITCH = -0.35;
const MAX_DRAG_PITCH = 0.9;

const FALLBACK_LINES = CONTROLLER_ASCII.split("\n");
const FALLBACK_ROWS = FALLBACK_LINES.length;
const FALLBACK_COLS = Math.max(...FALLBACK_LINES.map((line) => line.length));
const FALLBACK_FONT_SIZE = 2 / 0.3;
const FALLBACK_LETTER_SPACING = -1 / FALLBACK_FONT_SIZE;
const FALLBACK_CHAR_WIDTH = 0.6 + FALLBACK_LETTER_SPACING;

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

export function AsciiController() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let cleanup = () => {};

    void (async () => {
      // Without WebGL, show the static frame and skip loading three.js at all.
      if (!supportsWebGL()) {
        setFallback(true);
        return;
      }

      const THREE = await import("three");
      const { AsciiEffect } =
        await import("three/examples/jsm/effects/AsciiEffect.js");
      const { RoundedBoxGeometry } =
        await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
      if (disposed) return;

      type Object3D = InstanceType<typeof THREE.Object3D>;
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      // Black background so empty space becomes blank characters.
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000000);

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0, 8.6);

      // Moderate light so surfaces land on different characters instead of all '@'.
      scene.add(new THREE.AmbientLight(0xffffff, 0.05));
      const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
      keyLight.position.set(2, 5, 6);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
      fillLight.position.set(-4, 1, 3);
      scene.add(fillLight);

      const disposables: { dispose: () => void }[] = [];
      const keep = <T extends { dispose: () => void }>(item: T) => {
        disposables.push(item);
        return item;
      };

      const bodyMaterial = keep(
        new THREE.MeshPhongMaterial({ color: 0x8c8c8c, shininess: 12 }),
      );
      const buttonMaterial = keep(
        new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 70 }),
      );
      const stickMaterial = keep(
        new THREE.MeshPhongMaterial({ color: 0xd2d2d2, shininess: 30 }),
      );
      const darkMaterial = keep(
        new THREE.MeshPhongMaterial({ color: 0x4a4a4a, shininess: 10 }),
      );

      // --- Body: a gamepad outline with pronounced grips, extruded with a soft bevel. ---
      const outline = new THREE.Shape();
      outline.moveTo(0, 0.9);
      outline.bezierCurveTo(0.6, 0.9, 1.1, 1.12, 1.55, 1.1);
      outline.bezierCurveTo(2.05, 1.08, 2.3, 0.85, 2.35, 0.45);
      outline.bezierCurveTo(2.45, -0.3, 2.55, -1.2, 2.15, -1.65);
      outline.bezierCurveTo(1.85, -1.95, 1.45, -1.85, 1.3, -1.45);
      outline.bezierCurveTo(1.1, -0.95, 0.7, -0.75, 0, -0.75);
      outline.bezierCurveTo(-0.7, -0.75, -1.1, -0.95, -1.3, -1.45);
      outline.bezierCurveTo(-1.45, -1.85, -1.85, -1.95, -2.15, -1.65);
      outline.bezierCurveTo(-2.55, -1.2, -2.45, -0.3, -2.35, 0.45);
      outline.bezierCurveTo(-2.3, 0.85, -2.05, 1.08, -1.55, 1.1);
      outline.bezierCurveTo(-1.1, 1.12, -0.6, 0.9, 0, 0.9);

      const depth = 0.4;
      const bevel = 0.28;
      const bodyGeometry = keep(
        new THREE.ExtrudeGeometry(outline, {
          depth,
          bevelEnabled: true,
          bevelThickness: bevel,
          bevelSize: 0.26,
          bevelSegments: 10,
          curveSegments: 48,
        }),
      );
      bodyGeometry.translate(0, 0, -depth / 2);
      const top = depth / 2 + bevel;

      const controller = new THREE.Group();
      controller.add(new THREE.Mesh(bodyGeometry, bodyMaterial));

      const place = (object: Object3D, x: number, y: number, z: number) => {
        object.position.set(x, y, z);
        controller.add(object);
        return object;
      };

      // --- Shoulder bumpers along the top edge. ---
      const bumperGeometry = keep(
        new RoundedBoxGeometry(1.05, 0.3, 0.42, 4, 0.12),
      );
      for (const side of [-1, 1]) {
        const bumper = place(
          new THREE.Mesh(bumperGeometry, darkMaterial),
          side * 1.55,
          1.12,
          0,
        );
        bumper.rotation.z = side * -0.12;
      }

      // --- Thumbsticks: a base ring, a cap with a raised rim. ---
      const stickBaseGeometry = keep(
        new THREE.CylinderGeometry(0.42, 0.46, 0.08, 40),
      );
      const stickStemGeometry = keep(
        new THREE.CylinderGeometry(0.12, 0.12, 0.2, 16),
      );
      const stickCapGeometry = keep(
        new THREE.CylinderGeometry(0.32, 0.3, 0.14, 40),
      );
      const stickRimGeometry = keep(
        new THREE.TorusGeometry(0.3, 0.055, 12, 40),
      );
      const makeStick = (x: number, y: number) => {
        const baseRing = new THREE.Mesh(stickBaseGeometry, darkMaterial);
        baseRing.rotation.x = Math.PI / 2;
        place(baseRing, x, y, top + 0.04);

        const pivot = new THREE.Group();
        place(pivot, x, y, top + 0.04);
        const stem = new THREE.Mesh(stickStemGeometry, stickMaterial);
        stem.rotation.x = Math.PI / 2;
        stem.position.z = 0.1;
        const cap = new THREE.Mesh(stickCapGeometry, stickMaterial);
        cap.rotation.x = Math.PI / 2;
        cap.position.z = 0.27;
        const rim = new THREE.Mesh(stickRimGeometry, stickMaterial);
        rim.position.z = 0.34;
        pivot.add(stem, cap, rim);
        return pivot;
      };
      const leftStick = makeStick(-1.4, 0.3);
      const rightStick = makeStick(0.75, -0.38);

      // --- D-pad: a cross made of a hub and four arms. ---
      const dpadCenter = { x: -0.75, y: -0.38 };
      const dpadHub = new THREE.Mesh(
        keep(new RoundedBoxGeometry(0.24, 0.24, 0.12, 2, 0.03)),
        buttonMaterial,
      );
      place(dpadHub, dpadCenter.x, dpadCenter.y, top + 0.06);
      const armGeometry = keep(
        new RoundedBoxGeometry(0.24, 0.26, 0.12, 2, 0.04),
      );
      for (const [dx, dy] of [
        [0, 0.25],
        [0, -0.25],
        [-0.25, 0],
        [0.25, 0],
      ] as const) {
        const arm = new THREE.Mesh(armGeometry, buttonMaterial);
        if (dx !== 0) arm.rotation.z = Math.PI / 2;
        place(arm, dpadCenter.x + dx, dpadCenter.y + dy, top + 0.06);
      }

      // --- Face buttons: domes in a diamond. ---
      const faceGeometry = keep(
        new THREE.SphereGeometry(0.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      );
      const faceCenter = { x: 1.42, y: 0.3 };
      for (const [dx, dy] of [
        [0, 0.34],
        [-0.34, 0],
        [0.34, 0],
        [0, -0.34],
      ] as const) {
        const dome = new THREE.Mesh(faceGeometry, buttonMaterial);
        dome.rotation.x = Math.PI / 2;
        dome.scale.set(1, 0.75, 1);
        place(dome, faceCenter.x + dx, faceCenter.y + dy, top);
      }

      // --- Center: guide button and two small menu buttons. ---
      const guide = new THREE.Mesh(
        keep(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 40)),
        buttonMaterial,
      );
      guide.rotation.x = Math.PI / 2;
      place(guide, 0, 0.5, top + 0.02);
      const menuGeometry = keep(new THREE.CapsuleGeometry(0.06, 0.1, 4, 12));
      for (const x of [-0.42, 0.42]) {
        const menu = new THREE.Mesh(menuGeometry, darkMaterial);
        menu.rotation.x = Math.PI / 2;
        place(menu, x, 0.12, top + 0.02);
      }

      // Center the outline vertically, then tilt it back so we look down at it.
      controller.position.y = 0.38;
      const pivot = new THREE.Group();
      pivot.rotation.x = BASE_PITCH;
      pivot.add(controller);
      scene.add(pivot);

      // Renderer and ASCII effect. A higher resolution means more, smaller characters.
      // The probe above can pass while context creation still fails (e.g. a blocklisted GPU).
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = keep(new THREE.WebGLRenderer({ antialias: false }));
      } catch {
        for (const item of disposables) item.dispose();
        setFallback(true);
        return;
      }
      const effect = new AsciiEffect(renderer, " .:-=+*#%@", {
        invert: true,
        resolution: 0.3,
      });
      effect.domElement.style.color = "inherit";
      effect.domElement.style.backgroundColor = "transparent";
      effect.domElement.style.userSelect = "none";
      effect.domElement.style.cursor = "inherit";
      container.appendChild(effect.domElement);

      const resize = () => {
        const { width, height } = container.getBoundingClientRect();
        if (width === 0 || height === 0) return;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        effect.setSize(width, height);
        effect.render(scene, camera);
      };
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
      resize();

      // --- Interaction: drag to rotate; the controller eases back when released. ---
      let dragYaw = 0;
      let dragPitch = 0;
      let yawVelocity = 0;
      let pitchVelocity = 0;
      let dragging = false;
      let lastX = 0;
      let lastY = 0;

      const onPointerDown = (event: PointerEvent) => {
        dragging = true;
        lastX = event.clientX;
        lastY = event.clientY;
        yawVelocity = 0;
        pitchVelocity = 0;
        container.setPointerCapture(event.pointerId);
      };
      const onPointerMove = (event: PointerEvent) => {
        if (!dragging) return;
        yawVelocity = (event.clientX - lastX) * 0.008;
        pitchVelocity = (event.clientY - lastY) * 0.006;
        dragYaw += yawVelocity;
        dragPitch = Math.max(
          -MAX_DRAG_PITCH,
          Math.min(MAX_DRAG_PITCH, dragPitch + pitchVelocity),
        );
        lastX = event.clientX;
        lastY = event.clientY;
      };
      const onPointerUp = () => {
        dragging = false;
      };

      container.addEventListener("pointerdown", onPointerDown);
      container.addEventListener("pointermove", onPointerMove);
      container.addEventListener("pointerup", onPointerUp);
      container.addEventListener("pointercancel", onPointerUp);

      // Animation loop, paused while offscreen or in a background tab.
      let visible = true;
      const visibility = new IntersectionObserver(([entry]) => {
        visible = entry?.isIntersecting ?? true;
      });
      visibility.observe(container);

      const clock = new THREE.Clock();
      let frame = 0;
      const animate = () => {
        frame = requestAnimationFrame(animate);
        if (!visible || document.hidden) return;

        const t = clock.getElapsedTime();
        const idle = reducedMotion ? 0 : 1;

        // Both sticks circle slowly so the controller always feels alive.
        leftStick.rotation.y = Math.cos(t * 0.9) * STICK_TILT * 0.6 * idle;
        leftStick.rotation.x = -Math.sin(t * 0.9) * STICK_TILT * 0.6 * idle;
        rightStick.rotation.y = Math.sin(t * 1.3) * 0.25 * idle;
        rightStick.rotation.x = Math.cos(t * 1.3) * 0.25 * idle;

        // After a drag: coast for a moment, then ease back to the resting pose.
        if (!dragging) {
          yawVelocity *= 0.92;
          pitchVelocity *= 0.92;
          dragYaw = (dragYaw + yawVelocity) * 0.97;
          dragPitch = (dragPitch + pitchVelocity) * 0.94;
        }

        const targetYaw = Math.sin(t * 0.5) * 0.12 * idle + dragYaw;
        const targetPitch = BASE_PITCH + dragPitch;
        pivot.rotation.y += (targetYaw - pivot.rotation.y) * 0.15;
        pivot.rotation.x += (targetPitch - pivot.rotation.x) * 0.15;
        pivot.position.y = Math.sin(t * 1.1) * 0.05 * idle;

        effect.render(scene, camera);
      };
      animate();

      cleanup = () => {
        cancelAnimationFrame(frame);
        resizeObserver.disconnect();
        visibility.disconnect();
        container.removeEventListener("pointerdown", onPointerDown);
        container.removeEventListener("pointermove", onPointerMove);
        container.removeEventListener("pointerup", onPointerUp);
        container.removeEventListener("pointercancel", onPointerUp);
        for (const item of disposables) item.dispose();
        effect.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  const boxClass =
    "h-[320px] w-full max-w-[660px] overflow-hidden font-mono text-fd-foreground sm:h-[400px] lg:h-[460px] lg:w-[660px]";

  return (
    <div className="flex w-full flex-col items-center gap-3">
      {fallback ? (
        <div
          role="img"
          aria-label="A game controller drawn in ASCII characters."
          className={`${boxClass} flex items-center justify-center select-none [container-type:size]`}
        >
          <pre
            aria-hidden
            className="m-0 leading-none"
            style={{
              fontFamily: "courier new, monospace",
              letterSpacing: `${FALLBACK_LETTER_SPACING}em`,
              fontSize: `min(${FALLBACK_FONT_SIZE}px, calc(100cqw / ${FALLBACK_COLS * FALLBACK_CHAR_WIDTH}), calc(100cqh / ${FALLBACK_ROWS}))`,
            }}
          >
            {CONTROLLER_ASCII}
          </pre>
        </div>
      ) : (
        <div
          ref={containerRef}
          role="img"
          aria-label="A game controller drawn in ASCII characters. Drag to rotate it."
          className={`${boxClass} cursor-grab touch-pan-y active:cursor-grabbing`}
        />
      )}
    </div>
  );
}
