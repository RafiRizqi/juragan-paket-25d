import { useGameStore } from '../store/useGameStore';

export function DeskTools() {
  const step = useGameStore((s) => s.step);
  const upgrades = useGameStore((s) => s.upgrades);
  const readyToPrint = step === 'PRINT_LABEL';
  const hasProPrinter = upgrades.includes('thermal_printer_pro');

  return (
    <group>
      {/* Printer resi kecil di sudut kanan belakang meja (alas di Y = 0) */}
      <group position={[1.76, 0, -0.82]}>
        {/* Bodi dasar printer */}
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.12, 0.5]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        {/* Bodi atas putih */}
        <mesh position={[0, 0.18, -0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.14, 0.42]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        {/* Celah keluar kertas resi */}
        <mesh position={[0, 0.16, 0.2]}>
          <boxGeometry args={[0.3, 0.03, 0.04]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Kertas resi menjulur di depan */}
        <mesh position={[0, 0.135, 0.28]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.24, 0.01, 0.18]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0.141, 0.28]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.16, 0.005, 0.03]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        {/* Lampu indikator status */}
        <mesh position={[0.14, 0.255, 0.12]}>
          <cylinderGeometry args={[0.022, 0.022, 0.016, 12]} />
          <meshStandardMaterial
            color={readyToPrint ? '#facc15' : '#22c55e'}
            emissive={readyToPrint ? '#facc15' : '#22c55e'}
            emissiveIntensity={readyToPrint ? 0.9 : 0.35}
          />
        </mesh>
        {hasProPrinter && (
          <>
            <mesh position={[0, 0.254, -0.02]} castShadow>
              <boxGeometry args={[0.44, 0.018, 0.44]} />
              <meshStandardMaterial color="#f59e0b" />
            </mesh>
            <mesh position={[0.08, 0.268, 0.12]}>
              <cylinderGeometry args={[0.018, 0.018, 0.016, 12]} />
              <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.8} />
            </mesh>
          </>
        )}
      </group>

      {/* Dispenser lakban kuning di sudut kanan depan meja (alas di Y = 0) */}
      <group position={[1.76, 0, 0.78]}>
        {/* Alas dispenser berat */}
        <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.09, 0.44]} />
          <meshStandardMaterial color="#eab308" />
        </mesh>
        {/* Dinding penyangga kiri & kanan */}
        <mesh position={[-0.1, 0.16, -0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.18, 0.28]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        <mesh position={[0.1, 0.16, -0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.18, 0.28]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        {/* Gulungan lakban */}
        <mesh position={[0, 0.19, -0.04]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.13, 20]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
        {/* Inti gulungan putih */}
        <mesh position={[0, 0.19, -0.04]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.136, 16]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        {/* Pita lakban menuju pemotong */}
        <mesh position={[0, 0.135, 0.11]} rotation={[0.55, 0, 0]}>
          <boxGeometry args={[0.12, 0.008, 0.18]} />
          <meshStandardMaterial color="#f59e0b" />
        </mesh>
        {/* Gigi pemotong besi */}
        <mesh position={[0, 0.11, 0.19]} castShadow>
          <boxGeometry args={[0.16, 0.04, 0.03]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      </group>
    </group>
  );
}
