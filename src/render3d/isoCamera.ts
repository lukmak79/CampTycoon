import * as THREE from 'three';

export interface IsoCameraController {
  camera: THREE.OrthographicCamera;
  target: THREE.Vector3;
  getZoom: () => number;
  setZoom: (nextZoom: number) => void;
  stepZoom: (delta: number) => void;
  resetView: () => void;
  resize: (width: number, height: number) => void;
  bindControls: (
    domEl: HTMLElement,
    onTap: (clientX: number, clientY: number) => void
  ) => void;
  dispose: () => void;
}

const ISO_AZIMUTH = 0.62; // ~35.5 deg: classic mobile isometric tycoon angle
const ISO_ELEVATION = 0.68; // ~39 deg: clear view of roofs, facades, and roads
const CAM_DIST = 24;

export function createIsoCameraController(
  initialWidth: number,
  initialHeight: number
): IsoCameraController {
  const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 110);
  const target = new THREE.Vector3(0.0, 0, -0.35);

  let viewportW = Math.max(320, initialWidth);
  let viewportH = Math.max(320, initialHeight);
  let zoomLevel = 1.0;

  const offset = new THREE.Vector3(
    Math.sin(ISO_AZIMUTH) * Math.cos(ISO_ELEVATION) * CAM_DIST,
    Math.sin(ISO_ELEVATION) * CAM_DIST,
    Math.cos(ISO_AZIMUTH) * Math.cos(ISO_ELEVATION) * CAM_DIST
  );

  // Screen-aligned pan basis vectors in the XZ plane
  const rightXZ = new THREE.Vector3(Math.cos(ISO_AZIMUTH), 0, -Math.sin(ISO_AZIMUTH)).normalize();
  const forwardXZ = new THREE.Vector3(-Math.sin(ISO_AZIMUTH), 0, -Math.cos(ISO_AZIMUTH)).normalize();

  function updateFrustum(): void {
    const aspect = viewportW / Math.max(1, viewportH);
    // Ensure both the northern river/shoreline and southern entrance gate sit comfortably in frame
    const minWorldWidth = 9.8;
    const minWorldHeight = 11.5;
    let halfH = minWorldHeight / 2;
    if (halfH * 2 * aspect < minWorldWidth) {
      halfH = minWorldWidth / (2 * aspect);
    }

    camera.left = -halfH * aspect;
    camera.right = halfH * aspect;
    camera.top = halfH;
    camera.bottom = -halfH;
    camera.zoom = zoomLevel;
    camera.position.copy(target).add(offset);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }

  function clampTarget(): void {
    target.x = Math.max(-4.2, Math.min(4.2, target.x));
    target.z = Math.max(-4.6, Math.min(4.8, target.z));
  }

  updateFrustum();

  let cleanupFn: (() => void) | null = null;

  return {
    camera,
    target,
    getZoom: () => zoomLevel,
    setZoom: (nextZoom: number) => {
      zoomLevel = Math.max(0.68, Math.min(2.35, nextZoom));
      updateFrustum();
    },
    stepZoom: (delta: number) => {
      zoomLevel = Math.max(0.68, Math.min(2.35, Number((zoomLevel + delta).toFixed(2))));
      updateFrustum();
    },
    resetView: () => {
      target.set(0.0, 0, -0.35);
      zoomLevel = 1.0;
      updateFrustum();
    },
    resize: (width: number, height: number) => {
      viewportW = Math.max(240, width);
      viewportH = Math.max(240, height);
      updateFrustum();
    },
    bindControls: (domEl, onTap) => {
      const pointers = new Map<number, { x: number; y: number }>();
      let primaryDown: { id: number; startX: number; startY: number; moved: boolean } | null = null;
      let pinchStartDist = 0;
      let pinchStartZoom = 1;

      const worldUnitsPerPixel = (): number => {
        const visibleHeight = (camera.top - camera.bottom) / camera.zoom;
        return visibleHeight / Math.max(1, viewportH);
      };

      const onPointerDown = (e: PointerEvent): void => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try {
          domEl.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic events in headless tests
        }

        if (pointers.size === 1) {
          primaryDown = {
            id: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            moved: false
          };
        } else if (pointers.size === 2) {
          const pts = Array.from(pointers.values());
          pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          pinchStartZoom = zoomLevel;
          if (primaryDown) primaryDown.moved = true;
        }
      };

      const onPointerMove = (e: PointerEvent): void => {
        const prev = pointers.get(e.pointerId);
        if (!prev) return;
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointers.size === 2) {
          const pts = Array.from(pointers.values());
          const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (pinchStartDist > 12) {
            zoomLevel = Math.max(
              0.68,
              Math.min(2.35, pinchStartZoom * (curDist / pinchStartDist))
            );
            updateFrustum();
          }
          return;
        }

        if (pointers.size === 1 && primaryDown && e.pointerId === primaryDown.id) {
          if (Math.hypot(e.clientX - primaryDown.startX, e.clientY - primaryDown.startY) > 6) {
            primaryDown.moved = true;
          }
          if (primaryDown.moved) {
            const scale = worldUnitsPerPixel();
            // Dragging right moves world right -> camera target moves left
            target.addScaledVector(rightXZ, -dx * scale);
            // Dragging down moves world down -> camera target moves north (-forwardXZ)
            target.addScaledVector(forwardXZ, (dy * scale) / Math.sin(ISO_ELEVATION));
            clampTarget();
            updateFrustum();
          }
        }
      };

      const onPointerUp = (e: PointerEvent): void => {
        pointers.delete(e.pointerId);
        try {
          if (domEl.hasPointerCapture?.(e.pointerId)) {
            domEl.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore synthetic events
        }

        if (primaryDown && e.pointerId === primaryDown.id) {
          const wasTap = !primaryDown.moved && pointers.size === 0;
          primaryDown = null;
          if (wasTap) {
            onTap(e.clientX, e.clientY);
          }
        }
      };

      const onWheel = (e: WheelEvent): void => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        zoomLevel = Math.max(0.68, Math.min(2.35, zoomLevel * factor));
        updateFrustum();
      };

      domEl.addEventListener('pointerdown', onPointerDown);
      domEl.addEventListener('pointermove', onPointerMove);
      domEl.addEventListener('pointerup', onPointerUp);
      domEl.addEventListener('pointercancel', onPointerUp);
      domEl.addEventListener('wheel', onWheel, { passive: false });

      cleanupFn = () => {
        domEl.removeEventListener('pointerdown', onPointerDown);
        domEl.removeEventListener('pointermove', onPointerMove);
        domEl.removeEventListener('pointerup', onPointerUp);
        domEl.removeEventListener('pointercancel', onPointerUp);
        domEl.removeEventListener('wheel', onWheel);
      };
    },
    dispose: () => {
      if (cleanupFn) cleanupFn();
    }
  };
}
