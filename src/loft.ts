import type {P} from './map'
import type {Fixture} from './life'

// Shared dimensions keep stair treads, collision and the camera on the same
// side of the mezzanine. Negative Z goes up the flight from the front wall.
export const loftTop=2.954, stairHead=.68, stairFoot=4.42, stairRail=3.98
export const steps=17, tread=(stairFoot-stairHead)/steps, riser=loftTop/steps
export const balcony=2.568,shelfX=4.635,shelfEnd=-.872

// Keep a round player on the open side of a corner. The solid quadrant is
// x < left, z > edge, reversed for the bookcase at the back of the loft.
function corner(q:P,left:number,edge:number,r:number,sign=1){
  const x=(q.x-left)*sign,z=(edge-q.z)*sign
  if(x>=r||z>=r)return
  if(x<=0&&x<=z){q.z=edge-r*sign;return}
  if(z<=0){q.x=left+r*sign;return}
  const d=Math.hypot(x,z)
  if(d<r){
    q.x=left+sign*x*r/d
    q.z=edge-sign*z*r/d
  }
}

// Ground floor collision is handled by roomCollision. The only transition is
// across the bottom step. Walking underneath the gallery never teleports up.
export function loftMove(q:P,previousHeight:number,r:number,_fixtures:Fixture[]){
  if(previousHeight<=0&&(q.x<stairRail+r||q.z<stairFoot-.25))return 0
  if(q.z>=stairFoot)return 0
  q.x=Math.max(balcony+r,Math.min(5.35-r,q.x))
  q.z=Math.max(-5.094+r,q.z)
  corner(q,stairRail,stairHead,r)
  corner(q,shelfX,shelfEnd,r,-1)
  return loftTop*Math.min(1,(stairFoot-q.z)/(stairFoot-stairHead))
}

export function loftBlocked(a:P,eyeY:number){
  if(a.x>stairRail-.12&&a.z>stairHead&&a.z<stairFoot){
    const stairY=loftTop*(stairFoot-a.z)/(stairFoot-stairHead)
    if(eyeY<stairY+.28)return true
  }
  if(eyeY>=loftTop){
    if(a.x>shelfX-.14&&a.z<shelfEnd+.14&&eyeY<5.35)return true
    return a.x>4.05&&a.z<-5.02
  }
  return eyeY>2.55&&a.x>2.29&&a.z<stairHead+.16
}
