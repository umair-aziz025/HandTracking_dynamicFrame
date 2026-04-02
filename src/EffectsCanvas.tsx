import { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

const fragmentShader = `
uniform sampler2D uTexture;
uniform vec4 uBox;
uniform float uTime;
uniform float uEffect;
uniform vec2 uResolution;

varying vec2 vUv;

// Simplex 2D noise helpers
vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
           -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
  + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m;
  m = m*m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 uv = vec2(1.0 - vUv.x, vUv.y); // Mirror vertically across X
  vec4 baseColor = texture2D(uTexture, uv);
  
  // Is inside box? Note: Box coordinates: xMin, yMin, xMax, yMax
  bool inBox = (uv.x >= uBox.x && uv.y >= uBox.y && uv.x <= uBox.z && uv.y <= uBox.w);
  
  // Has valid box?
  if(!inBox || uBox.z <= 0.0) {
    gl_FragColor = baseColor;
    return;
  }
  
  // Edge border
  float edgeDistX = min(uv.x - uBox.x, uBox.z - uv.x);
  float edgeDistY = min(uv.y - uBox.y, uBox.w - uv.y);
  if (edgeDistX < 0.005 || edgeDistY < 0.005) {
    gl_FragColor = vec4(1.0);
    return;
  }
  
  vec3 finalColor = baseColor.rgb;
  
  // Pre-calculate common samples
  // Effect 1
  vec2 dispUv = uv + vec2(snoise(uv * 5.0 + uTime), snoise(uv * 5.0 - uTime)) * 0.05;
  vec3 eff1Color = texture2D(uTexture, dispUv).rgb;
  float lum1 = dot(eff1Color, vec3(0.299, 0.587, 0.114));
  
  // Effect 2 & 3
  float lumBase = dot(baseColor.rgb, vec3(0.299, 0.587, 0.114));
  
  // Effect 4
  float aspect = uResolution.x / uResolution.y;
  float gridX = 80.0;
  float gridY = gridX / aspect;
  vec2 gridUv = vec2(floor(uv.x * gridX) / gridX, floor(uv.y * gridY) / gridY);
  vec3 eff4Color = texture2D(uTexture, gridUv + vec2(0.5/gridX, 0.5/gridY)).rgb;
  float lum4 = dot(eff4Color, vec3(0.299, 0.587, 0.114));
  
  // Effect 5
  float r = texture2D(uTexture, uv + vec2(snoise(vec2(uTime, 0.0)) * 0.02, 0.0)).r;
  float g = texture2D(uTexture, uv + vec2(snoise(vec2(0.0, uTime)) * 0.02, 0.0)).g;
  float b = texture2D(uTexture, uv + vec2(snoise(vec2(uTime, uTime)) * 0.02, 0.0)).b;
  
  // Effect 6 setup (Sobel edges, 8 surrounding pixels)
  vec2 texel = 1.0 / uResolution;
  float tl = texture2D(uTexture, uv + vec2(-texel.x, -texel.y)).r;
  float tc = texture2D(uTexture, uv + vec2(0.0, -texel.y)).r;
  float tr = texture2D(uTexture, uv + vec2(texel.x, -texel.y)).r;
  float ml = texture2D(uTexture, uv + vec2(-texel.x, 0.0)).r;
  float mr = texture2D(uTexture, uv + vec2(texel.x, 0.0)).r;
  float bl = texture2D(uTexture, uv + vec2(-texel.x, texel.y)).r;
  float bc = texture2D(uTexture, uv + vec2(0.0, texel.y)).r;
  float br = texture2D(uTexture, uv + vec2(texel.x, texel.y)).r;

  float sobelX = (-tl - 2.0 * ml - bl) + (tr + 2.0 * mr + br);
  float sobelY = (-tl - 2.0 * tc - tr) + (bl + 2.0 * bc + br);
  float edge = sqrt(sobelX*sobelX + sobelY*sobelY);
  
  if (uEffect < 0.5) {
    // 1. Burning
    // vec3(0.1, 0, 0) -> vec3(1, 0, 0) -> vec3(1, 0.5, 0) -> vec3(1, 1, 0)
    vec3 c = mix(vec3(0.1, 0.0, 0.0), vec3(1.0, 0.0, 0.0), smoothstep(0.0, 0.33, lum1));
    c = mix(c, vec3(1.0, 0.5, 0.0), smoothstep(0.33, 0.66, lum1));
    c = mix(c, vec3(1.0, 1.0, 0.0), smoothstep(0.66, 1.0, lum1));
    finalColor = c;
  } else if (uEffect < 1.5) {
    // 2. Glow
    float boosted = pow(lumBase, 1.2) * 1.5;
    float edgeNoise = snoise(uv * 200.0 + uTime * 0.5) * 0.15;
    float core = smoothstep(0.5 + edgeNoise, 0.7 + edgeNoise, boosted);
    float halo = smoothstep(0.2 + edgeNoise, 0.6 + edgeNoise, boosted);
    finalColor = mix(vec3(0.0), vec3(0.4, 0.9, 1.0), halo);
    finalColor = mix(finalColor, vec3(1.0), core);
  } else if (uEffect < 2.5) {
    // 3. Thermal Vision
    float t = clamp((lumBase - 0.1) * 1.2, 0.0, 1.0);
    vec3 c = mix(vec3(0.0, 0.0, 0.2), vec3(0.1, 0.0, 1.0), smoothstep(0.0, 0.25, t));
    c = mix(c, vec3(0.0, 1.0, 0.0), smoothstep(0.25, 0.5, t));
    c = mix(c, vec3(1.0, 0.9, 0.0), smoothstep(0.5, 0.75, t));
    c = mix(c, vec3(1.0, 0.0, 0.0), smoothstep(0.75, 1.0, t));
    finalColor = c;
  } else if (uEffect < 3.5) {
    // 4. Pixelated
    vec2 cellCenter = gridUv + vec2(0.5 / gridX, 0.5 / gridY);
    // aspect-corrected distance
    vec2 delta = (uv - cellCenter) * vec2(gridX, gridY);
    float dist = length(delta);
    if (dist < 0.35) {
      finalColor = vec3(0.0, lum4 > 0.25 ? 1.0 : 0.0, 0.0);
    } else {
      finalColor = vec3(0.0, 0.1, 0.0);
    }
  } else if (uEffect < 4.5) {
    // 5. Glitch
    float scanline = sin(uv.y * 800.0 + uTime * 10.0) * 0.05;
    finalColor = vec3(r, g, b) - vec3(scanline);
  } else {
    // 6. Neon Edges
    finalColor = vec3(0.1, 1.0, 0.8) * edge * 2.5 + baseColor.rgb * 0.3;
  }

  gl_FragColor = vec4(finalColor, 1.0);
}
`;

interface EffectsCanvasProps {
  video: HTMLVideoElement | null;
  boxRef: React.MutableRefObject<[number, number, number, number]>;
  effectIndex: number;
}

export default function EffectsCanvas({ video, boxRef, effectIndex }: EffectsCanvasProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const videoTextureRef = useRef<THREE.VideoTexture | null>(null);

  const fallbackTexture = useMemo(() => {
    const data = new Uint8Array([0, 0, 0, 255]);
    const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    tex.needsUpdate = true;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    return tex;
  }, []);
  
  const uniforms = useMemo<{
    uTexture: { value: THREE.Texture };
    uTime: { value: number };
    uBox: { value: THREE.Vector4 };
    uEffect: { value: number };
    uResolution: { value: THREE.Vector2 };
  }>(() => ({
    uTexture: { value: fallbackTexture },
    uTime: { value: 0 },
    uBox: { value: new THREE.Vector4(0, 0, 0, 0) },
    uEffect: { value: 0 },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
  }), [fallbackTexture]);

  useEffect(() => {
    if (!video) return;

    const tex = new THREE.VideoTexture(video);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    videoTextureRef.current = tex;
    uniforms.uTexture.value = tex;

    return () => {
      tex.dispose();
      videoTextureRef.current = null;
      uniforms.uTexture.value = fallbackTexture;
    };
  }, [video, uniforms, fallbackTexture]);

  useFrame((state) => {
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.ShaderMaterial;
      material.uniforms.uTime.value = state.clock.elapsedTime;
      material.uniforms.uEffect.value = effectIndex;
      material.uniforms.uBox.value.set(
        boxRef.current[0], boxRef.current[1],
        boxRef.current[2], boxRef.current[3]
      );
      material.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    }
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}
