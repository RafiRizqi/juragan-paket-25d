import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BOX_CATALOG } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import type { OrderItem } from '../types/game.types';
import { DeskTools } from './DeskTools';

const DESK_LEGS: [number, number, number][] = [
  [-2.0, -1.0, -1.1],
  [2.0, -1.0, -1.1],
  [-2.0, -1.0, 1.1],
  [2.0, -1.0, 1.1],
];
const STAGING_Z = [-0.72, 0, 0.72];
const BOX_WALL = 0.05;
const INSIDE_SLOTS: [number, number][] = [
  [-0.24, -0.22],
  [0.24, -0.22],
  [0, 0.24],
];

function ItemMesh({
  item,
  position,
  scale = 1,
  clickable = false,
  onSelect,
}: {
  item: OrderItem;
  position: [number, number, number];
  scale?: number;
  clickable?: boolean;
  onSelect?: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const [w, h, d] = item.dimensions;
  const sw = w * scale;
  const sh = h * scale;
  const sd = d * scale;

  useEffect(() => {
    if (groupRef.current) groupRef.current.scale.setScalar(0.65);
  }, []);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const step = Math.min(1, delta * 12);
    const targetY = position[1] + (hovered && clickable ? 0.08 : 0);
    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, step);
    const nextScale = THREE.MathUtils.lerp(g.scale.x, 1, step);
    g.scale.setScalar(nextScale);
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={clickable && onSelect ? (e) => { e.stopPropagation(); document.body.style.cursor = 'auto'; onSelect(); } : undefined}
      onPointerOver={clickable ? (e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; } : undefined}
      onPointerOut={clickable ? () => { setHovered(false); document.body.style.cursor = 'auto'; } : undefined}
    >
      <mesh castShadow receiveShadow>
        {item.shape === 'cylinder' ? <cylinderGeometry args={[sw / 2, sw / 2, sh, 20]} /> : <boxGeometry args={[sw, sh, sd]} />}
        <meshStandardMaterial color={hovered ? '#fde047' : item.color} />
      </mesh>
      {item.fragile && (
        <mesh position={[0, sh / 2 + 0.025, 0]} castShadow>
          <boxGeometry args={[sw * 0.45, 0.04, sd * 0.45]} />
          <meshStandardMaterial color="#ef4444" />
        </mesh>
      )}
    </group>
  );
}

function AnimatedBoxGroup({ boxKey, children }: { boxKey: string; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    if (ref.current) ref.current.scale.setScalar(0.78);
  }, [boxKey]);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const next = THREE.MathUtils.lerp(g.scale.x, 1, Math.min(1, delta * 12));
    g.scale.setScalar(next);
  });
  return <group ref={ref} position={[0.3, 0, 0]}>{children}</group>;
}

export function PackingDesk() {
  const activeOrder = useGameStore((s) => s.activeOrder);
  const selectedBox = useGameStore((s) => s.selectedBox);
  const insertedItemIds = useGameStore((s) => s.insertedItemIds);
  const isBubbleWrapped = useGameStore((s) => s.isBubbleWrapped);
  const isTapeSealed = useGameStore((s) => s.isTapeSealed);
  const step = useGameStore((s) => s.step);
  const insertItem = useGameStore((s) => s.insertItem);

  const items = activeOrder?.items ?? [];
  const stagingItems = items.filter((item) => !insertedItemIds.includes(item.instanceId));
  const insertedItems = items.filter((item) => insertedItemIds.includes(item.instanceId));
  const showBox = selectedBox !== null && step !== 'IDLE' && step !== 'DISPATCHED';
  const boxSpec = selectedBox ? BOX_CATALOG[selectedBox] : null;
  const [bw, bh, bd] = boxSpec?.dimensions ?? [0, 0, 0];
  const innerW = bw - BOX_WALL * 2;
  const innerD = bd - BOX_WALL * 2;

  return (
    <group>
      {/* Permukaan atas meja kerja tepat di Y = 0 */}
      <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.2, 2.6]} />
        <meshStandardMaterial color="#b45309" />
      </mesh>
      {DESK_LEGS.map((pos, idx) => (
        <mesh key={idx} position={pos} castShadow receiveShadow>
          <boxGeometry args={[0.18, 1.6, 0.18]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      ))}
      <mesh position={[0.3, 0.0075, 0]} receiveShadow>
        <boxGeometry args={[2.1, 0.015, 2.0]} />
        <meshStandardMaterial color="#475569" />
      </mesh>

      <DeskTools />

      {stagingItems.map((item, idx) => (
        <ItemMesh
          key={item.instanceId}
          item={item}
          position={[-1.5, item.dimensions[1] / 2, STAGING_Z[idx] ?? (idx - 1) * 0.65]}
          clickable={step === 'INSERT_ITEMS'}
          onSelect={() => insertItem(item.instanceId)}
        />
      ))}

      {showBox && boxSpec && selectedBox && (
        <AnimatedBoxGroup boxKey={`${activeOrder?.id ?? 'none'}-${selectedBox}`}>
          <mesh position={[0, BOX_WALL / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[bw, BOX_WALL, bd]} />
            <meshStandardMaterial color={boxSpec.color} />
          </mesh>
          <mesh position={[0, bh / 2, -bd / 2 + BOX_WALL / 2]} castShadow receiveShadow>
            <boxGeometry args={[bw, bh, BOX_WALL]} />
            <meshStandardMaterial color={boxSpec.color} />
          </mesh>
          <mesh position={[0, bh / 2, bd / 2 - BOX_WALL / 2]} castShadow receiveShadow>
            <boxGeometry args={[bw, bh, BOX_WALL]} />
            <meshStandardMaterial color={boxSpec.color} />
          </mesh>
          <mesh position={[-bw / 2 + BOX_WALL / 2, bh / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[BOX_WALL, bh, innerD]} />
            <meshStandardMaterial color={boxSpec.color} />
          </mesh>
          <mesh position={[bw / 2 - BOX_WALL / 2, bh / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[BOX_WALL, bh, innerD]} />
            <meshStandardMaterial color={boxSpec.color} />
          </mesh>

          {insertedItems.map((item, idx) => {
            const [sx, sz] = INSIDE_SLOTS[idx % INSIDE_SLOTS.length];
            const itemY = BOX_WALL + (item.dimensions[1] * 0.72) / 2;
            return <ItemMesh key={item.instanceId} item={item} position={[sx * (bw / 1.3), itemY, sz * (bd / 1.3)]} scale={0.72} />;
          })}

          {isBubbleWrapped && (
            <mesh position={[0, bh * 0.55, 0]}>
              <boxGeometry args={[innerW * 0.94, bh * 0.65, innerD * 0.94]} />
              <meshStandardMaterial color="#7dd3fc" transparent opacity={0.55} />
            </mesh>
          )}

          {isTapeSealed && (
            <>
              <mesh position={[0, bh + 0.02, 0]} castShadow receiveShadow>
                <boxGeometry args={[bw, 0.04, bd]} />
                <meshStandardMaterial color={boxSpec.color} />
              </mesh>
              <mesh position={[0, bh + 0.045, 0]} castShadow>
                <boxGeometry args={[bw * 0.2, 0.015, bd * 1.01]} />
                <meshStandardMaterial color="#facc15" />
              </mesh>
              {step === 'PRINT_LABEL' && (
                <mesh position={[bw * 0.24, bh + 0.052, -bd * 0.18]}>
                  <boxGeometry args={[bw * 0.34, 0.012, bd * 0.28]} />
                  <meshStandardMaterial color="#f8fafc" />
                </mesh>
              )}
            </>
          )}
        </AnimatedBoxGroup>
      )}
    </group>
  );
}
