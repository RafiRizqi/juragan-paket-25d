import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BOX_CATALOG } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import type { BoxSize } from '../types/game.types';

const FLIGHT_DURATION = 0.55;
const TROLLEY_DURATION = 2.4;
const WHEEL_OFFSETS: [number, number][] = [
  [-0.36, -0.52],
  [0.36, -0.52],
  [-0.36, 0.52],
  [0.36, 0.52],
];

function FlyingParcel() {
  const lastDispatchResult = useGameStore((s) => s.lastDispatchResult);
  const [flightBox, setFlightBox] = useState<{ key: number; size: BoxSize } | null>(null);
  const progressRef = useRef(0);
  const groupRef = useRef<THREE.Group>(null);
  const prevAtRef = useRef<number | null>(lastDispatchResult?.dispatchedAt ?? null);

  useEffect(() => {
    const at = lastDispatchResult?.dispatchedAt ?? null;
    if (at && at !== prevAtRef.current && lastDispatchResult) {
      prevAtRef.current = at;
      progressRef.current = 0;
      setFlightBox({ key: at, size: lastDispatchResult.boxSize });
    }
  }, [lastDispatchResult]);

  useFrame((_, delta) => {
    if (!flightBox || !groupRef.current) return;
    progressRef.current = Math.min(1, progressRef.current + delta / FLIGHT_DURATION);
    const t = progressRef.current;
    const x = THREE.MathUtils.lerp(0.3, 3.2, t);
    const y = THREE.MathUtils.lerp(0.45, -1.3, t) + Math.sin(t * Math.PI) * 1.9;
    const z = Math.sin(t * Math.PI) * 0.15;
    const sc = THREE.MathUtils.lerp(1, 0.44, t);
    groupRef.current.position.set(x, y, z);
    groupRef.current.scale.setScalar(sc);
    groupRef.current.rotation.z = -t * 0.45;
    if (t >= 1) setFlightBox(null);
  });

  if (!flightBox) return null;
  const spec = BOX_CATALOG[flightBox.size];
  const [bw, bh, bd] = spec.dimensions;

  return (
    <group ref={groupRef} position={[0.3, 0.45, 0]}>
      <mesh castShadow>
        <boxGeometry args={[bw, bh, bd]} />
        <meshStandardMaterial color={spec.color} />
      </mesh>
      <mesh position={[0, bh / 2 + 0.012, 0]}>
        <boxGeometry args={[bw * 0.2, 0.015, bd * 1.01]} />
        <meshStandardMaterial color="#facc15" />
      </mesh>
      <mesh position={[bw * 0.24, bh / 2 + 0.016, -bd * 0.18]}>
        <boxGeometry args={[bw * 0.34, 0.012, bd * 0.28]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
    </group>
  );
}

function CourierTrolley() {
  const lastPickupTimestamp = useGameStore((s) => s.lastPickupTimestamp);
  const [active, setActive] = useState(false);
  const progressRef = useRef(0);
  const ref = useRef<THREE.Group>(null);
  const prevAtRef = useRef<number | null>(lastPickupTimestamp);

  useEffect(() => {
    if (lastPickupTimestamp && lastPickupTimestamp !== prevAtRef.current) {
      prevAtRef.current = lastPickupTimestamp;
      progressRef.current = 0;
      setActive(true);
    }
  }, [lastPickupTimestamp]);

  useFrame((_, delta) => {
    if (!active || !ref.current) return;
    progressRef.current = Math.min(1, progressRef.current + delta / TROLLEY_DURATION);
    const t = progressRef.current;
    // Glide in from Z = 4.8 to 0 (t: 0..0.4), pause briefly at basket (0.4..0.6), glide out to -4.8 (0.6..1)
    let z = 0;
    if (t < 0.4) z = THREE.MathUtils.lerp(4.8, 0, t / 0.4);
    else if (t > 0.6) z = THREE.MathUtils.lerp(0, -4.8, (t - 0.6) / 0.4);
    ref.current.position.set(4.7, -1.8, z);
    if (t >= 1) setActive(false);
  });

  if (!active) return null;

  return (
    <group ref={ref} position={[4.7, -1.8, 4.8]}>
      {/* Platform troli */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.08, 1.3]} />
        <meshStandardMaterial color="#1d4ed8" />
      </mesh>
      {/* Pegangan dorong */}
      <mesh position={[0, 0.72, 0.6]} castShadow>
        <boxGeometry args={[0.84, 0.96, 0.07]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Lampu suar oranye */}
      <mesh position={[0, 1.26, 0.6]}>
        <cylinderGeometry args={[0.07, 0.07, 0.1, 14]} />
        <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.85} />
      </mesh>
      {WHEEL_OFFSETS.map(([wx, wz], idx) => (
        <mesh key={idx} position={[wx, 0.08, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 14]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      ))}
    </group>
  );
}

export function CourierEffects() {
  return (
    <group>
      <FlyingParcel />
      <CourierTrolley />
    </group>
  );
}
