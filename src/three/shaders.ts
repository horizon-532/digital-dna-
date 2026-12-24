/**
 * Custom GLSL shaders for INDER's central star, solar corona, and planetary Fresnel atmospheres.
 * Zero post-processing passes required — delivers cinematic glow smoothly on Intel integrated GPUs.
 */

export const SUN_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;

  void main() {
    vPosition = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const SUN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;

  // Compact 3D value noise for seamless solar granulation
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.06 + vec3(0.4, -0.3, 0.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vPosition);
    float t = uTime * 0.12;

    float n1 = fbm(dir * 3.4 + vec3(t, -t * 0.7, t * 0.4));
    float n2 = fbm(dir * 6.8 - vec3(t * 0.6, t * 0.9, -t * 0.5) + n1 * 1.6);
    float plasma = clamp(n1 * 0.52 + n2 * 0.62, 0.0, 1.0);

    // Rich golden-amber photosphere palette
    vec3 deepAmber = vec3(0.66, 0.24, 0.03);
    vec3 goldCore = vec3(0.98, 0.68, 0.18);
    vec3 hotWhite = vec3(1.0, 0.95, 0.76);

    vec3 col = mix(deepAmber, goldCore, smoothstep(0.22, 0.66, plasma));
    col = mix(col, hotWhite, smoothstep(0.64, 0.94, plasma));

    // Limb darkening + subtle bright edge corona
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float ndv = clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);
    float limb = pow(1.0 - ndv, 2.2);
    col = mix(col, vec3(1.0, 0.80, 0.34), limb * 0.55);

    gl_FragColor = vec4(col * 1.18, 1.0);
  }
`;

export const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uPower;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 viewDir = normalize(vViewPosition);
    float rim = 1.0 - clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);
    float glow = pow(rim, uPower) * uIntensity;
    gl_FragColor = vec4(uColor, glow);
  }
`;

export const CORONA_SHELL_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const CORONA_SHELL_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uInnerColor;
  uniform vec3 uOuterColor;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 viewDir = normalize(vViewPosition);
    float rim = clamp(dot(-normalize(vNormal), viewDir), 0.0, 1.0);
    float pulse = 0.94 + 0.06 * sin(uTime * 1.3);
    float strength = pow(rim, 3.0) * 0.72 * pulse;
    vec3 color = mix(uOuterColor, uInnerColor, pow(rim, 1.5));
    gl_FragColor = vec4(color, strength);
  }
`;
