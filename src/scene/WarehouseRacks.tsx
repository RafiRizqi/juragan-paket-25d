import { memo } from 'react';
import { useGameStore } from '../store/useGameStore';
import type { Vec3 } from '../types/game.types';

interface StockItemSpec {
  pos: Vec3;
  size: Vec3;
  color: string;
  shape?: 'box' | 'cylinder';
}

const RACK_POSTS: [number, number][] = [
  [-1.2, -0.38],
  [1.2, -0.38],
  [-1.2, 0.38],
  [1.2, 0.38],
];

const SHELF_HEIGHTS = [0.22, 1.12, 2.02, 2.92];

const RACK_ITEMS_A: StockItemSpec[] = [
  { pos: [-0.72, 0.5, 0], size: [0.68, 0.48, 0.56], color: '#d4a373' },
  { pos: [0.05, 0.45, 0.04], size: [0.56, 0.38, 0.52], color: '#0ea5e9' },
  { pos: [0.76, 0.54, -0.02], size: [0.58, 0.56, 0.54], color: '#10b981' },
  { pos: [-0.78, 1.4, 0.02], size: [0.54, 0.48, 0.5], color: '#f59e0b' },
  { pos: [-0.15, 1.35, -0.02], size: [0.46, 0.38, 0.46], color: '#ec4899' },
  { pos: [0.58, 1.44, 0], size: [0.72, 0.56, 0.56], color: '#c68b59' },
  { pos: [-0.68, 2.3, 0], size: [0.64, 0.48, 0.5], color: '#8b5cf6' },
  { pos: [0.08, 2.34, 0], size: [0.36, 0.56, 0.36], color: '#ef4444', shape: 'cylinder' },
  { pos: [0.72, 2.28, 0.02], size: [0.62, 0.44, 0.52], color: '#38bdf8' },
  { pos: [-0.4, 3.16, 0], size: [0.78, 0.4, 0.56], color: '#a97142' },
  { pos: [0.55, 3.2, -0.02], size: [0.68, 0.48, 0.52], color: '#f97316' },
];

const RACK_ITEMS_B: StockItemSpec[] = [
  { pos: [-0.74, 0.52, -0.02], size: [0.66, 0.52, 0.56], color: '#3b82f6' },
  { pos: [0.02, 0.48, 0.02], size: [0.62, 0.44, 0.52], color: '#c68b59' },
  { pos: [0.74, 0.44, 0], size: [0.48, 0.36, 0.48], color: '#f43f5e', shape: 'cylinder' },
  { pos: [-0.7, 1.38, 0], size: [0.66, 0.44, 0.54], color: '#10b981' },
  { pos: [0.04, 1.44, 0], size: [0.54, 0.56, 0.52], color: '#eab308' },
  { pos: [0.74, 1.36, 0.03], size: [0.58, 0.4, 0.48], color: '#8b5cf6' },
  { pos: [-0.75, 2.32, 0], size: [0.56, 0.52, 0.52], color: '#d4a373' },
  { pos: [-0.04, 2.28, -0.02], size: [0.64, 0.44, 0.5], color: '#06b6d4' },
  { pos: [0.72, 2.34, 0], size: [0.58, 0.56, 0.52], color: '#ec4899' },
  { pos: [-0.52, 3.18, 0], size: [0.7, 0.44, 0.52], color: '#22c55e' },
  { pos: [0.48, 3.16, 0], size: [0.76, 0.4, 0.56], color: '#b45309' },
];

export const StorageRack = memo(function StorageRack({ position, variant = 0 }: { position: Vec3; variant?: 0 | 1 }) {
  const items = variant === 0 ? RACK_ITEMS_A : RACK_ITEMS_B;

  return (
    <group position={position}>
      {RACK_POSTS.map(([x, z], idx) => (
        <mesh key={idx} position={[x, 1.65, z]} castShadow receiveShadow>
          <boxGeometry args={[0.09, 3.3, 0.09]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      ))}

      {SHELF_HEIGHTS.map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.46, 0.06, 0.82]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
          <mesh position={[0, 0, 0.4]} castShadow>
            <boxGeometry args={[2.46, 0.08, 0.04]} />
            <meshStandardMaterial color="#ea580c" />
          </mesh>
        </group>
      ))}

      {items.map((item, idx) => (
        <mesh key={idx} position={item.pos} castShadow receiveShadow>
          {item.shape === 'cylinder' ? (
            <cylinderGeometry args={[item.size[0] / 2, item.size[0] / 2, item.size[1], 16]} />
          ) : (
            <boxGeometry args={item.size} />
          )}
          <meshStandardMaterial color={item.color} />
        </mesh>
      ))}
    </group>
  );
});

const CARDBOARD_COLORS = ['#c68b59', '#d4a373', '#b67c4a'];

export const CornerSupplies = memo(function CornerSupplies({ position }: { position: Vec3 }) {
  const isVipMember = useGameStore((s) => s.upgrades.includes('wholesale_member'));
  return (
    <group position={position}>
      {/* Palet kayu alas tumpukan kardus lipat */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.24, 0.1, 0.98]} />
        <meshStandardMaterial color="#92400e" />
      </mesh>

      {/* Tumpukan lembaran kardus lipat */}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh
          key={i}
          position={[(i % 2 === 0 ? 1 : -1) * 0.025, 0.13 + i * 0.065, (i % 3 === 0 ? 1 : -1) * 0.015]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1.14, 0.058, 0.88]} />
          <meshStandardMaterial color={CARDBOARD_COLORS[i % CARDBOARD_COLORS.length]} />
        </mesh>
      ))}

      {/* Lembaran kardus berdiri bersandar */}
      <mesh position={[-0.64, 0.62, -0.05]} rotation={[0, 0, -0.14]} castShadow receiveShadow>
        <boxGeometry args={[0.05, 1.18, 0.82]} />
        <meshStandardMaterial color="#d4a373" />
      </mesh>
      <mesh position={[-0.56, 0.58, 0.04]} rotation={[0, 0, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[0.05, 1.1, 0.78]} />
        <meshStandardMaterial color="#b67c4a" />
      </mesh>

      {/* Gulungan bubble wrap biru muda di pojok ruangan */}
      {[
        { pos: [-0.25, 0.62, 1.12] as Vec3, r: 0.25, h: 1.24, color: '#7dd3fc' },
        { pos: [0.3, 0.54, 1.05] as Vec3, r: 0.23, h: 1.08, color: '#bae6fd' },
        { pos: [-0.02, 0.48, 1.62] as Vec3, r: 0.21, h: 0.96, color: '#38bdf8' },
      ].map((roll, idx) => (
        <group key={idx} position={roll.pos}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[roll.r, roll.r, roll.h, 20]} />
            <meshStandardMaterial color={roll.color} />
          </mesh>
          <mesh position={[0, roll.h / 2 + 0.004, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 0.012, 14]} />
            <meshStandardMaterial color="#a97142" />
          </mesh>
        </group>
      ))}
      {isVipMember && (
        <group position={[0.1, 0.8, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.68, 0.42, 0.56]} />
            <meshStandardMaterial color="#f59e0b" />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[0.7, 0.04, 0.22]} />
            <meshStandardMaterial color="#fef08a" />
          </mesh>
        </group>
      )}
    </group>
  );
});
