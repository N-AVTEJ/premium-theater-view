'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SEAT_TIER_SPECS, SeatTierSpec } from '@/lib/design-tokens';
import { Maximize2, Minimize2, ChevronDown, ChevronUp, RotateCcw, Sparkles, Eye } from 'lucide-react';

// Module-scope pre-allocated scratch math helpers (Zero GC in render loop)
const _desiredCamPos = new THREE.Vector3(2.35, 1.65, 2.75);
const _desiredLookAt = new THREE.Vector3(0, 0.62, 0);
const _currentLookAt = new THREE.Vector3(0, 0.62, 0);

type CameraPresetId = 'three-quarter' | 'profile-recline' | 'brass-detail' | 'stage-axis';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'three-quarter',
    label: '3/4 Architectural',
    position: [2.25, 1.55, 2.65],
    target: [0, 0.62, 0],
  },
  {
    id: 'profile-recline',
    label: 'Ergonomic Profile',
    position: [2.85, 1.1, 0.25],
    target: [0, 0.6, 0.05],
  },
  {
    id: 'brass-detail',
    label: 'Brass Trim & Armrest',
    position: [1.25, 1.15, 1.35],
    target: [0.42, 0.68, 0.15],
  },
  {
    id: 'stage-axis',
    label: 'Sightline Front',
    position: [0.0, 1.35, 2.95],
    target: [0, 0.65, 0],
  },
];

/**
 * Generates a procedural tileable diamond-tuft & velvet weave bump map on HTML5 Canvas.
 */
function createProceduralVelvetBumpMap(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);

    // Fine textile micro-grain
    for (let y = 0; y < 256; y += 2) {
      for (let x = 0; x < 256; x += 2) {
        const wave = Math.sin(x * 0.35) * Math.cos(y * 0.35) * 18;
        const val = Math.max(0, Math.min(255, Math.round(128 + wave)));
        ctx.fillStyle = `rgb(${val},${val},${val})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Subtle diamond stitch channels
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 2;
    const step = 64;
    for (let i = -256; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i + 256, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/**
 * Generates a procedural brushed directional metal roughness/bump texture.
 */
function createProceduralBrushedBrassMap(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#7a7a7a';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const streak = Math.round(120 + Math.sin(y * 0.9) * 16 + Math.cos(y * 2.3) * 10);
      ctx.fillStyle = `rgb(${streak},${streak},${streak})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/**
 * Generates a soft radial contact shadow CanvasTexture for grounded figure-ground separation.
 */
function createRadialContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

interface TheaterSeat3DSpecimenProps {
  activeTierId: SeatTierSpec['id'];
  onSelectTier: (id: SeatTierSpec['id']) => void;
}

export default function TheaterSeat3DSpecimen({
  activeTierId,
  onSelectTier,
}: TheaterSeat3DSpecimenProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreenAtelier, setIsFullscreenAtelier] = useState(false);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [activeCameraPreset, setActiveCameraPreset] = useState<CameraPresetId>('three-quarter');
  const [explodedFactor, setExplodedFactor] = useState<number>(0);
  const [spotlightIntensity, setSpotlightIntensity] = useState<number>(1.0);

  // Refs to communicate React UI state changes into the stable WebGL closure without re-creating the canvas
  const stateRef = useRef({
    tierId: activeTierId,
    explodedTarget: 0,
    explodedCurrent: 0,
    spotlightTarget: 1.0,
    cameraTransitionActive: false,
  });

  const requestRenderRef = useRef<(() => void) | null>(null);
  const updateTierMaterialsRef = useRef<((tier: SeatTierSpec) => void) | null>(null);
  const triggerCameraPresetRef = useRef<((preset: CameraPreset) => void) | null>(null);

  // Sync activeTierId prop into 3D scene materials on change
  useEffect(() => {
    stateRef.current.tierId = activeTierId;
    const spec = SEAT_TIER_SPECS.find((t) => t.id === activeTierId) || SEAT_TIER_SPECS[3];
    if (updateTierMaterialsRef.current) {
      updateTierMaterialsRef.current(spec);
    }
    if (requestRenderRef.current) {
      requestRenderRef.current();
    }
  }, [activeTierId]);

  // Keyboard shortcut 'H' to toggle collapsible bottom dock, 'Escape' to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        if (
          document.activeElement?.tagName !== 'INPUT' &&
          document.activeElement?.tagName !== 'TEXTAREA'
        ) {
          setIsDockCollapsed((prev) => !prev);
        }
      } else if (e.key === 'Escape' && isFullscreenAtelier) {
        setIsFullscreenAtelier(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreenAtelier]);

  // Trigger resize when toggling full-bleed 100vw x 100vh mode
  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
      if (requestRenderRef.current) {
        requestRenderRef.current();
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [isFullscreenAtelier]);

  // Stable WebGL initialization (runs once on mount)
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // 1. Software-WebGL Guard
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0908);
    scene.fog = new THREE.FogExp2(0x0a0908, 0.075);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(2.25, 1.55, 2.65);

    // 2. Mandatory Studio Environment Reflection (RoomEnvironment + PMREMGenerator)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 3. Warm/Cool Color-Temperature Studio Lighting Rig (<= 3 lights, 1 shadow caster)
    // Cool sky / warm ground HemisphereLight fill
    const hemiLight = new THREE.HemisphereLight(0x8a95a8, 0x241914, 0.65);
    hemiLight.position.set(0, 6, 0);
    scene.add(hemiLight);

    // Warm Stage Spotlight Key Light (#FFDFA0) with tight orthographic shadow frustum
    const keyLight = new THREE.DirectionalLight(0xffdfa0, 2.6);
    keyLight.position.set(2.6, 4.4, 2.8);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      const d = 2.4;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Warm Cast Brass Rim / Backlight to sculpt velvet shoulders and brass piping
    const rimLight = new THREE.DirectionalLight(0xc9a24b, 1.35);
    rimLight.position.set(-2.5, 2.8, -2.6);
    scene.add(rimLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const velvetBumpMap = createProceduralVelvetBumpMap(maxAniso);
    const brushedBrassMap = createProceduralBrushedBrassMap(maxAniso);
    const contactShadowTex = createRadialContactShadowTexture();

    // Shared PBR Materials
    const initialSpec =
      SEAT_TIER_SPECS.find((t) => t.id === stateRef.current.tierId) || SEAT_TIER_SPECS[3];

    const upholsteryMat = new THREE.MeshPhysicalMaterial({
      color: initialSpec.pbrConfig.PrimaryColor,
      roughness: initialSpec.pbrConfig.UpholsteryRoughness,
      metalness: 0.04,
      envMapIntensity: 0.32,
      bumpMap: velvetBumpMap,
      bumpScale: 0.022,
      sheen: initialSpec.pbrConfig.Sheen,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(initialSpec.pbrConfig.PrimaryColor).lerp(
        new THREE.Color(0xc9a24b),
        0.25
      ),
    });

    const brassTrimMat = new THREE.MeshPhysicalMaterial({
      color: initialSpec.pbrConfig.TrimColor,
      metalness: initialSpec.pbrConfig.TrimMetalness,
      roughness: initialSpec.pbrConfig.TrimRoughness,
      envMapIntensity: 1.35,
      roughnessMap: brushedBrassMap,
      bumpMap: brushedBrassMap,
      bumpScale: 0.006,
      anisotropy: 0.8,
      anisotropyRotation: Math.PI / 4,
      clearcoat: 0.25,
      clearcoatRoughness: 0.2,
    });

    // Ebonized Walnut Shell Material (distinct roughness/metalness contrast >= 0.25)
    const walnutShellMat = new THREE.MeshStandardMaterial({
      color: 0x1b1410,
      roughness: 0.42,
      metalness: 0.12,
      bumpMap: brushedBrassMap,
      bumpScale: 0.008,
    });

    // Proscenium Stage Plinth & Floor Material
    const stagePlinthMat = new THREE.MeshStandardMaterial({
      color: 0x12100e,
      roughness: 0.55,
      metalness: 0.18,
    });

    // Background Acoustic Velvet Curtain Pleats (InstancedMesh > 20 repeated elements)
    const curtainPleatMat = new THREE.MeshPhysicalMaterial({
      color: 0x470911,
      roughness: 0.88,
      metalness: 0.04,
      sheen: 0.85,
      sheenColor: new THREE.Color(0xc9a24b),
      sheenRoughness: 0.6,
    });

    // ========================================================================
    // 4. COMPOSITE 11-PART PROCEDURAL LUXURY THEATER SEAT & STAGE (THREE.Group)
    // Grounded at bottom-center (y = 0)
    // ========================================================================
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Architectural Stage Floor Plinth (y = -0.06..0)
    const plinthGeo = new THREE.CylinderGeometry(1.55, 1.65, 0.08, 48);
    const plinthMesh = new THREE.Mesh(plinthGeo, stagePlinthMat);
    plinthMesh.position.set(0, -0.04, 0);
    plinthMesh.receiveShadow = true;
    rootGroup.add(plinthMesh);

    // Outer Brass Stage Inlay Ring (offset by +0.02 on Y to prevent coplanar Z-fighting)
    const stageRingGeo = new THREE.RingGeometry(1.42, 1.47, 64);
    stageRingGeo.rotateX(-Math.PI / 2);
    const stageRingMat = brassTrimMat.clone();
    stageRingMat.polygonOffset = true;
    stageRingMat.polygonOffsetFactor = -1;
    stageRingMat.polygonOffsetUnits = -1;
    const stageRingMesh = new THREE.Mesh(stageRingGeo, stageRingMat);
    stageRingMesh.position.set(0, 0.005, 0);
    rootGroup.add(stageRingMesh);

    // Radial Contact Shadow Disc beneath the armchair (y = 0.003)
    const shadowGeo = new THREE.CircleGeometry(1.15, 32);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.position.set(0, 0.003, 0.05);
    rootGroup.add(shadowDisc);

    // Background Curved Acoustic Curtain (24 pleats using THREE.InstancedMesh)
    const pleatCount = 24;
    const pleatGeo = new THREE.CylinderGeometry(0.085, 0.095, 2.2, 16);
    const curtainInstanced = new THREE.InstancedMesh(pleatGeo, curtainPleatMat, pleatCount);
    const dummy = new THREE.Object3D();
    const tintColor = new THREE.Color();
    for (let i = 0; i < pleatCount; i++) {
      const t = (i / (pleatCount - 1)) * 2 - 1; // -1 to 1
      const angle = t * 0.85;
      const radius = 1.95;
      dummy.position.set(Math.sin(angle) * radius, 1.05, -Math.cos(angle) * radius + 0.35);
      const scaleVar = 1 + Math.sin(i * 1.7) * 0.08;
      dummy.scale.set(scaleVar, 1, scaleVar);
      dummy.updateMatrix();
      curtainInstanced.setMatrixAt(i, dummy.matrix);

      // Subtle per-instance color tint variation
      const shade = 0.88 + Math.cos(i * 1.3) * 0.12;
      tintColor.setRGB(0.42 * shade, 0.05 * shade, 0.09 * shade);
      curtainInstanced.setColorAt(i, tintColor);
    }
    curtainInstanced.instanceMatrix.needsUpdate = true;
    if (curtainInstanced.instanceColor) curtainInstanced.instanceColor.needsUpdate = true;
    curtainInstanced.computeBoundingSphere();
    rootGroup.add(curtainInstanced);

    // SOVEREIGN THEATER ARMCHAIR COMPOSITE GROUP (10 distinct anatomical parts)
    const chairGroup = new THREE.Group();
    rootGroup.add(chairGroup);

    // Part 1: Turned Cast-Brass Pedestal Column & Flared Foot (LatheGeometry, flush at y=0)
    const lathePoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.4, 0.035),
      new THREE.Vector2(0.22, 0.08),
      new THREE.Vector2(0.12, 0.14),
      new THREE.Vector2(0.11, 0.34),
      new THREE.Vector2(0.28, 0.38),
      new THREE.Vector2(0.0, 0.38),
    ];
    const pedestalGeo = new THREE.LatheGeometry(lathePoints, 32);
    const pedestalMesh = new THREE.Mesh(pedestalGeo, brassTrimMat);
    pedestalMesh.castShadow = !isSoftwareGl;
    pedestalMesh.receiveShadow = true;
    chairGroup.add(pedestalMesh);

    // Part 2: Ebonized Walnut Under-Seat Structural Cradle (ExtrudeGeometry with bevels)
    const cradleShape = new THREE.Shape();
    cradleShape.moveTo(-0.42, -0.36);
    cradleShape.lineTo(0.42, -0.36);
    cradleShape.quadraticCurveTo(0.48, 0, 0.42, 0.38);
    cradleShape.lineTo(-0.42, 0.38);
    cradleShape.quadraticCurveTo(-0.48, 0, -0.42, -0.36);

    const cradleGeo = new THREE.ExtrudeGeometry(cradleShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    });
    cradleGeo.rotateX(Math.PI / 2);
    const cradleMesh = new THREE.Mesh(cradleGeo, walnutShellMat);
    cradleMesh.position.set(0, 0.42, 0.02);
    cradleMesh.castShadow = !isSoftwareGl;
    chairGroup.add(cradleMesh);

    // Part 3: Deep Ergonomic Tufted Seat Cushion (Beveled ExtrudeGeometry)
    const cushionShape = new THREE.Shape();
    cushionShape.moveTo(-0.38, -0.33);
    cushionShape.lineTo(0.38, -0.33);
    cushionShape.quadraticCurveTo(0.43, 0.02, 0.38, 0.36);
    cushionShape.lineTo(-0.38, 0.36);
    cushionShape.quadraticCurveTo(-0.43, 0.02, -0.38, -0.33);

    const cushionGeo = new THREE.ExtrudeGeometry(cushionShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 1,
      bevelSize: 0.045,
      bevelThickness: 0.045,
    });
    cushionGeo.rotateX(Math.PI / 2);
    const seatCushionMesh = new THREE.Mesh(cushionGeo, upholsteryMat);
    seatCushionMesh.position.set(0, 0.56, 0.04);
    seatCushionMesh.castShadow = !isSoftwareGl;
    seatCushionMesh.receiveShadow = true;
    chairGroup.add(seatCushionMesh);

    // Part 4: Curved Walnut Rear Backrest Shell
    const backShellShape = new THREE.Shape();
    backShellShape.moveTo(-0.41, 0);
    backShellShape.lineTo(0.41, 0);
    backShellShape.lineTo(0.38, 0.78);
    backShellShape.quadraticCurveTo(0, 0.92, -0.38, 0.78);
    backShellShape.closePath();

    const backShellGeo = new THREE.ExtrudeGeometry(backShellShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    });
    const backShellMesh = new THREE.Mesh(backShellGeo, walnutShellMat);
    backShellMesh.position.set(0, 0.48, -0.38);
    backShellMesh.rotation.x = -0.18;
    backShellMesh.castShadow = !isSoftwareGl;
    chairGroup.add(backShellMesh);

    // Part 5: Plush Scalloped Tufted Velvet Backrest Cushion & Headrest Bolster
    const backPadShape = new THREE.Shape();
    backPadShape.moveTo(-0.36, 0.04);
    backPadShape.lineTo(0.36, 0.04);
    backPadShape.lineTo(0.34, 0.74);
    backPadShape.quadraticCurveTo(0, 0.86, -0.34, 0.74);
    backPadShape.closePath();

    const backPadGeo = new THREE.ExtrudeGeometry(backPadShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.04,
    });
    const backPadMesh = new THREE.Mesh(backPadGeo, upholsteryMat);
    backPadMesh.position.set(0, 0.5, -0.3);
    backPadMesh.rotation.x = -0.18;
    backPadMesh.castShadow = !isSoftwareGl;
    backPadMesh.receiveShadow = true;
    chairGroup.add(backPadMesh);

    // Part 6: Integrated Acoustic Headrest Pillow
    const headrestGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.52, 24);
    headrestGeo.rotateZ(Math.PI / 2);
    const headrestMesh = new THREE.Mesh(headrestGeo, upholsteryMat);
    headrestMesh.position.set(0, 1.18, -0.35);
    headrestMesh.castShadow = !isSoftwareGl;
    chairGroup.add(headrestMesh);

    // Part 7 & 8: Left & Right Architectural Winged Armrests with Upholstered Pads
    const armShape = new THREE.Shape();
    armShape.moveTo(-0.36, 0.0);
    armShape.lineTo(0.38, 0.0);
    armShape.quadraticCurveTo(0.44, 0.18, 0.36, 0.32);
    armShape.lineTo(-0.38, 0.38);
    armShape.closePath();

    const armGeo = new THREE.ExtrudeGeometry(armShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    armGeo.rotateY(Math.PI / 2);

    const leftArmGroup = new THREE.Group();
    const leftArmPanel = new THREE.Mesh(armGeo, upholsteryMat);
    leftArmPanel.position.set(-0.49, 0.42, 0.02);
    leftArmPanel.castShadow = !isSoftwareGl;
    leftArmGroup.add(leftArmPanel);

    const rightArmGroup = new THREE.Group();
    const rightArmPanel = new THREE.Mesh(armGeo, upholsteryMat);
    rightArmPanel.position.set(0.41, 0.42, 0.02);
    rightArmPanel.castShadow = !isSoftwareGl;
    rightArmGroup.add(rightArmPanel);

    chairGroup.add(leftArmGroup);
    chairGroup.add(rightArmGroup);

    // Part 9: Continuous Cast-Brass Perimeter Piping & Sightline Bezel (TubeGeometry)
    const brassCurvePoints = [
      new THREE.Vector3(-0.46, 0.44, 0.42),
      new THREE.Vector3(-0.46, 0.78, 0.38),
      new THREE.Vector3(-0.44, 0.82, -0.32),
      new THREE.Vector3(-0.39, 1.28, -0.45),
      new THREE.Vector3(0.0, 1.36, -0.47),
      new THREE.Vector3(0.39, 1.28, -0.45),
      new THREE.Vector3(0.44, 0.82, -0.32),
      new THREE.Vector3(0.46, 0.78, 0.38),
      new THREE.Vector3(0.46, 0.44, 0.42),
    ];
    const pipingCurve = new THREE.CatmullRomCurve3(brassCurvePoints, false, 'catmullrom', 0.25);
    const pipingGeo = new THREE.TubeGeometry(pipingCurve, 64, 0.022, 16, false);
    const pipingMesh = new THREE.Mesh(pipingGeo, brassTrimMat);
    pipingMesh.castShadow = !isSoftwareGl;
    chairGroup.add(pipingMesh);

    // Part 10: Cantilevered Turned-Brass Sommelier Champagne Coaster & Numbered Seat Medallion
    const coasterPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.095, 0.0),
      new THREE.Vector2(0.105, 0.015),
      new THREE.Vector2(0.105, 0.045),
      new THREE.Vector2(0.088, 0.045),
      new THREE.Vector2(0.088, 0.015),
      new THREE.Vector2(0.0, 0.015),
    ];
    const coasterGeo = new THREE.LatheGeometry(coasterPoints, 28);
    const coasterMesh = new THREE.Mesh(coasterGeo, brassTrimMat);
    coasterMesh.position.set(0.51, 0.78, 0.42);
    coasterMesh.castShadow = !isSoftwareGl;
    chairGroup.add(coasterMesh);

    // Articulated Footrest Ottoman (Part 11)
    const ottomanGeo = new THREE.ExtrudeGeometry(
      (() => {
        const s = new THREE.Shape();
        s.moveTo(-0.32, -0.14);
        s.lineTo(0.32, -0.14);
        s.lineTo(0.32, 0.14);
        s.lineTo(-0.32, 0.14);
        s.closePath();
        return s;
      })(),
      {
        depth: 0.06,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.025,
        bevelThickness: 0.025,
      }
    );
    ottomanGeo.rotateX(Math.PI / 2);
    const ottomanMesh = new THREE.Mesh(ottomanGeo, upholsteryMat);
    ottomanMesh.position.set(0, 0.34, 0.56);
    ottomanMesh.rotation.x = 0.42;
    ottomanMesh.castShadow = !isSoftwareGl;
    chairGroup.add(ottomanMesh);

    // Store base local coordinates for smooth exploded-view inspection
    const basePositions = {
      seatCushionY: seatCushionMesh.position.y,
      backPadZ: backPadMesh.position.z,
      backShellZ: backShellMesh.position.z,
      headrestY: headrestMesh.position.y,
      leftArmX: leftArmGroup.position.x,
      rightArmX: rightArmGroup.position.x,
      pipingY: pipingMesh.position.y,
      ottomanZ: ottomanMesh.position.z,
      coasterX: coasterMesh.position.x,
    };

    // OrbitControls Setup
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.62, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.15;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03; // Never dip below floor level
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 5. Render on Demand & Software-WebGL Pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isDisposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (isDisposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyExplodedOffsets(factor: number) {
      seatCushionMesh.position.y = basePositions.seatCushionY + factor * 0.24;
      backPadMesh.position.z = basePositions.backPadZ + factor * 0.14;
      backShellMesh.position.z = basePositions.backShellZ - factor * 0.22;
      headrestMesh.position.y = basePositions.headrestY + factor * 0.26;
      leftArmGroup.position.x = basePositions.leftArmX - factor * 0.28;
      rightArmGroup.position.x = basePositions.rightArmX + factor * 0.28;
      pipingMesh.position.y = basePositions.pipingY + factor * 0.34;
      ottomanMesh.position.z = basePositions.ottomanZ + factor * 0.25;
      coasterMesh.position.x = basePositions.coasterX + factor * 0.32;
    }

    function requestRender() {
      if (isDisposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (isDisposed) return;
        renderDirty = false;
        const dt = Math.min(clock.getDelta(), 0.1);
        const alpha = isSoftwareGl ? 1 : 1 - Math.exp(-9 * dt);

        // Smoothly damp exploded view separation
        const expDiff = Math.abs(stateRef.current.explodedTarget - stateRef.current.explodedCurrent);
        if (expDiff > 0.002) {
          stateRef.current.explodedCurrent = THREE.MathUtils.lerp(
            stateRef.current.explodedCurrent,
            stateRef.current.explodedTarget,
            alpha
          );
          applyExplodedOffsets(stateRef.current.explodedCurrent);
          renderDirty = true;
        } else if (expDiff > 0) {
          stateRef.current.explodedCurrent = stateRef.current.explodedTarget;
          applyExplodedOffsets(stateRef.current.explodedCurrent);
        }

        // Smoothly damp spotlight intensity
        const targetKeyIntensity = 2.6 * stateRef.current.spotlightTarget;
        if (Math.abs(keyLight.intensity - targetKeyIntensity) > 0.01) {
          keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, targetKeyIntensity, alpha);
          renderDirty = true;
        }

        // Smoothly damp scripted camera preset transitions
        if (stateRef.current.cameraTransitionActive) {
          camera.position.lerp(_desiredCamPos, alpha);
          _currentLookAt.lerp(_desiredLookAt, alpha);
          controls.target.copy(_currentLookAt);
          if (
            camera.position.distanceTo(_desiredCamPos) < 0.01 &&
            _currentLookAt.distanceTo(_desiredLookAt) < 0.01
          ) {
            camera.position.copy(_desiredCamPos);
            controls.target.copy(_desiredLookAt);
            stateRef.current.cameraTransitionActive = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !isDisposed) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;

    // Expose live PBR material updater for seat-tier selection
    updateTierMaterialsRef.current = (spec: SeatTierSpec) => {
      upholsteryMat.color.setHex(spec.pbrConfig.PrimaryColor);
      upholsteryMat.roughness = spec.pbrConfig.UpholsteryRoughness;
      upholsteryMat.sheen = spec.pbrConfig.Sheen;
      upholsteryMat.sheenColor
        .setHex(spec.pbrConfig.PrimaryColor)
        .lerp(new THREE.Color(0xc9a24b), 0.25);
      upholsteryMat.needsUpdate = true;

      brassTrimMat.color.setHex(spec.pbrConfig.TrimColor);
      brassTrimMat.metalness = spec.pbrConfig.TrimMetalness;
      brassTrimMat.roughness = spec.pbrConfig.TrimRoughness;
      brassTrimMat.needsUpdate = true;

      stageRingMat.color.setHex(spec.pbrConfig.TrimColor);
      stageRingMat.needsUpdate = true;
    };

    // Expose camera preset transition trigger
    triggerCameraPresetRef.current = (preset: CameraPreset) => {
      _desiredCamPos.set(...preset.position);
      _desiredLookAt.set(...preset.target);
      _currentLookAt.copy(controls.target);
      stateRef.current.cameraTransitionActive = true;
      requestRender();
    };

    // Cancel scripted camera transition when user interacts manually
    const onControlStart = () => {
      stateRef.current.cameraTransitionActive = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Handle container resize cleanly
    const handleResize = () => {
      if (!container || isDisposed) return;
      const newW = container.clientWidth || 960;
      const newH = container.clientHeight || 540;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    // WebGL Context Loss Safety
    const domCanvas = renderer.domElement;
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      requestRender();
    };
    domCanvas.addEventListener('webglcontextlost', onContextLost);
    domCanvas.addEventListener('webglcontextrestored', onContextRestored);

    // Initial render
    requestRender();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      domCanvas.removeEventListener('webglcontextlost', onContextLost);
      domCanvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      velvetBumpMap.dispose();
      brushedBrassMap.dispose();
      contactShadowTex.dispose();
      upholsteryMat.dispose();
      brassTrimMat.dispose();
      stageRingMat.dispose();
      walnutShellMat.dispose();
      stagePlinthMat.dispose();
      curtainPleatMat.dispose();
      renderer.dispose();
    };
  }, []);

  const currentTier =
    SEAT_TIER_SPECS.find((t) => t.id === activeTierId) || SEAT_TIER_SPECS[3];

  const handleExplodedChange = (val: number) => {
    setExplodedFactor(val);
    stateRef.current.explodedTarget = val;
    if (requestRenderRef.current) {
      requestRenderRef.current();
    }
  };

  const handleSpotlightChange = (val: number) => {
    setSpotlightIntensity(val);
    stateRef.current.spotlightTarget = val;
    if (requestRenderRef.current) {
      requestRenderRef.current();
    }
  };

  const handleSelectCameraPreset = (preset: CameraPreset) => {
    setActiveCameraPreset(preset.id);
    if (triggerCameraPresetRef.current) {
      triggerCameraPresetRef.current(preset);
    }
  };

  return (
    <div
      className={
        isFullscreenAtelier
          ? 'fixed inset-0 z-50 w-screen h-screen bg-[#0A0908]'
          : 'relative w-full h-[560px] lg:h-[620px] bg-[#0A0908] border border-[rgba(201,162,75,0.28)] overflow-hidden'
      }
      data-testid="theater-3d-specimen"
      data-active-tier={activeTierId}
    >
      {/* Dedicated WebGL Mount Container (100% unobstructed center, outside React HUD siblings) */}
      <div
        ref={canvasMountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Architectural Theater Seat and Stage Material Specimen"
      />

      {/* Minimal Top-Left Spec Plaque (No backdrop-filter over WebGL; solid rgba surface) */}
      <div
        className="absolute top-4 left-4 z-10 pointer-events-auto px-4 py-3 border border-[rgba(201,162,75,0.32)]"
        style={{ backgroundColor: 'rgba(10, 9, 8, 0.92)' }}
      >
        <div className="flex items-center gap-2 text-xs tracking-widest uppercase text-[#A69E8E]">
          <span>3D PBR Material Atelier</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-token text-[#C9A24B]">{currentTier.cssVar}</span>
        </div>
        <div className="mt-1 flex items-baseline gap-3">
          <span className="font-display-token text-lg font-medium text-[#EDE6D6]">
            {currentTier.name}
          </span>
          <span className="font-mono-token text-xs text-[#C9A24B]">
            {currentTier.primaryHex} / {currentTier.trimHex}
          </span>
        </div>
      </div>

      {/* Top-Right Fullscreen Viewport Toggle Button */}
      <div className="absolute top-4 right-4 z-10 pointer-events-auto">
        <button
          type="button"
          onClick={() => setIsFullscreenAtelier((prev) => !prev)}
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium tracking-wider uppercase text-[#EDE6D6] border border-[rgba(201,162,75,0.4)] hover:border-[#C9A24B] transition-colors whitespace-nowrap shrink-0"
          style={{ backgroundColor: 'rgba(18, 16, 14, 0.94)' }}
        >
          {isFullscreenAtelier ? (
            <>
              <Minimize2 className="w-3.5 h-3.5 text-[#C9A24B]" />
              <span>Exit Full Viewport</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5 text-[#C9A24B]" />
              <span>Expand 100vw × 100vh Atelier</span>
            </>
          )}
        </button>
      </div>

      {/* Collapsible Unified Bottom Control Dock (<= 15% viewport footprint, solid rgba surface) */}
      <div
        className="
          absolute bottom-4 left-0 right-0 mx-auto z-10
          w-[94%] max-w-[920px] pointer-events-auto
          transition-transform duration-200
        "
        style={{
          transform: isDockCollapsed ? 'translateY(calc(100% - 34px))' : 'translateY(0)',
        }}
      >
        {/* Collapse / Expand Zen Mode Handle */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setIsDockCollapsed((prev) => !prev)}
            aria-expanded={!isDockCollapsed}
            className="flex items-center gap-2 px-4 py-1.5 text-xs font-medium tracking-wider uppercase text-[#EDE6D6] border border-b-0 border-[rgba(201,162,75,0.35)] hover:border-[#C9A24B] transition-colors whitespace-nowrap shrink-0"
            style={{ backgroundColor: 'rgba(18, 16, 14, 0.95)' }}
          >
            {isDockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-[#C9A24B]" />
                <span>Show Material & Camera Controls (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-[#C9A24B]" />
                <span>Hide Controls · Cinema Mode (H)</span>
              </>
            )}
          </button>
        </div>

        {/* Main Bottom Control Bar */}
        <div
          className="px-5 py-3.5 border border-[rgba(201,162,75,0.38)]"
          style={{ backgroundColor: 'rgba(14, 12, 11, 0.96)' }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Tier Finish Switcher (4 tiers) */}
            <div className="lg:col-span-5 flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-widest text-[#A69E8E]">
                PBR Seat-Tier Finish Token
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {SEAT_TIER_SPECS.map((tier) => {
                  const isSelected = tier.id === activeTierId;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => onSelectTier(tier.id)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                        isSelected
                          ? 'bg-[#C9A24B] text-[#0A0908] border-[#C9A24B]'
                          : 'bg-[#1A1714] text-[#EDE6D6] border-[rgba(237,230,214,0.16)] hover:border-[#C9A24B]'
                      }`}
                    >
                      {tier.id.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Camera Angle Presets */}
            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-widest text-[#A69E8E]">
                Sightline Camera Angle
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {CAMERA_PRESETS.map((preset) => {
                  const isSelected = preset.id === activeCameraPreset;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectCameraPreset(preset)}
                      className={`px-2.5 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 border ${
                        isSelected
                          ? 'bg-[#6B0F1A] text-[#EDE6D6] border-[#C9A24B]'
                          : 'bg-[#1A1714] text-[#A69E8E] border-[rgba(237,230,214,0.14)] hover:text-[#EDE6D6]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Exploded Anatomy & Stage Spotlight Sliders */}
            <div className="lg:col-span-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px] text-[#A69E8E]">
                <label htmlFor="exploded-slider" className="uppercase tracking-wider">
                  Exploded Anatomy
                </label>
                <span className="font-mono-token text-[#C9A24B]">
                  {Math.round(explodedFactor * 100)}%
                </span>
              </div>
              <input
                id="exploded-slider"
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={explodedFactor}
                onChange={(e) => handleExplodedChange(parseFloat(e.target.value))}
                className="w-full accent-[#C9A24B] cursor-pointer h-1.5 bg-[#26211D]"
              />

              <div className="flex items-center justify-between text-[11px] text-[#A69E8E] mt-0.5">
                <label htmlFor="spotlight-slider" className="uppercase tracking-wider">
                  Stage Spotlight
                </label>
                <span className="font-mono-token text-[#C9A24B]">
                  {Math.round(spotlightIntensity * 100)}%
                </span>
              </div>
              <input
                id="spotlight-slider"
                type="range"
                min={0.3}
                max={1.6}
                step={0.05}
                value={spotlightIntensity}
                onChange={(e) => handleSpotlightChange(parseFloat(e.target.value))}
                className="w-full accent-[#C9A24B] cursor-pointer h-1.5 bg-[#26211D]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
