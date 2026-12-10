"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

interface DiamondSceneProps {
  burstTrigger?: number;
  heightClass?: string;
}

function BrilliantDiamondCore({ burstTrigger = 0 }: { burstTrigger?: number }) {
  const groupRef = useRef<THREE.Group | null>(null);
  const haloRef = useRef<THREE.Mesh | null>(null);
  const sparkRef = useRef<THREE.Points | null>(null);
  const pulseRef = useRef(0);

  const diamondGeometry = useMemo(() => {
    const geom = new THREE.ConeGeometry(1.55, 2.35, 8, 1);
    geom.computeVertexNormals();
    return geom;
  }, []);

  const pavilionGeometry = useMemo(() => {
    const geom = new THREE.ConeGeometry(1.55, 1.45, 8, 1);
    geom.rotateX(Math.PI);
    geom.computeVertexNormals();
    return geom;
  }, []);

  const sparkPositions = useMemo(() => {
    const count = 260;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const radius = 2.1 + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = radius * Math.cos(phi) * 0.7;
      arr[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    return arr;
  }, []);

  useEffect(() => {
    if (burstTrigger > 0) {
      pulseRef.current = 1;
    }
  }, [burstTrigger]);

  useFrame((_, delta) => {
    const clampedDelta = Math.min(delta, 0.05);
    if (groupRef.current) {
      groupRef.current.rotation.y += clampedDelta * 0.45;
    }
    if (haloRef.current) {
      haloRef.current.rotation.z -= clampedDelta * 0.25;
      haloRef.current.rotation.x = Math.PI / 2.4;
    }
    if (pulseRef.current > 0) {
      pulseRef.current = Math.max(0, pulseRef.current - clampedDelta * 1.6);
      const scaleBoost = 1 + pulseRef.current * 0.14;
      if (groupRef.current) {
        groupRef.current.scale.setScalar(scaleBoost);
      }
    }
    if (sparkRef.current) {
      sparkRef.current.rotation.y += clampedDelta * 0.12;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Upper Crown */}
      <mesh geometry={diamondGeometry} position={[0, 0.65, 0]} castShadow>
        <meshPhysicalMaterial
          color="#FFFFFF"
          emissive="#D6B36A"
          emissiveIntensity={0.14}
          roughness={0.05}
          metalness={0.1}
          transmission={0.78}
          thickness={1.4}
          ior={2.417}
          clearcoat={1}
          clearcoatRoughness={0.04}
        />
      </mesh>

      {/* Lower Pavilion */}
      <mesh geometry={pavilionGeometry} position={[0, -1.24, 0]}>
        <meshPhysicalMaterial
          color="#E7E7E7"
          emissive="#D6B36A"
          emissiveIntensity={0.18}
          roughness={0.08}
          metalness={0.2}
          transmission={0.72}
          thickness={1.2}
          ior={2.417}
          clearcoat={1}
        />
      </mesh>

      {/* Golden Facet Accent Ring */}
      <mesh ref={haloRef} position={[0, 0.05, 0]}>
        <torusGeometry args={[2.05, 0.014, 16, 100]} />
        <meshStandardMaterial
          color="#D6B36A"
          emissive="#D6B36A"
          emissiveIntensity={0.85}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Orbiting Golden Dust */}
      <points ref={sparkRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[sparkPositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#D6B36A"
          size={0.045}
          transparent
          opacity={0.8}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

function CameraController({ resetSignal }: { resetSignal: number }) {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();

  useEffect(() => {
    if (resetSignal > 0) {
      camera.position.set(0, 0.35, 5.4);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
    }
  }, [resetSignal, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.06}
      minDistance={3.2}
      maxDistance={9.5}
    />
  );
}

export function DiamondScene({
  burstTrigger = 0,
  heightClass = "h-[360px] sm:h-[430px]",
}: DiamondSceneProps) {
  const [resetSignal, setResetSignal] = useState(0);
  const [localBurst, setLocalBurst] = useState(0);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl2") || testCanvas.getContext("webgl");
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }
  }, []);

  if (!webglReady) {
    return (
      <div
        className={`flex ${heightClass} w-full items-center justify-center rounded-3xl border border-[#D6B36A]/30 bg-[#0B1020]/70 p-6 text-center`}
      >
        <div>
          <div className="mx-auto mb-3 h-16 w-16 rotate-45 border border-[#D6B36A] bg-[#D6B36A]/10" />
          <p className="text-sm font-medium tracking-widest text-[#D6B36A] uppercase">
            BALAJI AI Diamond Emblem
          </p>
          <p className="mt-1 text-xs text-[#E7E7E7]/70">
            Interactive 3D view unavailable on this browser context.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      onDoubleClick={() => setResetSignal((n) => n + 1)}
      onClick={() => setLocalBurst((n) => n + 1)}
      title="Drag to rotate, pinch/scroll to zoom, double-tap to reset"
      className={`relative w-full ${heightClass} touch-none select-none overflow-hidden rounded-3xl border border-[#D6B36A]/25 bg-gradient-to-b from-[#0B1020]/75 via-[#050505]/90 to-[#050505] shadow-[0_0_60px_rgba(214,179,106,0.12)]`}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0.35, 5.4], fov: 42 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.45} color="#FFFFFF" />
        <directionalLight position={[4, 6, 5]} intensity={2.2} color="#FFFFFF" />
        <pointLight position={[-4, -2, 3]} intensity={2.6} color="#D6B36A" />
        <pointLight position={[3, 2, -4]} intensity={1.8} color="#E7E7E7" />
        <Environment resolution={128}>
          <Lightformer
            form="ring"
            intensity={2}
            color="#D6B36A"
            position={[0, 4, 2]}
            scale={6}
          />
          <Lightformer
            form="circle"
            intensity={2.5}
            color="#FFFFFF"
            position={[-5, 2, 4]}
            scale={4}
          />
        </Environment>
        <BrilliantDiamondCore burstTrigger={burstTrigger + localBurst} />
        <CameraController resetSignal={resetSignal} />
      </Canvas>

      <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex items-center justify-between text-[11px] text-[#E7E7E7]/65">
        <span>Drag to orbit • Pinch/Scroll to zoom</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setResetSignal((n) => n + 1);
          }}
          className="pointer-events-auto rounded-full border border-[#D6B36A]/40 bg-[#050505]/80 px-2.5 py-1 text-[10px] tracking-wider text-[#D6B36A] uppercase hover:bg-[#D6B36A]/15"
        >
          Reset View
        </button>
      </div>
    </div>
  );
}
