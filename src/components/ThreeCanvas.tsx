/**
 * High-performance 3D Gomoku WebGL Canvas using Three.js.
 * Features PBR materials, RoomEnvironment reflections, interactive raycasting,
 * ghost preview, layer slice filtering, last-move indicator, and winning laser beam.
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CameraPreset, Coord3D, Move, Player, SliceFilter, StoneCostume, WinResult } from '../types/game';
import { createStoneGeometry } from '../game/stoneCostumes';

interface ThreeCanvasProps {
  boardSize: number;
  board: (Player | null)[][][];
  moves: Move[];
  currentPlayer: Player;
  isGameOver: boolean;
  winResult: WinResult | null;
  sliceFilter: SliceFilter;
  gridLinesEnabled: boolean;
  showCoordinates: boolean;
  autoRotate: boolean;
  cameraPreset: CameraPreset;
  hintSpot: Coord3D | null;
  selectedCoord: Coord3D | null;
  blackStoneCostume: StoneCostume;
  whiteStoneCostume: StoneCostume;
  onSelectCoord: (coord: Coord3D | null) => void;
  onHoverCoordChange?: (coord: Coord3D | null) => void;
}

export const ThreeCanvas: React.FC<ThreeCanvasProps> = ({
  boardSize,
  board,
  moves,
  currentPlayer,
  isGameOver,
  winResult,
  sliceFilter,
  gridLinesEnabled,
  showCoordinates,
  autoRotate,
  cameraPreset,
  hintSpot,
  selectedCoord,
  blackStoneCostume,
  whiteStoneCostume,
  onSelectCoord,
  onHoverCoordChange,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  // References to preserve Three.js objects across re-renders
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Object groups
  const gridGroupRef = useRef<THREE.Group>(new THREE.Group());
  const hitGroupRef = useRef<THREE.Group>(new THREE.Group());
  const stonesGroupRef = useRef<THREE.Group>(new THREE.Group());
  const linesGroupRef = useRef<THREE.Group>(new THREE.Group());
  const fxGroupRef = useRef<THREE.Group>(new THREE.Group());
  const labelsGroupRef = useRef<THREE.Group>(new THREE.Group());

  // Markers map: "x,y,z" -> THREE.Mesh
  const markersMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  // Invisible larger hit spheres for mobile-friendly tapping: "x,y,z" -> THREE.Mesh
  const hitMarkersMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  // Stone meshes map: "x,y,z" -> { mesh, scale, costume, player }
  const stoneMeshesRef = useRef<
    Map<string, { mesh: THREE.Mesh; scale: number; costume: StoneCostume; player: Player }>
  >(new Map());

  // Cached stone costume geometries & black/white matte PBR materials
  const costumeGeosRef = useRef<Record<StoneCostume, THREE.BufferGeometry> | null>(null);
  const stoneMatsRef = useRef<{
    blackOpaque: THREE.MeshStandardMaterial;
    blackDimmed: THREE.MeshStandardMaterial;
    whiteOpaque: THREE.MeshStandardMaterial;
    whiteDimmed: THREE.MeshStandardMaterial;
  } | null>(null);

  // Interactive Ghost Stone, Selected Preview & Crosshairs
  const ghostStoneRef = useRef<THREE.Mesh | null>(null);
  const selectionGroupRef = useRef<THREE.Group | null>(null);
  const selectionStoneRef = useRef<THREE.Mesh | null>(null);
  const selectionRingRef = useRef<THREE.Mesh | null>(null);
  const crosshairGroupRef = useRef<THREE.Group | null>(null);
  const lastMoveRingRef = useRef<THREE.Mesh | null>(null);
  const hintMarkerRef = useRef<THREE.Mesh | null>(null);

  // Camera animation target
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookAtRef = useRef<THREE.Vector3 | null>(null);

  // Drag detection, multi-touch guard & live refs
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDraggingRef = useRef<boolean>(false);
  const activePointersRef = useRef<Set<number>>(new Set());
  const multiTouchRef = useRef<boolean>(false);
  const hoveredCoordRef = useRef<Coord3D | null>(null);
  const selectedCoordRef = useRef<Coord3D | null>(selectedCoord);
  const autoRotateRef = useRef<boolean>(autoRotate);

  // Spacing between grid intersections
  const spacing = 2.0;
  const halfExtent = ((boardSize - 1) / 2) * spacing;

  // Helper to convert grid coords to world 3D position
  const gridToWorld = (x: number, y: number, z: number): THREE.Vector3 => {
    return new THREE.Vector3(
      (x - (boardSize - 1) / 2) * spacing,
      (y - (boardSize - 1) / 2) * spacing,
      (z - (boardSize - 1) / 2) * spacing
    );
  };

  // Helper: check if a coordinate matches current slice filter
  const isCoordInSlice = (x: number, y: number, z: number, filter: SliceFilter): boolean => {
    if (filter.axis === 'all') return true;
    if (filter.axis === 'y') return y === filter.index;
    if (filter.axis === 'z') return z === filter.index;
    if (filter.axis === 'x') return x === filter.index;
    return true;
  };

  // 1. Initial Scene Setup
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software GL as per skill
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x080c14);
    scene.fog = new THREE.FogExp2(0x080c14, 0.015);

    const camera = new THREE.PerspectiveCamera(52, container.clientWidth / container.clientHeight, 0.1, 1000);
    cameraRef.current = camera;
    camera.position.set(16, 14, 22);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    rendererRef.current = renderer;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    // Studio Environment (RoomEnvironment) for rich reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 60;
    controls.minDistance = 6;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };

    const handleControlsStart = () => {
      targetCamPosRef.current = null;
      targetLookAtRef.current = null;
    };
    controls.addEventListener('start', handleControlsStart);

    // Studio Lighting Rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x7090b0, 0x1a2035, 0.8);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.4);
    keyLight.position.set(20, 32, 24);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.shadow) {
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.8);
    rimLight.position.set(-18, 12, -20);
    scene.add(rimLight);

    // Ground pedestal with soft radial shadow
    const groundY = -halfExtent - 2.5;
    const pedestalGeo = new THREE.CylinderGeometry(halfExtent * 2.2, halfExtent * 2.5, 0.5, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.6,
      metalness: 0.2,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.set(0, groundY, 0);
    pedestal.receiveShadow = !isSoftwareGl;
    scene.add(pedestal);

    // Pedestal rim ring
    const ringGeo = new THREE.RingGeometry(halfExtent * 2.18, halfExtent * 2.28, 48);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, groundY + 0.26, 0);
    scene.add(ring);

    // Contact shadow plane
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const shadowCtx = shadowCanvas.getContext('2d');
    if (shadowCtx) {
      const grad = shadowCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
      grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.4)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      shadowCtx.fillStyle = grad;
      shadowCtx.fillRect(0, 0, 128, 128);
    }
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(halfExtent * 3.6, halfExtent * 3.6);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, groundY + 0.27, 0);
    scene.add(contactShadow);

    // Cached costume geometries & persistent Black/White PBR materials
    const costumeGeos: Record<StoneCostume, THREE.BufferGeometry> = {
      sphere: createStoneGeometry('sphere'),
      star: createStoneGeometry('star'),
      cube: createStoneGeometry('cube'),
      tetrahedron: createStoneGeometry('tetrahedron'),
      hamburger: createStoneGeometry('hamburger'),
      sushi: createStoneGeometry('sushi'),
      dumpling: createStoneGeometry('dumpling'),
      heart: createStoneGeometry('heart'),
      flower: createStoneGeometry('flower'),
    };
    costumeGeosRef.current = costumeGeos;

    const stoneMats = {
      blackOpaque: new THREE.MeshStandardMaterial({
        color: 0x1c202a,
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.35,
      }),
      blackDimmed: new THREE.MeshStandardMaterial({
        color: 0x1c202a,
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.35,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
      whiteOpaque: new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.35,
      }),
      whiteDimmed: new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.35,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
    };
    stoneMatsRef.current = stoneMats;

    // Add groups
    scene.add(gridGroupRef.current);
    scene.add(hitGroupRef.current);
    scene.add(stonesGroupRef.current);
    scene.add(linesGroupRef.current);
    scene.add(fxGroupRef.current);
    scene.add(labelsGroupRef.current);

    // Ghost stone mesh (hover preview)
    const ghostGeo = costumeGeos.sphere;
    const ghostMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.4,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.35,
    });
    const ghostMesh = new THREE.Mesh(ghostGeo, ghostMat);
    ghostMesh.visible = false;
    scene.add(ghostMesh);
    ghostStoneRef.current = ghostMesh;

    // Selected Position Preview Group (1st-step selection before pressing "착수하기")
    const selGroup = new THREE.Group();
    const selStoneGeo = costumeGeos.sphere;
    const selStoneMat = new THREE.MeshStandardMaterial({
      color: 0x1c202a,
      transparent: true,
      opacity: 0.68,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.35,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
    });
    const selStoneMesh = new THREE.Mesh(selStoneGeo, selStoneMat);
    selGroup.add(selStoneMesh);
    selectionStoneRef.current = selStoneMesh;

    const selRingGeo = new THREE.TorusGeometry(0.64, 0.045, 16, 40);
    const selRingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.95,
    });
    const selRingMesh = new THREE.Mesh(selRingGeo, selRingMat);
    selGroup.add(selRingMesh);
    selectionRingRef.current = selRingMesh;

    const selInnerRingGeo = new THREE.TorusGeometry(0.52, 0.025, 12, 32);
    const selInnerRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
    });
    const selInnerRingMesh = new THREE.Mesh(selInnerRingGeo, selInnerRingMat);
    selInnerRingMesh.rotation.x = Math.PI / 2;
    selGroup.add(selInnerRingMesh);

    selGroup.visible = false;
    scene.add(selGroup);
    selectionGroupRef.current = selGroup;

    // Crosshair lines
    const crossGroup = new THREE.Group();
    const lineXGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-halfExtent - 0.5, 0, 0),
      new THREE.Vector3(halfExtent + 0.5, 0, 0),
    ]);
    const lineYGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -halfExtent - 0.5, 0),
      new THREE.Vector3(0, halfExtent + 0.5, 0),
    ]);
    const lineZGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, -halfExtent - 0.5),
      new THREE.Vector3(0, 0, halfExtent + 0.5),
    ]);
    const crossMat = new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.3,
      gapSize: 0.2,
      transparent: true,
      opacity: 0.4,
    });
    const lx = new THREE.Line(lineXGeo, crossMat);
    const ly = new THREE.Line(lineYGeo, crossMat);
    const lz = new THREE.Line(lineZGeo, crossMat);
    lx.computeLineDistances();
    ly.computeLineDistances();
    lz.computeLineDistances();
    crossGroup.add(lx, ly, lz);
    crossGroup.visible = false;
    scene.add(crossGroup);
    crosshairGroupRef.current = crossGroup;

    // Last move indicator halo
    const ringHaloGeo = new THREE.TorusGeometry(0.55, 0.05, 16, 32);
    const ringHaloMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.85,
    });
    const lastRing = new THREE.Mesh(ringHaloGeo, ringHaloMat);
    lastRing.visible = false;
    scene.add(lastRing);
    lastMoveRingRef.current = lastRing;

    // Hint indicator
    const hintGeo = new THREE.OctahedronGeometry(0.3, 0);
    const hintMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      wireframe: true,
    });
    const hintMesh = new THREE.Mesh(hintGeo, hintMat);
    hintMesh.visible = false;
    scene.add(hintMesh);
    hintMarkerRef.current = hintMesh;

    // Animation Loop
    let animationFrameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Smooth camera transition if active
      if (targetCamPosRef.current && cameraRef.current && controlsRef.current) {
        cameraRef.current.position.lerp(targetCamPosRef.current, 0.08);
        if (targetLookAtRef.current) {
          controlsRef.current.target.lerp(targetLookAtRef.current, 0.08);
        }
        if (cameraRef.current.position.distanceTo(targetCamPosRef.current) < 0.1) {
          targetCamPosRef.current = null;
          targetLookAtRef.current = null;
        }
      }

      // Auto-rotation when enabled
      if (controlsRef.current) {
        controlsRef.current.autoRotate = autoRotateRef.current;
        controlsRef.current.autoRotateSpeed = 1.0;
        controlsRef.current.update();
      }

      // Animate stone pop-in scales
      stoneMeshesRef.current.forEach(item => {
        if (item.scale < 1.0) {
          item.scale = Math.min(1.0, item.scale + delta * 5.0);
          item.mesh.scale.setScalar(item.scale);
          if (item.costume !== 'sphere') {
            item.mesh.rotation.y = (1 - item.scale) * Math.PI * 0.75;
          }
        }
      });

      // Animate last move ring bobbing/rotating
      if (lastMoveRingRef.current && lastMoveRingRef.current.visible) {
        lastMoveRingRef.current.rotation.x = Math.PI / 2 + Math.sin(elapsed * 2) * 0.1;
        lastMoveRingRef.current.rotation.z += delta * 1.5;
      }

      // Animate hint marker
      if (hintMarkerRef.current && hintMarkerRef.current.visible) {
        hintMarkerRef.current.rotation.y += delta * 2.0;
        hintMarkerRef.current.rotation.x += delta * 1.5;
        const scale = 1.0 + Math.sin(elapsed * 4) * 0.2;
        hintMarkerRef.current.scale.setScalar(scale);
      }

      // Animate selected coordinate preview ring
      if (selectionGroupRef.current && selectionGroupRef.current.visible && selectionRingRef.current) {
        selectionRingRef.current.rotation.x = Math.PI / 2 + Math.sin(elapsed * 3) * 0.22;
        selectionRingRef.current.rotation.z += delta * 2.2;
        const pulse = 1.0 + Math.sin(elapsed * 4.5) * 0.06;
        selectionRingRef.current.scale.setScalar(pulse);
      }

      // Pulse & rotate blue winning line highlights
      if (fxGroupRef.current.children.length > 0) {
        const winPulse = 1.0 + Math.sin(elapsed * 5.0) * 0.09;
        fxGroupRef.current.children.forEach((child) => {
          if (child.userData?.isWinRing) {
            child.scale.setScalar(winPulse);
            child.rotation.z += delta * 1.8;
          } else if (child.userData?.isWinHalo) {
            child.scale.setScalar(winPulse);
            child.rotation.y += delta * 1.1;
          }
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    // Resize Handler
    const handleResize = () => {
      if (!container || !camera || !renderer) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlsStart);
      controls.dispose();

      // Clear stones group & dispose cached geometries/materials
      while (stonesGroupRef.current.children.length > 0) {
        stonesGroupRef.current.remove(stonesGroupRef.current.children[0]);
      }
      stoneMeshesRef.current.clear();

      Object.values(costumeGeos).forEach((g) => g.dispose());
      Object.values(stoneMats).forEach((m) => m.dispose());
      costumeGeosRef.current = null;
      stoneMatsRef.current = null;

      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [boardSize]);

  // Keep autoRotateRef in sync with prop
  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // 2. Build Grid Markers & Invisible Hit Spheres
  useEffect(() => {
    const gridGroup = gridGroupRef.current;
    const hitGroup = hitGroupRef.current;

    // Clear old markers & hit targets
    while (gridGroup.children.length > 0) {
      const obj = gridGroup.children[0] as THREE.Mesh;
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
      gridGroup.remove(obj);
    }
    while (hitGroup.children.length > 0) {
      const obj = hitGroup.children[0] as THREE.Mesh;
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
      hitGroup.remove(obj);
    }
    markersMapRef.current.clear();
    hitMarkersMapRef.current.clear();

    // Create marker geometry & material
    const markerGeo = new THREE.SphereGeometry(0.16, 16, 16);
    const markerMat = new THREE.MeshLambertMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.45,
    });

    // Larger invisible hit spheres for reliable mobile touch selection
    const hitGeo = new THREE.SphereGeometry(0.36, 10, 10);
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    for (let x = 0; x < boardSize; x++) {
      for (let y = 0; y < boardSize; y++) {
        for (let z = 0; z < boardSize; z++) {
          const key = `${x},${y},${z}`;
          const worldPos = gridToWorld(x, y, z);

          const marker = new THREE.Mesh(markerGeo, markerMat.clone());
          marker.position.copy(worldPos);
          marker.userData = { x, y, z };
          gridGroup.add(marker);
          markersMapRef.current.set(key, marker);

          const hitTarget = new THREE.Mesh(hitGeo, hitMat);
          hitTarget.position.copy(worldPos);
          hitTarget.userData = { x, y, z, isMarkerHit: true };
          hitGroup.add(hitTarget);
          hitMarkersMapRef.current.set(key, hitTarget);
        }
      }
    }
  }, [boardSize]);

  // 3. Update Markers & Grid Lattice Lines based on Slice Filter and Grid Toggle
  useEffect(() => {
    markersMapRef.current.forEach((marker, key) => {
      const [x, y, z] = key.split(',').map(Number);
      const inSlice = isCoordInSlice(x, y, z, sliceFilter);
      const mat = marker.material as THREE.MeshLambertMaterial;
      const hitTarget = hitMarkersMapRef.current.get(key);

      if (inSlice) {
        marker.visible = true;
        mat.opacity = sliceFilter.axis === 'all' ? 0.45 : 0.7;
        mat.color.setHex(sliceFilter.axis === 'all' ? 0x94a3b8 : 0x38bdf8);
        marker.scale.setScalar(sliceFilter.axis === 'all' ? 1.0 : 1.2);
      } else {
        marker.visible = false; // Hide inactive layers for clean unobstructed interior view
      }

      if (hitTarget) {
        hitTarget.visible = marker.visible;
      }
    });

    // Rebuild grid lines for full 3D cube or exclusively for the active slice plane
    const linesGroup = linesGroupRef.current;
    while (linesGroup.children.length > 0) {
      const obj = linesGroup.children[0] as THREE.Line;
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
      linesGroup.remove(obj);
    }

    linesGroup.visible = gridLinesEnabled;
    if (!gridLinesEnabled) return;

    const linePoints: THREE.Vector3[] = [];
    const idx = Math.max(0, Math.min(boardSize - 1, sliceFilter.index));

    if (sliceFilter.axis === 'all') {
      // Full 3D lattice lines
      for (let y = 0; y < boardSize; y++) {
        for (let z = 0; z < boardSize; z++) {
          linePoints.push(gridToWorld(0, y, z), gridToWorld(boardSize - 1, y, z));
        }
      }
      for (let x = 0; x < boardSize; x++) {
        for (let z = 0; z < boardSize; z++) {
          linePoints.push(gridToWorld(x, 0, z), gridToWorld(x, boardSize - 1, z));
        }
      }
      for (let x = 0; x < boardSize; x++) {
        for (let y = 0; y < boardSize; y++) {
          linePoints.push(gridToWorld(x, y, 0), gridToWorld(x, y, boardSize - 1));
        }
      }
    } else if (sliceFilter.axis === 'y') {
      // Horizontal layer grid at Y = idx
      for (let z = 0; z < boardSize; z++) {
        linePoints.push(gridToWorld(0, idx, z), gridToWorld(boardSize - 1, idx, z));
      }
      for (let x = 0; x < boardSize; x++) {
        linePoints.push(gridToWorld(x, idx, 0), gridToWorld(x, idx, boardSize - 1));
      }
    } else if (sliceFilter.axis === 'z') {
      // Depth slice grid at Z = idx
      for (let y = 0; y < boardSize; y++) {
        linePoints.push(gridToWorld(0, y, idx), gridToWorld(boardSize - 1, y, idx));
      }
      for (let x = 0; x < boardSize; x++) {
        linePoints.push(gridToWorld(x, 0, idx), gridToWorld(x, boardSize - 1, idx));
      }
    } else if (sliceFilter.axis === 'x') {
      // Side slice grid at X = idx
      for (let z = 0; z < boardSize; z++) {
        linePoints.push(gridToWorld(idx, 0, z), gridToWorld(idx, boardSize - 1, z));
      }
      for (let y = 0; y < boardSize; y++) {
        linePoints.push(gridToWorld(idx, y, 0), gridToWorld(idx, y, boardSize - 1));
      }
    }

    const latticeGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const latticeMat = new THREE.LineBasicMaterial({
      color: sliceFilter.axis === 'all' ? 0x64748b : 0x38bdf8,
      transparent: true,
      opacity: sliceFilter.axis === 'all' ? 0.65 : 0.78,
      depthWrite: false,
    });
    const latticeLines = new THREE.LineSegments(latticeGeo, latticeMat);
    linesGroup.add(latticeLines);
  }, [sliceFilter, gridLinesEnabled, boardSize]);

  // 4. Synchronize 3D Stones with Game Board State & Costumes
  useEffect(() => {
    const stonesGroup = stonesGroupRef.current;
    const costumeGeos = costumeGeosRef.current;
    const stoneMats = stoneMatsRef.current;
    if (!costumeGeos || !stoneMats) return;

    const currentKeys = new Set<string>();
    const winningKeys = new Set(
      (winResult?.line ?? []).map((c) => `${c.x},${c.y},${c.z}`)
    );

    for (let x = 0; x < boardSize; x++) {
      for (let y = 0; y < boardSize; y++) {
        for (let z = 0; z < boardSize; z++) {
          const occupant = board[x][y][z];
          const key = `${x},${y},${z}`;

          if (occupant !== null) {
            currentKeys.add(key);
            const inSlice = isCoordInSlice(x, y, z, sliceFilter);
            const isDimmed = !inSlice && sliceFilter.axis !== 'all' && !winningKeys.has(key);
            const targetCostume: StoneCostume =
              occupant === 'black' ? blackStoneCostume : whiteStoneCostume;
            const targetMat =
              occupant === 'black'
                ? isDimmed
                  ? stoneMats.blackDimmed
                  : stoneMats.blackOpaque
                : isDimmed
                  ? stoneMats.whiteDimmed
                  : stoneMats.whiteOpaque;

            let stoneData = stoneMeshesRef.current.get(key);
            if (!stoneData) {
              const mesh = new THREE.Mesh(costumeGeos[targetCostume], targetMat);
              mesh.position.copy(gridToWorld(x, y, z));
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              mesh.scale.setScalar(0.2); // Start small for pop-in animation
              mesh.userData = { x, y, z, player: occupant };

              stonesGroup.add(mesh);
              stoneData = { mesh, scale: 0.2, costume: targetCostume, player: occupant };
              stoneMeshesRef.current.set(key, stoneData);
            } else {
              // Update geometry or material cleanly if costume, player, or slice filter changed
              if (stoneData.costume !== targetCostume) {
                stoneData.mesh.geometry = costumeGeos[targetCostume];
                stoneData.costume = targetCostume;
                stoneData.mesh.rotation.set(0, 0, 0);
              }
              if (stoneData.player !== occupant) {
                stoneData.player = occupant;
                stoneData.mesh.userData.player = occupant;
              }
              if (stoneData.mesh.material !== targetMat) {
                stoneData.mesh.material = targetMat;
              }
            }

            stoneData.mesh.visible = true;
          }
        }
      }
    }

    // Remove any stones that no longer exist (e.g. on Undo or Reset)
    stoneMeshesRef.current.forEach((val, key) => {
      if (!currentKeys.has(key)) {
        stonesGroup.remove(val.mesh);
        stoneMeshesRef.current.delete(key);
      }
    });

    // Update Last Move Ring Indicator
    if (moves.length > 0) {
      const lastMove = moves[moves.length - 1];
      const pos = gridToWorld(lastMove.x, lastMove.y, lastMove.z);
      if (lastMoveRingRef.current) {
        lastMoveRingRef.current.position.copy(pos);
        lastMoveRingRef.current.visible = true;
        // Color halo according to who moved
        const mat = lastMoveRingRef.current.material as THREE.MeshBasicMaterial;
        mat.color.setHex(lastMove.player === 'black' ? 0xf59e0b : 0x38bdf8);
      }
    } else {
      if (lastMoveRingRef.current) {
        lastMoveRingRef.current.visible = false;
      }
    }
  }, [board, moves, sliceFilter, boardSize, blackStoneCostume, whiteStoneCostume, winResult]);

  // 5. Update Winning Line Visuals (Vivid Blue Highlight Beam & Stone Rings)
  useEffect(() => {
    const fxGroup = fxGroupRef.current;
    // Clear old win beams safely without double-disposing shared resources
    const disposed = new Set<THREE.BufferGeometry | THREE.Material>();
    while (fxGroup.children.length > 0) {
      const obj = fxGroup.children[0] as THREE.Mesh;
      if (!disposed.has(obj.geometry)) {
        obj.geometry.dispose();
        disposed.add(obj.geometry);
      }
      const mat = obj.material as THREE.Material;
      if (!disposed.has(mat)) {
        mat.dispose();
        disposed.add(mat);
      }
      fxGroup.remove(obj);
    }

    if (winResult && !winResult.isDraw && winResult.line && winResult.line.length >= 2) {
      const pts = winResult.line.map(c => gridToWorld(c.x, c.y, c.z));
      const lineCurve = new THREE.LineCurve3(pts[0], pts[pts.length - 1]);

      // Vivid core blue line connecting the winning 5/6 stones
      const coreTubeGeo = new THREE.TubeGeometry(lineCurve, 24, 0.12, 14, false);
      const coreTubeMat = new THREE.MeshStandardMaterial({
        color: 0x60a5fa,
        emissive: 0x2563eb,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      });
      fxGroup.add(new THREE.Mesh(coreTubeGeo, coreTubeMat));

      // Outer glowing blue aura around the line
      const auraTubeGeo = new THREE.TubeGeometry(lineCurve, 24, 0.24, 14, false);
      const auraTubeMat = new THREE.MeshBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      fxGroup.add(new THREE.Mesh(auraTubeGeo, auraTubeMat));

      // Blue highlight wireframe shells & rings on every winning stone
      const winSphereGeo = new THREE.SphereGeometry(0.54, 20, 20);
      const winSphereMat = new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        wireframe: true,
        transparent: true,
        opacity: 0.72,
      });
      const winRingGeo = new THREE.TorusGeometry(0.58, 0.045, 12, 32);
      const winRingMat = new THREE.MeshBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.95,
      });

      pts.forEach(p => {
        const shell = new THREE.Mesh(winSphereGeo, winSphereMat);
        shell.position.copy(p);
        shell.userData = { isWinHalo: true };
        fxGroup.add(shell);

        const ring = new THREE.Mesh(winRingGeo, winRingMat);
        ring.position.copy(p);
        ring.rotation.x = Math.PI / 2;
        ring.userData = { isWinRing: true };
        fxGroup.add(ring);
      });
    }
  }, [winResult, boardSize]);

  // 6. Update Hint Marker
  useEffect(() => {
    if (hintMarkerRef.current) {
      if (hintSpot && !isGameOver) {
        hintMarkerRef.current.position.copy(gridToWorld(hintSpot.x, hintSpot.y, hintSpot.z));
        hintMarkerRef.current.visible = true;
      } else {
        hintMarkerRef.current.visible = false;
      }
    }
  }, [hintSpot, isGameOver, boardSize]);

  // 7. Camera Angle Preset Handler
  useEffect(() => {
    if (!cameraRef.current || !controlsRef.current) return;
    const dist = boardSize * 4.2;

    switch (cameraPreset) {
      case 'top':
        targetCamPosRef.current = new THREE.Vector3(0.01, dist * 1.1, 0);
        targetLookAtRef.current = new THREE.Vector3(0, 0, 0);
        break;
      case 'front':
        targetCamPosRef.current = new THREE.Vector3(0, 0, dist);
        targetLookAtRef.current = new THREE.Vector3(0, 0, 0);
        break;
      case 'side':
        targetCamPosRef.current = new THREE.Vector3(dist, 0, 0);
        targetLookAtRef.current = new THREE.Vector3(0, 0, 0);
        break;
      case 'iso':
      case 'default':
      default:
        targetCamPosRef.current = new THREE.Vector3(dist * 0.7, dist * 0.65, dist * 0.85);
        targetLookAtRef.current = new THREE.Vector3(0, 0, 0);
        break;
    }
  }, [cameraPreset, boardSize]);

  // 8. Ghost & Selection Stone Color + Costume Shape
  useEffect(() => {
    const stoneColor = currentPlayer === 'black' ? 0x1c202a : 0xf1f5f9;
    const activeCostume = currentPlayer === 'black' ? blackStoneCostume : whiteStoneCostume;
    const costumeGeos = costumeGeosRef.current;

    if (ghostStoneRef.current) {
      const mat = ghostStoneRef.current.material as THREE.MeshStandardMaterial;
      mat.color.setHex(stoneColor);
      if (costumeGeos) {
        ghostStoneRef.current.geometry = costumeGeos[activeCostume];
      }
    }
    if (selectionStoneRef.current) {
      const mat = selectionStoneRef.current.material as THREE.MeshStandardMaterial;
      mat.color.setHex(stoneColor);
      mat.emissiveIntensity = currentPlayer === 'black' ? 0.25 : 0.15;
      if (costumeGeos) {
        selectionStoneRef.current.geometry = costumeGeos[activeCostume];
      }
    }
  }, [currentPlayer, blackStoneCostume, whiteStoneCostume, boardSize]);

  // 8b. Selected Coordinate 3D Preview & Crosshair Sync
  useEffect(() => {
    selectedCoordRef.current = selectedCoord;

    if (selectionGroupRef.current) {
      if (selectedCoord && !isGameOver) {
        const pos = gridToWorld(selectedCoord.x, selectedCoord.y, selectedCoord.z);
        selectionGroupRef.current.position.copy(pos);
        selectionGroupRef.current.visible = true;

        if (crosshairGroupRef.current && showCoordinates) {
          crosshairGroupRef.current.position.copy(pos);
          crosshairGroupRef.current.visible = true;
        }
      } else {
        selectionGroupRef.current.visible = false;
        if (crosshairGroupRef.current && !hoveredCoordRef.current) {
          crosshairGroupRef.current.visible = false;
        }
      }
    }
  }, [selectedCoord, isGameOver, showCoordinates, boardSize]);

  // Helper: Pick nearest visible marker hit target while letting opaque stones in front block clicks behind them
  const raycastMarkerAtPointer = (clientX: number, clientY: number): Coord3D | null => {
    if (!mountRef.current || !cameraRef.current) return null;
    const rect = mountRef.current.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);

    const targets: THREE.Object3D[] = [];
    hitMarkersMapRef.current.forEach((hitMesh) => {
      if (hitMesh.visible) targets.push(hitMesh);
    });
    stoneMeshesRef.current.forEach(({ mesh }) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mesh.visible && (!mat.transparent || mat.opacity > 0.5)) {
        targets.push(mesh);
      }
    });

    const intersects = raycaster.intersectObjects(targets, false);
    if (intersects.length === 0) return null;

    const firstHit = intersects[0].object;
    if (!firstHit.userData?.isMarkerHit) {
      return null; // Blocked by an opaque stone in front
    }

    const { x, y, z } = firstHit.userData;
    if (board[x]?.[y]?.[z] !== null) return null;

    return { x, y, z };
  };

  // 9. Mouse & Touch Raycasting Event Handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    activePointersRef.current.add(e.pointerId);
    if (activePointersRef.current.size > 1) {
      multiTouchRef.current = true;
      isDraggingRef.current = true;
      return;
    }

    multiTouchRef.current = false;
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    isDraggingRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const dragThreshold = e.pointerType === 'touch' ? 12 : 6;
    const dist = Math.hypot(
      e.clientX - pointerDownPosRef.current.x,
      e.clientY - pointerDownPosRef.current.y
    );
    if (dist > dragThreshold) {
      isDraggingRef.current = true;
    }

    // Touch devices don't hover; skip hover raycasting on touch move for smooth 60fps camera orbit
    if (e.pointerType === 'touch' || isGameOver) return;

    const hitCoord = raycastMarkerAtPointer(e.clientX, e.clientY);
    if (hitCoord) {
      hoveredCoordRef.current = hitCoord;
      onHoverCoordChange?.(hitCoord);

      const pos = gridToWorld(hitCoord.x, hitCoord.y, hitCoord.z);
      if (ghostStoneRef.current && crosshairGroupRef.current) {
        ghostStoneRef.current.position.copy(pos);
        ghostStoneRef.current.visible = true;

        crosshairGroupRef.current.position.copy(pos);
        crosshairGroupRef.current.visible = showCoordinates;
      }
      return;
    }

    // No hit or occupied
    hoveredCoordRef.current = null;
    onHoverCoordChange?.(null);
    if (ghostStoneRef.current) ghostStoneRef.current.visible = false;
    if (crosshairGroupRef.current) {
      if (selectedCoordRef.current && showCoordinates) {
        crosshairGroupRef.current.position.copy(
          gridToWorld(
            selectedCoordRef.current.x,
            selectedCoordRef.current.y,
            selectedCoordRef.current.z
          )
        );
        crosshairGroupRef.current.visible = true;
      } else {
        crosshairGroupRef.current.visible = false;
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);
    const wasMultiTouch = multiTouchRef.current;
    if (activePointersRef.current.size === 0) {
      multiTouchRef.current = false;
    }

    if (wasMultiTouch || isDraggingRef.current || isGameOver) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const hitCoord = raycastMarkerAtPointer(e.clientX, e.clientY);
    if (hitCoord) {
      onSelectCoord(hitCoord);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size === 0) {
      multiTouchRef.current = false;
    }
    hoveredCoordRef.current = null;
    onHoverCoordChange?.(null);
    if (ghostStoneRef.current) ghostStoneRef.current.visible = false;
  };

  const handlePointerLeave = () => {
    hoveredCoordRef.current = null;
    onHoverCoordChange?.(null);
    if (ghostStoneRef.current) ghostStoneRef.current.visible = false;
    if (crosshairGroupRef.current) {
      if (selectedCoordRef.current && showCoordinates && !isGameOver) {
        crosshairGroupRef.current.position.copy(
          gridToWorld(
            selectedCoordRef.current.x,
            selectedCoordRef.current.y,
            selectedCoordRef.current.z
          )
        );
        crosshairGroupRef.current.visible = true;
      } else {
        crosshairGroupRef.current.visible = false;
      }
    }
  };

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative cursor-grab active:cursor-grabbing overflow-hidden touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
};
