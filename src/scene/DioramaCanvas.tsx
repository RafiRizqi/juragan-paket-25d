import { OrthographicCamera } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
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

export function DioramaCanvas() {
  return (
    <Canvas shadows dpr={[1, 2]} className="h-full w-full">
      <color attach="background" args={['#e7e0d6']} />

      <ResponsiveCamera />

      <ambientLight intensity={0.28} color="#fff7ed" />
      <hemisphereLight args={['#fffbeb', '#94a3b8', 0.65]} />

      {/* Cahaya matahari miring hangat dari arah jendela dinding kiri */}
      <directionalLight
        position={[-9, 12, 5]}
        intensity={1.55}
        color="#ffdfb3"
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

      {/* Cahaya pengisi halus agar bayangan tidak terlalu gelap */}
      <directionalLight position={[8, 9, 8]} intensity={0.42} color="#dbeafe" />

      <WarehouseRoom />
      <PackingDesk />
    </Canvas>
  );
}
