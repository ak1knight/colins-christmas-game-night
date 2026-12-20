import { MeshStandardMaterial } from 'three';

const noise = `
  float grainHash(vec2 p) {
    vec3 seed = fract(vec3(p.xyx) * 0.1031);
    seed += dot(seed, seed.yzx + 33.33);
    return fract((seed.x + seed.y) * seed.z);
  }

  float grainNoise(vec2 p) {
    vec2 tile = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(grainHash(tile), grainHash(tile + vec2(1.0, 0.0)), f.x),
      mix(grainHash(tile + vec2(0.0, 1.0)), grainHash(tile + vec2(1.0)), f.x),
      f.y
    );
  }
`;

const surfaces = {
  felt: {
    color: 0x285442,
    roughness: 0.97,
    diffuse: `
      vec2 p = venuePosition.xz;
      float mottling = grainNoise(p * 5.0) * 0.25 + grainNoise(p * 39.0) * 0.19;
      float threads = grainNoise(p * vec2(100.0, 220.0));
      float fiberVisibility = 1.0 - smoothstep(0.45, 1.5, length(fwidth(p * 170.0)));
      float edge = smoothstep(0.65, 2.45, length(p));
      diffuseColor.rgb *= (0.9 + mottling + (threads - 0.5) * fiberVisibility * 0.28) * (1.0 - 0.26 * edge);
    `,
    emissive: '',
  },
  ice: {
    color: 0x639eb8,
    roughness: 0.27,
    diffuse: `
      vec2 p = venuePosition.xz;
      float cloud = grainNoise(p * 1.1) * 0.6 + grainNoise(p * 4.7) * 0.4;
      vec2 frost = p * vec2(3.8, 1.25);
      float veins = abs(grainNoise(frost + grainNoise(frost * 2.1)) - 0.5);
      float crystals = 1.0 - smoothstep(0.016, 0.075 + fwidth(veins), veins);
      float skateMarks = grainNoise(p * vec2(33.0, 1.65));
      float rim = smoothstep(0.91, 1.31, abs(p.x));
      diffuseColor.rgb *= 0.67 + cloud * 0.65;
      diffuseColor.rgb += vec3(0.055, 0.20, 0.26) * (crystals * 0.38 + rim * 0.63 + skateMarks * 0.22);
    `,
    emissive: '',
  },
  landing: {
    color: 0xe4a833,
    roughness: 0.38,
    diffuse: `
      vec2 p = venuePosition.xz;
      float wave = sin((p.x + p.y) * 18.0);
      float stripe = smoothstep(-0.2 - fwidth(wave), 0.2 + fwidth(wave), wave);
      float border = max(smoothstep(0.40, 0.47, abs(p.y)), smoothstep(1.10, 1.19, abs(p.x)));
      diffuseColor.rgb *= mix(0.78 + stripe * 0.23, 1.28, border);
    `,
    emissive: `
      vec2 landingPoint = venuePosition.xz;
      float rail = max(smoothstep(0.42, 0.49, abs(landingPoint.y)), smoothstep(1.13, 1.21, abs(landingPoint.x)));
      totalEmissiveRadiance += vec3(1.0, 0.42, 0.055) * (0.13 + rail * 0.82);
    `,
  },
};

export function venueMaterial(surface: keyof typeof surfaces) {
  const { color, roughness, diffuse, emissive } = surfaces[surface];
  const material = new MeshStandardMaterial({ color, roughness });
  material.customProgramCacheKey = () => surface;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 venuePosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvenuePosition = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 venuePosition;\n${noise}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${diffuse}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissive}`);
  };
  return material;
}
