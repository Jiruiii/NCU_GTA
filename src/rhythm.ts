import type {Game} from './game'
import './rhythm.css'

const keys=['D','F','J','K']
const tint=['#00f4ff','#74ffbc','#ffa877','#ff5bba']
const songs=[
  {name:'末班北上',bpm:124,key:0,order:'0123',shift:0},
  {name:'夜市的黑膠',bpm:120,key:-2,order:'2301',shift:4},
  {name:'新明路的雨',bpm:122,key:2,order:'1032',shift:8},
  {name:'凌晨的機房',bpm:128,key:3,order:'3210',shift:2},
]
const patterns=[
  '0-1-2-3-', '2-1-0-2-', '1-20--3-', '2-1-031-',
  '0-2-13-2', '1-302-1-', '32-10-3-', '0-123-1-',
  '01-23-20', '3-1201-3', '2-01-321', '0-2-3---',
]
type Step={lane:number;at:number;mark?:'perfect'|'good'|'miss'}
type Song=typeof songs[number]
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const clock=(sec:number)=>'0:'+Math.max(0,Math.floor(sec)).toString().padStart(2,'0')
const pad=(n:number)=>n.toString().padStart(6,'0')
const hz=(midi:number)=>440*Math.pow(2,(midi-69)/12)

export class Rhythm {
  private root=document.createElement('section')
  private stop=new AbortController()
  private disposed=false
  private frame=0
  private song:Song
  private notes:Step[]=[]
  private stage:HTMLCanvasElement
  private ink:CanvasRenderingContext2D
  private pads:HTMLButtonElement[]
  private band:Band
  private started=performance.now()
  private beat:number
  private perfect=0
  private good=0
  private combo=0
  private peak=0
  private stray=0
  private feedback=''
  private color=''
  private shown=-1
  private flash=[-10,-10,-10,-10]
  private hit=[-10,-10,-10,-10]
  private bonus=0
  private finished=false
  private hiddenAt=0
  private w=0
  private h=0
  private drop=0
  private lastSecond=-1
  private count=0
  constructor(g:Game,host:HTMLElement,private onDone:(bonus:number)=>void,muted=false){
    const brand=g.street.room?.store.brand
    this.song=songs[brand===15?1:brand===19?2:brand===35?3:0]
    this.beat=60/this.song.bpm
    for(let bar=0;bar<12;bar++){
      const pattern=patterns[bar===0||bar===11?bar:1+(bar-1+this.song.shift)%10]
      for(let i=0;i<8;i++)if(pattern[i]!=='-'){
        this.notes.push({lane:+this.song.order[+pattern[i]],at:(bar*4+i*.5)*this.beat})
      }
    }
    this.root.className='rhythm'
    this.root.innerHTML=`
      <canvas class="rh-city" aria-hidden="true"></canvas>
      <div class="rh-bar">
        <div class="rh-record"><i></i></div>
        <div class="rh-title"><span>ZHONGLI FM　/　${this.song.bpm} BPM</span><b>${this.song.name}</b></div>
        <div class="rh-time"><span>0:00</span><i><u></u></i><span>${clock(48*this.beat)}</span></div>
        <button class="rh-leave" data-do="back" aria-label="離開音樂遊戲">退出 <kbd>Esc</kbd></button>
      </div>
      <div class="rh-stats">
        <div><span>得分　SCORE</span><b class="rh-score">000000</b></div>
        <div><span>連擊　COMBO</span><b class="rh-combo">0</b></div>
      </div>
      <div class="rh-board">
        <canvas class="rh-stage" aria-label="四軌節奏遊戲"></canvas>
        <div class="rh-pads">${keys.map((k,i)=>`<button type="button" aria-label="${k} 音軌" style="--key:${tint[i]}">${k}</button>`).join('')}</div>
      </div>
      <div class="rh-cue" aria-live="polite"></div>
      <div class="rh-help">音符碰到白線時，按對應的鍵或點擊音軌</div>
      <div class="rh-over" hidden></div>`
    host.append(this.root)
    this.stage=this.find<HTMLCanvasElement>('.rh-stage')
    this.ink=this.stage.getContext('2d')!
    this.pads=Array.from(this.root.querySelectorAll<HTMLButtonElement>('.rh-pads button'))
    this.band=new Band(this.song,this.notes,muted?0:g.prefs.music,muted?0:g.prefs.sound)
    const signal=this.stop.signal
    window.addEventListener('keydown',this.key,{signal,capture:true})
    window.addEventListener('resize',this.resize,{signal})
    document.addEventListener('visibilitychange',this.pause,{signal})
    this.find('.rh-board').addEventListener('pointerdown',this.pointer,{signal})
    this.pads.forEach((p,i)=>p.addEventListener('click',e=>{
      if(e.detail===0)this.tap(i)
    },{signal}))
    this.resize()
    this.started=performance.now()+100
    this.loop()
  }
  private find<T extends HTMLElement=HTMLElement>(selector:string){
    return this.root.querySelector<T>(selector)!
  }
  private resize=()=>{
    const dpi=Math.min(2,window.devicePixelRatio||1)
    const city=this.find<HTMLCanvasElement>('.rh-city')
    city.width=city.clientWidth
    city.height=city.clientHeight
    skyline(city)
    this.w=this.stage.clientWidth
    this.h=this.stage.clientHeight
    this.stage.width=Math.round(this.w*dpi)
    this.stage.height=Math.round(this.h*dpi)
    this.ink.setTransform(dpi,0,0,dpi,0,0)
    this.drop=this.h-this.pads[0].offsetHeight-13
  }
  private pause=()=>{
    if(document.hidden){
      this.hiddenAt=performance.now()
      this.band.sleep(true)
    }else if(this.hiddenAt){
      this.started+=performance.now()-this.hiddenAt
      this.hiddenAt=0
      this.band.sleep(false)
    }
  }
  private clock(){return (performance.now()-this.started)*.001-this.beat*4}
  private key=(e:KeyboardEvent)=>{
    if(this.disposed||e.altKey||e.metaKey||e.ctrlKey)return
    const lane=keys.findIndex(k=>e.code==='Key'+k)
    if(lane===-1&&e.code!=='Enter'&&e.code!=='NumpadEnter')return
    e.preventDefault()
    e.stopPropagation()
    if(e.repeat)return
    if(this.finished&&lane===-1)this.collect()
    else if(lane>=0)this.tap(lane)
  }
  private pointer=(e:PointerEvent)=>{
    if(e.button!==0||this.finished)return
    e.preventDefault()
    const rect=this.stage.getBoundingClientRect()
    const x=(e.clientX-rect.left)/rect.width
    const y=clamp((e.clientY-rect.top)/this.drop)
    const lane=Math.floor(2+4*(x-.5)/(.62+.38*y))
    this.tap(Math.max(0,Math.min(3,lane)))
  }
  private tap(lane:number){
    if(this.disposed||this.finished||this.hiddenAt)return
    const now=this.clock()
    this.band.wake()
    this.flash[lane]=now
    if(now<-.17||now>this.notes.at(-1)!.at+.17)return
    const note=this.notes.find(n=>!n.mark&&n.lane===lane&&Math.abs(n.at-now)<=.17)
    if(note){
      const perfect=Math.abs(note.at-now)<=.075
      note.mark=perfect?'perfect':'good'
      if(perfect)this.perfect++
      else this.good++
      this.peak=Math.max(this.peak,++this.combo)
      this.hit[lane]=now
      this.band.chime(lane,perfect)
      this.message(perfect?'PERFECT':now<note.at?'稍早  GOOD':'稍晚  GOOD',perfect?'#ffe394':'#81fff1',now)
    }else{
      this.stray++
      this.combo=0
      this.message('錯拍','#ff739e',now)
    }
    this.score()
  }
  private message(text:string,color:string,time:number){
    this.shown=time
    this.feedback=text
    this.color=color
  }
  private get accuracy(){
    return clamp((this.perfect+this.good*.67-this.stray*.38)/this.notes.length)
  }
  private score(){
    this.find('.rh-score').textContent=pad(Math.round(this.accuracy*100000))
    this.find('.rh-combo').textContent=String(this.combo)
  }
  private loop=()=>{
    if(this.disposed||this.finished)return
    if(!this.hiddenAt){
      const t=this.clock()
      if(t>=this.beat*48){this.finish();return}
      this.band.tick(t)
      for(const n of this.notes){
        if(n.at>t-.17)break
        if(n.mark)continue
        n.mark='miss'
        this.combo=0
        this.score()
        this.message('漏拍  MISS','#ff739e',t)
      }
      const count=Math.min(4,Math.max(0,Math.ceil(-t/this.beat)))
      if(count!==this.count){
        this.find('.rh-cue').textContent=count?String(count):''
        this.count=count
      }
      if(Math.floor(t)!==this.lastSecond){
        this.find('.rh-time span').textContent=clock(t)
        this.lastSecond=Math.floor(t)
      }
      this.find('.rh-time u').style.transform='scaleX('+clamp(t/(48*this.beat))+')'
      this.draw(t)
    }
    this.frame=requestAnimationFrame(this.loop)
  }
  private finish(){
    this.finished=true
    this.band.finish(this.peak>0)
    const score=this.accuracy
    this.bonus=Math.round(350*(score*.88+Math.min(score,this.peak/this.notes.length)*.12))
    const grade=score>=.95?'S':score>=.83?'A':score>=.66?'B':score>=.45?'C':'D'
    const panel=this.find('.rh-over')
    panel.hidden=false
    panel.innerHTML=`<div class="rh-result" role="dialog" aria-label="演奏成績">
      <div class="rh-grade">${grade}</div>
      <div class="rh-report">${this.song.name}　／　${this.peak===this.notes.length?'全連擊！':'演奏完成'}</div>
      <strong>${Math.round(score*100000).toLocaleString('en-US')}</strong>
      <div class="rh-tallies"><span>完美<b>${this.perfect}</b></span><span>不錯<b>${this.good}</b></span><span>漏拍<b>${this.notes.length-this.good-this.perfect}</b></span><span>錯拍<b>${this.stray}</b></span><span>最高連擊<b>${this.peak}</b></span></div>
      <button type="button">${this.bonus?'領取獎金　+$'+this.bonus:'返回店內'} <kbd>Enter</kbd></button>
    </div>`
    const button=panel.querySelector('button')!
    button.addEventListener('click',this.collect,{signal:this.stop.signal})
    button.focus({preventScroll:true})
  }
  private collect=()=>{
    if(this.disposed||!this.finished)return
    this.dispose()
    this.onDone(this.bonus)
  }
  dispose(){
    if(this.disposed)return
    this.disposed=true
    this.stop.abort()
    cancelAnimationFrame(this.frame)
    this.band.dispose()
    this.root.remove()
  }
  private draw(t:number){
    const c=this.ink,w=this.w,h=this.h,end=this.drop
    if(!w||!h||end<=0)return
    const x=(lane:number,y:number)=>w*(.5+(lane*.25-.5)*(.62+.38*y/end))
    const quad=(i:number,j:number,y:number,b:number,color:string|CanvasGradient)=>{
      c.beginPath()
      c.moveTo(x(i,y),y);c.lineTo(x(j,y),y)
      c.lineTo(x(j,b),b);c.lineTo(x(i,b),b)
      c.closePath()
      c.fillStyle=color
      c.fill()
    }
    c.clearRect(0,0,w,h)
    const pulse=1-(t/this.beat+5)%1
    const lane=c.createLinearGradient(0,0,0,end)
    lane.addColorStop(0,'#101225ac')
    lane.addColorStop(.86,'#0d1237f7')
    lane.addColorStop(1,'#1f2046f7')
    quad(0,4,0,end,lane)
    for(let i=0;i<5;i++){
      const edge=i===0||i===4
      if(edge){c.shadowBlur=13;c.shadowColor=i?'#ff5bbb':'#00f7ff'}
      const d=edge?.015:.006
      quad(i-d,i+d,0,end,edge?(i?'#ff75ca':'#4af6ff'):'#cbc4ff48')
      c.shadowBlur=0
    }
    for(let i=0;i<4;i++){
      const tap=clamp(1-(t-this.flash[i])/.22)
      const burst=clamp(1-(t-this.hit[i])/.37)
      this.pads[i].classList.toggle('lit',tap>.36)
      if(tap>0){
        const light=c.createLinearGradient(0,end*.3,0,end)
        light.addColorStop(0,tint[i]+'00');light.addColorStop(1,tint[i]+'a6')
        c.globalAlpha=tap
        quad(i,i+1,0,end,light)
        c.globalAlpha=1
      }
      if(burst>0){
        c.fillStyle=tint[i]
        c.globalAlpha=burst
        const power=1-burst
        for(let j=0;j<13;j++){
          const xx=x(i+.5,end)+Math.sin(j*2.8)*power*w*.095
          const yy=end-h*(.15+.022*j)*power+h*.1*power*power
          c.fillRect(xx,yy,2.7,4+j%4)
        }
        c.globalAlpha=1
      }
    }
    const yFor=(at:number)=>end*(1-(at-t)/(this.beat*3.5))
    for(let j=Math.floor(t/this.beat)+1;j<t/this.beat+3.5;j++){
      const y=yFor(j*this.beat)
      quad(0,4,y,y+1.5,j%4===0?'#e7e9ff50':'#ccc7ff1a')
    }
    c.shadowColor='#a1fdff'
    c.shadowBlur=7+7*pulse
    c.fillStyle='#fff'
    c.fillRect(0,end-2,w,4)
    for(const n of this.notes){
      if(n.mark)continue
      const y=Math.min(end+5,yFor(n.at))
      if(y<0)break
      const color=tint[n.lane]
      const a=x(n.lane+.07,y),b=x(n.lane+.93,y)
      const r=Math.max(8,Math.min(18,h*.026))*(.62+.38*y/end)
      c.shadowBlur=12
      c.shadowColor=color
      c.fillStyle=color
      c.beginPath()
      c.roundRect(a,y-r/2,b-a,r,r*.31)
      c.fill()
      c.shadowBlur=0
      c.fillStyle='#ffffffdf'
      c.fillRect(a+4,y-r*.33,b-a-8,r*.23)
    }
    c.shadowBlur=0
    if(this.feedback&&t-this.shown<.41){
      const u=clamp((t-this.shown)/.41)
      c.globalAlpha=Math.min(1,(1-u)*4)
      c.textAlign='center'
      c.fillStyle=this.color
      c.shadowColor='#06071a'
      c.shadowBlur=7
      c.font='italic 900 '+Math.min(w*.064,h*.073)+'px Arial, Microsoft JhengHei, sans-serif'
      c.fillText(this.feedback,w/2,end*(.27-u*.08))
      c.shadowBlur=0
      c.globalAlpha=1
    }
  }
}

// Schedule short phrases against the audio clock, never against frame intervals.
class Band {
  private ctx?:AudioContext
  private step=-8
  private noise?:AudioBuffer
  private melody=new Map<number,number>()
  private eighth:number
  constructor(private song:Song,notes:Step[],private music:number,private fx:number){
    this.eighth=30/song.bpm
    for(const n of notes)this.melody.set(Math.round(n.at/this.eighth),n.lane)
    if(music<=0&&fx<=0)return
    try{
      const c=this.ctx=new AudioContext({latencyHint:'interactive'})
      this.noise=c.createBuffer(1,Math.ceil(c.sampleRate*.19),c.sampleRate)
      const samples=this.noise.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      this.wake()
    }catch{this.ctx=undefined}
  }
  private tone(t:number,f:number,d:number,amp:number,type:OscillatorType='sine',end=f){
    const c=this.ctx
    if(!c||amp<=0)return
    const o=c.createOscillator(),g=c.createGain()
    o.type=type
    o.frequency.setValueAtTime(f,t)
    o.frequency.exponentialRampToValueAtTime(end,t+d*.53)
    g.gain.setValueAtTime(.0001,t)
    g.gain.linearRampToValueAtTime(amp,t+.009)
    g.gain.exponentialRampToValueAtTime(.0001,t+d)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t+d)
  }
  private hat(t:number,snare:boolean){
    if(!this.ctx||!this.noise)return
    const c=this.ctx,n=c.createBufferSource(),h=c.createBiquadFilter(),g=c.createGain()
    n.buffer=this.noise
    h.type='highpass'
    h.frequency.value=snare?1500:7900
    g.gain.setValueAtTime((snare?.13:.054)*this.music,t)
    g.gain.exponentialRampToValueAtTime(.0001,t+(snare?.17:.07))
    n.connect(h).connect(g).connect(c.destination)
    n.start(t)
  }
  tick(now:number){
    const c=this.ctx
    if(!c||c.state!=='running'||!this.music)return
    while(this.step<96&&this.step*this.eighth<now+.28){
      const i=this.step++,dt=i*this.eighth-now
      if(dt<-.07)continue
      const t=c.currentTime+Math.max(.002,dt)
      const m=this.music
      if(i<0){
        if(i%2===0)this.tone(t,i===-2?1110:810,.14,.17*m)
        continue
      }
      const beat=i%8,bar=Math.floor(i/8)
      const chord=[0,1,2,3,0,1,3,2,0,1,2,3][bar]
      const root=[41,43,40,45][chord]+this.song.key
      const scale=chord<2?[0,4,7,11,14]:[0,3,7,10,14]
      if(beat===0||beat===4||beat===7&&bar%2)this.tone(t,162,.27,.44*m,'sine',44)
      if(beat===2||beat===6)this.hat(t,true)
      if(beat%2)this.hat(t,false)
      if(beat===0||beat===3||beat===5)this.tone(t,hz(root-(beat===3?5:12)),.48,.28*m,'triangle')
      if(beat===0||beat===4){
        for(const n of scale.slice(1,4))this.tone(t,hz(root+n+12),1.13,.070*m,'triangle')
      }
      const lane=this.melody.get(i)
      if(lane!==undefined){
        const f=hz(root+24+scale[lane+(bar%4===2?1:0)])
        this.tone(t,f,.49,.19*m,'triangle')
        this.tone(t,f*2,.22,.055*m)
        this.tone(t+this.eighth*1.5,f,.32,.042*m)
      }
    }
  }
  chime(lane:number,perfect:boolean){
    if(this.ctx)this.tone(this.ctx.currentTime,hz([74,76,79,81][lane]+this.song.key),.095,(perfect?.072:.043)*this.fx)
  }
  finish(won:boolean){
    if(this.ctx&&won){
      const t=this.ctx.currentTime
      for(const [i,n] of [69,72,76,79,81].entries())this.tone(t+i*.075,hz(n+this.song.key),.46,.09*this.fx,'triangle')
    }
  }
  wake(){if(this.ctx?.state==='suspended')void this.ctx.resume().catch(()=>{})}
  sleep(hidden:boolean){
    if(hidden&&this.ctx)void this.ctx.suspend().catch(()=>{})
    else this.wake()
  }
  dispose(){if(this.ctx)void this.ctx.close().catch(()=>{})}
}

// Draw the skyline once per resize. Each rooftop and lit window is deterministic.
function skyline(canvas:HTMLCanvasElement){
  const c=canvas.getContext('2d')!,w=canvas.width,h=canvas.height
  let seed=320
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const sky=c.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#08091e')
  sky.addColorStop(.28,'#241746')
  sky.addColorStop(.57,'#763475')
  sky.addColorStop(.74,'#de6876')
  sky.addColorStop(1,'#0b1032')
  c.fillStyle=sky
  c.fillRect(0,0,w,h)
  for(let i=0;i<240;i++){
    c.fillStyle='rgba(255,241,255,'+random()*.6+')'
    c.fillRect(random()*w,random()*h*.48,1.4,1.4)
  }
  const sun=Math.min(w*.088,h*.14)
  c.save()
  c.translate(.81*w,.474*h)
  const halo=c.createRadialGradient(0,0,0,0,0,2.1*sun)
  halo.addColorStop(0,'#ffbe7ebd')
  halo.addColorStop(1,'#ff838300')
  c.fillStyle=halo
  c.fillRect(-3*sun,-3*sun,sun*6,sun*6)
  c.beginPath();c.arc(0,0,sun,0,Math.PI*2);c.clip()
  const glow=c.createLinearGradient(0,-sun,0,sun)
  glow.addColorStop(0,'#ffdd99');glow.addColorStop(1,'#ff6093')
  c.fillStyle=glow
  c.fillRect(-sun,-sun,2*sun,sun)
  for(let j=0;j<12;j++)c.fillRect(-sun,j*sun/12,sun*2,sun*(.081-j*.004))
  c.restore()
  for(let l=0;l<3;l++){
    for(let x=-20;x<w;){
      const bw=(.03+random()*.056)*h
      const y=h*(.55+.116*l+random()*.13-random()*.12)
      const shade=['#3b2857','#1c1840','#0e1029'][l]
      c.fillStyle=shade
      c.fillRect(x,y,bw+1,h-y)
      c.fillRect(x+bw*.25,y-h*.011,bw*.35,h*.02)
      if(random()>.76){
        c.fillRect(x+bw*.58,y-h*.062,1.2,h*.062)
        c.fillStyle='#ff869e'
        c.fillRect(x+bw*.58-1,y-h*.062,3,2)
      }
      const step=Math.max(4,h*(.009+.003*l))
      for(let dx=step*.4;dx<bw-step;dx+=step){
        for(let dy=step;dy<h-y;dy+=step*1.45){
          if(random()>.51)continue
          c.fillStyle=['#8c82f468','#ffba7c9e','#78f7ff8d','#ffaa9988'][Math.floor(random()*4)]
          c.fillRect(x+dx,y+dy,step*.56,step*.59)
        }
      }
      x+=bw
    }
  }
  const fade=c.createLinearGradient(0,h*.57,0,h)
  fade.addColorStop(0,'#08092300');fade.addColorStop(1,'#06091dfa')
  c.fillStyle=fade
  c.fillRect(0,0,w,h)
}
