import { entrance, width, depth, ceiling, partition } from "./scene";

export const material = `
in vec2 at;
in vec3 place;
out vec4 color;
uniform sampler2D uPicture;
uniform int uKind;
uniform vec3 uTint;
uniform vec2 uExtent;
uniform vec4 uMount, uSecond, uThird;
uniform vec3 uRoomSize;
uniform int uRoom;
uniform float uReveal;
uniform vec2 uScreen;
const float width = ${width};
const float depth = ${depth};
const float ceiling = ${ceiling};
const vec3 wing = vec3(${partition.x}, ${partition.height}, ${partition.z});

float band(float value, float spread, float blur) {
  return 1. - smoothstep(spread - blur, spread + blur, abs(value));
}

float opening(float position, float blur) {
  float pane = max(band(position - 1.05,.61,blur),band(position - 4.86,.78,blur));
  pane = max(pane,band(position - 8.03,1.03,blur));
  return pane;
}

float aperture(float position, float blur) {
  float divider = max(band(position - 7.73,.032,blur), band(position - 5.01,.026,blur));
  return opening(position,blur) * (1. - .38 * divider);
}

vec3 windowLight(vec2 spot, vec3 surround) {
  vec2 feather = max(fwidth(spot),vec2(.002));
  float openingMask = opening(spot.x,feather.x) * band(spot.y-1.67,1.53,feather.y);
  float reveal = opening(spot.x-.042,.09) * band(spot.y-1.66,1.515,.086);
  float glass = aperture(spot.x,feather.x) * band(spot.y-1.67,1.49,feather.y);
  vec3 sky = mix(vec3(.996,.92,.814),vec3(.812,.877,.947),smoothstep(.15,3.16,spot.y));
  sky += .097 * band(spot.y-1.65+.12*cos(spot.x*2.4),.54,.58);
  vec3 recess = mix(vec3(.713,.66,.597),sky,glass) - .192 * (1.-reveal);
  recess += .106 * band(spot.y-.16,.026,feather.y);
  return mix(surround,recess,openingMask);
}

float sunlight(vec3 point) {
  float reach = max(0., width - point.x);
  float blur = .039 + reach * .037;
  float windowZ = point.z + .43 * reach;
  float windowY = point.y + .218 * reach;
  float lit = aperture(windowZ,blur) * band(windowY-1.67,1.53,blur);
  float offset = max(0.,(wing.z-point.z)/.43);
  float shade = smoothstep(wing.x-blur,wing.x+blur,point.x+offset)
    * smoothstep(0.,blur,wing.z-point.z) * smoothstep(wing.z-blur,wing.z+blur,windowZ)
    * (1.-smoothstep(wing.y-blur,wing.y+blur,point.y+offset*.218));
  float diffusion = .91 + .055 * cos(2.43 * windowZ + .46 * windowY) + .035 * sin(4.1 * windowY);
  return lit * diffusion * (1. - shade);
}

float softBox(vec2 spot, vec4 mount, float blur) {
  vec2 gap = max(abs(spot - mount.xy) - mount.zw,vec2(0.));
  return exp(-length(gap)/blur);
}

float shadow(vec2 spot, vec4 mount) {
  if (mount.z == 0.) return 0.;
  vec2 delta = spot + vec2(.024,.03);
  float pool = exp(-length((spot - mount.xy - vec2(.02,.55))*vec2(.95,.66))*1.45);
  return .19 * softBox(delta,mount,.025) + .095 * softBox(delta,mount,.093) - .104 * pool;
}

vec3 wall(vec3 point, vec2 local, float seam, float direct) {
  float warmth = .56 + .24 * smoothstep(0.,2.3,point.y) + .04 * sin(local.x * 2.3);
  vec3 plaster = mix(vec3(.68,.556,.493), vec3(.991,.952,.88), warmth);
  plaster -= .107 * exp(-point.y*4.) + .084 * exp(-seam*2.6) + .056*exp((point.y-ceiling)*4.);
  plaster -= shadow(local,uMount) + shadow(local,uSecond);
  plaster += vec3(.118,.112,.088) * direct;
  plaster += vec3(-.057,-.037,.011)*(1.-direct)*(1.-smoothstep(.0,2.9,point.y));
  plaster += vec3(.043,.012,.003)*exp(-point.y*1.8);
  plaster -= .092 * band(point.y-.019,.009,max(fwidth(point.y),.002));
  return plaster;
}

float frameLight(vec2 spot, vec4 frame) {
  if(frame.z == 0.)return 0.;
  vec2 radius=frame.zw + vec2(.56,.82);
  vec2 delta=(spot-frame.xy-vec2(0.,.48))/radius;
  return exp(-dot(delta,delta)*.9);
}

float joinShadow(vec2 point, float from, float end, float front, float back) {
  vec2 gap=max(max(vec2(from,front)-point,point-vec2(end,back)),vec2(0.));
  return exp(-length(gap)*3.)*.105 + exp(-length(gap)*38.)*.11;
}

vec3 architecture(vec3 point) {
  vec2 size=uRoomSize.xy;
  float high=uRoomSize.z;
  vec2 seam=min(point.xz,size-point.xz);
  float edge=min(seam.x,seam.y);
  bool sideWall=uKind==1||uKind==3;
  vec2 local=sideWall?point.zy:point.xy;
  float height=point.y;
  float head=high-height;
  float horizontal=sideWall?seam.y:seam.x;
  float contact=exp(-height*3.)+.55*exp(-head*3.)+.74*exp(-horizontal*2.5);
  float accent=frameLight(local,uMount)+frameLight(local,uSecond)+frameLight(local,uThird);
  float shade=shadow(local,uMount)+shadow(local,uSecond)+shadow(local,uThird);
  float hem=band(height-.015,.008,max(fwidth(height),.002));
  float joint=.135*exp(-edge*3.);
  float elevation=smoothstep(0.,high,height);
  float along=point.z;
  float across=point.x;
  vec3 base;
  if(uRoom==1){
    float rib=abs(mod(along+.46,2.58)-1.29);
    float strip=band(rib,.38,.12)*band(across-5.38,2.87,.28);
    float sun=band(mod(along-.38*across+.25,2.58)-1.29,.36,.27);
    float light=exp(-abs(across-4.6)*.27);
    vec3 earth=vec3(.46,.22,.173);
    vec3 alabaster=vec3(.996,.836,.711);
    if(uKind==0){
      joint+=joinShadow(point.xz,0.,3.81,3.85,4.07)+joinShadow(point.xz,7.21,9.2,3.85,4.07);
      return mix(vec3(.514,.323,.299),alabaster,.13+.4*light+.25*sun*light)-joint;
    }
    if(uKind==4)return mix(vec3(.68,.44,.36)+.13*light,vec3(1.,.957,.883),strip);
    float clay=(uKind==1||uKind==5)?.13:.65;
    if(uKind==1)clay+=.48*(1.-smoothstep(3.85,4.07,along));
    if(uKind==6)clay=.05;
    base=mix(earth,alabaster,clay+.17*elevation+.067*cos(along*1.61+across*.55));
    base+=.075*sun*smoothstep(.2,3.4,height);
    base+=.115*accent-.112*contact-.85*shade-.066*hem;
    if(uKind==2 && abs(along-3.85)<.02){
      float radius=length(point.xy-vec2(2.81,1.29));
      base-=.135*band(radius,.82,.36);
    }
  } else if(uRoom==2){
    float glow=exp(-abs(along-4.7)*.74);
    float slot=band(along-4.91,.3,.013)*band(across-3.15,2.82,.012);
    float reflection=exp(-abs(along-4.85+.25*across)*1.45);
    if(uKind==0){
      joint+=joinShadow(point.xz,0.,3.96,4.2,4.45);
      return vec3(.246,.297,.38)+vec3(.24,.31,.32)*reflection+.105*glow+.075*across/size.x-joint*.83;
    }
    if(uKind==4)return mix(vec3(.37,.46,.565)+.21*glow,vec3(.92,.981,1.),slot);
    vec3 slate=vec3(.226,.29,.4);
    base=mix(slate,vec3(.66,.747,.806),.09+.47*elevation+.135*cos(across*.97+along*.7));
    base+=vec3(.154,.186,.181)*glow*elevation;
    base+=.157*accent-.088*contact-.74*shade-.04*hem;
    if(uKind==3)base+=.36*band(along-5.15,.27,.07)*smoothstep(1.72,2.61,height);
    if(uKind==6)base*=.75;
  } else {
    float axis=abs(across-6.);
    float altar=exp(-abs(along-13.68)*.62);
    float beam=exp(-abs(axis-2.56)*3.6);
    vec3 gold=vec3(1.,.738,.429);
    if(uKind==0){
      joint+=joinShadow(point.xz,0.,4.7,4.8,5.13)+joinShadow(point.xz,0.,3.21,12.53,14.)+joinShadow(point.xz,8.79,12.,12.53,14.);
      float spill=exp(-abs(along-10.4)*.41)*band(axis,2.6,.84);
      return vec3(.139,.121,.119)+gold*(.13*spill+.12*beam*altar+.13*altar)+.05*exp(-axis*.52)-.55*joint;
    }
    if(uKind==4)return vec3(.113,.092,.083)+gold*.7*band(axis,2.74,.015)*band(along-12.86,.84,.02);
    base=vec3(.119,.101,.093)+gold*(.048+.07*elevation+.24*altar*band(axis,2.9,.08));
    base+=gold*.25*accent-.061*contact-.45*shade-.031*hem;
    if(uKind==6)base=vec3(.236,.165,.106)+gold*altar*.35;
    if(uKind==2&&along>13.9)base+=gold*(.37*beam+.39*smoothstep(3.,7.4,height));
    if(sideWall)base+=gold*.08*exp(-abs(along-8.55)*.8);
  }
  return base;
}

void main() {
  vec3 point = place * vec3(1.,1.,-1.);
  float light = sunlight(point);
  float side = min(point.x,width - point.x);
  float end = min(point.z,depth - point.z);
  float edge = min(side,end);
  float divider = length(vec2(max(0.,wing.x-point.x),max(0.,abs(point.z-wing.z-.09)-.09)));
  vec3 result;
  if(uRoom>0 && uKind<6){
    result=architecture(point);
  } else if (uKind == 0) {
    result = mix(vec3(.725,.636,.59),vec3(.94,.878,.795),.25+.34*point.x/width);
    result += vec3(.21,.198,.159)*light + .056*exp(-abs(point.x-3.6)*.86);
    result -= .135*exp(-edge*3.1) + .14*exp(-divider*3.4);
    result -= .133*exp(-length(vec2(max(0.,point.x-${entrance.x}),point.z-${entrance.z}))*3.);
    result -= .14*softBox(point.xz,vec4(6.43,6.05,1.37,.24),.29);
    result += vec3(.052,-.028,-.022)*softBox(point.xz,vec4(2.,2.26,.48,.08),.45);
    result -= .085*softBox(point.xz,vec4(2.,2.26,.52,.03),.2);
    result -= .12*band(point.z-2.26-(point.x-2.)*.53,.36,.21)*band(point.x+.21,1.74,.32);
    result += .102*exp(-abs(width-point.x)*.73)*aperture(point.z,.26);
  } else if (uKind == 1) {
    result = wall(point,point.zy,end,light);
  } else if (uKind == 2) {
    result = wall(point,point.xy,side,light);
    if (abs(point.z-${entrance.z}) < .01) {
      float castShadow = softBox(point.xy,vec4(1.79,1.27,.48,.67),.26);
      result -= vec3(.065,.114,.102)*castShadow;
    }
  } else if (uKind == 3) {
    result = wall(point,point.zy,end,0.) - .045 - .12*exp(-divider*4.);
    result = windowLight(point.zy,result);
  } else if (uKind == 4) {
    float well = band(point.x-3.23,1.09,.006)*band(point.z-5.75,2.43,.006);
    result = vec3(.897,.847,.793) - .093*exp(-edge*2.1);
    result += .097 * exp(-abs(point.x-3.23)*.87);
    result = mix(result,vec3(1.,.99,.945),well);
  } else if (uKind == 5) {
    result = wall(point,point.xy,width-point.x,light*.56);
    result -= .076 * (1.-smoothstep(.22,2.58,point.y));
  } else if (uKind == 6) {
    result = uRoom==0 ? uTint + .058*light : (uTint.r>.7?architecture(point):uTint*.69);
  } else {
    vec4 texel = texture(uPicture,at);
    if(uKind==8&&texel.a<.48)discard;
    vec3 image = texel.rgb;
    if(uRoom>0)light=.33*smoothstep(.1,1.,at.y);
    vec2 margin = min(at,1.-at)*uExtent;
    float rim = 1.-smoothstep(.003,.007+fwidth(margin.x),min(margin.x,margin.y));
    float wash = .11*exp(-length((at-vec2(.58,.87))*vec2(1.8,1.56)));
    vec3 illumination = vec3(.921,.917,.909) + wash + vec3(.076,.067,.051)*light;
    result = image * illumination + vec3(.019,.015,.01)*light;
    if(uKind!=8)result = mix(result,vec3(.38,.278,.202)+.26*at.y,rim*.86);
  }
  result += (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.006;
  if(uReveal<1.){
    float jamb=uReveal-abs(gl_FragCoord.x/uScreen.x-.5)*2.;
    float fade=1.-smoothstep(.82,1.,uReveal);
    result*=1.-.4*exp(-jamb*19.)*fade;
    float edgeWidth=.036*fade;
    if(jamb<edgeWidth)result=mix(result,vec3(.15,.105,.095)+.155*jamb/edgeWidth,fade);
  }
  color = vec4(result,1.);
}`;
