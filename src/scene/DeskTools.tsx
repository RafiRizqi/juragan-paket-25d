import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';

function PulseRing({ active, color }: { active: boolean; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current || !active) return;
    const s = 1 + Math.sin(clock.elapsedTime * 6) * 0.08;
    ref.current.scale.set(s, 1, s);
  });
  if (!active) return null;
  return (
    <mesh ref={ref} position={[0, 0.008, 0]}>
      <cylinderGeometry args={[0.36, 0.36, 0.01, 24]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} transparent opacity={0.7} />
    </mesh>
  );
}

export function DeskTools() {
  const step = useGameStore((s) => s.step);
  const upgrades = useGameStore((s) => s.upgrades);
  const sealTape = useGameStore((s) => s.sealTape);
  const printLabelAndDispatch = useGameStore((s) => s.printLabelAndDispatch);
  const [printerHover, setPrinterHover] = useState(false);
  const [tapeHover, setTapeHover] = useState(false);

  const readyToPrint = step === 'PRINT_LABEL';
  const readyToTape = step === 'SEAL_TAPE';
  const hasProPrinter = upgrades.includes('thermal_printer_pro');

  return (
    <group>
      {/* Printer resi kecil di sudut kanan belakang meja (alas di Y = 0) */}
      <group
        position={[1.76, 0, -0.82]}
        onClick={readyToPrint ? (e) => { e.stopPropagation(); document.body.style.cursor = 'auto'; printLabelAndDispatch(); } : undefined}
        onPointerOver={readyToPrint ? (e) => { e.stopPropagation(); setPrinterHover(true); document.body.style.cursor = 'pointer'; } : undefined}
        onPointerOut={readyToPrint ? () => { setPrinterHover(false); document.body.style.cursor = 'auto'; } : undefined}
      >
        <PulseRing active={readyToPrint} color="#22c55e" />
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.12, 0.5]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 0.18, -0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.14, 0.42]} />
          <meshStandardMaterial color={printerHover && readyToPrint ? '#dcfce7' : '#f8fafc'} />
        </mesh>
        <mesh position={[0, 0.16, 0.2]}>
          <boxGeometry args={[0.3, 0.03, 0.04]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 0.135, 0.28]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.24, 0.01, 0.18]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0.141, 0.28]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.16, 0.005, 0.03]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0.14, 0.255, 0.12]}>
          <cylinderGeometry args={[0.022, 0.022, 0.016, 12]} />
          <meshStandardMaterial color={readyToPrint ? '#facc15' : '#22c55e'} emissive={readyToPrint ? '#facc15' : '#22c55e'} emissiveIntensity={readyToPrint ? 0.9 : 0.35} />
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
      <group
        position={[1.76, 0, 0.78]}
        onClick={readyToTape ? (e) => { e.stopPropagation(); document.body.style.cursor = 'auto'; sealTape(); } : undefined}
        onPointerOver={readyToTape ? (e) => { e.stopPropagation(); setTapeHover(true); document.body.style.cursor = 'pointer'; } : undefined}
        onPointerOut={readyToTape ? () => { setTapeHover(false); document.body.style.cursor = 'auto'; } : undefined}
      >
        <PulseRing active={readyToTape} color="#facc15" />
        <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.09, 0.44]} />
          <meshStandardMaterial color={tapeHover && readyToTape ? '#fef08a' : '#eab308'} />
        </mesh>
        <mesh position={[-0.1, 0.16, -0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.18, 0.28]} />
          <meshStandardMaterial color={tapeHover && readyToTape ? '#fef08a' : '#facc15'} />
        </mesh>
        <mesh position={[0.1, 0.16, -0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.18, 0.28]} />
          <meshStandardMaterial color={tapeHover && readyToTape ? '#fef08a' : '#facc15'} />
        </mesh>
        <mesh position={[0, 0.19, -0.04]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.13, 20]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
        <mesh position={[0, 0.19, -0.04]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.136, 16]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0.135, 0.11]} rotation={[0.55, 0, 0]}>
          <boxGeometry args={[0.12, 0.008, 0.18]} />
          <meshStandardMaterial color="#f59e0b" />
        </mesh>
        <mesh position={[0, 0.11, 0.19]} castShadow>
          <boxGeometry args={[0.16, 0.04, 0.03]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      </group>
    </group>
  );
}
