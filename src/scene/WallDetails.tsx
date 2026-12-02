import { memo } from 'react';
import { getDaylightPalette } from '../data/time';
import { useGameStore } from '../store/useGameStore';

const SCHEDULE_ROWS = [
  { y: 0.2, color: '#facc15', w: 1.12 },
  { y: -0.02, color: '#38bdf8', w: 0.96 },
  { y: -0.24, color: '#4ade80', w: 1.18 },
  { y: -0.46, color: '#fb7185', w: 0.88 },
];

export const WallDetails = memo(function WallDetails() {
  const hasWideRack = useGameStore((s) => s.upgrades.includes('wide_order_rack'));
  const currentTimeMinutes = useGameStore((s) => s.currentTimeMinutes);
  const daylight = getDaylightPalette(currentTimeMinutes);

  return (
    <group>
      {/* Jendela industri di dinding kiri (-X) */}
      <group position={[-4.85, 1.45, -0.15]}>
        <mesh castShadow>
          <boxGeometry args={[0.1, 1.9, 2.3]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0.04, 0, 0]}>
          <boxGeometry args={[0.04, 1.68, 2.08]} />
          <meshStandardMaterial color={daylight.windowColor} emissive={daylight.windowEmissive} emissiveIntensity={0.48} />
        </mesh>
        <mesh position={[0.07, 0, 0]} castShadow>
          <boxGeometry args={[0.04, 1.72, 0.07]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0.07, 0, 0]} castShadow>
          <boxGeometry args={[0.04, 0.07, 2.12]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0.1, -0.97, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.08, 2.42]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      </group>

      {/* Pantulan cahaya matahari miring dinamis di lantai */}
      <mesh position={[daylight.patchOffsetX, -1.792, 0.15]}>
        <boxGeometry args={[3.2, 0.01, 2.2]} />
        <meshStandardMaterial color={daylight.windowColor} transparent opacity={daylight.patchOpacity} />
      </mesh>

      {/* Papan jadwal kiriman di dinding belakang kanan (-Z) */}
      <group position={[3.85, 1.05, -4.85]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.9, 1.45, 0.08]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <boxGeometry args={[1.72, 1.27, 0.03]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0.48, 0.055]}>
          <boxGeometry args={[1.56, 0.2, 0.02]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
        {SCHEDULE_ROWS.map((row, idx) => (
          <group key={idx} position={[-0.08, row.y, 0.055]}>
            <mesh position={[-0.58, 0, 0]}>
              <boxGeometry args={[0.16, 0.12, 0.02]} />
              <meshStandardMaterial color={row.color} />
            </mesh>
            <mesh position={[0.12, 0, 0]}>
              <boxGeometry args={[row.w, 0.08, 0.015]} />
              <meshStandardMaterial color="#94a3b8" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.74, 0.08]} castShadow>
          <boxGeometry args={[1.2, 0.05, 0.1]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      </group>

      {hasWideRack && (
        <group position={[5.25, 1.05, -4.85]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.75, 1.45, 0.08]} />
            <meshStandardMaterial color="#065f46" />
          </mesh>
          <mesh position={[0, 0.45, 0.05]}>
            <boxGeometry args={[0.56, 0.24, 0.02]} />
            <meshStandardMaterial color="#f59e0b" />
          </mesh>
          <mesh position={[0, -0.1, 0.05]}>
            <boxGeometry args={[0.56, 0.65, 0.02]} />
            <meshStandardMaterial color="#ecfdf5" />
          </mesh>
        </group>
      )}

      {/* Poster SOP gudang / label fragile di dinding kiri (-X) */}
      <group position={[-4.85, 1.15, -2.75]}>
        <mesh castShadow>
          <boxGeometry args={[0.06, 1.35, 1.0]} />
          <meshStandardMaterial color="#f59e0b" />
        </mesh>
        <mesh position={[0.025, 0, 0]}>
          <boxGeometry args={[0.03, 1.18, 0.84]} />
          <meshStandardMaterial color="#fffbeb" />
        </mesh>
        <mesh position={[0.042, 0.34, 0]}>
          <boxGeometry args={[0.02, 0.34, 0.64]} />
          <meshStandardMaterial color="#ef4444" />
        </mesh>
        <mesh position={[0.042, -0.05, 0]}>
          <boxGeometry args={[0.02, 0.12, 0.6]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0.042, -0.26, 0]}>
          <boxGeometry args={[0.02, 0.12, 0.52]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      </group>
    </group>
  );
});
