import { silhouettes } from "./silhouettes";
import objectShader from "./objects.glsl?raw";
import { channel, type Environment } from "./weather";
import {
  aspect,
  axes,
  lengthZ,
  mainSet,
  artIndex,
  setGeometry,
  columnX,
  leftColumnX,
  oak,
  stone,
  linen,
  type V,
  type Point,
} from "./set";

import { mix, smooth } from "./set";
export { mix, smooth };
export type Shot = {
  scene: number;
  plume: number;
  detailAt: (u: number, v: number) => Point;
  x: number;
  y: number;
  rain: number;
  valley: number;
  fabric: number;
  project: (u: number, v: number) => Point;
  inside: (x: number, y: number) => boolean;
  window: Point[];
  porch: Point[];
};
const vertex = `
attribute vec3 position,tex,light;
uniform vec3 eye,right,down,forward;
uniform vec4 film;
uniform float kind,clock,setID;
uniform vec4 brush;
uniform vec2 pull;
varying vec3 uv,shade,world;
void main(){
 vec3 p0=position;
 float a=tex.x,b=tex.y;
 if(kind==4.){
   float wind=sin(clock*.87+position.z)+.43*sin(clock*1.79+4.*a+b)+.18*sin(clock*3.1+7.*a);
   float k=b*b*position.z;
   p0.x+=.017*k*wind;
   p0.y+=.009*k*(sin(1.64*clock+5.*a)+wind*.64);
   p0.z+=.023*k*wind;
   if(setID==1. && abs(brush.z)>.001){
     vec3 offset=p0-eye;
     float depth=max(.01,dot(offset,forward));
     vec2 at=vec2(dot(offset,right),dot(offset,down))*film.xy/depth+film.zw;
     vec2 delta=(at-brush.xy)*vec2(film.y/film.x,1.);
     float weight=(1.-smoothstep(.02,.245,length(delta)))*smoothstep(.06,.62,b);
     float impulse=.90*brush.z*weight*depth;
     p0.x+=impulse*(.05*brush.w+.14*delta.x+.009*sin(clock*3.8+7.*a));
     p0.y+=impulse*(.028+.078*delta.y);
     p0.z+=impulse*.035;
   }
 }
 if(kind==6.){
   float f=clock*1.24-2.9*b+1.65*a;
   float wind=.078*sin(f)+.034*sin(clock*2.27-4.*b+a*6.)+.038*sin(clock*.71);
   float force=mix(pull.x,pull.y,b*b);
   float sway=b*b*(wind-force*(.33+.057*cos(7.*a-3.*b))-.046);
   p0.x+=sway;
   p0.z+=b*b*(.071*sin(f-.4)+sway*.39+.017*sin(a*28.+b*5.));
   p0.y-=.43*sway*sway+.015*b*b*sin(12.*a+clock-b*4.);
 }
 vec3 d=p0-eye;
 float z=dot(d,forward);
 vec2 p=vec2(dot(d,right),dot(d,down))*film.xy+film.zw*z;
 gl_Position=vec4(2.*p.x-z,z-2.*p.y,z*1.001-.042,z);
 world=p0;uv=tex;shade=light;
}`;
const fragment = `
precision highp float;
uniform sampler2D image,river;
uniform float clock,cover;
uniform vec4 waves[5],brush;
uniform vec2 viewport;
vec2 pointerDelta(){
  vec2 p=gl_FragCoord.xy/viewport;
  return vec2((p.x-brush.x)*viewport.x/viewport.y,1.-p.y-brush.y);
}
vec3 wetLeaf(vec3 rgb){
  vec2 delta=pointerDelta();
  float hit=exp(-dot(delta,delta)*83.);
  float gloss=smoothstep(.09,.495,rgb.g);
  return rgb+vec3(.48,.59,.55)*hit*gloss*max(0.,brush.z)*(.66+.34*sin(clock*4.+delta.x*32.));
}
// Refract the photographed light and shadow, fading the normal at each bank.
vec2 current(vec2 p) {
 if(p.y<.565||p.y>.935)return p;
 vec2 edges=texture2D(river,vec2(p.y,.5)).rg;
 float shore=smoothstep(.001,.016,min(p.x-edges.x,edges.y-p.x));
 if(shore==0.)return p;
 float nearWater=smoothstep(.565,.88,p.y);
 float bend=(p.x-.5*(edges.x+edges.y));
 float f=p.y*539.-clock*2.15+sin(p.x*56.+sin(clock*.47)+p.y*37.)+bend*12.;
 float crossWave=sin(p.y*273.+p.x*68.-clock*1.26+sin(45.*p.x-clock*.51));
 vec2 offset=vec2(crossWave*.00094+.00051*sin(f), .00124*sin(f+crossWave)+.00075*sin(f*1.73+clock*2.));
 for(int j=0;j<5;j++){
   vec4 wave=waves[j];
   if(wave.w<=0.)continue;
   float age=wave.z;
   vec2 d=(p-wave.xy-vec2(-.001,.004)*age)*vec2(1.778,3.6);
   float len=length(d);
   float delta=len-.077*age;
   float crest=sin(delta*316.+sin(163.*p.x)*.28)*exp(-900.*delta*delta);
   offset+=vec2(.0052,.0026)*d/max(.009,len)*crest*wave.w;
 }
 return p+offset*shore*(.22+.78*nearWater);
}
uniform vec3 eye;
uniform float kind,setID,column,level;
${objectShader}
varying vec3 uv,shade,world;
void main(){
 // Foliage and trim do not need the river, weather or projection shader.
 if(kind==0.){
  vec3 rgb=texture2D(image,uv.xy).rgb*shade;
  float patina=sin(world.x*53.+world.y*61.+world.z*9.)*.017+sin(world.z*43.+world.y*37.)*.027;
  rgb*=.87+patina+.19*smoothstep(-.7,.34,world.y);
  if(setID==3.&&world.y>1.36)rgb*=.36+.54*smoothstep(.0,2.5,-eye.z);
  if(setID==1.)rgb*=.52+.38*abs(cos((world.z-6.)*3.14));
  gl_FragColor=vec4(rgb*level,1.);
  return;
 }
 if(kind==4.||kind==6.){
   vec4 leaf=texture2D(image,uv.xy);
   if(leaf.a<.08)discard;
   if(kind==6.){
     leaf.a*=.86;
     leaf.rgb*=.93+.08*sin(clock*1.37-3.*uv.y+uv.x*11.);
   }
   if(setID==1.&&kind==4.&&brush.z>.001)leaf.rgb=wetLeaf(leaf.rgb);
   gl_FragColor=vec4(leaf.rgb*shade*level,leaf.a);
   return;
 }
 vec2 st=uv.xy/uv.z;
 if(kind==2. && (world.x-eye.x)*(1.55-eye.z)>(column-eye.x)*(world.z-eye.z))discard;

 if(kind==1. && setID==1. && abs(world.z-6.)<.0005){
   vec2 p=vec2(world.x,min(0.,world.y-.18));
   if(dot(p,p)<.292 && world.y<.744)discard;
 }
 // Repeating trim uses its own coordinates. Continue the wet paving
 // across the join using a reflected strip instead of stretching edge texels.
 vec2 sampleAt=st;
 if(kind==1. || kind==2.)sampleAt=1.-abs(mod(st,2.)-1.);
 if(kind==5.)sampleAt=1.-abs(mod(st,2.)-1.);
 if(kind==1. && (setID==2.||setID==4.) && st.y<0.)sampleAt.y=.069*(1.-exp(st.y*11.));
 if(kind==1. && (setID==1.||setID==2.||setID==4.) && st.y>1.){
 // Reuse only a narrow strip of wet ground beyond the near image border.
 sampleAt.y=1.-.108*abs(mod((st.y-1.)/.108+1.,2.)-1.);
 }
 if((setID==0.||setID==6.)&&(kind==1.||kind==2.))sampleAt=current(sampleAt);
 // Highlights live entirely inside the paper. Never displace the desk.
 vec4 c=material(st,sampleAt);
 if(setID==3. && kind==1. && st.y<.55){
    // Subdue the stationary vapour on the source plate under the live plume.
    vec2 cloud=(st-vec2(.336,.367))/vec2(.089,.218);
    c.rgb*=1.-.36*(1.-smoothstep(.36,1.,length(cloud)))*smoothstep(.09,.22,c.g);
 }
 if(setID==6. && kind==1. && brush.w>0. && st.y>.54 && st.y<.66){
   // Dim only the warm window pixels, leaving the mist and walls intact.
   float dusk=brush.w-6.35*max(0.,st.x-.608);
   float warmth=smoothstep(.024,.23,c.r-c.b);
   float town=smoothstep(.576,.601,st.x)*(1.-smoothstep(.844,.879,st.x));
   c.rgb*=1.-.85*town*warmth*smoothstep(0.,.44,dusk)*(1.-smoothstep(.72,1.55,dusk));
 }
 if(kind==1. && brush.z>.001){
   if(setID==3.){
     vec2 fish=(st-vec2(.687,.602))/vec2(.076,.054);
     float scales=(1.-smoothstep(.88,1.1,length(fish)))*smoothstep(.075,.32,c.r-c.b);
     float ray=pointerDelta().x+.29*pointerDelta().y;
     float glint=exp(-ray*ray*1020.);
     c.rgb+=vec3(.65,.55,.29)*scales*brush.z*(glint+.14)*(.54+c.g);
   }
   if(setID==5.){
     vec2 seal=(st-vec2(.596,.843))/vec2(.018,.014);
     float rim=1.-smoothstep(.06,.3,abs(length(seal)-.78));
     float wax=(1.-smoothstep(.8,1.05,length(seal)))*.17+rim*.64;
     c.rgb+=vec3(.9,.48,.21)*wax*brush.z*smoothstep(-.82,.74,seal.x-seal.y-pointerDelta().x*12.);
     vec2 fold=st-vec2(.646,.797);
     float ridge=(1.-smoothstep(.0003,.002,abs(fold.y+.83*fold.x)))*smoothstep(.001,.011,-fold.x)*(1.-smoothstep(.034,.05,-fold.x));
     c.rgb+=vec3(.29,.21,.088)*ridge*brush.z;
   }
 }
 if(setID==4.&&kind==1.&&st.x>1.)c.rgb*=1.-.69*smoothstep(1.,1.24,st.x);
 if(setID==4.&&kind==1.&&st.y<0.)c.rgb=mix(c.rgb,vec3(.32,.38,.383),smoothstep(-.012,.097,-st.y));
 if(setID==2. && kind==1. && world.y>1.074){
   float under=1.-smoothstep(-.75,.82,world.z);
   c.rgb*=1.-.5*under;
 }
 if(setID==1.&&kind==1.){
   c.rgb*=vec3(.89,.935,.96);
   if(world.y>.743)c.rgb*=.67+.33*smoothstep(.03,.16,length((st-vec2(.438,.89))*vec2(.83,2.9)));
 }
 if(kind==5.){
   // Trace the bole, buttress roots and vines in reference coordinates.
   float h=st.y;
   float trunk=.409+.075*(1.-smoothstep(.02,.37,h))+.124*smoothstep(.565,.864,h)-.124*smoothstep(.892,1.03,h);
   float fringe=sin(h*111.)*.004+.004*sin(h*48.);
   float edge=trunk+fringe;
   float leaf=1.-smoothstep(.115,.28,max(c.r,c.g));
   float alpha=1.-smoothstep(edge-.016,edge+.006,st.x);
   alpha=max(alpha,leaf*(1.-smoothstep(edge+.013,edge+.07,st.x)));
   alpha*=1.-smoothstep(.884,.982,h);
   if(alpha<.018)discard;
   c.a=alpha;
   if(brush.z>.001)c.rgb=wetLeaf(c.rgb);
 }
 if(kind==7.){if(cover<.001)discard;c=vec4(.058,.056,.044,cover);}
 vec3 rgb=c.rgb*shade;
 if(kind==1. || kind==2.){
   // Feather the unlit underside of the worktop on narrow screens.
   float edge=setID==3.?smoothstep(.955,1.027,st.y):smoothstep(.91,1.03,st.y);
   if(setID==3. || setID==5.)rgb=mix(rgb,vec3(.046,.058,.053),edge);
   if(setID==3.){
      rgb*=1.-.92*smoothstep(.0,.16,-st.x);
   }
   if(setID==1.||setID==2.||setID==4.)rgb*=1.-.36*smoothstep(1.,1.74,st.y);
   if(setID==1.)rgb*=.72+.28*smoothstep(.0,.46,length(vec2(abs(world.x)-.55,world.y-.744)));
 }
 // The street is visible beyond a curtain of rain. Attenuate the far
 // wall before the nearer leaves as the eye moves under the eaves.
 float mist=setID==1.?smoothstep(.02,.55,-eye.z)*smoothstep(.3,5.,world.z)*.34:0.;
 if(setID==2.)mist=.245*(1.-smoothstep(-8.,-.35,eye.z));
 if(setID==4.)mist=.19*smoothstep(.2,6.,-eye.z);
 gl_FragColor=vec4(mix(rgb*level,vec3(.34,.405,.402),mist),kind>=3.?c.a:1.);
}`;
type Rect = [number, number, number, number];
const windows: Rect[] = [
  [0.93, -1, 2, 2],
  [0.768, 0.57, 0.87, 0.754],
  [0.425, 0.306, 0.57, 0.754],
  [0.672, -1, 1.049, 0.481],
  [0.429, 0.31, 0.572, 0.608],
  [0.79, -1, 0.974, 0.596],
  [0, 0, 1, 1],
];
const subjects: Point[] = [
  [0.708, 0.53],
  [0.819, 0.57],
  [0.5, 0.52],
  [0.684, 0.59],
  [0.5, 0.5],
  [0.625, 0.73],
  [0.708, 0.53],
];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function roomShade(n: number) {
  return n === 5 ? 0.43 : n === 3 ? 0.57 : n === 6 ? 0.98 : 0.9;
}
// One continuous dolly in street units. Hermite knots match velocities
// across the foot of the arch, the short lane and the studio threshold.
const courtRatio = 0.744 / (4.8 * (0.754 - 0.53));
const vaultEnd = 7.02;
const sill = vaultEnd + 4.8 * courtRatio;
function distanceAt(t: number) {
  const knots = [
    [0, 0, 0],
    [0.425, 6.05, 14],
    [0.755, sill, 9],
    [1, sill + 1.21, 0],
  ];
  const i = t < 0.425 ? 0 : t < 0.755 ? 1 : 2;
  const [a, x, v] = knots[i],
    [b, y, w] = knots[i + 1],
    k = (t - a) / (b - a);
  return (
    mix(x, y, k * k * (3 - 2 * k)) +
    k * (1 - k) * (b - a) * ((1 - k) * v - k * w)
  );
}
type StreetView = { eye: V; right: V; down: V; forward: V; film: Rect };
function viewpoint(
  n: number,
  ratio: number,
  portrait: boolean,
  travel: number,
  enter: number,
  pan: Point,
  x: number,
  y: number,
  hover: number,
  tap: number,
  tx: number,
  ty: number,
  street?: StreetView,
  distance = 0,
) {
  const [u, v] = axes[n],
    [fx, fy] = subjects[n],
    z = lengthZ[n];
  const valley = n === 0 || n === 6,
    room = n === 3 || n === 5,
    passage = n === 2 || n === 4;
  const out = travel,
    arr = 1 - enter,
    swing = Math.sin(Math.PI * out);
  const base =
    portrait && room ? mix(n === 3 ? 0.61 : 0.55, 1, Math.max(out, arr)) : 1;
  let scale = Math.max(base, ratio / aspect) * (passage ? 1.04 : 1.115);
  // Show both the bowl and fish at the final portrait stop.
  const fit = portrait && n === 3 ? 1 - Math.max(arr, out) : 0;
  scale = mix(scale, Math.min(scale, ratio * 1.18), fit);
  let lensX = scale / ratio;
  const upright = portrait ? 0.42 : 1;
  const aimX =
    0.5 +
    (fx - 0.5) +
    fit * 0.078 +
    (u - fx) * aspect * lensX -
    (portrait && valley ? 0.124 : 0) -
    (portrait && n === 1 ? 0.116 : 0) -
    (portrait && n === 5 ? 0.114 * (1 - Math.max(out, arr)) : 0);
  const aimY = base * 0.5 + (fy - 0.5) * base + (v - fy) * scale;
  const approach = smooth(0.015, 0.865, out);
  // Each doorway faces a different part of the next room. The viewer
  // enters looking towards the bench or pigeonholes, then turns to the exit.
  const sightline: Point[] = [
    [0.5, 0.5],
    [0.53, 0.52],
    [0.53, 0.52],
    [0.509, 0.579],
    [0.54, 0.476],
    [0.474, 0.516],
    [0.682, 0.52],
  ];
  const [aimU, aimV] = sightline[n];
  const entryDepth =
    n === 2
      ? 7.45
      : n === 4
        ? portrait
          ? 12.85
          : 6.65
        : n === 1
          ? 0.49
          : room
            ? 1.92
            : 0.51;
  const magnify = z / (z + entryDepth);
  const entryX =
    n === 1 ? aimX + 0.009 : pan[0] + (u - aimU) * aspect * lensX * magnify;
  const entryY =
    n === 1
      ? aimY - 0.049
      : pan[1] +
        (v - aimV) * scale * magnify -
        (n === 4 && portrait ? 0.031 : 0);
  let sx = mix(mix(aimX, 0.5, approach), entryX, arr);
  let sy = mix(mix(aimY, 0.5, approach), entryY, arr);
  if (n === 4 && arr > 0) {
    // Keep the doorway in frame as the opening expands. Bend the optical
    // centre toward the usable image before reaching its right or top edge.
    const coverage = (scale * z) / (z + arr * entryDepth);
    const soft = (d: number) =>
      d < -0.02 ? 0 : d > 0.02 ? d : (d + 0.02) ** 2 / 0.08;
    sx += soft(1 - (0.496 * coverage * aspect) / ratio - sx);
    sy -= soft(sy - 0.47 * coverage);
  }
  const look = 1 - smooth(0.1, 0.9, out) * 0.73;
  const free = look * enter,
    near = (1 - out) * enter;
  const bias = hover * near;
  const side = (valley ? 0.067 : n === 1 ? 0.102 : 0.042) * upright;
  const probe = tap * near;
  const walk = passage || n === 1;
  const dx = side * (x * free + probe * tx * 0.72) + 0.029 * bias * upright;
  const dy =
    (y * 0.026 * free + probe * ty * 0.018) * (portrait ? 0.76 : 1) -
    0.011 * bias;
  const eye: V = [
    dx +
      swing *
        (n === 3 ? -0.135 : n === 5 ? 0.097 : walk ? -0.106 : 0.04) *
        upright +
      arr * (n === 1 ? -0.068 : n === 3 ? 0.11 : -0.052) * upright,
    dy +
      swing * (room ? 0.077 : walk ? -0.025 : 0) +
      arr * (room ? -0.08 : 0.06) +
      (walk ? 0.004 * Math.sin(out * 19) * swing : 0),
    out * (z + (n === 1 ? 1.36 : 0.59)) -
      arr * entryDepth +
      bias * 0.05 +
      probe * 0.059,
  ];
  // Counter-pan about a distant subject, keeping the horizon steady. The
  // foreground still reveals the side faces of shutters, posts and branches.
  let yaw = -dx / (valley ? 16 : room ? 5.4 : 8);
  let pitch = -dy / (room ? 5.6 : 9);
  if (n === 0) {
    eye[0] += out * (portrait ? 1.12 : 2.36);
    eye[2] = (0.5 + 0.74 * out) * out + 0.052 * bias + 0.07 * probe;
    yaw += 0.166 * swing * upright;
  } else if (n === 6) {
    eye[2] = -0.51 * arr + probe * 0.07 + bias * 0.052;
  } else {
    yaw += (room ? 0.079 : 0.045) * swing * upright * (n === 5 ? -1 : 1);
    pitch += (room ? -0.044 : 0.021) * swing;
  }
  if (n === 1 && distance > 0) {
    eye[2] = distance + bias * 0.05 + probe * 0.059;
    // Let the street camera continue past the arch without a second pan.
    eye[0] -=
      0.065 *
      smooth(6.1, 8.15, distance) *
      (1 - smooth(8.15, sill, distance)) *
      upright;
  }
  if (n === 3 && distance > 0) {
    // Match the slope on both sides of the sill instead of abruptly
    // dropping the street contribution to the camera's forward velocity.
    const d = sill - distance;
    const gap = d > 0.52 ? d : Math.max(0, d + 0.52) ** 2 / 2.08;
    // The workbench is visible through the actual opening. Aim at its
    // shadowed left edge before turning towards the fish and window.
    eye[2] = -1.03 * gap - 1.35 * arr + 0.05 * bias + 0.059 * probe;
    const perspective = z / (z - eye[2]);
    sx = mix(aimX, 0.5 + (u - 0.462) * aspect * lensX * perspective, arr);
    sy = mix(aimY, 0.5 + (v - 0.56) * scale * perspective, arr);
  }
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const right: V = [c, 0, -s],
    down: V = [-s * sp, cp, -c * sp],
    forward: V = [s * cp, sp, c * cp];
  if (n === 2 && street) {
    [lensX, scale, sx, sy] = street.film;
    for (const j of [0, 1, 2]) {
      eye[j] = (street.eye[j] - (j === 2 ? vaultEnd : 0)) / courtRatio;
      right[j] = street.right[j];
      down[j] = street.down[j];
      forward[j] = street.forward[j];
    }
  }
  const film: Rect = [lensX, scale, sx, sy];
  function screen(a: number, b: number, d: number): Point {
    const vec: V = [a - eye[0], b - eye[1], d - eye[2]];
    const D = Math.max(0.012, dot(vec, forward));
    return [
      sx + (lensX * dot(vec, right)) / D,
      sy + (scale * dot(vec, down)) / D,
    ];
  }
  function detailAt(a: number, b: number): Point {
    const d =
      n === 1
        ? 1.82
        : (n === 3 && b > 0.71) || (n === 5 && b > 0.743)
          ? (z * ((n === 3 ? 0.71 : 0.743) - v)) / (b - v)
          : valley
            ? 13
            : z;
    return screen((a - u) * aspect * d, (b - v) * d, d);
  }
  function project(a: number, b: number): Point {
    const d = valley ? 13 : z;
    return screen((a - u) * aspect * d, (b - v) * d, d);
  }
  const [l, t, r, b] = windows[n];
  const aperture = [project(l, t), project(r, t), project(r, b), project(l, b)];
  const focus =
    n === 0 ? screen(columnX(portrait) + 0.28, 0, 1.55) : project(u, v);
  return {
    n,
    eye,
    right,
    down,
    forward,
    film,
    screen,
    detailAt,
    project,
    focus,
    aperture,
    travel,
  };
}

export function createLens(
  canvas: HTMLCanvasElement,
  photos: HTMLImageElement[],
  redraw: () => void,
) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    depth: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!gl || !gl.getContextAttributes()?.depth) return;
  const program = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      gl.deleteProgram(program);
      return;
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const uniforms = Object.fromEntries(
    [
      "eye",
      "right",
      "down",
      "forward",
      "film",
      "setID",
      "column",
      "clock",
      "pull",
      "waves[0]",
      "brush",
      "response",
      "viewport",
      "cover",
      "level",
      "kind",
    ].map((k) => [k, gl.getUniformLocation(program, k)]),
  );
  const attrs = ["position", "tex", "light"].map((k) =>
    gl.getAttribLocation(program, k),
  );
  attrs.forEach((i) => gl.enableVertexAttribArray(i));
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0.04, 0.056, 0.055, 1);
  const small = matchMedia("(max-width:720px)").matches ? "-sm" : "";
  const sources = [
    ...photos,
    ...[
      "rain-path" + small + ".webp",
      "rain-alley" + small + ".webp",
      "../materials/wood_planks_grey.jpg",
      "../materials/old_stone_wall_02.jpg",
      "rain-tree.webp",
      "palm.webp",
      "rain-grove" + small + ".webp",
      "rain-linen.webp",
    ].map((path) => {
      const im = new Image();
      im.src = "/story/" + path;
      return im;
    }),
  ];
  sources.forEach((im) => im.addEventListener("load", redraw));
  gl.uniform1i(gl.getUniformLocation(program, "river"), 2);
  const masks = silhouettes(gl, program);
  const river = gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, river);
  const banks = new Uint8Array(1024 * 4);
  for (let j = 0; j < 1024; j++) {
    const [a, b] = channel((j + 0.5) / 1024);
    banks.set([Math.round(a * 255), Math.round(b * 255), 0, 255], j * 4);
  }
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1024,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    banks,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  const textures = new Map<string, WebGLTexture>();
  function texture(i: number) {
    const im = sources[i];
    if (!im?.complete || !im.naturalWidth) return;
    if (!textures.has(im.currentSrc)) {
      const t = gl!.createTexture()!;
      gl!.bindTexture(gl!.TEXTURE_2D, t);
      const repeat = i === oak || i === stone;
      for (const side of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T])
        gl!.texParameteri(
          gl!.TEXTURE_2D,
          side,
          repeat ? gl!.REPEAT : gl!.CLAMP_TO_EDGE,
        );
      // WebGL 1 needs power-of-two sizes for trilinear filtering.
      // The wet paving and fine window trim otherwise shimmer at a distance.
      let source: HTMLCanvasElement | HTMLImageElement = im;
      const filtered = [1, 2, 5, 6].includes(i);
      if (filtered) {
        const plate = document.createElement("canvas");
        plate.width = small ? 1024 : 2048;
        plate.height = plate.width / 2;
        const ctx = plate.getContext("2d")!;
        ctx.drawImage(im, 0, 0, plate.width, plate.height);
        source = plate;
      }
      gl!.texImage2D(
        gl!.TEXTURE_2D,
        0,
        gl!.RGBA,
        gl!.RGBA,
        gl!.UNSIGNED_BYTE,
        source,
      );
      if (repeat || filtered) gl!.generateMipmap(gl!.TEXTURE_2D);
      gl!.texParameteri(
        gl!.TEXTURE_2D,
        gl!.TEXTURE_MIN_FILTER,
        repeat || filtered ? gl!.LINEAR_MIPMAP_LINEAR : gl!.LINEAR,
      );
      textures.set(im.currentSrc, t);
    }
    return textures.get(im.currentSrc);
  }
  // Spread first-use uploads over spare frames before the doorway opens.
  let warmFrame = 0;
  const pending = [2, 6, 3, linen, 4];
  function warmNext() {
    warmFrame = 0;
    if (gl!.isContextLost()) return;
    const next = pending.findIndex((id) => sources[id].naturalWidth > 0);
    if (next < 0) return; // The image load listener wakes draw again.
    texture(pending.splice(next, 1)[0]);
    if (pending.length) warmFrame = requestAnimationFrame(warmNext);
  }
  type Batch = { id: number; kind: number; buffer: WebGLBuffer; count: number };
  const meshes = new Map<number, Batch[]>();
  function mesh(n: number, portrait: boolean) {
    const key = n + (portrait ? 10 : 0);
    if (!meshes.has(key))
      meshes.set(
        key,
        setGeometry(n, portrait).map(({ id, kind, data }) => {
          const buffer = gl!.createBuffer()!;
          gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
          gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
          return { id, kind, buffer, count: data.length / 9 };
        }),
      );
    return meshes.get(key)!;
  }
  function draw(
    i: number,
    t: number,
    x: number,
    y: number,
    lean: number,
    tap: number,
    tx: number,
    ty: number,
    quality: number,
    env: Environment,
    brush: Float32Array,
    response: Float32Array = new Float32Array(4),
  ): Shot | undefined {
    if (!gl || gl.isContextLost() || !texture(i) || (t > 0 && !texture(i + 1)))
      return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = w / h,
      portrait = (w <= 760 || ratio < 0.95) && !(w > h && h <= 540);
    const density =
      Math.min(devicePixelRatio, portrait ? 1.48 : 1.1, 1620 / w, 1240 / h) *
      quality;
    const W = Math.round(w * density),
      H = Math.round(h * density);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
      gl.viewport(0, 0, W, H);
    }
    gl.uniform1f(uniforms.clock, env.time);
    gl.uniform4fv(uniforms.response, response);
    gl.uniform2f(uniforms.viewport, W, H);
    gl.uniform2f(uniforms.pull, env.lift, env.hem);
    gl.uniform4fv(uniforms["waves[0]"], env.waves);
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    const base = mainSet[i],
      end = t ? mainSet[i + 1] : base;
    if (end === 1 && pending.length && !warmFrame)
      warmFrame = requestAnimationFrame(warmNext);
    const long = end - base === 2;
    const distance = base === 1 ? distanceAt(t) : 0;
    const depart = smooth(0.035, long ? 0.55 : base === 0 ? 0.911 : 0.835, t);
    const through = long ? smooth(0.33, 0.957, t) : 0;
    const landing = smooth(long ? 0.57 : base === 0 ? 0.346 : 0.21, 1, t);
    const views: ReturnType<typeof viewpoint>[] = [];
    const calls: {
      cam: ReturnType<typeof viewpoint>;
      bounds: Rect;
      level: number;
    }[] = [];
    let bounds: Rect = [0, 0, 1, 1],
      anchor: Point = [0.5, 0.5];
    for (let n = base; n <= 6; n++) {
      const middle = n === base + 1 && long;
      const step =
        n === 1
          ? Math.min(1, distance / vaultEnd)
          : n === 2
            ? Math.min(
                1,
                Math.max(0, (distance - vaultEnd) / (courtRatio * 5.5)),
              )
            : n === base
              ? depart
              : middle
                ? through
                : 0;
      const entering =
        n === 3 && base === 1
          ? smooth(0.57, 1, t)
          : n === base
            ? 1
            : middle
              ? n === 4
                ? 1 - (1 - smooth(0.016, 0.44, t)) ** 1.42
                : smooth(0.03, 0.51, t)
              : n === end
                ? landing
                : 0;
      const cam = viewpoint(
        n,
        ratio,
        portrait,
        step,
        entering,
        anchor,
        x,
        y,
        lean,
        tap,
        tx,
        ty,
        n === 2 ? views[1] : undefined,
        distance,
      );
      views[n] = cam;
      if (step < 1 || n === 6)
        calls.push({
          cam,
          bounds,
          level:
            n === 2
              ? mix(0.43, 1, smooth(2.6, 8.8, distance))
              : n >= 3 && base === 1
                ? mix(0.36, 1, smooth(7.4, 11.53, distance)) *
                  (n === 3 ? 1 : roomShade(n))
                : mix(roomShade(n), 1, entering),
        });
      if (n === 6 || (n === 2 && distance <= 3.3)) break;
      if (step === 1) {
        anchor = [0.5, 0.5];
        continue;
      }
      const [cx, cy] = cam.focus;
      const weight = mix(0.26, 1, smooth(0, 0.32, step));
      const ax = mix(cam.film[2], cx, weight),
        ay = mix(cam.film[3], cy, weight);
      anchor = [
        mix(Math.max(0.2, Math.min(0.85, ax)), 0.5, smooth(0.26, 0.75, step)),
        mix(Math.max(0.22, Math.min(0.73, ay)), 0.5, smooth(0.26, 0.75, step)),
      ];
      if (n === 0) {
        const edge = cam.screen(columnX(portrait), 0, 1.55)[0];
        bounds = [Math.max(0, edge - 0.018), 0, 1, 1];
        anchor = [0.5, 0.5];
      } else if (step < 0.74 && !(n === 1 && distance > 4.6)) {
        const xs = cam.aperture.map((p) => p[0]),
          ys = cam.aperture.map((p) => p[1]);
        bounds = [
          Math.max(bounds[0], Math.min(...xs) - 0.021),
          Math.max(bounds[1], Math.min(...ys) - 0.021),
          Math.min(bounds[2], Math.max(...xs) + 0.021),
          Math.min(bounds[3], Math.max(...ys) + 0.021),
        ];
      }
      if (bounds[0] >= bounds[2] || bounds[1] >= bounds[3]) break;
    }
    // Bound each connected room by the opening in front of it. A fresh depth
    // range per room keeps precision at the jamb when the camera is very close.
    for (const {
      cam,
      bounds: [l, a, r, b],
      level,
    } of calls.reverse()) {
      const { n, film } = cam;
      if (!texture(artIndex[n])) continue;
      gl.scissor(
        Math.floor(l * W),
        Math.floor((1 - b) * H),
        Math.ceil((r - l) * W) + 1,
        Math.ceil((b - a) * H) + 1,
      );
      gl.clear(gl.DEPTH_BUFFER_BIT);
      for (const k of ["eye", "right", "down", "forward"] as const)
        gl.uniform3fv(uniforms[k], cam[k]);
      gl.uniform4fv(uniforms.film, film);
      gl.uniform1f(uniforms.setID, n);
      if (n === base && !t) gl.uniform4fv(uniforms.brush, brush);
      else gl.uniform4f(uniforms.brush, 0, 0, 0, 0);
      gl.uniform1f(uniforms.column, columnX(portrait));
      gl.uniform1f(uniforms.level, level);
      gl.uniform1f(uniforms.cover, 1 - smooth(3.55, 7.15, distance));
      const edge =
        n === 0
          ? Math.max(
              cam.screen(columnX(portrait), -1, 1.55)[0],
              cam.screen(columnX(portrait), 1, 1.55)[0],
            )
          : 1;
      for (const { buffer, id, count, kind } of mesh(n, portrait)) {
        if (kind === 2 && edge <= 0) continue;
        if (kind === 2 && edge < 1)
          gl.scissor(0, 0, Math.ceil(W * edge) + 1, H);
        const tex = texture(id);
        if (!tex) continue;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1f(uniforms.kind, kind);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        attrs.forEach((loc, j) =>
          gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 36, 12 * j),
        );
        gl.drawArrays(gl.TRIANGLES, 0, count);
        if (kind === 2 && edge < 1) gl.scissor(0, 0, W, H);
      }
    }
    gl.disable(gl.SCISSOR_TEST);
    const center = views[base];
    const exit =
      base === 0
        ? [mix(0.82, 0.51, smooth(0.24, 0.48, t)), 0.435]
        : center.focus;
    const towards =
      long && views[base + 1] ? views[base + 1].focus : [0.5, 0.5];
    const follow = long ? smooth(0.22, 0.415, t) : smooth(0.22, 0.55, t);
    const limit = (p: number) => Math.max(0.22, Math.min(0.88, p));
    const point = exit.map((p, j) => mix(limit(p), limit(towards[j]), follow));
    const movingOut = 1 - smooth(0.16, base === 0 ? 0.675 : 0.47, t),
      arrived = smooth(0.65, 0.98, t);
    const room = base === 5 ? center : views[5];
    const valley =
      base === 0 || base === 6 ? movingOut : end === 6 ? arrived : 0;
    const porchView = base === 0 ? center : (views[6] ?? center);
    // Project the inside corners of the posts and the far edge of the rail.
    const left = leftColumnX(portrait) + 0.072,
      right = columnX(portrait) - 0.072;
    const opening = (x: number, top: boolean, side: number) => {
      const z = 1.55 + (x > porchView.eye[0] ? side : -side) * 0.086;
      const y = top ? -0.683 : 0.586;
      const edge = top ? 1.685 : 1.6135;
      return porchView.screen(
        x,
        porchView.eye[1] +
          ((y - porchView.eye[1]) * (z - porchView.eye[2])) /
            (edge - porchView.eye[2]),
        z,
      );
    };
    const fabric = base === 5 ? movingOut : end === 5 ? arrived : 0;
    const exterior = (j: number) => Number(j === 0 || j === 1 || j === 6);
    const rain = mix(exterior(base), exterior(end), smooth(0.36, 0.74, t));
    return {
      scene: t ? -1 : i,
      plume:
        base === 1
          ? smooth(0.78, 1, t)
          : base === 3
            ? 1 - smooth(0, 0.19, t)
            : 0,
      detailAt: (base === 1 && views[3] ? views[3] : center).detailAt,
      x: mix(point[0], 0.5, smooth(long ? 0.58 : 0.38, long ? 0.735 : 0.58, t)),
      y: mix(point[1], 0.5, smooth(long ? 0.58 : 0.38, long ? 0.735 : 0.58, t)),
      rain: Math.max(
        rain,
        base === 3 ? smooth(0.24, 0.42, t) * (1 - smooth(0.68, 0.84, t)) : 0,
      ),
      valley,
      fabric,
      porch: valley
        ? [
            opening(left, true, -1),
            opening(right, true, 1),
            opening(right, false, 1),
            opening(left, false, -1),
          ]
        : [],
      project: valley ? porchView.project : (room ?? center).project,
      inside: (x, y) => {
        if (base !== 1 && base !== 3 && base !== 5) return false;
        const [tl, tr, br, bl] = center.aperture;
        const top = mix(tl[1], tr[1], (x - tl[0]) / (tr[0] - tl[0]));
        const bottom = mix(bl[1], br[1], (x - bl[0]) / (br[0] - bl[0]));
        if (y <= top || y >= bottom) return false;
        const left = mix(tl[0], bl[0], (y - tl[1]) / (bl[1] - tl[1]));
        const right = mix(tr[0], br[0], (y - tr[1]) / (br[1] - tr[1]));
        const u = (x - left) / (right - left),
          v = (y - top) / (bottom - top);
        return base === 1
          ? (2 * u - 1) ** 2 + Math.min(0, v * 2.04 - 1) ** 2 < 1
          : u > 0 && u < 1;
      },
      window: base === 3 || base === 5 ? center.aperture : [],
    };
  }
  return {
    draw,
    destroy() {
      cancelAnimationFrame(warmFrame);
      sources.forEach((im) => im.removeEventListener("load", redraw));
      textures.forEach((tex) => gl.deleteTexture(tex));
      meshes.forEach((parts) =>
        parts.forEach((p) => gl.deleteBuffer(p.buffer)),
      );
      gl.deleteTexture(river);
      gl.deleteTexture(masks);
      gl.deleteProgram(program);
    },
  };
}
