import { memo } from 'react';
import { BOX_CATALOG } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import type { BoxSize } from '../types/game.types';
import { CourierEffects } from './CourierEffects';
import { WallDetails } from './WallDetails';
import { CornerSupplies, StorageRack } from './WarehouseRacks';

const PARCEL_SCALE = 0.42;

const DispatchedParcel = memo(function DispatchedParcel({
  boxSize,
  hasPenalty,
  index,
}: {
  boxSize: BoxSize;
  hasPenalty: boolean;
  index: number;
}) {
  const [bw, bh, bd] = BOX_CATALOG[boxSize].dimensions;
  const w = bw * PARCEL_SCALE;
  const h = bh * PARCEL_SCALE;
  const d = bd * PARCEL_SCALE;

  const slot = index % 4;
  const layer = Math.floor(index / 4);
  const x = (slot % 2 === 0 ? -1 : 1) * 0.38;
  const z = (slot < 2 ? -1 : 1) * 0.44;
  const y = 0.06 + layer * 0.45 + h / 2;

  return (
    <group position={[x, y, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={BOX_CATALOG[boxSize].color} />
      </mesh>
      <mesh position={[0, h / 2 + 0.008, 0]}>
        <boxGeometry args={[w * 0.22, 0.014, d * 0.96]} />
        <meshStandardMaterial color="#facc15" />
      </mesh>
      <mesh position={[w * 0.22, h / 2 + 0.01, -d * 0.16]}>
        <boxGeometry args={[w * 0.34, 0.01, d * 0.26]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      <mesh position={[-w * 0.24, h / 2 + 0.012, d * 0.22]}>
        <cylinderGeometry args={[0.045, 0.045, 0.014, 14]} />
        <meshStandardMaterial color={hasPenalty ? '#ef4444' : '#22c55e'} />
      </mesh>
    </group>
  );
});

export function WarehouseRoom() {
  const dispatchedPackages = useGameStore((s) => s.dispatchedPackages);

  return (
    <group>
      {/* Lantai ruangan (permukaan atas di Y = -1.8) */}
      <mesh position={[0, -1.9, 0]} receiveShadow>
        <boxGeometry args={[12, 0.2, 12]} />
        <meshStandardMaterial color="#d6d3d1" />
      </mesh>

      {/* Dinding belakang (-Z) */}
      <mesh position={[0, 1.2, -5]} receiveShadow>
        <boxGeometry args={[12, 6, 0.25]} />
        <meshStandardMaterial color="#f5f0e6" />
      </mesh>
      <mesh position={[0, -1.68, -4.86]} receiveShadow>
        <boxGeometry args={[12, 0.24, 0.06]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>

      {/* Dinding kiri (-X) */}
      <mesh position={[-5, 1.2, 0]} receiveShadow>
        <boxGeometry args={[0.25, 6, 12]} />
        <meshStandardMaterial color="#ebe3d5" />
      </mesh>
      <mesh position={[-4.86, -1.68, 0]} receiveShadow>
        <boxGeometry args={[0.06, 0.24, 12]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>

      {/* Detail dinding (jendela, papan jadwal kiriman, poster gudang) */}
      <WallDetails />

      {/* 2 rak besi besar stok gudang di sepanjang dinding belakang */}
      <StorageRack position={[-1.65, -1.8, -4.25]} variant={0} />
      <StorageRack position={[1.35, -1.8, -4.25]} variant={1} />

      {/* Tumpukan kardus lipat & gulungan bubble wrap di pojok ruangan */}
      <CornerSupplies position={[-4.0, -1.8, -3.55]} />

      {/* Marka lantai kuning zona keranjang kurir */}
      <mesh position={[3.2, -1.795, 0]} receiveShadow>
        <boxGeometry args={[2.15, 0.01, 2.35]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>

      {/* Keranjang paket siap kirim di sisi kanan meja */}
      <group position={[3.2, -1.8, 0]}>
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 0.06, 2.0]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
        <mesh position={[0, 0.375, -0.96]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 0.75, 0.08]} />
          <meshStandardMaterial color="#2563eb" />
        </mesh>
        <mesh position={[0, 0.375, 0.96]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 0.75, 0.08]} />
          <meshStandardMaterial color="#2563eb" />
        </mesh>
        <mesh position={[-0.86, 0.375, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 0.75, 1.84]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
        <mesh position={[0.86, 0.375, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 0.75, 1.84]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
        <mesh position={[0, 0.76, -0.96]} castShadow>
          <boxGeometry args={[1.84, 0.05, 0.12]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
        <mesh position={[0, 0.76, 0.96]} castShadow>
          <boxGeometry args={[1.84, 0.05, 0.12]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
        <mesh position={[-0.86, 0.76, 0]} castShadow>
          <boxGeometry args={[0.12, 0.05, 2.0]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
        <mesh position={[0.86, 0.76, 0]} castShadow>
          <boxGeometry args={[0.12, 0.05, 2.0]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>

        {dispatchedPackages.map((pkg, idx) => (
          <DispatchedParcel
            key={pkg.id}
            boxSize={pkg.boxSize}
            hasPenalty={pkg.hasPenalty}
            index={idx}
          />
        ))}
      </group>

      <CourierEffects />
    </group>
  );
}
