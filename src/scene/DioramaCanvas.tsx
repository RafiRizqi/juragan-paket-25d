import { OrthographicCamera } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { getDaylightPalette } from '../data/time';
import { useGameStore } from '../store/useGameStore';
import { PackingDesk } from './PackingDesk';
import { WarehouseRoom } from './WarehouseRoom';

function ResponsiveCamera() {
  const size = useThree((s) => s.size);
  const zoom = Math.max(46, Math.min(82, Math.min(size.width / 17.5, size.height / 10.5)));

  return (
    <OrthographicCamera
      makeDefault
      position={[10, 10, 10]}
      zoom={zoom}
      near={-50}
      far={100}
      onUpdate={(cam) => cam.lookAt(0, 0, 0)}
    />
  );
}

function DaylightRig() {
  const currentTimeMinutes = useGameStore((s) => s.currentTimeMinutes);
  const palette = getDaylightPalette(currentTimeMinutes);

  return (
    <>
      <color attach="background" args={[palette.bgColor]} />
      <ambientLight intensity={0.28} color="#fff7ed" />
      <hemisphereLight args={[palette.windowColor, '#94a3b8', 0.65]} />

      <directionalLight
        position={palette.sunPosition}
        intensity={palette.sunIntensity}
        color={palette.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={4}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
      />

      <directionalLight position={[8, 9, 8]} intensity={0.4} color="#dbeafe" />
    </>
  );
}

export function DioramaCanvas() {
  return (
    <Canvas shadows dpr={[1, 2]} className="h-full w-full">
      <ResponsiveCamera />
      <DaylightRig />
      <WarehouseRoom />
      <PackingDesk />
    </Canvas>
  );
}
