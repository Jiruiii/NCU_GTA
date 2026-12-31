import type {Game,Cue} from './game'
import {distance,clamp} from './map'
type Voice={o:OscillatorNode,v:GainNode}
const hz=(m:number)=>440*2**((m-69)/12)

export class AudioWorld{
  ctx?:AudioContext
  volume!:GainNode
  music!:GainNode
  amb!:GainNode
  engine:Voice[]=[]
  drone!:Voice
  wind!:GainNode
  rain!:GainNode
  brakes!:GainNode
  siren!:Voice
  noise!:AudioBuffer
  beat=0
  next=0
  footsteps=0
  wasMuted=false
  constructor(public g:Game){
    const wake=()=>{
      if(!this.ctx)this.init()
      this.ctx?.resume().catch(()=>{})
    }
    window.addEventListener('keydown',wake)
    window.addEventListener('pointerdown',wake)
    g.sound=k=>this.play(k)
  }
  init(){
    const c=this.ctx=new AudioContext()
    const comp=c.createDynamicsCompressor()
    comp.threshold.value=-12;comp.ratio.value=5;comp.connect(c.destination)
    this.volume=c.createGain();this.music=c.createGain();this.amb=c.createGain()
    this.amb.connect(this.volume)
    this.volume.connect(comp);this.music.connect(comp)
    this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
    const u=this.noise.getChannelData(0)
    for(let i=0;i<u.length;i++)u[i]=Math.random()*2-1
    const noise=(cutoff:number,type:BiquadFilterType='lowpass')=>{
      const src=c.createBufferSource();src.buffer=this.noise;src.loop=true
      const filter=c.createBiquadFilter();filter.type=type;filter.frequency.value=cutoff
      const gain=c.createGain();gain.gain.value=0
      src.connect(filter).connect(gain).connect(this.amb);src.start();return gain
    }
    this.wind=noise(385);this.rain=noise(2700);this.brakes=noise(1780,'bandpass')
    const osc=(type:OscillatorType)=>{
      const o=c.createOscillator(),v=c.createGain()
      v.gain.value=0;o.type=type
      o.connect(v).connect(this.amb);o.start()
      return {o,v}
    }
    this.siren=osc('sine')
    this.drone=osc('sine')
    this.engine=[osc('triangle'),osc('sawtooth'),osc('sine')]
    this.next=c.currentTime+.1
  }
  note(freq:number,end:number,duration:number,vol:number,type:OscillatorType='sine',delay=0,bus=this.volume,attack=.01){
    const c=this.ctx!,t=c.currentTime+delay
    const o=c.createOscillator(),v=c.createGain()
    o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
    v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(vol,t+attack);v.gain.exponentialRampToValueAtTime(.0001,t+duration)
    o.connect(v).connect(bus);o.start(t);o.stop(t+duration+.03)
  }
  burst(duration:number,freq:number,amp:number,bus=this.volume,delay=0){
    const c=this.ctx!,t=c.currentTime+delay
    const o=c.createBufferSource(),v=c.createGain(),f=c.createBiquadFilter()
    o.buffer=this.noise;f.type='lowpass';f.frequency.value=freq
    o.connect(f).connect(v).connect(bus)
    v.gain.setValueAtTime(amp,t);v.gain.exponentialRampToValueAtTime(.0001,t+duration)
    o.start(t,Math.random()*2);o.stop(t+duration+.03)
  }
  /** Filtered noise sweep for wind, robes and blades. */
  sweep(duration:number,from:number,to:number,amp:number,delay=0){
    const c=this.ctx!,t=c.currentTime+delay
    const o=c.createBufferSource(),v=c.createGain(),f=c.createBiquadFilter()
    o.buffer=this.noise;f.type='bandpass';f.Q.value=1.4
    f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+duration)
    v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(amp,t+duration*.3);v.gain.exponentialRampToValueAtTime(.0001,t+duration)
    o.connect(f).connect(v).connect(this.volume)
    o.start(t,Math.random()*2);o.stop(t+duration+.05)
  }
  /** A guzheng-like pluck: bright attack, slightly bent pitch and a quick decay. */
  pluck(freq:number,duration:number,vol:number,delay=0,bus=this.volume){
    const c=this.ctx!,t=c.currentTime+delay
    for(const [mult,type,gain] of [[1,'triangle',1],[2,'sine',.38],[3,'sine',.12]] as [number,OscillatorType,number][]){
      const o=c.createOscillator(),v=c.createGain()
      o.type=type
      o.frequency.setValueAtTime(freq*mult*1.012,t);o.frequency.exponentialRampToValueAtTime(freq*mult,t+.06)
      v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(vol*gain,t+.004)
      v.gain.exponentialRampToValueAtTime(vol*gain*.3,t+duration*.18);v.gain.exponentialRampToValueAtTime(.0001,t+duration)
      o.connect(v).connect(bus);o.start(t);o.stop(t+duration+.05)
    }
  }
  bell(freq:number,duration:number,vol:number,delay=0,bus=this.volume){
    for(const [mult,gain] of [[1,1],[2.76,.42],[5.4,.2],[.5,.3]])this.note(freq*mult,freq*mult*.998,duration/(mult>2?2:1),vol*gain,'sine',delay,bus,.003)
  }
  play(cue:Cue){
    if(!this.ctx||this.wasMuted)return
    switch(cue){
      case 'crash':this.burst(.73,2200,.76);this.note(137,29,.58,.6,'triangle');break
      case 'click':this.note(620,442,.076,.093,'triangle');break
      case 'alarm':this.note(232,173,.37,.13,'triangle');this.note(232,173,.31,.13,'triangle',.21);break
      case 'jump':this.burst(.21,530,.18);break
      case 'engine':this.note(35,148,.63,.15,'triangle');this.burst(.25,273,.29);break
      case 'door':this.note(987,987,.51,.11);this.note(740,740,.66,.1,'sine',.16);this.burst(.38,500,.11);break
      case 'swing':this.burst(.17,1550,.115);break
      case 'impact':this.burst(.145,1230,.4);this.note(150,54,.135,.29,'triangle');break
      case 'thud':this.burst(.24,740,.55);this.note(121,36,.255,.37,'triangle');break
      case 'horn':for(const f of [345,433])this.note(f,f,.42,.115,'sawtooth');break
      // Light-body and martial cues: breathy sweeps, plucked strings and bells.
      case 'soar':this.sweep(.34,380,2300,.2);this.pluck(hz(79),.5,.05);break
      case 'whoosh':this.sweep(.26,2600,520,.26);break
      case 'land':this.burst(.22,420,.22);this.note(96,48,.2,.12,'triangle');break
      case 'palm':this.sweep(.4,180,1400,.32);this.note(70,38,.42,.42,'triangle',.12);this.burst(.3,900,.3,this.volume,.12);break
      case 'blade':this.note(2600,1900,.55,.07,'sine');this.note(3900,2950,.45,.045,'sine',.02);this.sweep(.32,4200,900,.18);break
      case 'seal':this.bell(hz(81),1.6,.12);this.bell(hz(88),1.4,.07,.08);break
      case 'scroll':[67,69,72,74,76,79].forEach((m,i)=>this.pluck(hz(m),.9,.11,i*.075));this.bell(hz(91),1.8,.05,.45);break
      case 'vista':this.bell(hz(55),3.8,.2);[62,67,69,74,79,81].forEach((m,i)=>this.pluck(hz(m),1.4,.09,.35+i*.16));break
      case 'lantern':this.bell(hz(84),2.2,.08);this.pluck(hz(76),1.1,.07,.2);this.pluck(hz(81),1.2,.06,.42);break
      default:{
        const chords:Partial<Record<Cue,number[]>>={fail:[45,41,38],money:[76,83],pass:[69,76],chip:[76,83,90],notice:[71,78],done:[62,66,69,76,81]}
        chords[cue]?.forEach((m,i)=>this.note(hz(m),hz(m),cue==='done'?.87:.49,.16,'sine',i*.095))
      }
    }
  }
  score(){
    const c=this.ctx!,t=c.currentTime,g=this.g
    if(this.next<t-.25)this.next=t+.01
    const chase=g.stars>0||g.onClock
    if(g.prefs.art>0&&!chase&&g.data.assets.trackId===0){this.jianghu(t);return}
    while(this.next<t+.15){
      const delay=Math.max(0,this.next-t)
      const b=this.beat%16,bar=Math.floor(this.beat/16)%8
      const style=g.data.assets.trackId
      const root=[[45,41,48,43,45,41,38,40],[41,43,45,40,41,45,43,48],[38,43,40,45,38,41,48,43]][style][bar]
      const chord=[45,38,40].includes(root)?[0,3,7,10,14]:[0,4,7,11,14]
      if(b===0||b===10||chase&&b===6)this.note(hz(root-12),hz(root-12),1.25,.4,'triangle',delay,this.music)
      if(b===0||b===7){
        chord.slice(1).forEach((n,i)=>this.note(hz(root+n+12),hz(root+n+12)*1.002,2.36,.059,'sine',delay+i*.026,this.music,.115))
      }
      if(b%8===0||chase&&b%4===0)this.note(119,33,.48,.53,'sine',delay,this.music)
      if(b%8===4)this.burst(.28,4100,.158,this.music,delay)
      if(b%4===2||chase&&b%2===1)this.burst(.113,9800,.043,this.music,delay)
      if([0,3,6,10,13].includes(b)&&(bar%2===0||chase)){
        const f=hz(root+24+chord[[2,0,1,3,2][[0,3,6,10,13].indexOf(b)]])
        this.note(f,f,.65,.095,'triangle',delay,this.music,.022)
        this.note(f,f,1.14,.041,'sine',delay+.32,this.music)
      }
      this.beat++;this.next+=15/(chase?120:[84,68,111][style])
    }
  }
  /** Gong-shang-jue-zhi-yu over D, with long rests in between phrases. */
  jianghu(t:number){
    const g=this.g,night=g.data.minutes<330||g.data.minutes>1130
    const scale=[50,52,54,57,59,62,64,66,69,71,74,76,78,81]
    while(this.next<t+.15){
      const delay=Math.max(0,this.next-t)
      const b=this.beat%32,bar=Math.floor(this.beat/32)%8
      const root=[50,47,43,45,50,47,45,43][bar]
      if(b===0){
        this.note(hz(root-12),hz(root-12),6.5,.2,'sine',delay,this.music,.9)
        this.note(hz(root-5),hz(root-5),6,.06,'sine',delay+.2,this.music,1.2)
      }
      if(b===16)this.note(hz(root-12),hz(root-12),4,.1,'sine',delay,this.music,.8)
      // A walking phrase that rests half of the time and rolls a tremolo at the end.
      const phrase=(bar*7+b*3)%11
      if((b%4===0||b%4===3&&phrase<4)&&(bar%2===0||b<20)&&Math.random()<(night?.55:.7)){
        const idx=(bar*3+Math.floor(b/4)*2+(phrase%3))%scale.length
        this.pluck(hz(scale[idx]),2.2,.07,delay,this.music)
        if(b%8===0&&Math.random()<.35)this.pluck(hz(scale[idx]+12),1.6,.025,delay+.18,this.music)
      }
      if(b===28&&bar%4===3)for(let k=0;k<6;k++)this.pluck(hz(scale[(bar+k)%scale.length]+12),.9,.028,delay+k*.07,this.music)
      if(b%16===8&&!night)this.burst(.6,700,.035,this.music,delay)
      this.beat++;this.next+=60/68/4
    }
  }
  update(muted:boolean,rain:number){
    if(!this.ctx)return
    const g=this.g,c=this.ctx,t=c.currentTime
    this.wasMuted=muted
    const gain=(v:GainNode,n:number)=>v.gain.setTargetAtTime(n,t,.065)
    gain(this.volume,muted||document.hidden?0:g.prefs.sound)
    gain(this.music,muted||g.mode==='rhythm'||document.hidden?0:g.prefs.music*(g.mode==='play'?1:.42))
    gain(this.amb,g.active?g.street.room||g.campus.room>=0?.16:1:0)
    this.score()
    if(!g.active)return
    const v=g.car,speed=Math.abs(g.campus.room>=0?g.campus.inside.speed:v?.speed??g.street.me.speed),bike=v?.kind==='scooter',gas=g.keys.has('KeyW')
    const gear=bike?0:Math.floor(speed/8.7)
    const rpm=(bike?48:32)+(bike?4.9:6.7)*(speed-gear*6.2)+(gas?8:0)+Math.sin(g.t*23)*1.2
    this.engine.forEach(({o,v:vol},i)=>{
      o.frequency.setTargetAtTime(rpm*[1,1.986,.51][i],t,.109)
      gain(vol,v?[.105,.018,.136][i]*(gas?1:.56):0)
    })
    let nearby=0,cop=99
    if(!g.campus.active)for(const a of g.cars){
      const d=distance(a,g.pos)
      if(a.mode==='ai')nearby+=clamp((30-d)/30)*a.speed/12
      if(a.mode==='cop')cop=Math.min(cop,d)
    }
    const flight=g.jianghu.move.air||g.jianghu.move.wall?Math.min(1,speed/12+Math.abs(g.hero.vy)/9):0
    gain(this.wind,.067+speed*.004+nearby*.086+flight*.16);gain(this.rain,rain*.093)
    this.drone.o.frequency.setTargetAtTime(72+nearby*19,t,.12);gain(this.drone.v,clamp(nearby)*.052)
    gain(this.brakes,v?clamp((g.skid-3)/6)*.054:0)
    gain(this.siren.v,clamp(1-cop/80)*.094)
    this.siren.o.frequency.setTargetAtTime(718+166*Math.sin(t*5),t,.042)
    if(!v&&!g.campus.ride&&speed>1&&!(g.campus.active?g.campus.actor:g.hero).jump&&t>this.footsteps){
      this.burst(.15,1150,.17);this.note(90,55,.12,.073,'triangle')
      this.footsteps=t+(speed>5?.26:.38)
    }
  }
}
