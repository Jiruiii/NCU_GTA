import './freelance.css'

// Every block is a permutation. Build shortest programs over the tiny state graph
// so every commission and every suggested recovery can actually be executed.
const blocks=[
  {name:'左移',detail:'第一筆移到最後',icon:'←',run:(a:string)=>a.slice(1)+a[0]},
  {name:'右移',detail:'最後一筆移到最前',icon:'→',run:(a:string)=>a.at(-1)+a.slice(0,-1)},
  {name:'對調前兩筆',detail:'其餘位置不變',icon:'⇄',run:(a:string)=>a[1]+a[0]+a.slice(2)},
  {name:'反轉',detail:'整列順序顛倒',icon:'↶',run:(a:string)=>Array.from(a).reverse().join('')},
  {name:'對調後兩筆',detail:'其餘位置不變',icon:'⇆',run:(a:string)=>a.slice(0,-2)+a.at(-1)+a.at(-2)},
  {name:'奇偶分組',detail:'第 1、3、5 筆移到前面',icon:'⋈',run:(a:string)=>a[0]+a[2]+a[4]+a[1]+a[3]+a[5]}
]
type Node={state:string,path:number[]}
function search(start:string,width:number,limit:number,goal?:string):Node[]{
  const seen=new Set([start])
  const queue:Node[]=[{state:start,path:[]}]
  for(let i=0;i<queue.length;i++){
    const {state,path}=queue[i]
    if(path.length>=limit)break
    for(let b=0;b<width;b++){
      const next=blocks[b].run(state)
      if(seen.has(next))continue
      const node={state:next,path:[...path,b]}
      if(next===goal)return [node]
      seen.add(next)
      queue.push(node)
    }
  }
  return goal?[]:queue.filter(n=>n.path.length===limit)
}
const jobs=[
  ['阿昌機車行','零件架上架單','修車師傅把零件排好了。幫忙把進貨單上的編號調成架上的順序。'],
  ['旺角牛肉麵','廚房出餐佇列','廚房剛收到外帶訂單。把叫號順序調成店長排好的出餐順序。'],
  ['中大影印社','講義列印排程','期中考前印表機又塞車了。先幫同學把列印單排回領件順序。'],
  ['中壢車站','寄物櫃派件單','站務員要依序清點寄物櫃。請把工單號碼排成指定順序。'],
  ['中央資工系','機房作業排程','專題展示就要開始了。請把測試工作排回助教指定的執行順序。'],
  ['聽雨唱片','深夜點播清單','今晚請你當代班音控。把曲目編號調成樂團給的播放順序。']
]
const pay=[350,650,1050]
export function commission(level:number,seed:number){
  const tier=Math.min(2,Math.max(0,level|0))
  const width=4+tier,limit=[2,3,5][tier]
  let n=(seed|0)+tier*78521
  const pick=(count:number)=>{
    n=Math.imul(n^n>>>16,0x45d9f3b)+0x9e3779b9|0
    return ((n^n>>>15)>>>0)%count
  }
  const ids=Array.from('123456789')
  const start=Array.from({length:width},()=>ids.splice(pick(ids.length),1)[0]).join('')
  const possible=search(start,width,limit)
  const goal=possible[pick(possible.length)].state
  const job=jobs[Math.abs((seed|0)+tier*2)%jobs.length]
  return {tier,width,limit,start,goal,job,bonus:pay[tier]}
}

// Work backwards through the player's program until the remaining slots admit
// a solution. This also handles valid paths other than the one generated.
export function guideStep(job:ReturnType<typeof commission>,program:number[]){
  const steps=[job.start]
  for(const b of program)steps.push(blocks[b].run(steps.at(-1)!))
  for(let i=steps.length-1;i>=0;i--){
    const state=steps[i]
    if(state===job.goal)return {undo:program.length-i,next:-1}
    const path=search(state,job.width,job.limit-i,job.goal)[0]?.path
    if(path)return {undo:program.length-i,next:path[0]}
  }
  throw new Error('無法找到解法')
}
const colors=['#6bf1ca','#ffbd7a','#75cbff','#f5a1df','#c8b2ff','#d6ef73']
const icon=(d:string)=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>'
const bulb=icon('M9 18h6M10 21h4M9 15c0-3-3-3-3-7a6 6 0 0 1 12 0c0 4-3 4-3 7z')
const undo=icon('M7 5l-5 5 5 5M2 10h13q6 0 6 5t-6 5h-4')
const account=icon('M4 5h16v12H4zM2 20h20M8 9l2 2-2 2M12 13h4')
const exit=icon('M12 5h-8v14h8M9 12h12m-5-5 5 5-5 5')
const send=icon('M3 3l18 9-18 9 4-9zM7 12h14')
const done=icon('M4 12l5 5L20 6')

// A quiet skyline with the campus clock and the silhouette of the observatory.
function skyline(){
  const skyline=Array.from({length:26},(_,i)=>{
    const y=78+Math.round(20*Math.cos(i*1.9))
    const windows=Array.from({length:3},(_,floor)=>((i*7+floor*2)%5!==0?'<path d="M3 '+(5+floor*7)+'h3m3 0h2" stroke="#f6d69f" stroke-width="2"/>':'')).join('')
    return '<g transform="translate('+i*16+','+y+')"><path d="M0 0h15v70H0z" fill="#143041"/>'+windows+'</g>'
  }).join('')
  return `<svg class="fl-art" viewBox="0 0 420 135" preserveAspectRatio="xMidYMax slice" fill="none" aria-hidden="true">
    <circle cx="249" cy="54" r="35" fill="#9ee5d7" opacity=".63"/>
    <path d="M0 94 73 61 96 67 107 61 185 89 232 81 318 54 370 69 420 51V135H0Z" fill="#306b74"/>
    ${skyline}
    <g stroke="#a1e1db" stroke-width="1.3">
      <path d="M100 139V89H170V37H167V32H174V27H204V32H211V37H208V89H274V139" fill="#18404d"/>
      <path d="M100 95H174V45H204V95H274M189 27V20M117 139V111H153V139M225 139V111H261V139" />
      <path d="M176 139V105a13 13 0 0 1 26 0V139" fill="#123142"/>
      <circle cx="189" cy="61" r="9" stroke="#ffd589" fill="#175060"/>
      <path d="M184 61h5v-6" stroke="#ffd589"/>
      <path d="M181 78H197M181 82H197M291 139V99H316V87A21 21 0 0 1 358 87V99H386V139M316 89H358M308 99H365"/>
    </g>
    <path d="M0 127C77 115 112 127 189 128S315 123 420 122V138H0Z" fill="#102938"/>
    <path d="M5 122C110 102 228 146 420 104M5 119C106 97 219 142 420 101" stroke="#76d3c8" stroke-width="1.2"/>
  </svg>`
}
export class Freelance{
  private root=document.createElement('section')
  private stop=new AbortController()
  private job:ReturnType<typeof commission>
  private program:number[]=[]
  private row:string
  private paid=false
  private get complete(){return this.row===this.job.goal}
  private find<T extends Element=HTMLElement>(selector:string){return this.root.querySelector<T>(selector)!}
  constructor(host:HTMLElement, level:number, seed:number, private onDone:(bonus:number)=>void,multiplier=1,extra=0){
    const j=this.job=commission(level,seed)
    this.row=j.start
    this.root.className='fl-code'
    this.root.style.setProperty('--fl-limit',String(j.limit))
    this.root.style.setProperty('--fl-width',String(j.width))
    const id=String(1+Math.abs(seed|0)).padStart(4,'0')
    this.root.innerHTML=`
      <div class="fl-window">
        <div class="fl-top"><strong>${account} 中央資工 <i>/</i> 接案工作站</strong>
          <span>案件 #${id}</span>
          <button type="button" data-do="back">${exit}退出 <kbd>Esc</kbd></button>
        </div>
        <div class="fl-lead">
          ${skyline()}
          <div><div class="fl-tag"><span>${['入門','進階','挑戰'][j.tier]}</span> ${j.job[0]}</div>
            <h2>${j.job[1]}</h2><p>${j.job[2]}</p>
          </div>
          <div class="fl-reward">交件報酬<b>$${(Math.round(j.bonus*multiplier)+extra).toLocaleString('en-US')}</b></div>
        </div>
        <div class="fl-desk">
          <div class="fl-run">
            <div class="fl-state">
              <div class="fl-sub"><strong>執行結果</strong><div class="fl-dots"></div></div>
              <div class="fl-numbers fl-output" aria-label="執行結果">${this.numbers(j.start)}</div>
              <div class="fl-mid"><span>指定順序</span><span class="fl-matches"></span></div>
              <div class="fl-numbers fl-target" aria-label="指定順序">${this.numbers(j.goal)}</div>
            </div>
            <div class="fl-script">
              <div class="fl-sub"><strong>我的程式 <span class="fl-count"></span></strong>
                <button type="button" data-fl="undo" title="復原上一步（Backspace）">${undo} 復原</button>
                <button type="button" data-fl="reset" title="清空所有步驟（Delete）">清空</button>
              </div>
              <div class="fl-list"></div>
            </div>
          </div>
          <div class="fl-lib">
            <div class="fl-sub"><strong>指令庫</strong><button type="button" data-fl="hint">${bulb} 提示 <kbd>H</kbd></button></div>
            <p>點選指令或按數字鍵，限 ${j.limit} 步，可重複使用。</p>
            <div class="fl-ops">${blocks.slice(0,j.width).map((b,i)=>`
              <button type="button" data-fl="op" data-index="${i}">
                <span><kbd>${i+1}</kbd><b>${b.name}</b></span>
                <em>${b.detail}</em>
                <div class="fl-preview"></div>
              </button>`).join('')}</div>
          </div>
        </div>
        <div class="fl-status">
          <div class="fl-note" role="status"></div>
          <button type="button" data-fl="submit">${send} 交件 <kbd>Enter</kbd></button>
        </div>
      </div>`
    host.append(this.root)
    this.root.addEventListener('click',this.click,{signal:this.stop.signal})
    window.addEventListener('keydown',this.key,{signal:this.stop.signal,capture:true})
    this.update()
  }
  private tone(char:string){return colors[this.job.start.indexOf(char)]}
  private numbers(row:string){
    return Array.from(row,c=>'<b style="--fl-tone:'+this.tone(c)+'">'+c+'</b>').join('')
  }
  private get full(){return this.program.length>=this.job.limit}
  private click=(e:MouseEvent)=>{
    const el=(e.target as HTMLElement).closest<HTMLElement>('[data-fl]')
    if(!el)return
    if(e.detail>0)el.blur()
    this.act(el.dataset.fl!,Number(el.dataset.index))
  }
  private key=(e:KeyboardEvent)=>{
    if(e.altKey||e.ctrlKey||e.metaKey||this.paid)return
    const code=e.code.replace(/^Numpad/,'Digit')
    const op=/^Digit[1-6]$/.test(code)?Number(code.at(-1))-1:-1
    const action=op>=0?'op':code==='KeyH'?'hint':code==='Backspace'?'undo':code==='Delete'?'reset':e.key==='Enter'?'submit':''
    if(!action)return
    if(action==='submit'&&this.root.contains(document.activeElement)&&document.activeElement?.matches('button:focus-visible'))return
    e.preventDefault()
    e.stopPropagation()
    if(e.repeat)return
    this.act(action,op)
  }
  private act(action:string,index=-1){
    const j=this.job
    if(this.paid||this.stop.signal.aborted)return
    if(action==='hint'||action==='submit'&&!this.complete){
      if(this.complete)return
      const {undo,next}=guideStep(j,this.program)
      this.clearHint()
      const tip=undo?'先復原 '+undo+' 步，再用「'+blocks[next].name+'」。':'下一步試試第 '+(next+1)+' 個指令「'+blocks[next].name+'」。'
      this.find('.fl-note').innerHTML=bulb+tip
      this.find(undo?'[data-fl=undo]':'[data-fl=op][data-index="'+next+'"]').classList.add('fl-suggest')
      return
    }
    if(action==='submit'){
      this.paid=true
      this.onDone(j.bonus)
      return
    }
    if(action==='op'){
      if(this.full||this.complete||index<0||index>=j.width)return
      this.program.push(index)
    }else if(action==='undo')this.program.pop()
    else if(action==='reset')this.program.length=0
    else if(action==='remove')this.program.splice(index,1)
    else return
    this.update()
  }
  private clearHint(){
    this.root.querySelector('.fl-suggest')?.classList.remove('fl-suggest')
  }
  private update(){
    const j=this.job
    this.clearHint()
    const old=this.row
    this.row=this.program.reduce((state,b)=>blocks[b].run(state),j.start)
    const matches=Array.from(this.row,c=>j.goal.indexOf(c)===this.row.indexOf(c))
    this.root.classList.toggle('fl-solved',this.complete)
    this.find('.fl-dots').innerHTML=matches.map(ok=>'<i class="'+(ok?'fl-ok':'')+'"></i>').join('')
    this.find('.fl-matches').innerText='位置正確　'+matches.filter(Boolean).length+' / '+j.width
    const output=this.find('.fl-output')
    output.innerHTML=this.numbers(this.row)
    output.querySelectorAll('b').forEach((b,i)=>{
      b.classList.toggle('fl-ok',matches[i])
      const delta=old.indexOf(this.row[i])-i
      if(delta&&b.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        b.animate([{transform:'translateX('+delta*112+'%) scale(.88)',opacity:.6},{transform:'none',opacity:1}],{duration:220,easing:'ease-out'})
      }
    })
    this.find('.fl-count').innerText=this.program.length+' / '+j.limit
    this.find('.fl-list').innerHTML=Array.from({length:j.limit},(_,i)=>{
      const b=blocks[this.program[i]]
      return b?`<button type="button" data-fl="remove" data-index="${i}" title="移除第 ${i+1} 步" aria-label="移除第 ${i+1} 步，${b.name}"><span>${b.icon}</span>${b.name}<i>×</i></button>`:'<span>0'+(i+1)+'</span>'
    }).join('')
    for(const op of ['undo','reset'])this.find<HTMLButtonElement>('[data-fl='+op+']').disabled=!this.program.length
    this.root.querySelectorAll<HTMLButtonElement>('[data-fl=op]').forEach((button,i)=>{
      button.disabled=this.full||this.complete
      button.querySelector('.fl-preview')!.innerHTML=this.numbers(blocks[i].run(this.row))
    })
    this.find<HTMLButtonElement>('[data-fl=submit]').disabled=!this.complete
    this.find('.fl-note').innerHTML=this.complete?done+'順序正確！交件後報酬直接入帳。':
      this.full?'步驟用完了。復原上一步或按 H 查看提示。':
      this.program.length?'點選程式裡的指令可以移除該步。':'指令下方的小數字會預覽執行結果。'
  }
  dispose(){
    this.stop.abort()
    this.root.remove()
  }
}
