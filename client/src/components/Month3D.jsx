import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { formatDate } from '../lib/dates.js';

const COLORS = { ok: '#4ade80', high: '#fbbf24', low: '#60a5fa', none: '#3a3548' };
const SPACING = 1.25;
const STATUS_WORDS = { ok: 'in range', high: 'high', low: 'low' };

/** Maps an average (40-300 mg/dl) to a tower height. Days without readings get a thin slab. */
export const heightFor = (average) =>
  average == null ? 0.08 : 0.3 + ((Math.min(220, Math.max(80, average)) - 80) / 140) * 4.2;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function Tower({ day, position, delay, selected, onSelect, animate }) {
  const mesh = useRef();
  const startedAt = useRef(null);
  const [hovered, setHovered] = useState(false);
  const target = heightFor(day.future ? null : day.average);
  const worst = day.slots && Object.values(day.slots).includes('low') ? 'low' : day.slots && Object.values(day.slots).includes('high') ? 'high' : day.status;
  const color = day.future ? '#1f1c2b' : COLORS[worst ?? 'none'];
  const active = hovered || selected;

  // Every frame: grow the tower up (staggered by `delay`) and gently enlarge it when hovered.
  useFrame((state) => {
    const m = mesh.current;
    if (!m) return;
    if (startedAt.current === null) startedAt.current = state.clock.elapsedTime;
    const t = animate ? Math.min(1, Math.max(0, (state.clock.elapsedTime - startedAt.current - delay) / 0.8)) : 1;
    const eased = 1 - (1 - t) ** 3;
    const h = Math.max(0.001, target * eased);
    m.scale.y = h;
    m.position.y = h / 2;
    const width = THREE.MathUtils.lerp(m.scale.x, active ? 1.08 : 1, 0.2);
    m.scale.x = width;
    m.scale.z = width;
  });

  const interactive = !day.future;

  return (
    <group position={position}>
      <mesh
        ref={mesh}
        castShadow
        receiveShadow
        onPointerOver={interactive ? (e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; } : undefined}
        onPointerOut={interactive ? () => { setHovered(false); document.body.style.cursor = ''; } : undefined}
        onClick={interactive ? (e) => { e.stopPropagation(); onSelect(day.date); } : undefined}
      >
        <boxGeometry args={[0.9, 1, 0.9]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={day.future ? 0 : active ? 0.95 : 0.35}
          roughness={0.35}
          metalness={0.15}
        />
      </mesh>
      {selected && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
          <ringGeometry args={[0.66, 0.78, 48]} />
          <meshBasicMaterial color="#ff4d8d" />
        </mesh>
      )}
      {hovered && (
        <Html position={[0, target + 0.6, 0]} center distanceFactor={10} style={{ pointerEvents: 'none' }}>
          <div className="tower-tip">
            <strong>{formatDate(day.date, { day: 'numeric', month: 'short' })}</strong>
            {day.count
              ? <span>avg {day.average} mg/dl · {STATUS_WORDS[day.status]} · {day.count} reading{day.count > 1 ? 's' : ''}</span>
              : <span>No readings</span>}
          </div>
        </Html>
      )}
    </group>
  );
}

/** The whole month as a little 3D city: one tower per day, laid out like a calendar. */
export default function Month3D({ month, selected, onSelect }) {
  const animate = !prefersReducedMotion();
  const lead = (new Date(`${month.from}T12:00:00`).getDay() + 6) % 7; // weeks start on Monday
  const weeks = Math.ceil((lead + month.days.length) / 7);
  const bandBottom = heightFor(70);
  const bandTop = heightFor(180);

  const towers = month.days.map((day, i) => {
    const index = lead + i;
    const col = index % 7;
    const row = Math.floor(index / 7);
    return { day, delay: i * 0.035, position: [(col - 3) * SPACING, 0, (row - (weeks - 1) / 2) * SPACING] };
  });

  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [7.5, 7, 8.5], fov: 40 }} aria-hidden="true">
      <color attach="background" args={['#0c0b14']} />
      <fog attach="fog" args={['#0c0b14', 14, 30]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[5, 10, 4]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-6, 4, -4]} intensity={35} color="#a855f7" />
      <pointLight position={[6, 3, 6]} intensity={28} color="#ff4d8d" />

      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#141221" roughness={0.95} />
      </mesh>

      {/* The 70-180 mg/dl target zone as a see-through green glass slab */}
      <mesh position={[0, (bandBottom + bandTop) / 2, 0]}>
        <boxGeometry args={[7 * SPACING + 0.5, bandTop - bandBottom, weeks * SPACING + 0.5]} />
        <meshBasicMaterial color="#4ade80" transparent opacity={0.07} depthWrite={false} />
      </mesh>

      {towers.map((t) => (
        <Tower key={t.day.date} {...t} selected={t.day.date === selected} onSelect={onSelect} animate={animate} />
      ))}

      <OrbitControls
        enablePan={false}
        minDistance={7}
        maxDistance={18}
        maxPolarAngle={Math.PI / 2.2}
        autoRotate={animate}
        autoRotateSpeed={0.6}
      />
    </Canvas>
  );
}
