"use client";
import { useRef, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import type { Planet } from "@/lib/types";

interface Props {
  planets: Planet[];
  onPlanetClick: (planet: Planet) => void;
  onPlanetLongPress?: (planet: Planet) => void;
}

const PICK_COLORS = [
  "#2FD9A8",
  "#8B5CF6",
  "#2FE0C9",
  "#E8934A",
  "#C89A5B",
  "#5B6FE8",
];

function pickColor(id: string): string {
  const hash = id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return PICK_COLORS[hash % PICK_COLORS.length];
}

function toThreeColor(hex: string): THREE.Color {
  return new THREE.Color(hex);
}

function planetSize3D(stage: string): number {
  switch (stage) {
    case "GALASSIA":
      return 1.1;
    case "SISTEMA":
      return 0.92;
    case "PIANETA":
      return 0.74;
    default:
      return 0.56;
  }
}

interface OrbitalState {
  baseAngle: number;
  speed: number;
  radius: number;
}

function computeOrbit(
  index: number,
  total: number,
  orbitalDistance: number,
): OrbitalState {
  const radius = 2 + orbitalDistance * 5;
  const baseAngle = (index / Math.max(total, 1)) * 2 * Math.PI - Math.PI / 2;
  const speed = 0.2 / (1 + orbitalDistance * 0.5);
  return { baseAngle, speed, radius };
}

function Sun() {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Sprite>(null);

  useEffect(() => {
    // Create glow texture procedurally for better corona effect
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, "rgba(255,200,80,0.6)");
    gradient.addColorStop(0.1, "rgba(255,180,60,0.35)");
    gradient.addColorStop(0.25, "rgba(255,150,40,0.12)");
    gradient.addColorStop(0.5, "rgba(255,100,20,0.04)");
    gradient.addColorStop(1, "rgba(255,60,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    const texture = new THREE.CanvasTexture(canvas);
    if (glowRef.current) {
      glowRef.current.material.map = texture;
      glowRef.current.material.needsUpdate = true;
    }
  }, []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.elapsedTime;
    // Slow rotation
    meshRef.current.rotation.y = t * 0.08;
    // Animate shader
    const mat = meshRef.current.material as THREE.ShaderMaterial;
    mat.uniforms.uTime.value = t;
  });

  return (
    <group>
      {/* Animated procedural sun surface */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[1.18, 48, 48]} />
        <shaderMaterial
          uniforms={{
            uTime: { value: 0 },
          }}
          vertexShader={`
            varying vec2 vUv;
            varying vec3 vNormal;
            void main() {
              vUv = uv;
              vNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uTime;
            varying vec2 vUv;
            varying vec3 vNormal;

            // Simple 2D noise
            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
            }

            float smoothNoise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              f = f * f * (3.0 - 2.0 * f);
              float a = hash(i);
              float b = hash(i + vec2(1.0, 0.0));
              float c = hash(i + vec2(0.0, 1.0));
              float d = hash(i + vec2(1.0, 1.0));
              return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
            }

            float fbm(vec2 p) {
              float v = 0.0;
              float a = 0.5;
              for (int i = 0; i < 4; i++) {
                v += a * smoothNoise(p);
                p *= 2.0;
                a *= 0.5;
              }
              return v;
            }

            void main() {
              // Sun colors: warm yellow to orange to dark
              vec3 inner = vec3(1.0, 0.85, 0.5);
              vec3 mid = vec3(0.96, 0.66, 0.24);
              vec3 outer = vec3(0.5, 0.2, 0.02);

              // Surface noise
              vec2 uv = vUv * 6.0;
              float n1 = fbm(uv + uTime * 0.04);
              float n2 = fbm(uv * 1.5 - uTime * 0.06 + 5.0);

              // Granular texture for boiling surface
              float boiling = n1 * 0.6 + n2 * 0.4;
              boiling = clamp(boiling, 0.0, 1.0);

              // Center-to-edge darkening (limb darkening)
              float rim = 1.0 - abs(vUv.y - 0.5) * 1.8;
              float edge = 1.0 - length(vUv - 0.5) * 1.5;
              edge = clamp(edge, 0.0, 1.0);

              // Base color with gradient from center to edge
              vec3 base = mix(inner, mid, 1.0 - edge);
              base = mix(base, outer, pow(1.0 - edge, 3.0) * 0.6);

              // Add surface detail
              base += vec3(0.4, 0.2, 0.0) * (boiling - 0.5) * 0.3;
              base += vec3(1.0, 0.6, 0.2) * (n2 - 0.5) * 0.08;

              // Bright hot spots
              float spots = smoothNoise(uv * 0.8 + uTime * 0.02);
              float hot = smoothstep(0.6, 0.9, spots);
              base += vec3(1.0, 0.9, 0.5) * hot * 0.2 * edge;

              // Rim glow
              float rimGlow = pow(1.0 - edge, 2.0) * 0.15;
              base += vec3(1.0, 0.5, 0.1) * rimGlow;

              gl_FragColor = vec4(base, 1.0);
            }
          `}
        />
      </mesh>
      {/* Glow sprite (billboarded corona) — soft radial gradient */}
      <sprite ref={glowRef} scale={[12, 12, 1]}>
        <spriteMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={0.35}
        />
      </sprite>
      {/* Inner soft glow sphere */}
      <mesh>
        <sphereGeometry args={[1.3, 24, 24]} />
        <meshBasicMaterial
          color="#FFD37A"
          transparent
          opacity={0.04}
          depthWrite={false}
        />
      </mesh>
      <pointLight color="#F5A93C" intensity={60} distance={30} decay={0.5} />
    </group>
  );
}

function OrbitRing({ radius }: { radius: number }) {
  const points: THREE.Vector3[] = [];
  const segments = 64;
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(
      new THREE.Vector3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius),
    );
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);

  return (
    <line geometry={geometry}>
      <lineBasicMaterial color="white" opacity={0.18} transparent />
    </line>
  );
}

function OrbitingPlanet({
  planet,
  orbit,
}: {
  planet: Planet;
  orbit: OrbitalState;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const color = toThreeColor(pickColor(planet.id));
  const size = planetSize3D(planet.stage);
  const hasRings = planet.genome?.visual_dna.ring_system ?? false;

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const angle = orbit.baseAngle + clock.elapsedTime * orbit.speed;
    groupRef.current.position.x = Math.cos(angle) * orbit.radius;
    groupRef.current.position.z = Math.sin(angle) * orbit.radius;
  });

  return (
    <group ref={groupRef}>
      {/* Clickable area */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          window.dispatchEvent(
            new CustomEvent("planet-click", { detail: planet.id }),
          );
        }}
      >
        <sphereGeometry args={[size * 1.5, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* Soft glow aura */}
      <mesh>
        <sphereGeometry args={[size * 2.5, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.04}
          depthWrite={false}
        />
      </mesh>
      {/* Planet sphere */}
      <mesh>
        <sphereGeometry args={[size, 24, 24]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Rings */}
      {hasRings && (
        <mesh rotation={[1.2, 0.3, 0]}>
          <ringGeometry args={[size * 0.7, size * 1.0, 48]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.25}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      {/* Label */}
      <Text
        position={[0, -size - 0.4, 0]}
        fontSize={0.2}
        color={color.getStyle()}
        anchorX="center"
        anchorY="top"
      >
        {planet.name}
      </Text>
      <Text
        position={[0, -size - 0.65, 0]}
        fontSize={0.14}
        color="#6C6C7E"
        anchorX="center"
        anchorY="top"
      >
        {planet.mass ?? 0} note
      </Text>
    </group>
  );
}

function PlanetScene({
  planets,
  onPlanetClick,
}: {
  planets: Planet[];
  onPlanetClick: (planet: Planet) => void;
}) {
  const orbits = planets.map((p, i) =>
    computeOrbit(i, planets.length, p.orbital_distance),
  );

  useEffect(() => {
    function handler(e: CustomEvent) {
      const pid = e.detail;
      const planet = planets.find((p) => p.id === pid);
      if (planet) onPlanetClick(planet);
    }
    window.addEventListener("planet-click" as any, handler as any);
    return () =>
      window.removeEventListener("planet-click" as any, handler as any);
  }, [planets, onPlanetClick]);

  const ringRadii = [3.5, 5.5, 7.5, 10];

  return (
    <>
      <ambientLight intensity={0.15} />
      <Sun />
      {ringRadii.map((r) => (
        <OrbitRing key={r} radius={r} />
      ))}
      {planets.map((planet, i) => (
        <OrbitingPlanet key={planet.id} planet={planet} orbit={orbits[i]} />
      ))}
    </>
  );
}

export function SolarSystem({ planets, onPlanetClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 400, height: 400 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        setSize({ width: w, height: w });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-[560px] mx-auto"
      style={{ height: size.width }}
    >
      <Canvas
        camera={{ position: [0, 8, 14], fov: 40 }}
        gl={{ antialias: true }}
      >
        <OrbitControls
          enablePan={false}
          enableDamping
          dampingFactor={0.1}
          maxPolarAngle={Math.PI / 2.2}
          minPolarAngle={Math.PI / 5}
          minDistance={6}
          maxDistance={30}
        />
        <PlanetScene planets={planets} onPlanetClick={onPlanetClick} />
      </Canvas>
    </div>
  );
}

interface Props {
  planets: Planet[];
  onPlanetClick: (planet: Planet) => void;
  onPlanetLongPress: (planet: Planet) => void;
}
