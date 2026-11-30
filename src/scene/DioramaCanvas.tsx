import { OrthographicCamera } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { PackingDesk } from './PackingDesk';
import { WarehouseRoom } from './WarehouseRoom';

export function DioramaCanvas() {
  return (
    <Canvas shadows dpr={[1, 2]} className="h-full w-full">
      <color attach="background" args={['#dbeafe']} />

      <OrthographicCamera
        makeDefault
        position={[10, 10, 10]}
        zoom={68}
        near={-50}
        far={100}
        onUpdate={(cam) => cam.lookAt(0, 0, 0)}
      />

      <ambientLight intensity={0.7} />
      <directionalLight
        position={[8, 14, 6]}
        intensity={1.15}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <directionalLight position={[-6, 6, -4]} intensity={0.35} />

      <WarehouseRoom />
      <PackingDesk />
    </Canvas>
  );
}
