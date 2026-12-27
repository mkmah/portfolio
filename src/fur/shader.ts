import { FIELD_END, CLOUD_START } from './pipeline'

/** Groups from here up rise toward the viewer when active. Lower ones puff outward. */
export const RISE_FROM = 32
export const GROUPS = 64
export const TONES = 14
export const TEXTURE_WIDTH = 512
/** Texels per strand per shape: position + length, normal + tone, comb direction + group. */
export const LAYERS = 3

const f = (value: number) => value.toFixed(4)

export const vertexShader = /* glsl */ `
precision highp float;
precision highp int;

in vec3 position; // x is the side of the ribbon, y runs from root to tip

uniform mat4 projectionMatrix, viewMatrix;
uniform mat4 uFromMatrix, uToMatrix;
uniform highp sampler2D uFromShape, uToShape;
uniform sampler2D uBrush, uFlow;
uniform int uRows;
uniform float uMorph;
uniform float uFromWidth, uToWidth;
uniform float uTime, uAspect, uWind, uIntro;
uniform float uGroups[${GROUPS}];
uniform vec3 uTones[${TONES * 2}];
uniform vec3 uSilk[3];
uniform vec4 uCard;     // x, y, strength, half height of the badge
uniform vec4 uFlowRect; // centre and size of the pipeline
uniform float uWave;    // how far the change of colour has swept across, from 0 to 1
uniform float uFieldUp; // above 0 the pipeline runs upward, and this is the share its field takes
uniform float uFlowOn, uCut, uRootShade, uSheen;

out vec3 vColor;

const float SILK_TONE = 1.;

float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

vec3 toneAt(float tone, float v) {
  tone = clamp(tone, 0., ${f(TONES - 1)});
  int a = int(floor(tone)), b = min(a + 1, ${TONES - 1});
  float k = fract(tone);
  return mix(mix(uTones[a * 2], uTones[b * 2], k), mix(uTones[a * 2 + 1], uTones[b * 2 + 1], k), v);
}

float groupAt(float packed) {
  float group = floor(packed);
  return group < 0. ? 0. : uGroups[int(group)];
}

vec3 raised(vec3 root, vec3 normal, float packed, float amount) {
  vec3 push = packed >= ${f(RISE_FROM)} ? vec3(0., 0., .05) : normal * .045;
  return root + push * amount;
}

void main() {
  float id = float(gl_InstanceID);
  ivec2 texel = ivec2(gl_InstanceID % ${TEXTURE_WIDTH}, gl_InstanceID / ${TEXTURE_WIDTH});
  float r1 = hash(id + .13), r2 = hash(id * 1.7 + 3.1), r3 = hash(id * 2.3 + 7.7);

  ivec2 second = texel + ivec2(0, uRows), third = second + ivec2(0, uRows);
  vec4 a0 = texelFetch(uFromShape, texel, 0), b0 = texelFetch(uToShape, texel, 0);
  vec4 a1 = texelFetch(uFromShape, second, 0), b1 = texelFetch(uToShape, second, 0);
  vec4 a2 = texelFetch(uFromShape, third, 0), b2 = texelFetch(uToShape, third, 0);
  float activeA = groupAt(a2.w), activeB = groupAt(b2.w);

  // Morph. The middle leaves first.
  float start = r1 * .06 + clamp(length(b0.xy) * .22, 0., 1.) * .16;
  float t = smoothstep(start, start + .78, uMorph);
  t = t * t * (3. - 2. * t);
  float air = 4. * t * (1. - t) * .16;

  vec3 rootA = (uFromMatrix * vec4(raised(a0.xyz, a1.xyz, a2.w, activeA), 1.)).xyz;
  vec3 rootB = (uToMatrix * vec4(raised(b0.xyz, b1.xyz, b2.w, activeB), 1.)).xyz;
  vec3 normal = normalize(mix(mat3(uFromMatrix) * a1.xyz, mat3(uToMatrix) * b1.xyz, t) + vec3(0., 0., 1e-4));
  vec3 comb = mix(mat3(uFromMatrix) * a2.xyz, mat3(uToMatrix) * b2.xyz, t);
  float len = mix(a0.w * (1. + activeA * .5), b0.w * (1. + activeB * .5), t) * (1. + air * .35);
  float width = mix(uFromWidth * (1. + fract(a2.w) * 8.), uToWidth * (1. + fract(b2.w) * 8.), t);
  float tone = mix(a1.w, b1.w, t);
  float lit = mix(activeA, activeB, t);

  vec3 root = mix(rootA, rootB, t);
  float angle = r2 * 6.283 + uTime * .3;
  root += air * vec3(cos(angle) * .10, sin(angle * 1.3) * .10 + .05, .25 + r3 * .5);
  comb = mix(comb, normalize(rootB - rootA + vec3(1e-3)), air * .6);

  // Intro. A comb runs across the coat and leaves the name behind it.
  if (uIntro < 1.) {
    float passed = uIntro * 1.35 - (root.x / uAspect * .5 + .5);
    float done = smoothstep(0., .16, passed - r1 * .12);
    float wave = smoothstep(0., .08, passed) * (1. - smoothstep(.08, .3, passed));
    tone *= done;
    len *= 1. + wave * .5;
    normal = normalize(mix(vec3(0., 0., 1.), normal, done));
    comb = mix(vec3(.2, -.8, 0.), comb, done) + vec3(wave * 1.3, wave * .3, 0.);
  }

  float breeze = sin(root.x * 2.1 + root.y * 1.3 + uTime * 1.1)
    + .6 * sin(root.x * 4.7 - root.y * 3.1 + uTime * 1.7 + r1)
    + .35 * sin(root.y * 7. + uTime * 2.3);
  comb += vec3(breeze * .5, -breeze * .22, 0.) * uWind;

  // Colour changes in a clean sweep across the picture, not strand by strand.
  float dye = smoothstep(0., .05, uWave - (root.x / uAspect * .5 + .5) + (r1 - .5) * .035);

  // Silk strands turn slowly, so colour drifts through them.
  float silk = uIntro < 1. ? max(0., 1. - abs(tone - SILK_TONE)) : mix(max(0., 1. - abs(a1.w - SILK_TONE)), max(0., 1. - abs(b1.w - SILK_TONE)), dye);
  float turn = (sin(root.x * 1.9 - uTime * .42 + root.y * 1.1)
    + .7 * sin(root.x * .8 + root.y * 2.6 + uTime * .31)
    + .4 * sin(root.x * 4.3 - uTime * .6)) * 1.25 * silk;
  float c = cos(turn), s = sin(turn);
  comb.xy = mat2(c, s, -s, c) * comb.xy;
  comb += (vec3(r1, r2, r3) - .5) * vec3(.20, .20, .05);

  // Pipeline. Light runs along the field, and a cut takes the cable away.
  float flow = 0., offline = 0.;
  if (uFlowOn > .001) {
    vec2 at = (root.xy - uFlowRect.xy) / uFlowRect.zw + .5;
    vec2 onward = vec2(1., 0.);
    if (uFieldUp > 0.) {
      float up = at.y < uFieldUp ? at.y / uFieldUp * ${f(FIELD_END)} : ${f(FIELD_END)} + (at.y - uFieldUp) / (1. - uFieldUp) * ${f(1 - FIELD_END)};
      at = vec2(up, at.x);
      onward = onward.yx;
    }
    flow = texture(uFlow, at).r * uFlowOn;
    float cut = uCut * uFlowOn;
    float cable = step(${f(FIELD_END + 0.005)}, at.x) * step(at.x, ${f(CLOUD_START - 0.005)});
    len *= (1. - cable * cut) * (1. + flow * .9);
    width *= 1. - cable * cut;
    comb.xy += onward * flow * .8;
    offline = step(${f(CLOUD_START - 0.04)}, at.x) * cut;
  }

  // A bright edge rides on the sweep.
  float crest = smoothstep(.1, 0., abs(uWave - (root.x / uAspect * .5 + .5))) * step(.001, uMorph) * step(uMorph, .999);

  // The cursor strokes the coat, and the badge flattens what is under it.
  vec4 clip = projectionMatrix * viewMatrix * vec4(root, 1.);
  vec2 screen = clip.xy / clip.w * .5 + .5;
  vec4 stroke = texture(uBrush, screen);
  float pressed = clamp(stroke.b, 0., 1.);
  comb = mix(comb, vec3(stroke.rg, 0.) * 1.5, pressed);
  float covered = (1. - smoothstep(.35, 1.15, length((root.xy - uCard.xy) / vec2(uCard.w * .74, uCard.w)))) * uCard.z;
  float rise = 1. - .45 * pressed - .25 * covered;
  comb /= max(1., length(comb) / 1.25);

  float v = position.y;
  vec3 point = root + len * (normal * rise * (v - .22 * v * v) + comb * (.35 * v + .65 * v * v));
  vec3 along = normalize(normal * rise * (1. - .44 * v) + comb * (.35 + 1.3 * v));
  float endOn = smoothstep(.6, .98, along.z); // seen from its tip, a strand has to cover more

  vec4 view = viewMatrix * vec4(point, 1.);
  vec3 alongView = mat3(viewMatrix) * along;
  vec2 side = normalize(vec2(-alongView.y, alongView.x) + 1e-5);
  view.xy += side * position.x * width * (1. - .72 * v) * (.7 + .6 * r3) * step(.0005, len) * (1. + flow * .5) * (1. + 1.6 * endOn);
  gl_Position = projectionMatrix * view;

  // Colour
  float shade = clamp(max(pow(v, 1.15), endOn * .8) + (r2 - .5) * .25, 0., 1.);
  vec3 color = mix(toneAt(a1.w, shade), toneAt(b1.w, shade), dye);
  if (uIntro < 1.) color = toneAt(tone, shade);
  color = mix(color, mix(uTones[20], uTones[21], v), pressed * .95 * (1. - smoothstep(.1, .6, tone)));
  color = mix(color, mix(uTones[22], uTones[23], v), clamp(flow, 0., 1.));
  float leanTo = dot(normalize(comb.xy + 1e-4), normalize(vec2(.55, .83))) * .5 + .5;
  leanTo = smoothstep(.02, 1.12, leanTo + (r2 - .5) * .08);
  vec3 silkColor = leanTo < .5 ? mix(uSilk[0], uSilk[1], leanTo * 2.) : mix(uSilk[1], uSilk[2], leanTo * 2. - 1.);
  color = mix(color, silkColor * mix(.30, 1.16, max(v, endOn * .75)), silk * (1. - clamp(flow, 0., 1.)));

  // Light
  vec3 light = normalize(vec3(-.45, .8, .65));
  float alongLight = dot(along, light);
  float alongHalf = dot(along, normalize(light + vec3(0., 0., 1.)));
  float diffuse = .66 + .34 * sqrt(max(0., 1. - alongLight * alongLight));
  float wrap = .5 + .5 * dot(normal, light);
  float highlight = pow(sqrt(max(0., 1. - alongHalf * alongHalf)), 26.);
  float rim = pow(1. - clamp(normal.z, 0., 1.), 2.2);
  float occlusion = mix(mix(uRootShade, 1., pow(v, .9)), 1., endOn * .85);
  vec2 fromSpot = (screen - vec2(.42, .66)) * vec2(1.15, 1.25);
  float spot = mix(.80, 1.10, exp(-dot(fromSpot, fromSpot) * 2.2));
  color *= occlusion * spot * (.34 + .62 * diffuse * wrap + .32 * wrap);
  color += (highlight * wrap * spot + rim) * uSheen * v;
  color *= 1. + crest * .35;
  color *= 1. - .55 * covered * (1. - v * .3);
  color *= (.9 + .2 * r1) * (1. + .28 * lit);
  color = mix(color, vec3(dot(color, vec3(.3))), offline * .8);
  vColor = color;
}`

export const fragmentShader = /* glsl */ `
precision highp float;
in vec3 vColor;
out vec4 outColor;
void main() {
  vec3 color = vColor / (1. + max(vec3(0.), vColor - .85) * .6);
  outColor = vec4(pow(clamp(color, 0., 1.), vec3(1. / 2.2)), 1.);
}`
