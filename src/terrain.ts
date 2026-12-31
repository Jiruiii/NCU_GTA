// Metres relative to the foot of Zhongda Road. Survey anchors and provenance:
// output/terrain/ncu-dtm-reference.csv. The game compresses the road distances.
const clamp=(n:number)=>Math.min(1,Math.max(0,n))
function ramp(t:number,lo:number,hi:number){
  const v=clamp((t-lo)/(hi-lo))
  return v*v*(3-2*v)
}
// Smoothly eased ends with a constant grade in the middle.
function grade(d:number,a:number,b:number){
  const t=clamp((d-a)/(b-a)),k=.18
  return (t<k?t*t/(2*k):t>1-k?1-k-(1-t)**2/(2*k):t-k/2)/(1-k)
}
export const lakeLevel=10.95
export const pitchLevel=13.45
export function campusElevation(x:number,z:number){
  // The low tip of the oval and the high side near the administration office.
  // Give the two curved driveways more room to climb than the centre lawn.
  if(z>=-23){
    if(z>=64)return 2.45+2*grade(339-z,250,303)
    const flank=grade(Math.abs(x),0,48)
    const q=grade(-z,-31,22)
    // Bank the planted centre steeply, leaving both straight carriageways
    // almost level across their width. The ends climb over the full curve.
    const rise=grade(-z,-11.5,12)
    const h=4.45+2.15*q+10.2*rise
    // On a bend, elevation follows arc length to avoid a steep lateral
    // slope on the straight. Blend the verge into the upper and lower pads.
    const u=Math.min(12,Math.max(3,Math.abs(x)-42))
    const bend=11.04+1.65*Math.atan2(-z,u)
    const oval=z>31?2.45+2*grade(339-z,250,303):
      h+(bend-h)*flank*(1-ramp(z,15,31))*(1-ramp(-z,15,23))
    const toe=2.45+2*grade(275,250,303)
    const bank=toe+(16.8-toe)*grade(-z,-64,23)
    return oval+(bank-oval)*ramp(Math.abs(x),58,81)
  }
  // Surveyed terraces. Important buildings sit on horizontal pads. Between
  // them the terrain descends toward the lake, with raised dorms to the south.
  const rear=ramp(-z,104,159)
  const south=ramp(-x,25,51),dorm=ramp(-x,107,137)
  let h=16.8-1.9*rear+.48*south+1.44*south*rear+
    dorm*(4.52-4.7*ramp(-z,99,166))
  h-=ramp(x,39,143)*(4.1+.38*rear)
  const a=ramp(-z,23,46)
  h=16.8+(h-16.8)*a
  const field=ramp(-z,198,244)*(1-ramp(-z,325,355))*ramp(x,-117,-59)*(1-ramp(x,124,151))
  h+=(pitchLevel-h)*field
  const shore=ramp(x,114,148)*ramp(-z,116,164)*(1-ramp(-z,245,289))
  h+=(lakeLevel-h)*shore
  // Small undulations of the grass and the bank facing the lake.
  const l=ramp(x,42,58)*(1-ramp(x,108,123))*ramp(-z,151,170)*(1-ramp(-z,197,218))
  h+=l*(.55*Math.sin(.099*x+.03*z)-.32*Math.cos(.16*z))
  return h
}
export function cityLevel(x:number,z:number){
  // The downtown blocks are fictional. Keep level foundations and connect
  // different blocks with shallow grades across the open intersection spans.
  return -.64*grade(-x,50,70)+.64*grade(-x,110,130)
    +.94*grade(x,50,70)+.71*grade(x,110,130)
    +(.6*grade(z,50,70)+.64*grade(z,110,130)-.94*grade(-z,50,70)-.49*grade(-z,110,130))*(1-ramp(-x,171,189))
}
export function elevation(x:number,z:number){
  if(x>=-189)return cityLevel(x,z)
  if(x>=-250)return 2.45*grade(-x,189,234)
  return campusElevation(-z,x+339)
}
// Positive grades point uphill. Sample across both axles to avoid twitching
// on small seams, kerbs and crests.
export function slope(x:number,z:number,yaw:number,r=1){
  const dx=Math.sin(yaw)*r,dz=Math.cos(yaw)*r
  return (elevation(x+dx,z+dz)-elevation(x-dx,z-dz))/(2*r)
}
export function camber(x:number,z:number,yaw:number,r=1){
  return Math.atan(slope(x,z,yaw+Math.PI/2,r))
}

