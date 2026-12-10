export const SHADER_CONFIG = {
  renderScale: 0.75,
  blockPx: 3.0,
  drawDist: 72.0,
  lodPrefab: 0.8,
  camAlt: 12.0,
  chunk: 16,
  grid: 16,
  syncRadius: 5,
  loadRadius: 7,
  chunksPerFrame: 2,
}

export const VERTEX_SHADER_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`.trim()

export const FRAGMENT_SHADER_SRC = `
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uMouse;
uniform vec2 uSeed;
uniform vec2 uCamPos;
uniform float uCamYaw;
uniform float uSunAzimuth;
uniform float uSunElevation;
uniform float uShadeSteps;
uniform float uDither;
uniform float uEdge;
uniform float uParallax;
uniform float uContrast;
uniform float uDrawDist;
uniform float uLodPrefab;
uniform float uCamAlt;
uniform sampler2D uWorld;

float gT = 0.0;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973) + vec3(uSeed.x, uSeed.y, uSeed.x * 0.73));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec4 columnAt(vec2 xz) {
  return texture2D(uWorld, (mod(floor(xz), 256.0) + 0.5) / 256.0);
}

float runMat(float idx) {
  if (idx < 0.5) return 2.0;
  if (idx < 1.5) return 3.0;
  if (idx < 2.5) return 4.0;
  return 6.0;
}

// 0=air, 1=turf, 2=stone, 3=trunk, 4=leaves, 5=dark water, 6=monolith, 7=snow/peak
float mapVoxel(vec3 p) {
  if (p.y < 0.0) return 2.0;
  if (p.y > 19.0) return 0.0;

  vec4 c = columnAt(p.xz);
  float th = floor(c.r * 255.0 + 0.5);

  if (p.y <= th) {
    if (th <= 1.5 && p.y >= 1.0) return 5.0;
    if (th >= 10.5 && p.y >= th - 0.1) return 7.0;
    if (p.y >= th - 0.1) return 1.0;
    return 2.0;
  }

  float nRuns = floor(c.a * 255.0 + 0.5);
  if (nRuns > 0.5 && gT < uLodPrefab) {
    float dy = p.y - th;
    float c1 = floor(c.g * 255.0 + 0.5);
    float s1 = mod(floor(c1 / 8.0), 8.0) + 1.0;
    float e1 = mod(c1, 8.0) + 1.0;
    if (dy > s1 - 0.5 && dy < e1 + 0.5) return runMat(floor(c1 / 64.0));
    if (nRuns > 1.5) {
      float c2 = floor(c.b * 255.0 + 0.5);
      float s2 = mod(floor(c2 / 8.0), 8.0) + 1.0;
      float e2 = mod(c2, 8.0) + 1.0;
      if (dy > s2 - 0.5 && dy < e2 + 0.5) return runMat(floor(c2 / 64.0));
    }
  }

  return 0.0;
}

float bayer4(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float x0 = mod(q.x, 2.0);
  float y0 = mod(q.y, 2.0);
  float x1 = floor(q.x * 0.5);
  float y1 = floor(q.y * 0.5);
  float m0 = (x0 == 0.0 && y0 == 0.0) ? 0.0 :
             (x0 == 1.0 && y0 == 1.0) ? 1.0 :
             (x0 == 1.0 && y0 == 0.0) ? 2.0 : 3.0;
  float m1 = (x1 == 0.0 && y1 == 0.0) ? 0.0 :
             (x1 == 1.0 && y1 == 1.0) ? 1.0 :
             (x1 == 1.0 && y1 == 0.0) ? 2.0 : 3.0;
  return (m0 * 4.0 + m1) / 16.0 - 0.5;
}

float traceShadow(vec3 ro, vec3 rd) {
  vec3 mapPos = floor(ro);
  vec3 invRd = 1.0 / (rd + vec3(1e-6));
  vec3 deltaDist = abs(invRd);
  vec3 rayStep = sign(rd);
  vec3 sideDist = (rayStep * (mapPos - ro) + rayStep * 0.5 + 0.5) * deltaDist;

  for (int i = 0; i < 22; i++) {
    if (sideDist.x < sideDist.y) {
      if (sideDist.x < sideDist.z) {
        sideDist.x += deltaDist.x;
        mapPos.x += rayStep.x;
      } else {
        sideDist.z += deltaDist.z;
        mapPos.z += rayStep.z;
      }
    } else {
      if (sideDist.y < sideDist.z) {
        sideDist.y += deltaDist.y;
        mapPos.y += rayStep.y;
      } else {
        sideDist.z += deltaDist.z;
        mapPos.z += rayStep.z;
      }
    }
    if (mapPos.y > 19.5) return 1.0;
    if (mapVoxel(mapPos) > 0.5) return 0.22;
  }
  return 1.0;
}

float softShadow(vec3 hitPos, vec3 n, vec3 sunDir, vec2 pixCoord) {
  vec3 o = hitPos + n * 0.04;
  vec3 up = abs(sunDir.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 t1 = normalize(cross(sunDir, up));
  vec3 t2 = cross(sunDir, t1);
  float a = (bayer4(pixCoord) + 0.5) * 6.2831853;
  vec3 off = (t1 * cos(a) + t2 * sin(a)) * 0.05;
  float s1 = traceShadow(o, normalize(sunDir + off));
  float s2 = traceShadow(o, normalize(sunDir - off));
  return 0.5 * (s1 + s2);
}

float voxelAO(vec3 mapPos, vec3 n, vec2 fuv) {
  vec3 t1 = abs(n.x) > 0.5 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t2 = cross(n, t1);
  vec3 base = mapPos + n;

  float s1 = mapVoxel(base + t1) > 0.5 ? 1.0 : 0.0;
  float s2 = mapVoxel(base - t1) > 0.5 ? 1.0 : 0.0;
  float s3 = mapVoxel(base + t2) > 0.5 ? 1.0 : 0.0;
  float s4 = mapVoxel(base - t2) > 0.5 ? 1.0 : 0.0;

  float ao = 1.0;
  ao -= s1 * smoothstep(0.45, 1.0, fuv.x) * 0.28;
  ao -= s2 * smoothstep(0.55, 0.0, fuv.x) * 0.28;
  ao -= s3 * smoothstep(0.45, 1.0, fuv.y) * 0.28;
  ao -= s4 * smoothstep(0.55, 0.0, fuv.y) * 0.28;
  return clamp(ao, 0.34, 1.0);
}

void main() {
  vec2 pixCoord = floor(gl_FragCoord.xy);
  vec2 uv = (pixCoord + 0.5 - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
  float pixAngle = 1.15 / min(uResolution.x, uResolution.y);

  gT = 0.0;

  vec3 ro = vec3(uCamPos.x, uCamAlt, uCamPos.y);

  float yaw = uCamYaw + uMouse.x * uParallax * 0.16;
  float pitch = clamp(-0.34 + uMouse.y * uParallax * 0.11, -0.75, 0.20);

  vec3 forward = normalize(vec3(
    sin(yaw) * cos(pitch),
    sin(pitch),
    cos(yaw) * cos(pitch)
  ));
  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, forward);

  vec3 rd = normalize(forward + uv.x * right * 1.15 + uv.y * up * 1.15);

  vec3 sunDir = normalize(vec3(
    cos(uSunElevation) * sin(uSunAzimuth),
    sin(uSunElevation),
    cos(uSunElevation) * cos(uSunAzimuth)
  ));

  vec3 mapPos = floor(ro);
  vec3 invRd = 1.0 / (rd + vec3(1e-6));
  vec3 deltaDist = abs(invRd);
  vec3 rayStep = sign(rd);
  vec3 sideDist = (rayStep * (mapPos - ro) + rayStep * 0.5 + 0.5) * deltaDist;
  vec3 mask = vec3(0.0, 1.0, 0.0);

  float mat = 0.0;
  bool hit = false;

  for (int i = 0; i < 96; i++) {
    gT = min(min(sideDist.x, sideDist.y), sideDist.z);
    if (gT > uDrawDist) break;
    if (mapPos.y > 19.0 && rayStep.y >= 0.0) break;

    mat = mapVoxel(mapPos);
    if (mat > 0.5) {
      float te = max(dot(mask, (mapPos - ro + 0.5 - 0.5 * rayStep) * invRd), 0.0);
      float keep = smoothstep(1.5, 5.0, te);
      if (keep > bayer4(pixCoord) + 0.5) {
        hit = true;
        break;
      }
    }
    if (sideDist.x < sideDist.y) {
      if (sideDist.x < sideDist.z) {
        sideDist.x += deltaDist.x;
        mapPos.x += rayStep.x;
        mask = vec3(1.0, 0.0, 0.0);
      } else {
        sideDist.z += deltaDist.z;
        mapPos.z += rayStep.z;
        mask = vec3(0.0, 0.0, 1.0);
      }
    } else {
      if (sideDist.y < sideDist.z) {
        sideDist.y += deltaDist.y;
        mapPos.y += rayStep.y;
        mask = vec3(0.0, 1.0, 0.0);
      } else {
        sideDist.z += deltaDist.z;
        mapPos.z += rayStep.z;
        mask = vec3(0.0, 0.0, 1.0);
      }
    }
  }

  float skyBase = clamp(0.09 + max(rd.y, 0.0) * 0.22, 0.06, 0.34);
  float lum = skyBase;

  if (!hit) {
    if (rd.y > 0.025) {
      float ct = (32.0 - ro.y) / rd.y;
      if (ct > 0.0 && ct < 210.0) {
        vec2 cp = ro.xz + rd.xz * ct + vec2(uTime * 0.45, uTime * 0.18);
        vec2 cloudBlock = floor(cp * 0.13);
        float cMask = valueNoise(cloudBlock * 0.33);
        if (cMask > 0.61) {
          lum = mix(skyBase, 0.54, clamp(1.0 - ct / 195.0, 0.15, 0.85));
        }
      }
    }
  } else {
    vec3 n = -mask * rayStep;
    vec3 tPlanes = (mapPos - ro + 0.5 - 0.5 * rayStep) * invRd;
    float dist = max(dot(mask, tPlanes), 0.01);
    vec3 hitPos = ro + rd * dist;

    vec2 fuv = abs(n.x) > 0.5 ? fract(hitPos.yz) :
               abs(n.y) > 0.5 ? fract(hitPos.xz) :
                                fract(hitPos.xy);

    float fp = dist * pixAngle;
    float texFade = 1.0 - smoothstep(0.04, 0.12, fp);
    float midFade = 1.0 - smoothstep(0.10, 0.28, fp);

    vec2 texCell = floor(fuv * 8.0);
    float grain = (hash21(texCell + mapPos.xz * 7.1 + mapPos.y * 13.3) - 0.5) * 0.13 * texFade;

    float albedo = 0.62;
    if (mat < 1.5) {
      float sideTone = fuv.y > 0.72 ? 0.78 : 0.48;
      albedo = n.y > 0.5 ? 0.84 : mix(0.57, sideTone, midFade);
    } else if (mat < 2.5) {
      albedo = 0.56 + (mod(texCell.y, 4.0) < 0.5 ? -0.05 : 0.02) * texFade;
    } else if (mat < 3.5) {
      albedo = 0.34 + (mod(texCell.x, 2.0) < 0.5 ? -0.04 : 0.04) * texFade;
    } else if (mat < 4.5) {
      albedo = 0.66 + (mod(texCell.x + texCell.y, 2.0) < 0.5 ? 0.08 : -0.08) * texFade;
    } else if (mat < 5.5) {
      float rip = floor(fract(hitPos.z * 0.5 + hitPos.x * 0.3 + uTime * 0.35) * 4.0) / 4.0;
      albedo = 0.15 + mix(0.375, rip, midFade) * 0.08;
    } else if (mat < 6.5) {
      float face = 0.90;
      if (fuv.x > 0.25 && fuv.x < 0.75 && fuv.y > 0.25 && fuv.y < 0.75) {
        face = 0.14;
      }
      albedo = mix(0.71, face, midFade);
    } else {
      albedo = 0.94;
    }

    albedo = clamp(albedo + grain, 0.08, 0.96);

    float ndotl = max(dot(n, sunDir), 0.0);

    float shadow = 1.0;
    float sLod = 1.0 - smoothstep(0.35 * uDrawDist, 0.50 * uDrawDist, dist);
    if (ndotl > 0.02 && sLod > 0.001) {
      gT = 0.0;
      shadow = mix(1.0, softShadow(hitPos, n, sunDir, pixCoord), sLod);
    }

    float ao = 1.0;
    float aoLod = 1.0 - smoothstep(0.25 * uDrawDist, 0.40 * uDrawDist, dist);
    if (aoLod > 0.001) {
      gT = 0.0;
      ao = mix(1.0, voxelAO(mapPos, n, fuv), aoLod);
    }

    float faceBias = n.y > 0.5 ? 1.0 : (abs(n.x) > 0.5 ? 0.82 : 0.70);
    float shade = (0.24 * ao * faceBias) + (ndotl * shadow * 0.84);
    lum = albedo * shade;

    float edgeDist = min(min(fuv.x, 1.0 - fuv.x), min(fuv.y, 1.0 - fuv.y));
    float edgeMask = 1.0 - smoothstep(0.02, 0.06 + fp * 0.5, edgeDist);
    float edgeFade = 1.0 - smoothstep(0.10, 0.30, fp);
    lum = mix(lum, lum * 0.12, edgeMask * uEdge * edgeFade);

    float fog = clamp((dist - 16.0) / max(uDrawDist - 20.0, 1.0), 0.0, 1.0);
    lum = mix(lum, skyBase, fog);
  }

  lum = clamp((lum - 0.5) * uContrast + 0.5, 0.0, 1.0);

  float steps = max(2.0, floor(uShadeSteps + 0.5));
  float d = bayer4(pixCoord) * (uDither / steps);
  lum = floor(clamp(lum + d, 0.0, 0.999) * steps) / (steps - 1.0);

  gl_FragColor = vec4(vec3(lum), 1.0);
}
`.trim()

const CHUNK = SHADER_CONFIG.chunk
const MAT_IDX = { 2: 0, 3: 1, 4: 2, 6: 3 }

const CHUNK_SEEDS = [
  [[0, 0, 3, 3], [0, 1, 10, 4], [0, 2, 6, 9], [0, 0, 12, 12], [0, 1, 3, 12], [0, 2, 13, 8]],
  [[1, 1, 8, 8], [1, 0, 3, 4], [1, 2, 12, 11], [0, 1, 3, 12], [1, 0, 12, 3]],
  [[1, 2, 4, 4], [0, 0, 11, 5], [0, 2, 7, 12], [1, 0, 13, 13], [0, 1, 5, 9]],
]

export class VoxelChunkGenerator {
  constructor(worldSeed) {
    this.ns =
      (Math.floor(worldSeed.x * 1000) * 73856093) ^
      (Math.floor(worldSeed.y * 1000) * 19349663)
  }

  genChunk(cx, cz) {
    const data = new Uint8Array(CHUNK * CHUNK * 4)
    const g = new Uint8Array(CHUNK * CHUNK)
    for (let z = 0; z < CHUNK; z++) {
      for (let x = 0; x < CHUNK; x++) {
        const h = this.terrainH(cx * CHUNK + x, cz * CHUNK + z)
        g[z * CHUNK + x] = h
        data[(z * CHUNK + x) * 4] = h
      }
    }

    const rnd = mulberry32(
      Math.floor(this.hash2(cx * 7919 + 13, cz * 104729 + 29) * 4294967296)
    )
    if (rnd() > 0.3) {
      const seed = CHUNK_SEEDS[Math.min(2, Math.floor(rnd() * 3))]
      const crot = Math.floor(rnd() * 4)
      const cmir = rnd() > 0.5
      for (let i = 0; i < seed.length; i++) {
        const s = seed[i]
        const [rx, rz] = rotPoint(s[2], s[3], crot)
        let x = cmir ? 15 - rx : rx
        let z = rz
        x = clamp(x + Math.floor(rnd() * 3) - 1, 2, 13)
        z = clamp(z + Math.floor(rnd() * 3) - 1, 2, 13)
        stamp(data, g, x, z, s[0], s[1], Math.floor(rnd() * 4), rnd() > 0.5)
      }
    }
    return data
  }

  terrainH(x, z) {
    const bw1 = this.vn(x * 0.015, z * 0.015)
    const bw2 = this.vn(x * 0.015 + 31.4, z * 0.015 + 17.8)
    const b = this.vn(x * 0.012 + bw1 * 1.4, z * 0.012 + bw2 * 1.4)

    const w1 = this.vn(x * 0.032 + 5.2, z * 0.032 + 1.3)
    const w2 = this.vn(x * 0.032 + 21.7, z * 0.032 + 9.4)
    const base = this.fbm3(x * 0.048 + w1 * 1.35, z * 0.048 + w2 * 1.35)

    const plains = base * 7.5 + 1.5
    const mesa = Math.floor((base * 12.5 + 2.0) * 0.5) * 2.0
    const islands = (base - 0.38) * 9.0 + 1.0

    let h = plains
    if (b > 0.55) h = mix(plains, mesa, smooth(0.55, 0.8, b))
    else if (b < 0.35) h = mix(islands, plains, smooth(0.15, 0.35, b))

    const rn = Math.abs(this.vn(x * 0.028 + w1 * 2.1, z * 0.028 + w2 * 2.1) - 0.5)
    h = mix(1.0, h, smooth(0.035, 0.11, rn))
    return clamp(Math.floor(h), 1, 14)
  }

  fbm3(x, z) {
    let v = 0
    let a = 0.5
    for (let i = 0; i < 3; i++) {
      v += a * this.vn(x, z)
      const nx = (0.8 * x - 0.6 * z) * 2.03 + 19.7
      const nz = (0.6 * x + 0.8 * z) * 2.03 + 11.3
      x = nx
      z = nz
      a *= 0.5
    }
    return v
  }

  vn(x, z) {
    const ix = Math.floor(x)
    const iz = Math.floor(z)
    const fx = x - ix
    const fz = z - iz
    const ux = fx * fx * (3 - 2 * fx)
    const uz = fz * fz * (3 - 2 * fz)
    const a = this.hash2(ix, iz)
    const b = this.hash2(ix + 1, iz)
    const c = this.hash2(ix, iz + 1)
    const d = this.hash2(ix + 1, iz + 1)
    return mix(mix(a, b, ux), mix(c, d, ux), uz)
  }

  hash2(ix, iz) {
    let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ this.ns
    h = Math.imul(h ^ (h >>> 15), 2246822519)
    h = Math.imul(h ^ (h >>> 13), 3266489917)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

function treeShape(v, lx, lz, dy) {
  const ax = Math.abs(lx)
  const az = Math.abs(lz)
  const onAxis = ax < 0.5 && az < 0.5
  if (v === 0) {
    if (onAxis && dy >= 1 && dy <= 3) return 3
    if (dy >= 3 && dy <= 4 && ax <= 2 && az <= 2 && !(ax > 1.5 && az > 1.5)) return 4
    if (dy === 5 && ax <= 1 && az <= 1 && !(ax > 0.5 && az > 0.5)) return 4
  } else if (v === 1) {
    if (onAxis && dy >= 1 && dy <= 5) return 3
    const m = ax + az
    if (dy >= 2 && dy <= 3 && m <= 2) return 4
    if (dy >= 4 && dy <= 5 && m <= 1) return 4
    if (dy === 6 && m < 0.5) return 4
  } else {
    if (onAxis && dy >= 1 && dy <= 2) return 3
    if (dy >= 2 && dy <= 3 && lx >= -1 && lx <= 2 && az <= 1 && !(lx > 1.5 && az > 0.5)) return 4
    if (dy === 4 && lx >= 0 && lx <= 1 && az < 0.5) return 4
  }
  return 0
}

function structShape(v, lx, lz, dy) {
  const ax = Math.abs(lx)
  const az = Math.abs(lz)
  const onAxis = ax < 0.5 && az < 0.5
  if (v === 0) {
    if (onAxis && dy >= 1 && dy <= 5) return 6
    if (az < 0.5 && lx === 1 && dy === 5) return 6
  } else if (v === 1) {
    if (az < 0.5 && lx === -2 && dy >= 1 && dy <= 4) return 6
    if (az < 0.5 && lx === 2 && dy >= 1 && dy <= 2) return 6
    if (az < 0.5 && lx >= -2 && lx <= -1 && dy === 4) return 6
  } else {
    if (dy === 1 && ax <= 2 && az <= 1) return 2
    if (dy === 2 && ax <= 1 && az <= 1 && !(ax > 0.5 && az > 0.5)) return 2
    if (lx === 1 && az < 0.5 && dy >= 3 && dy <= 4) return 6
  }
  return 0
}

function stamp(data, g, px, pz, kind, variant, rot, mir) {
  const cth = g[pz * CHUNK + px]
  if (cth < 2 || cth > 11.5) return
  for (let dz = -2; dz <= 2; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      const gg = g[(pz + dz) * CHUNK + px + dx]
      if (gg < 2 || Math.abs(gg - cth) > 1) return
    }
  }
  for (let dz = -2; dz <= 2; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      let lx = dx
      let lz = dz
      if (rot === 1) {
        const t = lx
        lx = -lz
        lz = t
      } else if (rot === 2) {
        lx = -lx
        lz = -lz
      } else if (rot === 3) {
        const t = lx
        lx = lz
        lz = -t
      }
      if (mir) lx = -lx

      const gi = (pz + dz) * CHUNK + (px + dx)
      const off = cth - g[gi]
      const runs = []
      let cur = null
      for (let dy = 1; dy <= 7; dy++) {
        const m = kind === 1 ? structShape(variant, lx, lz, dy) : treeShape(variant, lx, lz, dy)
        const dyc = dy + off
        if (m === 0 || dyc < 1 || dyc > 8) {
          cur = null
          continue
        }
        if (cur && cur.m === m && cur.e === dyc - 1) {
          cur.e = dyc
        } else {
          cur = { m, s: dyc, e: dyc }
          runs.push(cur)
        }
      }
      if (runs.length === 0) continue
      const o = gi * 4
      const enc = (r) => MAT_IDX[r.m] * 64 + (r.s - 1) * 8 + (r.e - 1)
      data[o + 1] = enc(runs[0])
      data[o + 2] = runs.length > 1 ? enc(runs[1]) : 0
      data[o + 3] = Math.min(runs.length, 2)
    }
  }
}

function rotPoint(x, z, rot) {
  if (rot === 1) return [15 - z, x]
  if (rot === 2) return [15 - x, 15 - z]
  if (rot === 3) return [z, 15 - x]
  return [x, z]
}

function mulberry32(a) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
function smooth(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
