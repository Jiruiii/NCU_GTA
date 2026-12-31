import {area,chips,distance,places,angle} from './map'
import {chapterNames,chapters,credits,jobs,type Job} from './jobs'
import {colors,names,sizes} from './traffic'
import {price,type Game,type Mode} from './game'
import type {RideKind} from './actors'
import type {View} from './view'
import {clickPoint,radar} from './radar'
import {product} from './life'
import {Freelance} from './freelance'
import {Pocket} from './pocket'
import {cash,homes,trackNames} from './economy'
import {Rhythm} from './rhythm'
import {Puzzle} from './puzzle'
import './style.css'
import './campus.css'
import {campusPanel} from './campusMap'
import {elevation,slope} from './terrain'
import type {MapFocus} from './radar'
import {spots,lap} from './campusPlan'
import {guideSection,jianghuRows,poemPanel,qinggongHint,skillBar,trialPanel} from './wuxia/hud'
import {courses} from './wuxia/places'

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const fmt=(n:number)=>n.toLocaleString('en-US')
const pad=(n:number)=>String(Math.floor(n)).padStart(2,'0')
const key=(text:string)=>'<kbd>'+text+'</kbd>'
const go=(op:string,label:string,extra='',cl='')=>'<button class="row '+cl+'" data-do="'+op+'"><b>'+label+'</b><span>'+extra+'</span></button>'
const wrap=(en:string,title:string,body:string,css='')=>'<div class="window '+css+'"><header><div><small>'+en+'</small><h2>'+title+'</h2></div><button data-do="back" class="close">返回　'+key('Esc')+'</button></header>'+body+'</div>'
const time=(mins:number)=>pad(mins/60)+':'+pad(mins%60)
const icon=(d:string)=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const pin=icon('M12 22Q4 13 4 9a8 8 0 1 1 16 0q0 4-8 13M15 9a3 3 0 1 1-6 0a3 3 0 1 1 6 0')
const arrow=icon('M4 12h16m-7-7 7 7-7 7')
const gps=icon('M12 2l9 18-9-4-9 4Z')
const audioIcon=icon('M4 14v-4m4 8V6m4 16V2m4 15V7m4 7v-4')
const cog=icon('M4 5h16M4 12h16M4 19h16M8 3v4m8 3v4m-6 3v4')
const book=icon('M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v14')
const compass=icon('M21 3L4 10l7 3 3 7z')
const dollar=icon('M17 6s-2-2-5-2S6 5 6 8s4 3 6 4 6 1 6 4-2 4-6 4-6-2-6-2M12 1v22')
const pauseIcon=icon('M8 5v14M16 5v14')
const mapIcon=icon('M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15')
const heldKeys=new Set(['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft','KeyQ','KeyR','KeyC'])
const alias:Record<string,string>={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',ShiftRight:'ShiftLeft'}
const fn=(txt:string,n:string)=>'<div class="ctl"><b>'+txt+'</b><span>'+n.split(' ').map(key).join('')+'</span></div>'
function guide(){
  return wrap('FIELD MANUAL','操作指南',
  '<div class="guide-grid"><section><h3>街頭行動</h3>'+
   fn('移動或駕駛','W A S D')+fn('奔跑或加速','Shift')+fn('跳躍或手煞車','Space')+fn('靠近車輛，上下車','F')+fn('互動、結帳或離店','E')+fn('徒步進出店家','T')+fn('使用背包補給','Z')+fn('駕駛時按喇叭','H')+fn('購物、投資與帳本','I')+fn('走到住家樓下上樓','Y')+fn('導航至校門／市區','N')+fn('校園俯瞰／地圖','U M')+
   '</section><section><h3>視角、選單與格鬥</h3>'+fn('轉動鏡頭','滑鼠拖曳 Q R')+fn('回頭看','C')+fn('鏡頭距離與第一人稱','V')+fn('地圖與委託','M')+fn('叫車與改裝','G')+fn('隱藏介面／儲存照片','X B')+fn('暫停與設定','Esc')+fn('連擊／重擊','J K')+fn('持續格擋','L')+fn('搶劫路人或櫃檯','按住H')+
   '</section>'+guideSection()+'</div><p class="hint">集齊散落屋頂的武學殘卷可領悟新招式；站上觀景台按 E 登高望遠。靠近「營業中」的店面按 T。每集滿 6 個不同品牌的章可得 $500。滑鼠左鍵出拳，右鍵格擋。對路人或櫃檯按住 H，放開會中斷。衝突會提高通緝，成功脫身後現金才會入帳。黃線是任務路線，青綠色菱形是晶片。</p>','wide')
}
export class UI {
  hud=document.createElement('div')
  panel=document.createElement('div')
  title=true
  rhythm?:Rhythm
  freelance?:Freelance
  pocket:Pocket
  puzzle?:Puzzle
  previous:Mode='title'
  muted=false
  lastHud=0
  popupUntil=0
  puzzleTimer=0
  selected:RideKind
  paint=0
  lastShift=0
  constructor(public g:Game,public v:View){
    this.pocket=new Pocket(g,v)
    this.hud.id='hud'; this.panel.id='panel'
    this.hud.innerHTML=`
    <div id="shade"></div><div id="damage"></div>
    <section id="mission"><div id="cap"></div><div id="task"></div><div id="progress"></div></section>
    <div id="radio"></div>
    <section id="status"><div id="clock"></div><div id="wallet"></div><button id="account" data-do="account"></button><div id="carry"></div><div id="wanted"></div></section>
    <div id="toast"></div><div id="fade"><b></b></div><div id="enemy"></div><div id="hold"></div><div id="bag"></div><div id="target"></div>
    <section id="gps"><div id="place"></div><div id="rad"><canvas width="360" height="360" id="radar"></canvas></div><div id="hp"></div></section>
    <div id="route"></div><div id="jianghu"></div><div id="qhint"></div><div id="trial"></div><div id="poem"></div>
    <section id="controls"></section><div id="use"></div><div id="speed"></div>
    <button data-do="pause" aria-label="暫停" id="pause">${pauseIcon}</button>
    <aside id="touch"><div class="arrows"><button data-hold="KeyA">◀</button><button data-hold="KeyD">▶</button></div>
      <div class="pedals"><button data-hold="ShiftLeft">加速</button><button data-hold="Space">煞 / 跳</button><button data-hold="KeyS">▼</button><button data-hold="KeyW">▲</button></div>
      <div class="hands"><button data-do="door">店門</button><button data-do="snack">補給</button><button data-hold="KeyL">擋</button><button data-hold="KeyJ">拳</button><button data-hold="KeyK">重擊</button><button data-hold="KeyH">搶劫</button></div>
      <div class="functions"><button data-do="map">地圖</button><button data-do="garage">車庫</button><button data-do="ride">上下車</button><button data-do="use">互動</button></div>
    </aside>`
    this.panel.innerHTML=''
    el('app').append(this.hud,this.panel)
    this.selected=g.data.car;this.paint=g.data.paint
    g.flush=()=>this.render()
    this.events()
    this.render()
  }
  menu(){
    const g=this.g,d=g.data,done=d.chapter>=chapters.length
    const start=done?'自由探索':d.started?'繼續故事':'開始故事'
    return `<div class="landing"><div class="mast"><span class="dot"></span>TAOYUAN　／　TAIWAN</div>
    <div class="brand">
      <div class="wordmark"><h1>中壢夜行</h1><i>桃<br>園</i></div>
      <div class="latin">ZHONGLI <b>AFTER HOURS</b></div>
      <div class="motto">松濤俠影</div>
    </div>
    <div class="titleButtons">
      ${go(done?'free':'start',start,arrow,'primary')}
      ${done?'':go('free','自由探索',compass)}
      ${go('guide','操作指南',book)}
      ${go('settings','遊戲設定',cog)}
    </div>
    <div class="saveText">${d.started?(done?'主線已完成':'第 '+(d.chapter+1)+' 章　'+chapterNames[d.chapter])+'　　 $'+fmt(d.money):'中央大學　／　資訊工程學系　三年級'}</div>
    <div class="menuBar"><span>${key('↑')}${key('↓')} 選擇　${key('Enter')} 確定</span><div><button data-do="mute">${audioIcon}${this.muted?'開啟音效':'聲音'}</button><button data-do="full">${icon('M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4')}全螢幕</button></div></div>
    </div>`
  }
  settings(){
    const g=this.g,s=g.prefs
    const slider=(id:'music'|'sound',label:string)=>'<label class="slider">'+label+'<input data-setting="'+id+'" type="range" min="0" max="100" value="'+Math.round(s[id]*100)+'"></label>'
    return wrap('OPTIONS','遊戲設定',
      go('art','畫風',['寫實原版','唯美武俠','水墨丹青'][s.art]+'　›')+
      go('quality','畫面品質',['流暢','標準','精細'][s.quality]+'　›')+
      go('camera','跟車鏡頭',['標準','遠景','近景','第一人稱'][s.camera]+'　›')+
      go('weather','天氣',['晴天','下雨','隨時間變化'][s.weather]+'　›')+
      go('hour','時間',time(g.data.minutes)+'　›')+
      slider('sound','環境與音效')+slider('music','背景音樂')+
      go('full','切換全螢幕','⛶')+(g.data.started?go('reset','清除存檔','重頭開始','danger'):'')+
      '<p class="hint">唯美武俠加上體積光、山嵐與柔光；水墨丹青把世界畫成宣紙上的墨韻。標準與精細畫質包含即時陰影、環境遮蔽與路面反射。畫面不夠流暢時可調低畫質。</p>')
  }
  directory=false
  onlyNew=false
  shopRows(){
    const g=this.g,d=g.data
    const list=g.street.nearestStores().filter(s=>!this.onlyNew||!d.stamps.includes(s.brand))
    const rows=list.map(store=>{
      const q=product(store)
      const stamp=d.stamps.includes(store.brand)
      const closed=(d.cooldowns[store.id]??0)>Date.now()
      const subtitle=closed?'暫停營業':q.item+'　$'+q.cost
      return go('navigate-'+store.brand,(stamp?'<em>✓</em> ':'')+store.name+'<small>'+subtitle+'</small>',Math.round(distance(g.pos,store))+' m　'+arrow)
    }).join('')
    return '<div class="stamps">集章 '+d.stamps.length+' / 48　每 6 章 +$500<button data-do="filter">'+(this.onlyNew?'列出全部':'只看未集章')+'</button></div><div class="shops">'+(rows||'<p>已完成所有店家集章</p>')+'</div>'
  }
  focus:MapFocus='world'
  showSpots=false
  jianghuTab=false
  map(){
    const g=this.g,d=g.data,j=g.job
    let rows=go('navcamp-0','中央大學正門','經中大路　↗')
    for(const [k,[name,desc]] of Object.entries(jobs)){
      if(k==='story'&&d.chapter===chapters.length)continue
      if(k==='tour'&&d.chips.length===chips.length)continue
      const active=j===k
      rows+=go('job-'+k,name,active?'進行中':k==='story'?chapterNames[d.chapter]:k==='tour'?d.chips.length+' / 12':desc,active?'chosen':'')
      if(k==='race'){
        rows+='<div class="split">'+[0,1].map(i=>'<button data-do="race-'+i+'">'+['商圈衝刺','環城挑戰'][i]+'　'+(d.best[i]?d.best[i].toFixed(2)+'s':'—')+'</button>').join('')+'</div>'
      }
    }
    const mode=this.jianghuTab?3:this.directory?1:this.showSpots?2:0
    const tabs='<nav class="maptabs worldTabs">'+['委託活動','店家','校園地標','江湖'].map((n,i)=>'<button data-do="'+['missions','directory','sights','jianghu'][i]+'" class="'+(mode===i?'here':'')+'">'+n+'</button>').join('')+'</nav>'
    const world=this.focus==='world'
    const zoom='<nav class="maptabs worldTabs">'+['全區','中壢街區','中央大學'].map((n,i)=>{
      const f=['world','city','campus'][i]
      return '<button data-do="focus-'+f+'" class="'+(this.focus===f?'here':'')+'">'+n+'</button>'
    }).join('')+'</nav>'
    return wrap('ZHONGLI　/　NATIONAL CENTRAL UNIVERSITY','中壢與中央大學','<div class="mapgrid unified '+(world?'overview':'')+'"><div>'+zoom+'<canvas id="atlas" width="'+(world?1500:1000)+'" height="'+(world?850:1000)+'"></canvas><p class="legend"><b>●</b> 目標　 <em>◆</em> 晶片　 ▲ 你　 ○ 座車　 點地圖導航</p></div><section>'+tabs+
      (this.jianghuTab?jianghuRows(g):this.directory?this.shopRows():this.showSpots?campusPanel(g.campus):rows)+
      '<p class="hint">切換為自由探索後，尚未完成的章節會從頭開始。</p></section></div>','mapWindow worldWindow')
  }
  garage(){
    const g=this.g,d=g.data,s=this.selected
    const entries=(['scooter','hatch','taxi','van','sport'] as RideKind[]).map(k=>go('car-'+k,names[k],d.owned.includes(k)?'已擁有':'$'+fmt(price[k]),s===k?'chosen':'')).join('')
    const swatches=s==='taxi'?'營業用車　標準黃':colors.map((c,i)=>'<button class="'+(i===this.paint?'on':'')+'" style="background:#'+c.toString(16).padStart(6,'0')+'" aria-label="車色 '+(i+1)+'" data-do="color-'+i+'"></button>').join('')
    return wrap('GARAGE　 /　 $'+fmt(d.money),'阿昌機車行','<div class="garage"><div>'+entries+'</div><div><h3>'+names[s]+'</h3><canvas id="showroom" width="600" height="260"></canvas><div class="specs">極速 '+Math.round(sizes[s][2]*(1+d.level*.075)*3.6)+' km/h　 ·　 '+(s==='scooter'?'雙輪':'四輪')+'</div><div class="swatches">'+swatches+'</div>'+
    go('summon',d.owned.includes(s)?'叫車並整備':'購買並上車',d.owned.includes(s)?'免費':'$'+fmt(price[s]),'primary')+
    go('tune','動力升級 '+d.level+' / 3',d.level===3?'已滿級':'$'+fmt(800+600*d.level))+
    '<p class="hint">每級提升所有座車的加速與極速。叫車會套用車色、修復車況，並在附近上車。</p><div id="shopmsg"></div></div></div>','wide')
  }
  render(){
    const g=this.g,m=g.mode,d=g.data
    this.rhythm?.dispose();this.rhythm=undefined
    this.freelance?.dispose();this.freelance=undefined
    this.hud.hidden=m!=='play'
    this.panel.className=m==='title'?'splash':m==='play'?'hide':'overlay'
    if(m==='play'){this.panel.innerHTML='';this.lastHud=-1;this.update(true);return}
    if(m==='account'){this.pocket.enter(this.panel);return}
    if(m==='freelance'){
      this.panel.innerHTML=''
      this.freelance=new Freelance(this.panel,g.economy.workLevel,g.data.assets.orders,bonus=>g.economy.finishWork(bonus),g.economy.workBonus,d.study?200:0)
      return
    }
    if(m==='rhythm'){
      this.panel.innerHTML=''
      this.rhythm=new Rhythm(g,this.panel,(bonus)=>{
        if(g.mode!=='rhythm')return
        g.credit(bonus,'節奏挑戰獎金')
        g.save();g.change('play');g.pop('挑戰結算　+$'+bonus,'done')
      },this.muted)
      return
    }
    let html=''
    switch(m){
      case 'title': html=this.menu();break
      case 'settings':html=this.settings();break
      case 'guide':html=guide();break
      case 'map':html=this.map();break
      case 'garage':html=this.garage();break
      case 'pause':
        html=wrap('PAUSED　 /　 '+time(d.minutes),'遊戲暫停',
          '<p class="summary">'+g.title+'　·　'+(g.task?.title??area(g.pos))+'</p>'+
          (g.task?.detail?'<p class="msg">'+g.task.detail+'</p>':'')+
          go('resume','繼續遊戲',arrow,'primary')+go('map','地圖與委託',mapIcon)+go('account','中壢生活　購物與資產','I')+go('garage','我的車庫','G')+go('retry','重試目前章節或活動','↻')+
          go('guide','操作指南',book)+go('settings','遊戲設定',cog)+go('home','回到主選單','')+
          '<p class="hint">'+(g.persisted?'本機自動存檔　已完成 '+d.chapter+' 章　里程 '+(d.meters/1000).toFixed(1)+' km<br>武學殘卷 '+d.wuxia.scrolls.length+' / 16　觀景 '+d.wuxia.vistas.length+' / 6　店家集章 '+d.stamps.length+' / 48　補給 '+d.snacks+' / '+g.economy.capacity+'　搶劫入帳 $'+fmt(d.haul):'此瀏覽器不允許儲存進度')+'</p>')
        break
      case 'reset':
        html=wrap('RESET','清除本機存檔','<p class="summary">這會刪除故事進度、現金、座車與紀錄。確定重來嗎？</p>'+go('back','保留進度',arrow,'primary')+go('confirm','確認清除','','danger'));break
      case 'failed':
        html=wrap('TRY AGAIN','行動失敗','<p class="summary">'+g.failReason+'</p>'+go('retry','回機車行重試',arrow,'primary')+go('abandon','回到自由探索',''));break
      case 'complete':
        html=wrap('CASE CLOSED','專題過關','<p class="summary">'+credits.replaceAll('\n','<br>')+'</p><p class="hint">主線完成　獎金 $3,000　晶片 '+d.chips.length+' / 12</p>'+go('resume','繼續探索中壢',arrow,'primary')+go('map','查看其他委託',mapIcon));break
      case 'puzzle':{
        const puz=this.puzzle??=new Puzzle(d.chapter)
        html=wrap('DATA RECOVERY　 /　 '+pad(puz.turns),'拼接資料',
          '<p class="summary">點擊方格旋轉線路，將左上角的輸入端接到右下角的輸出端。</p>'+puz.markup()+
          '<p class="hint">'+(puz.done?'讀取完成！':key('↑')+key('↓')+key('←')+key('→')+' 選格　'+key('Space')+' 旋轉')+'</p>','puzzle')
        break
      }
    }
    this.panel.innerHTML=html
    if(m==='garage')this.v.preview(el<HTMLCanvasElement>('showroom'),this.selected,colors[this.paint])
    if(m==='map'){
      radar(el<HTMLCanvasElement>('atlas'),g,this.v,true,this.focus)
    }
    if(m==='map'&&this.showSpots){
      this.panel.querySelector<HTMLElement>('.navTo button')?.focus({preventScroll:true})
    }else if(m!=='puzzle'){
      const selected=this.panel.querySelector<HTMLElement>('.row.chosen')??this.panel.querySelector<HTMLElement>('.row.primary')??this.panel.querySelector<HTMLElement>('.row')
      selected?.focus({preventScroll:true})
    }
  }

  back(){
    const g=this.g
    if(g.mode==='reset')g.change('settings')
    else if(g.mode==='failed')g.respawn(false)
    else if(g.mode==='settings'||g.mode==='guide')g.change(this.previous)
    else if(g.mode==='title')return
    else{
      this.puzzle=undefined
      window.clearTimeout(this.puzzleTimer)
      g.change(g.active?'pause':'play')
    }
  }
  async dispatch(op:string){
    const g=this.g,d=g.data,s=g.prefs
    g.sound('click')
    const [what,n]=op.split('-')
    switch(what){
      case 'guidance':
        if(g.job!=='free'){g.pop('目前有任務，按 M 查看全區路線');break}
        if(g.campus.active)g.campus.navigateHome()
        else g.campus.visit(0,false)
        break
      case 'navcamp':case 'visitcamp':g.campus.visit(Number(n),what==='visitcamp');break
      case 'start':case 'free':
        this.title=false;g.start(op==='start'?'story':'free');break
      case 'account':g.economy.open();break
      case 'pause':g.change('pause');g.save();break
      case 'garage':
        if(g.campus.running||g.campus.room>=0){g.change('play');g.pop('先離開室內或結束計時');return}
        if(g.street.room){if(!g.active)g.change('play');g.pop('先從玻璃門離開店家');return}
        if(g.stars||g.onClock||g.escapeCar||g.targetVan){
          if(!g.active)g.change('play')
          g.pop('追逐或計時期間無法叫車');return
        }
        this.paint=d.paint;this.selected=d.car;g.change('garage');break
      case 'guide':case 'settings':this.previous=g.mode;g.change(what);break
      case 'back':this.back();break
      case 'resume':g.change('play');break
      case 'reset':g.change('reset');break
      case 'confirm':g.reset();break
      case 'map':this.directory=false;this.jianghuTab=false;this.focus='world';this.showSpots=g.campus.active;g.change('map');break
      case 'focus':this.focus=n as MapFocus
        if(n==='campus'){this.showSpots=true;this.directory=false}
        if(n==='city')this.showSpots=false
        this.render();break
      case 'directory':case 'missions':case 'sights':this.jianghuTab=false;this.directory=what==='directory';this.showSpots=what==='sights';this.render();break
      case 'jianghu':this.jianghuTab=true;this.directory=this.showSpots=false;this.render();break
      case 'jhtrial':case 'jhvista':case 'jhscroll':{
        const j=g.jianghu,i=Number(n)
        const at=what==='jhtrial'?courses[i].start:what==='jhvista'?j.vistaSpots[i]:j.scrollSpots[i]
        if(!at)break
        if(g.campus.room>=0)g.campus.doorAction()
        g.change('play');g.setJob('free',0,{x:at.x,z:at.z})
        g.pop(what==='jhtrial'?'導航至輕功挑戰起點':'導航至樓下　抬頭看金光，施展輕功上去','pass',2.6)
        break
      }
      case 'filter':this.onlyNew=!this.onlyNew;this.render();break
      case 'navigate':{
        const store=g.street.nearestStores().find(s=>s.brand===Number(n))
        if(store){
          g.change('play')
          g.setJob('free',0,store)
          g.pop('導航至'+store.name,'pass')
        }
        break
      }
      case 'retry':case 'abandon':g.respawn(what==='retry');break
      case 'home':g.save();location.reload();break
      case 'full':
        try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{}
        break
      case 'quality':case 'camera':case 'weather':case 'art':
        s[what]=(s[what]+1)%(what==='camera'?4:3);g.save();this.render()
        this.panel.querySelector<HTMLElement>('[data-do="'+op+'"]')?.focus()
        break
      case 'hour':{
        const hrs=[6.2,12,17.6,19.6,23]
        d.minutes=Math.round((hrs.find(h=>h*60>d.minutes+3)??hrs[0])*60);g.save();this.render();break
      }
      case 'mute':this.muted=!this.muted;this.render();break
      case 'door':if(g.campus.active)g.campus.doorAction();else g.street.door();break
      case 'snack':g.street.snack();break
      case 'use':g.action();break
      case 'ride':g.toggleRide();break
      case 'job':case 'race':{
        g.change('play')
        const job=what==='race'?'race':n as Job
        if(what==='race'||g.job!==job)g.setJob(job,what==='race'?Number(n):0)
        break
      }
      case 'car':this.selected=n as RideKind;this.render();break
      case 'color':this.paint=Number(n);this.render();break
      case 'tune':
        if(d.level===3)return
        if(!g.spend(800+600*d.level,'座車動力升級')){el('shopmsg').innerText=g.toast;return}
        d.level++;g.save();g.sound('money');this.render();break
      case 'summon':{
        if(!d.owned.includes(this.selected)){
          if(!g.spend(price[this.selected],names[this.selected])){el('shopmsg').innerText=g.toast;return}
          d.owned.push(this.selected)
        }
        d.paint=this.paint;g.change('play');g.summon(this.selected);break
      }
      case 'pipe':
        if(!this.puzzle||this.puzzle.done)return
        this.puzzle.rotate(Number(n));this.render()
        if(this.puzzle.done){
          g.sound('chip')
          this.puzzleTimer=window.setTimeout(()=>{
            this.puzzle=undefined
            if(g.mode==='puzzle'){
              if(g.campus.room>=0)g.campus.doorAction()
              g.change('play')
              g.advance()
            }
          },550)
        }
        break
    }
  }
  events(){
    const g=this.g
    el('app').addEventListener('click',e=>{
      const op=(e.target as Element).closest<HTMLElement>('[data-pocket]')?.dataset.pocket
      if(op&&g.mode==='account'){this.pocket.select(op);return}
      const btn=(e.target as Element).closest<HTMLElement>('[data-do]')
      if(btn?.dataset.do)this.dispatch(btn.dataset.do)
      if((e.target as Element).id==='atlas'){
        const goal=clickPoint(el('atlas'),e)
        if(!goal)return
        if(goal.campus!==undefined){g.campus.visit(goal.campus,false);return}
        if(g.campus.room>=0)g.campus.doorAction()
        g.change('play');g.setJob('free',0,goal);g.pop('已設定導航','pass')
      }
      if((e.target as Element).id==='radar')this.dispatch('map')
    })
    this.panel.addEventListener('input',e=>{
      const t=e.target as HTMLInputElement
      if(t.dataset.setting){g.prefs[t.dataset.setting as 'music'|'sound']=Number(t.value)/100;this.muted=false;g.save()}
    })
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return
      const code=alias[e.code]??e.code
      if(e.code==='F11')return
      if(e.code==='Escape'||e.code==='KeyP'){
        e.preventDefault()
        if(!e.repeat)this.back()
        return
      }
      if(g.mode==='rhythm'||g.mode==='freelance')return
      if(g.mode==='account'){
        if(code==='KeyI'){e.preventDefault();if(!e.repeat)this.back()}
        else if(!e.repeat)this.pocket.key(e)
        return
      }
      if(code==='KeyI'&&g.mode==='pause'&&!e.repeat){this.dispatch('account');return}
      if(g.mode==='puzzle'&&this.puzzle){
        e.preventDefault()
        const b=this.puzzle
        if(b.done)return
        if(['Space','Enter','KeyE'].includes(code)&&!e.repeat)this.dispatch('pipe-'+b.cursor)
        else{
          const dir:Record<string,number>={KeyA:-1,KeyD:1,KeyW:-b.n,KeyS:b.n}
          if(dir[code]){b.cursor=(b.cursor+dir[code]+b.tiles.length)%b.tiles.length;this.render()}
        }
        return
      }
      if(!g.active){
        if((g.mode==='map'&&(code==='KeyM'||code==='Tab'))||(g.mode==='garage'&&code==='KeyG')){
          e.preventDefault();if(!e.repeat)this.back();return
        }
        if(e.code==='ArrowDown'||e.code==='ArrowUp'){
          const items=Array.from(this.panel.querySelectorAll<HTMLElement>(g.mode==='map'&&this.showSpots?'.site button:first-child':'.row'))
          if(items.length){
            e.preventDefault()
            const idx=items.indexOf(document.activeElement as HTMLElement)
            items[(idx+(e.code==='ArrowDown'?1:-1)+items.length)%items.length].focus()
          }
        }
        if(code==='Enter'&&document.activeElement===document.body)this.panel.querySelector<HTMLElement>('.row')?.click()
        if(code==='KeyM'&&g.mode==='pause')this.dispatch('map')
        return
      }
      if(g.campus.active&&['KeyH','KeyJ','KeyK','KeyL','KeyY'].includes(code))return
      if(!g.car&&['KeyH','KeyJ','KeyK','KeyL'].includes(code)){
        e.preventDefault()
        if(!e.repeat){
          g.keys.add(code)
          if(code==='KeyJ'||code==='KeyK')g.street.punch(code==='KeyK')
          if(code==='KeyH'&&!g.street.victim)g.pop(g.street.cooling&&g.street.atTill?'這間店的收銀機是空的':'靠近路人或店內櫃檯，按住 H 搶劫','click',1.6)
        }
        return
      }
      if(code==='Space'&&g.campus.active&&g.campus.running){e.preventDefault();if(!e.repeat)g.campus.burst();return}
      if(code==='ShiftLeft'&&!e.repeat&&!g.car){
        const now=performance.now()
        if(now-this.lastShift<300){g.jianghu.dash();this.lastShift=0}else this.lastShift=now
      }
      if(/^Digit[1-5]$/.test(code)&&!e.repeat){
        const i=Number(code[5])-1
        if(i===4)g.jianghu.lantern()
        else g.jianghu.cast(i)
        return
      }
      if(heldKeys.has(code)){e.preventDefault();g.keys.add(code);return}
      if(e.repeat)return
      switch(code){
        case 'KeyN':this.dispatch('guidance');break
        case 'KeyU':if(g.campus.active&&g.campus.room<0)g.campus.drone=!g.campus.drone;break
        case 'KeyI':this.dispatch('account');break
        case 'KeyY':{
          const i=g.economy.nearbyHome
          if(i===undefined)g.economy.open('homes')
          else if(!g.economy.visit(i))g.pop(g.economy.message)
          break
        }
        case 'KeyT':this.dispatch('door');break
        case 'KeyZ':this.dispatch('snack');break
        case 'KeyE':this.dispatch('use');break
        case 'KeyF':this.dispatch('ride');break
        case 'KeyG':this.dispatch('garage');break
        case 'KeyM':case 'Tab':e.preventDefault();this.dispatch('map');break
        case 'KeyV':g.campus.drone=false;g.prefs.camera=(g.prefs.camera+1)%4;g.save();g.pop(['標準視角','遠景視角','近景視角','第一人稱'][g.prefs.camera]);break
        case 'KeyX':g.clearView=!g.clearView;break
        case 'KeyB':this.v.capture();g.pop('街景照片已拍攝','pass');break
        case 'KeyH':if(g.car)g.sound('horn');break
      }
    })
    window.addEventListener('keyup',e=>g.keys.delete(alias[e.code]??e.code))
    window.addEventListener('blur',()=>{g.keys.clear();if(g.active)g.change('pause');g.save()})
    window.addEventListener('pagehide',()=>g.save())
    let drag=-1,lastX=0,lastY=0,moved=0
    window.addEventListener('pointerdown',e=>{
      const item=(e.target as HTMLElement).closest<HTMLElement>('[data-hold]')
      if(item){
        item.setPointerCapture(e.pointerId)
        const k=item.dataset.hold!
        if(k==='Space'&&g.campus.active&&g.campus.running){g.campus.burst();return}
        g.keys.add(k)
        if(k==='KeyJ'||k==='KeyK')g.street.punch(k==='KeyK')
        return
      }
      if(!g.active||(e.target as HTMLElement).closest('button,#radar'))return
      if(e.button===2&&!g.car&&!g.campus.active){g.keys.add('KeyL');return}
      drag=e.pointerId;lastX=e.clientX;lastY=e.clientY;moved=0
    })
    const up=(e:PointerEvent)=>{
      if(e.button===2||e.type==='pointercancel')g.keys.delete('KeyL')
      if(e.pointerId===drag){
        if(e.type==='pointerup'&&e.button===0&&e.pointerType==='mouse'&&moved<6&&g.active&&!g.car&&!g.campus.active)g.street.punch(false)
        drag=-1
      }
      const key=(e.target as HTMLElement).dataset.hold
      if(key)g.keys.delete(key)
    }
    window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up)
    window.addEventListener('pointermove',e=>{
      if(e.pointerId!==drag||!g.active)return
      moved+=Math.hypot(e.clientX-lastX,e.clientY-lastY)
      g.view-=(e.clientX-lastX)*.0062
      g.pitch=Math.min(.83,Math.max(-.16,g.pitch+(e.clientY-lastY)*.004))
      lastX=e.clientX;lastY=e.clientY;g.orbit=1.65
    })
    window.addEventListener('contextmenu',e=>e.preventDefault())
  }
  update(force=false){
    const g=this.g,v=this.v
    if(!g.active||!force&&g.t-this.lastHud<1/30)return
    this.lastHud=g.t
    this.hud.hidden=g.clearView
    if(g.clearView)return
    {
      const draw=(id:string,text:string)=>{
        const node=el(id)
        if(node.dataset.value!==text){node.innerHTML=text;node.dataset.value=text}
      }
      const inside=g.campus.room>=0||!!g.street.room
      draw('jianghu',inside?'':skillBar(g))
      draw('qhint',inside?'':qinggongHint(g))
      draw('trial',trialPanel(g))
      draw('poem',poemPanel(g))
      const left=g.jianghu.vistaTime,shown=8.5-left
      el('poem').style.opacity=String(Math.max(0,Math.min(1,shown/1.2,left/1.3)))
    }
    const d=g.data,s=g.stars,task=g.task,goal=g.goal
    const draw=(id:string,text:string)=>{
      const node=el(id)
      if(node.dataset.value!==text){node.innerHTML=text;node.dataset.value=text}
    }
    const percent=(n:number)=>'<i><u style="width:'+Math.round(n)+'%"></u></i>'
    this.hud.classList.toggle('campus',g.campus.active)
    const rise=elevation(g.pos.x,g.pos.z),grade=Math.round(100*slope(g.pos.x,g.pos.z,g.pos.heading,2))
    const incline='<span class="grade">'+(rise>=0?'+':'')+rise.toFixed(1)+' m　'+(grade===0?'平路':(grade>0?'上坡 ':'下坡 ')+Math.abs(grade)+'%')+'</span>'
    if(g.campus.active&&(g.campus.room>=0||g.campus.running||g.campus.onMission||g.job==='free'&&!g.stars&&!g.onClock)){
      const c=g.campus,i=c.nearest,at=c.at,goal=g.goal,dist=goal?Math.round(distance(g.pos,goal)):0
      this.hud.classList.toggle('inride',!!g.car)
      el('damage').style.opacity='0';el('fade').style.opacity='0'
      for(const id of ['carry','bag','enemy','hold','wanted','speed'])draw(id,'')
      draw('clock','NCU　'+time(d.minutes))
      draw('wallet',dollar+fmt(d.money))
      draw('account',key('I')+' 中壢生活')
      if(c.room>=0){
        const lab=c.room===14,lib=c.room===4
        draw('place',pin+spots[c.room].name)
        draw('cap','<b></b>'+(lab?'資工系　/　專題實驗室':lib?'總圖書館　/　閱覽室':'松苑餐廳　/　麵食部'))
        draw('task',lab?c.onMission?'到主機前'+g.task?.action:'到電腦前接案':lib?'到窗邊的書桌自習':'到櫃檯點餐')
        draw('radio',lab?(d.study?'已自習，下次接案額外 +$200。':'完成程式委託可賺現金，到總圖自習可提高報酬。'):
          lib?(d.study?'已自習，接案加成生效中。':'自習兩小時，回滿體力。下次接案額外 +$200。'):c.stall===-1?'香酥雞腿飯 $95，外帶兩份背包補給。':c.stall===1?'高山青茶 $35，回充速度提升 100 秒。':'左邊外帶雞腿飯，中間吃熱湯麵，右邊買高山青茶。')
        draw('progress','');draw('target','');draw('route','')
        draw('hp','<span>＋</span>'+percent(g.life))
        draw('toast',g.toastFor>0?g.toast:'')
        draw('use',c.hint?key('E')+c.hint:'')
        draw('controls',key('WASD')+' 移動　'+key('V')+' 視角　'+key('E')+' 互動　'+key('T')+' 出門　'+key('M')+' 地圖')
        radar(el<HTMLCanvasElement>('radar'),g,v,false)
        return
      }
      draw('place',pin+(distance(c.pawn,spots[i])<32?spots[i].name:'國立中央大學')+incline)
      if(g.car)draw('speed','<label>'+names[g.car.kind]+'</label><div><b>'+Math.round(Math.abs(g.car.speed)*3.6)+'</b> KM/H</div><div class="turbo">'+percent(g.turbo)+' BOOST</div>')
      draw('cap','<b></b>'+(c.running?'田徑場　/　'+(c.lapIndex+1)+' · '+lap.length:'校園巡禮　/　'+c.stamps.length+' · '+spots.length))
      draw('task',c.running?'計時　'+c.lapTime.toFixed(2)+' 秒':c.onMission?g.task!.title:c.target>=0?spots[c.target].name+'　'+dist+' m':goal?'沿中大路回市區　'+dist+' m':'中央大學　自由探索')
      draw('progress',c.running?percent(c.lapIndex/lap.length*100):'')
      const info=c.running?'按住 W 和 Shift 跑步。光圈變綠時按空白鍵衝刺，每次成功多得 $10。':c.onMission?'到工程五館按 E '+g.task?.action+'。':at!==-1?spots[at].tip:
        !g.car&&c.stamps.length===0?'靠近光圈按 E 打卡。按 M 開地圖，可導航或直達各景點。':''
      draw('radio',info?'<b>'+(c.running?'一圈挑戰':c.onMission?'專題小組':at!==-1?spots[at].name:'中央資工 · 大三')+'</b>'+info:'')
      draw('hp','<span>＋</span>'+percent(g.life)+(g.car?'<span>◆</span>'+percent(g.car.health):'<span>ϟ</span>'+percent(g.street.stamina)))
      draw('toast',g.toastFor>0?g.toast:'')
      const entry=c.door>=0&&at>=0&&!c.stamps.includes(at)?'　'+key('T')+'進入館內':''
      draw('use',c.canBurst?key('Space')+'衝刺！':c.hint?key(g.car?'F':'E')+c.hint+(at===1?'　'+key('U')+'俯瞰校徽':entry):'')
      const controls=[['WASD','移動'],['拖曳','環視'],['Shift',c.ride?'加速':'跑步'],['F',c.ride?'下車':g.near?'上車':'借車'],['U','俯瞰'],['B','拍照'],['M','地圖'],['N','市區導航']]
      draw('controls',controls.map(([a,b])=>key(a)+' '+b).join('　'))
      const dir=radar(el<HTMLCanvasElement>('radar'),g,v,false)
      const wp=v.wp
      el('target').style.left=wp.x+'%';el('target').style.top=wp.y+'%'
      draw('target',wp.show?'<div>'+dist+' m</div><b></b>':'')
      draw('route',goal&&dist>5?'<span style="transform:rotate('+(-angle(dir-g.view))+'rad)">'+gps+'</span> '+dist+' m':'')
      return
    }
    const street=g.street,room=street.room
    const near=room?null:g.near
    this.hud.classList.toggle('inride',!!g.car)
    el('fade').style.opacity=String(Math.max(0,street.transition*3))
    draw('carry',street.carry?'待入帳　$'+fmt(street.carry):'')
    draw('bag',g.car?'':(street.opportunity?'<b>回充加快　'+Math.ceil(street.opportunity)+' s</b>':'')+(d.snacks?key('Z')+' 補給 × '+d.snacks:''))
    const target=v.focus
    draw('enemy',target?'<b>'+street.name(target.b)+'</b>'+percent(street.status(target.b).hp):'')
    if(target){el('enemy').style.left=target.x+'%';el('enemy').style.top=target.y+'%'}
    const raid=street.robbery
    draw('hold',raid?'<div>搶劫'+(raid.register?'櫃檯':street.name(raid.victim))+'　'+Math.floor(street.progress*100)+'%</div>'+percent(street.progress*100):'')
    const dist=goal?Math.round(distance(g.pos,goal)):0
    draw('place',pin+(room?room.store.name:area(g.pos))+(!room&&(g.pos.x< -175||Math.abs(grade)>1)?incline:''))
    draw('clock',(v.world.rain>.3?'雨天':v.world.night>.6?'夜間':v.world.day>.5?'白天':d.minutes<720?'清晨':'黃昏')+'　'+time(d.minutes))
    draw('wallet',dollar+fmt(d.money))
    const econ=g.economy,goalItem=econ.goal?.item
    const short=goalItem?goalItem.price-d.money:0
    const label=econ.pending?'<span>可領分紅 '+cash(econ.pending)+'</span>':goalItem?'<span>'+goalItem.name+(short>0?'　差 '+cash(short):'　可購入')+'</span>':''
    draw('account',key('I')+' 中壢生活'+(!s&&g.tutorial<35?label:''))
    draw('wanted',s?'<strong class="stars">'+('★'.repeat(s)+'<span>'+'★'.repeat(3-s)+'</span>')+'</strong><div>'+(g.arrest>0?'遭到攔截':'通緝中')+percent(g.arrest>0?g.arrest*100:100-g.evade*100)+'</div>':'')
    if(room&&room.home!==undefined){
      const home=homes[room.home],spot=econ.spot
      draw('cap','<b></b>'+home.name+'　/　我的住家')
      draw('task',room.height?'走回樓梯下樓':spot?spot.name:'走到電腦前接案')
      draw('radio',room.height?'<b>景觀閣樓</b>沿書牆回到樓梯，從另一端下樓。':spot?.id==='hifi'?'<b>正在播放</b>'+trackNames[d.assets.trackId]:
        '<b>居家生活</b>靠近家具按 E 互動，按 I 添購家具。'+(room.home===2?'樓梯在入口右側。':'床在左邊，衣櫥在右邊。'))
    }else if(room){
      const store=room.store,q=product(store)
      const perks={rhythm:'跟著節拍按 D F J K，最高 $350',snack:'裝進背包，按 Z 恢復 48 體力',rest:'休息三小時，恢復全部狀態',ticket:'試試手氣，獎金最高 $180',boost:'提升耐力與加速回充 100 秒',tune:'修復座車，加速回充提升 150 秒'}
      const alarm=room.alarm>0
      draw('cap','<b></b>'+store.name+'　'+(d.stamps.includes(store.brand)?'已集章':'集章 '+d.stamps.length+' / 48'))
      draw('task',raid?'持續按住 H，放開即中斷':alarm||room.incident?'回到玻璃門，離開店家':street.cooling?'暫停營業　'+street.cooling+' 秒':street.atTill?'在櫃檯結帳或搶劫':'走到櫃檯和店員互動')
      draw('radio',alarm?'<b>通緝中</b>巡警將在 '+Math.ceil(room.alarm)+' 秒後抵達':room.incident||street.cooling?'':'<b>'+q.item+'　$'+q.cost+'</b>'+perks[q.effect])
    }else{
      draw('cap','<b></b>'+g.title+(g.job==='race'&&g.onClock?'　'+g.elapsed.toFixed(2)+' s':''))
      const title=task?.kind==='mount'?'上車，準備去宵夜街':task?.title??(g.job==='tour'?'找回晶片　'+d.chips.length+' / 12':g.destination?'前往'+g.destination.name:g.manual?'前往標記地點':s?(street.carry?'解除通緝，保住現金':'解除通緝'):'按 M 找店家或接委託')
      draw('task',g.campus.target>=0&&g.job==='free'?'前往'+spots[g.campus.target].name:g.footZone&&g.car?'下車後步行進入青塘公園':g.footZone&&goal!.x>0?'走上青塘公園拱橋找晶片':title)
      const [who,line]=g.storyText.split('｜')
      draw('radio',g.storyFor>0?(line?'<b>'+who+'</b>'+line:who):!s&&g.job==='free'&&!g.car&&g.tutorial>33&&!g.manual?'<b>中大路往西</b>按 N 導航到中央大學，沿著指引騎上雙連坡。按 M 看全區地圖。':'')
    }
    draw('progress',g.onClock?'<b class="'+(g.time<12?'red':'')+'">'+pad(g.time/60)+':'+pad(g.time%60)+'　</b>'+percent(100*g.time/g.limit):g.targetVan?(g.lost?'即將跟丟　':'紅車距離　')+dist+' m':'')
    draw('toast',g.toastFor>0&&!raid?g.toast:'')
    draw('hp','<span>＋</span>'+percent(g.life)+(g.car?'<span>◆</span>'+percent(g.car.health):'<span>ϟ</span>'+percent(street.stamina)))
    const action=g.interact,door=street.closeDoor
    const victim=street.victim
    const hints:string[]=[]
    if(action&&action!=='進入'+door?.name)hints.push((street.contactBusy&&g.within&&!room?'':key(action==='減速停車'?'S':'E'))+action)
    if(!room&&g.job==='free'&&!s&&!g.manual&&g.campus.target<0&&g.tutorial>28)hints.push(key('N')+'導航至中央大學')
    if(econ.nearbyHome!==undefined)hints.push(key('Y')+'上樓回家')
    if(door)hints.push(key('T')+'進入'+door.name)
    if(!g.car&&near&&!room)hints.push(key('F')+'上車　'+names[near.kind])
    if(g.campus.active&&!near&&!g.car&&!room&&!s&&!g.onClock)hints.push(key('F')+'借用校園電動車')
    if(!hints.length&&!room&&g.task?.kind==='mount')hints.push('靠近座車後按 '+key('F'))
    if(room&&street.atTill&&!room.incident&&!s)hints.push(key('I')+(econ.status(room.store.id)?'管理店面':'投資店面'))
    if(!g.campus.active&&victim&&!street.hudTarget)hints.push(key('H')+'按住搶劫'+(street.atTill?'櫃檯':street.name(victim)))
    if(street.blocking)hints.splice(0,hints.length,'格擋中')
    draw('use',raid||street.hudTarget&&!street.blocking?'':hints.slice(0,3).join('　'))
    const guide=econ.atHome?[['WASD','走動'],['拖曳','轉視角'],['E','互動'],['I','中壢生活'],['T','出門']]:g.car?g.tutorial>0?[['W S','油門／煞車'],['A D','轉向'],['Shift','加速'],['Space','甩尾'],['F','下車'],['G','車庫'],['M','地圖']]:[['M','地圖'],['G','車庫'],['F','下車']]:
      g.campus.active?[['WASD','移動'],['Shift','奔跑'],['E','互動'],['T','進館'],['U','俯瞰'],['M','地圖']]:
      [['WASD','移動'],[room?'拖曳':'Shift',room?'轉視角':'奔跑'],[room?'E':'T',room?'互動':'進店'],['J','連擊'],['K','重擊'],['L','格擋'],['H','搶劫'],[room?'T':'M',room?'離店':'地圖']]
    draw('controls',guide.map(([a,b])=>key(a)+' '+b).join('　'))
    const wp=v.wp
    el('target').style.left=wp.x+'%';el('target').style.top=wp.y+'%'
    draw('target',wp.show?'<div>'+dist+' m</div><b></b>':'')
    draw('route',!room&&goal&&dist>7?'<span style="transform:rotate('+(-angle(wp.dir))+'rad)">'+gps+'</span> '+dist+' m':'')
    if(g.car){
      const kph=Math.floor(Math.abs(g.car.speed)*3.6)
      draw('speed','<label>'+names[g.car.kind]+'</label><div><em>'+(g.car.speed<-.4?'R':kph<1?'N':Math.min(6,Math.floor(kph/24)+1))+'</em><b>'+kph+'</b> KM/H</div><div class="turbo">'+percent(g.turbo)+' BOOST</div>')
    }else draw('speed','')
    el('damage').style.opacity=String(g.hit*.8)
    radar(el<HTMLCanvasElement>('radar'),g,v,false)
  }
}










