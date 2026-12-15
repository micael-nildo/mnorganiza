import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Box, ChevronDown, ChevronUp, RotateCcw, Upload, Grid } from 'lucide-react';

export type PresetModelKey = 'casa' | 'empresa' | 'rc_plane' | 'car' | 'rocket' | 'satellite' | 'moto';

interface Viewer3DProps {
  preset?: PresetModelKey;
  heightClass?: string;
  title?: string;
  accentColor?: string;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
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

/**
 * Builds composite 5-12 part procedural 3D subjects (never single primitives)
 * pivoted at bottom-center flush with y=0.
 */
function buildProceduralPreset(
  preset: PresetModelKey,
  isSoftwareGl: boolean,
  accentColor = '#dc2626',
): THREE.Group {
  const group = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.12,
    metalness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.85,
    transparent: true,
    opacity: isSoftwareGl ? 0.42 : 0.9,
    clearcoat: 1.0,
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45 });
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.22, metalness: 0.88 });
  const accentRed = new THREE.MeshStandardMaterial({
    name: 'vehicleAccent',
    color: new THREE.Color(accentColor),
    roughness: 0.3,
    metalness: 0.35,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb47846, roughness: 0.72, metalness: 0.05 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82, metalness: 0.05 });

  if (preset === 'casa' || preset === 'empresa') {
    const isStudio = preset === 'empresa';
    // Ground plinth
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 3.4), concreteMat);
    slab.position.set(0, 0.08, 0);
    group.add(slab);
    // Main lower volume
    const lower = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.25, 2.5), isStudio ? woodMat : concreteMat);
    lower.position.set(-0.2, 0.78, 0);
    group.add(lower);
    // Glass curtain facade
    const facade = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 0.08), glassMat);
    facade.position.set(-0.2, 0.78, 1.27);
    group.add(facade);
    // Cantilevered upper volume
    const upper = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.1, 2.1), concreteMat);
    upper.position.set(0.45, 1.95, 0.1);
    group.add(upper);
    // Cedar louvers (6 slats)
    for (let i = 0; i < 6; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.16), woodMat);
      slat.position.set(-0.6 + i * 0.24, 1.95, 1.18);
      group.add(slat);
    }
    // Roof parapet trim
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.1, 2.25), carbonMat);
    roof.position.set(0.45, 2.55, 0.1);
    group.add(roof);
  } else if (preset === 'rocket') {
    // Vertical Mojave Sphinx composite rocket (nosecone, airframe, avionics band, 4 fins, nozzle)
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.2, 24), carbonMat);
    body.position.set(0, 1.95, 0);
    group.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 24), alumMat);
    nose.position.set(0, 4.02, 0);
    group.add(nose);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.248, 0.18, 24), accentRed);
    band.position.set(0, 2.85, 0);
    group.add(band);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.35, 24), alumMat);
    nozzle.position.set(0, 0.18, 0);
    group.add(nozzle);
    // 4 swept fins
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(0.48, -0.15);
    finShape.lineTo(0.48, 0.28);
    finShape.lineTo(0, 0.72);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 });
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(finGeo, alumMat);
      const angle = (i * Math.PI) / 2;
      fin.position.set(Math.cos(angle) * 0.22, 0.45, Math.sin(angle) * 0.22);
      fin.rotation.y = -angle;
      group.add(fin);
    }
    group.scale.setScalar(0.85);
  } else if (preset === 'rc_plane') {
    // High-wing RC aircraft
    const fuselage = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 2.8), woodMat);
    fuselage.position.set(0, 0.65, 0);
    group.add(fuselage);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.11, 0.68), accentRed);
    wing.position.set(0, 0.88, -0.15);
    group.add(wing);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.32), woodMat);
    hStab.position.set(0, 0.76, 1.25);
    group.add(hStab);
    const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.36), accentRed);
    vStab.position.set(0, 1.04, 1.22);
    group.add(vStab);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.25, 16), alumMat);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.set(0, 0.65, -1.52);
    group.add(spinner);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.03), carbonMat);
    prop.position.set(0, 0.65, -1.44);
    group.add(prop);
    // Landing gear wheels
    for (const side of [-0.42, 0.42]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 18), carbonMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side, 0.16, -0.55);
      group.add(wheel);
    }
  } else if (preset === 'satellite') {
    // CubeSat 1U with deployable solar arrays & antenna
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), alumMat);
    frame.position.set(0, 1.05, 0);
    group.add(frame);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), carbonMat);
    core.position.set(0, 1.05, 0);
    group.add(core);
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.2, metalness: 0.65 });
    for (const side of [-1.4, 1.4]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.92), solarMat);
      panel.position.set(side, 1.05, 0);
      group.add(panel);
    }
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 20), glassMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 1.05, 0.62);
    group.add(lens);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 8), alumMat);
    ant.position.set(0.35, 2.05, 0.35);
    group.add(ant);
  } else if (preset === 'car') {
    // Formula Student EV
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 3.1), carbonMat);
    tub.position.set(0, 0.48, 0);
    group.add(tub);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 1.1), accentRed);
    nose.position.set(0, 0.42, -1.75);
    group.add(nose);
    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.06, 0.42), accentRed);
    frontWing.position.set(0, 0.2, -2.18);
    group.add(frontWing);
    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.45), accentRed);
    rearWing.position.set(0, 1.18, 1.38);
    group.add(rearWing);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 12, 24, Math.PI), alumMat);
    hoop.position.set(0, 0.72, 0.2);
    group.add(hoop);
    for (const [x, z] of [[-0.82, -1.15], [0.82, -1.15], [-0.84, 1.15], [0.84, 1.15]]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.28, 20), carbonMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(x, 0.32, z);
      group.add(tire);
    }
  } else {
    // Moto trellis prototype
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.55, 1.35), accentRed);
    chassis.position.set(0, 0.85, 0);
    group.add(chassis);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.75), carbonMat);
    tank.position.set(0, 1.18, -0.2);
    group.add(tank);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 1.05, 14), alumMat);
    fork.rotation.x = -0.42; // 24 deg rake
    fork.position.set(0, 0.85, -0.82);
    group.add(fork);
    for (const z of [-1.05, 1.05]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 14, 24), carbonMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(0, 0.46, z);
      group.add(wheel);
    }
  }

  return group;
}

export const Viewer3D: React.FC<Viewer3DProps> = ({
  preset = 'casa',
  heightClass = 'h-80',
  title = 'Visualizador 3D Interativo',
  accentColor,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const isSoftRef = useRef<boolean>(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    isSoftRef.current = isSoftwareGl;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 12, 32);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(4.2, 2.8, 4.8);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm/cool 3-point studio lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.95);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    // Ground technical grid + subtle contact plane
    const grid = new THREE.GridHelper(16, 24, 0x475569, 0x1e293b);
    grid.position.y = 0.005;
    scene.add(grid);

    const contactPlane = new THREE.Mesh(
      new THREE.CircleGeometry(3.6, 32),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.015;
    scene.add(contactPlane);

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);
    modelRootRef.current = modelRoot;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.0, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 18;
    controls.update();
    controlsRef.current = controls;

    // On-demand render scheduler (software-WebGL safe)
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 60);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 60);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);

    // Build initial preset
    modelRoot.add(buildProceduralPreset(preset, isSoftwareGl, accentColor));
    requestRender();

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [preset]);

  // Toggle wireframe cleanly
  useEffect(() => {
    const root = modelRootRef.current;
    if (!root) return;
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if ('wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = wireframe;
          }
        });
      }
    });
    requestRenderRef.current?.();
  }, [wireframe]);

  // Update 3D accent color dynamically without tearing down the WebGLRenderer
  useEffect(() => {
    const root = modelRootRef.current;
    if (!root || !accentColor) return;
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m.name === 'vehicleAccent' && 'color' in m) {
            (m as THREE.MeshStandardMaterial).color.set(accentColor);
          }
        });
      }
    });
    requestRenderRef.current?.();
  }, [accentColor]);

  const handleCameraPreset = (pos: [number, number, number]) => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(...pos);
    controlsRef.current.target.set(0, 1.0, 0);
    controlsRef.current.update();
    requestRenderRef.current?.();
  };

  const handleGlbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !modelRootRef.current) return;
    const url = URL.createObjectURL(file);
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        const root = modelRootRef.current!;
        root.clear();
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.8 / maxDim;
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        root.add(model);
        setLoadedFileName(file.name);
        URL.revokeObjectURL(url);
        requestRenderRef.current?.();
      },
      undefined,
      () => {
        URL.revokeObjectURL(url);
      },
    );
  };

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950`}>
      <div ref={mountRef} className="w-full h-full" data-testid="threejs-viewport" />

      {/* Top-left minimal spec label (solid dark bg, no backdrop-filter over WebGL) */}
      <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 text-xs text-slate-100 flex items-center gap-2 pointer-events-none">
        <Box className="w-3.5 h-3.5 text-indigo-400" />
        <span className="font-medium">{loadedFileName ? loadedFileName : title}</span>
      </div>

      {/* Collapsible bottom control dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[94%] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="px-3 py-1 rounded-t-lg bg-slate-900/95 border border-b-0 border-slate-700 text-[11px] font-medium text-slate-200 flex items-center gap-1 hover:bg-slate-800"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          {dockOpen ? 'Ocultar Controles 3D' : 'Mostrar Controles 3D'}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900/95 border border-slate-700 text-xs text-slate-100 shadow-lg">
            <button
              type="button"
              onClick={() => handleCameraPreset([4.2, 2.8, 4.8])}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 whitespace-nowrap"
            >
              Perspectiva
            </button>
            <button
              type="button"
              onClick={() => handleCameraPreset([0, 6.2, 0.01])}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 whitespace-nowrap"
            >
              Topo
            </button>
            <button
              type="button"
              onClick={() => handleCameraPreset([5.2, 1.4, 0])}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 whitespace-nowrap"
            >
              Lateral
            </button>
            <button
              type="button"
              onClick={() => setWireframe((w) => !w)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded whitespace-nowrap ${
                wireframe ? 'bg-indigo-600 text-white' : 'bg-slate-800 hover:bg-slate-700'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Wireframe
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Carregar .GLB
            </button>
            <button
              type="button"
              onClick={() => handleCameraPreset([4.2, 2.8, 4.8])}
              aria-label="Resetar câmera 3D"
              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf"
              onChange={handleGlbUpload}
              className="hidden"
            />
          </div>
        )}
      </div>
    </div>
  );
};
