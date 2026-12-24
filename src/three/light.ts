import * as THREE from 'three'
import { film } from './film'

export const MAX_LAMPS = 10

export const light = {
  uFilm: { value: film.texture },
  uFilmMean: { value: film.mean },
  uFilmLevel: { value: 0 },
  uFrame: { value: new THREE.Vector4(7, 3, 4.5, -0.9) },
  uFill: { value: new THREE.Color() },
  uHouse: { value: new THREE.Color() },
  uSlit: { value: new THREE.Color() },
  uGuide: { value: new THREE.Color() },
  uLampColor: { value: new THREE.Color('#ffeb9c') },
  uLamps: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4()) },
}

export const filmChunk = `
  uniform sampler2D uFilm;
  uniform vec3 uFilmMean;
  uniform float uFilmLevel;
  uniform vec4 uFrame;

  vec3 edgeFlux(vec3 a, vec3 b) {
    float c = clamp(dot(a, b), -0.9999, 0.9999);
    float k = abs(c);
    float v = (0.8543985 + (0.4965155 + 0.0145206 * k) * k) / (3.4175940 + (4.1616724 + k) * k);
    return cross(a, b) * (c > 0.0 ? v : 0.5 * inversesqrt(1.0 - c * c) - v);
  }

  vec3 filmFlux(vec3 p) {
    vec3 o = vec3(p.xy, max(p.z, uFrame.w + 0.05));
    vec3 a = normalize(vec3(-uFrame.x, uFrame.z + uFrame.y, uFrame.w) - o);
    vec3 b = normalize(vec3(uFrame.x, uFrame.z + uFrame.y, uFrame.w) - o);
    vec3 c = normalize(vec3(uFrame.x, uFrame.z - uFrame.y, uFrame.w) - o);
    vec3 d = normalize(vec3(-uFrame.x, uFrame.z - uFrame.y, uFrame.w) - o);
    return edgeFlux(a, b) + edgeFlux(b, c) + edgeFlux(c, d) + edgeFlux(d, a);
  }

  vec3 filmColor(vec3 p, vec3 n) {
    float d = max(p.z - uFrame.w, 0.0);
    vec2 at = p.xy + n.xy * d * 0.6;
    vec2 uv = clamp((at - vec2(0.0, uFrame.z)) / (uFrame.xy * 2.0) + 0.5, 0.03, 0.97);
    return mix(texture2D(uFilm, uv).rgb, uFilmMean, 0.75 * smoothstep(0.0, uFrame.x * 3.2, d));
  }

  float received(vec3 flux, vec3 n) {
    float l = length(flux);
    return max((l * l + dot(flux, n)) / (l + 1.0), 0.0);
  }
`

export const lampChunk = `
  uniform vec4 uLamps[${MAX_LAMPS}];

  float lampLight(vec3 p, float reach) {
    float sum = 0.0;
    for (int i = 0; i < ${MAX_LAMPS}; i++) {
      vec4 lamp = uLamps[i];
      if (lamp.w <= 0.0) break;
      vec3 d = p - lamp.xyz;
      sum += lamp.w * exp(-dot(d * vec3(1.0, 0.7, 1.0), d) / (reach * reach));
    }
    return sum;
  }
`

export const finishChunk = `
  vec3 shoulder(vec3 c) {
    float m = max(c.r, max(c.g, c.b));
    float over = max(m - 0.8, 0.0);
    return m > 0.8 ? c * (0.8 + 0.2 * (1.0 - exp(-over * 5.0))) / m : c;
  }

  float dither() {
    return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  }
`

export const finish = `
    #include <colorspace_fragment>
    gl_FragColor.rgb += dither();
`
