import {type Game} from './game'
import {type View} from './view'
import {area,distance} from './map'
import {type Store} from './life'
import {bags,outfits} from './outfits'
import {cash,categories,dividend,furniture,gear,homes,homeStore,investment,maxIncome,period,workNames,workPay,type Category,type Panel} from './economy'
import {previewLook} from './looks'
import {glyph,showcase} from './catalog'
import './pocket.css'

const tabs:Panel[]=['outfits','bags','gear','homes','furniture','shops','records']
const text:Record<Panel,string>={outfits:'服裝',bags:'背包',gear:'裝備',homes:'房產',furniture:'佈置',shops:'店面',records:'帳本',desk:'接案'}
const paint=[['#af5b43','#174168','#6f8964','#854e9a','#ff782c','#293936'],['#333f46','#b89b64','#dc6135','#164e57']]
const button=(op:string,name:string,cl='',disabled=false)=>'<button class="'+cl+'" type="button" data-pocket="'+op+'" '+(disabled?'disabled':'')+'>'+name+'</button>'
const n2=(n:number)=>String(n).padStart(2,'0')
const clock=(t:number)=>n2(Math.floor(t/60))+':'+n2(t%60)
const sub=(s:string)=>'<div class="pkSub">'+s+'</div>'
const bar=(t:number)=>'<div class="pkBar"><div style="width:'+Math.round(Math.min(1,t)*100)+'%"></div></div>'
const info=(s:string)=>'<div class="pkInfo">'+s+'</div>'
const title=(s:string,extra='')=>'<div class="pkTitle"><h3>'+s+'</h3><span>'+extra+'</span></div>'

export class Pocket{
  index=0
  rotation=.16
  confirm=''
  host!:HTMLElement
  stores:Store[]=[]
  hints=''
  constructor(public g:Game,public v:View){}
  get e(){return this.g.economy}
  get page(){return this.e.page}
  enter(host:HTMLElement){
    this.host=host
    this.pickPage(this.page)
  }
  pickPage(tab:Panel,selected?:number){
    this.e.page=tab
    const a=this.e.a
    this.rotation=tab==='bags'?Math.PI+.18:.16
    this.index=selected??(tab==='bags'?a.bag:tab==='outfits'?a.outfit:tab==='homes'?this.g.street.room?.home??0:0)
    if(tab==='shops'){
      const list=this.g.street.nearestStores()
      const rows=[this.e.shopHere,...a.branches.map(b=>this.g.street.stores.find(s=>s.id===b.id)),
        ...[2400,3800,5600].map(amt=>list.find(s=>investment(s)===amt&&!this.e.status(s.id)&&!this.e.cooling(s.id)))]
      this.stores=rows.filter((x,i):x is Store=>!!x&&rows.indexOf(x)===i)
    }
    this.confirm='';this.e.message='';this.render()
  }
  private primary(op:string,label:string,disabled=false){
    if(this.confirm===op)return '<div class="pkActions">'+button('cancel','取消','secondary')+button(op,'確定'+label,'purchase')+'</div>'
    return button(op,label,'purchase',disabled)
  }
  private listRow(i:number,name:string,desc:string,end:string,thumb:string,owned=false){
    return button('item:'+i,'<span class="pkIcon">'+thumb+'</span><span class="pkLabel"><b>'+name+'</b><span>'+desc+'</span></span><span class="pkPrice">'+end+'</span>', 'pkRow'+(i===this.index?' sel':'')+(owned?' owned':''))
  }
  private feature(body:string,name:string,desc:string,kicker:string){
    return '<div class="pkFeature">'+body+'<div class="pkCaption"><small>'+kicker+'</small><h2>'+name+'</h2><p>'+desc+'</p></div></div>'
  }
  private items(key:Category){
    const g=this.g,e=this.e,a=e.a,i=this.index,look=key==='outfits'||key==='bags'
    const stock=categories[key],q=stock[i],owned=e.owns(key,i),afford=g.data.money>=q.price
    const wearing=(j:number)=>key==='outfits'?a.outfit===j:key==='bags'?a.bag===j:false
    const goal=e.goal?.key===key&&e.goal.index===i
    const rows=stock.map((it,j)=>{
      const has=e.owns(key,j)
      const state=wearing(j)?'使用中':has?'已擁有':cash(it.price)
      const icon=look?'<b class="fabric" style="--swatch:'+paint[key==='outfits'?0:1][j]+'">'+glyph(key)+'</b>':glyph('icon' in it?it.icon:'homes')
      const line=key==='homes'?homes[j].place:it.desc
      return this.listRow(j,it.name,line,state,icon,has)
    }).join('')
    const image=look?'<div class="pkStudio"><canvas id="outfitpreview"></canvas>'+button('spin',glyph('turn')+' 旋轉','spin')+'</div>':
      key==='gear'?'<div class="pkDiagram">'+glyph(gear[i].icon)+'<b>NCU / '+n2(i+1)+'</b></div>':'<canvas class="roomPreview"></canvas>'
    const kicker=key==='homes'?homes[i].place:look?'FITTING ROOM　 /　可拖曳旋轉':key==='gear'?'PERMANENT　 /　永久生效':'HOME　 /　全屋共用'
    const desc=key==='furniture'&&!a.properties.length?'買房後可添購家具，所有住家都會裝上。':q.desc
    let actions=''
    if(owned&&key==='homes'){
      actions=button('visit',e.atHome&&g.street.room?.home===i?'正在這裡':'直接回家','purchase',e.atHome&&g.street.room?.home===i)+button('directions','導航到樓下','secondary')
    }else if(key==='furniture'&&!a.properties.length)actions=button('page:homes','先去看房','purchase')
    else if(owned)actions=look?button('buy',wearing(i)?'目前穿戴中':'換上'+q.name,'purchase',wearing(i)):button('cancel','已購入，永久生效','purchase',true)
    else {
      actions=this.primary('buy',afford?(look?'買下並穿戴　':'購入　')+cash(q.price):'還差 '+cash(q.price-g.data.money),!afford)
      if(!this.confirm)actions+=button('goal',goal?'取消目標':'存錢目標','secondary')
    }
    const total=stock.filter((_,j)=>e.owns(key,j)).length
    this.hints=key==='homes'?'徒步時可直接回家，也能走到樓下按 Y 上樓。設定導航會切換到自由探索。':key==='furniture'?'家具自動送到每一間住家。':look?'買下後可隨時免費更換。':'裝備購買後自動生效，不需穿戴。'
    return this.feature(image,q.name,desc,kicker)+'<section class="pkColumn">'+title(text[key]+'目錄','已擁有 '+total+' / '+stock.length)+'<div class="pkList">'+rows+'</div><div class="pkActions">'+actions+'</div></section>'
  }
  private shops(){
    const g=this.g,e=this.e,a=e.a,s=this.stores[this.index]
    if(!s)return info('附近沒有可以投資的店面')
    const b=e.status(s.id),cost=investment(s)
    const rows=this.stores.map((store,j)=>{
      const owner=e.status(store.id),local=e.shopHere===store
      return this.listRow(j,store.name,(local?'目前所在　':area(store)+'　')+Math.round(distance(g.pos,store))+' m',
        owner?'可領 '+cash(owner.balance):cash(investment(store)),glyph('shops'),!!owner)
    }).join('')
    let actions='',detail=''
    if(b){
      const amount=Math.round(b.balance*(b.id===e.locationBonus?1.25:1))
      actions=button('collect','領取 '+cash(amount),'purchase',!b.balance)+button('directions','導航','secondary')
      const resale=Math.floor(b.cost*(b.upgraded?.75:.5))
      if(!b.upgraded)detail+=this.primary('expand','擴店 '+cash(cost/2))
      detail+=this.primary('release','轉讓 +'+cash(resale))
      detail='<div class="pkActions pkMinor">'+detail+'</div>'
    }else{
      const disabled=g.data.money<cost||a.branches.length>=3||!!g.stars||e.cooling(s.id)
      const msg=a.branches.length>=3?'已達三間上限':g.stars?'通緝中':e.cooling(s.id)?'暫停營業':g.data.money<cost?'還差 '+cash(cost-g.data.money):'入股 '+cash(cost)
      actions=this.primary('invest',msg,disabled)
      if(!this.confirm)actions+=button('directions','導航','secondary')
    }
    this.hints='每 2 分鐘遊玩時間或完成一項委託可分紅一次。到店內櫃檯領取多 25%，搶自己的店會失去未領分紅。'
    const profit=b?dividend(b):Math.round(cost*.075)
    const subtitle=b?'每期 '+cash(profit)+'　累積 '+cash(b.balance)+' / '+cash(maxIncome(b))+'<br>'+(this.e.cooling(s.id)?'停業中':b.balance>=maxIncome(b)?'已達上限，請先領取':'下次分紅約 '+Math.ceil(period-b.progress)+' 秒')+'　'+(b.upgraded?'已擴店':'擴店後每期 '+cash(cost*.12))+bar(b.balance/maxIncome(b)):
      '每期分紅 '+cash(profit)+'，可存 6 期。擴店可增加至 12 期。想入股其他分店，進店按 I。'
    return this.feature('<canvas class="roomPreview"></canvas>',s.name,subtitle,area(s)+'　/　'+(b?'持有中':'開放入股'))+
      '<section class="pkColumn">'+title('分店經營','持有 '+a.branches.length+' / 3')+'<div class="pkList">'+rows+'</div>'+detail+'<div class="pkActions">'+actions+'</div></section>'
  }
  private records(){
    const e=this.e,a=e.a
    this.hints='帳本保留最近 24 筆收支，總額從這個版本開始記錄。'
    const list=a.records.map(r=>'<div class="pkReceipt"><time>'+clock(r.time)+'</time><b>'+r.label+'</b><span class="'+(r.amount>0?'plus':'')+'">'+(r.amount>0?'+':'−')+cash(Math.abs(r.amount))+'</span></div>').join('')
    const tasks=e.milestones.map((m,i)=>{
      const claimed=a.claims.includes(i),ready=m.amount>=m.target
      return '<article><div><b>'+m.name+'</b>'+sub(m.label+'　'+Math.min(m.target,m.amount)+' / '+m.target)+bar(m.amount/m.target)+'</div>'+
        button('claim:'+i,claimed?'已領取':(ready?'領取 ':'')+'+'+cash(m.reward),ready?'claim':'secondary',claimed||!ready)+'</article>'
    }).join('')
    return '<section class="pkColumn">'+title('收支明細',a.records.length+' 筆')+
      '<div class="pkTotals"><div>累計收入<strong class="plus">'+cash(a.income)+'</strong></div><div>累計支出<strong>'+cash(a.spent)+'</strong></div></div>'+
      sub('電腦接案 '+cash(a.royalties)+'　店家分紅 '+cash(a.dividends))+'<div class="pkList">'+(list||info('還沒有收支紀錄'))+'</div></section>'+
      '<section class="pkColumn">'+title('里程碑',a.claims.length+' / '+e.milestones.length)+'<div class="pkList pkBadges">'+tasks+'</div></section>'
  }
  private desk(){
    const e=this.e,a=e.a,tier=this.g.street.room!.home!
    this.hints='完成接案也會讓你持有的每間店多結算一次分紅。'
    const list=workNames.map((name,i)=>{
      const amount=cash(Math.round(workPay[i]*e.workBonus))
      const enabled=e.workTier>=i
      return button(enabled?'work:'+i:'page:'+(a.decor.includes('pc')?'gear':'furniture'),
        '<small>0'+(i+1)+'　/　'+['入門','進階','高階'][i]+'</small><b>'+name+'</b>'+sub(enabled?['2 個步驟','3 個步驟','5 個步驟'][i]+'　接下委託 →':!a.decor.includes('pc')?'前往添購三螢幕工作站 →':'前往購入進階演算法講義 →')+'<strong>'+amount+'</strong>','pkJob'+(enabled?'':' lock'))
    }).join('')
    return this.feature('<canvas class="roomPreview"></canvas>','資工接案所','用最短的程式，把輸入資料轉成客戶想要的順序。卡住時按 H 看提示。',homes[tier].name+'　/　報酬加成 '+tier*20+'%')+
      '<section class="pkColumn">'+title('遠端委託','已完成 '+a.orders+' 件')+'<div class="pkList">'+list+'</div>'+info('接案累計　'+cash(a.royalties))+'</section>'
  }
  render(){
    const e=this.e,g=this.g,key=this.page,goal=e.goal,worth=g.data.money
    let body=''
    if(key==='records')body=this.records()
    else if(key==='shops')body=this.shops()
    else if(key==='desk')body=this.desk()
    else body=this.items(key)
    const nav=e.spot?.id==='desk'?['desk' as Panel,...tabs]:tabs
    const savings=goal?button('wish','<span>'+goal.item.name+'</span>'+bar(worth/goal.item.price)+(worth<goal.item.price?'差 '+cash(goal.item.price-worth):'可購入'),'pkGoal'):''
    const old=this.host.querySelector('.pkList')?.scrollTop??0
    this.host.innerHTML='<div class="pocket"><header><div class="pkBrand"><small>ZHONGLI　/　LIFE</small><strong>中壢生活</strong></div>'+savings+
      '<div class="pkMoney">'+glyph('wallet')+' '+cash(worth)+'</div><button class="pkClose" data-do="back">返回 <kbd>Esc</kbd></button></header>'+
      '<nav>'+nav.map(t=>button('page:'+t,glyph(t)+text[t]+(t==='shops'&&e.pending>0||t==='records'&&e.milestones.some((m,i)=>m.amount>=m.target&&!e.a.claims.includes(i))?'<em></em>':''),key===t?'sel':'')).join('')+'</nav>'+
      '<main>'+body+'</main><footer class="'+(e.message?'received':'')+'">'+(e.message||this.hints)+'</footer></div>'
    const list=this.host.querySelector<HTMLElement>('.pkList')!
    if(list){
      list.scrollTop=old
      list.querySelector('.sel')?.scrollIntoView({block:'nearest'})
    }
    const canvas=this.host.querySelector<HTMLCanvasElement>('.roomPreview')
    if(canvas){
      const tier=key==='homes'?this.index:g.street.room?.home??e.a.properties[0]??0
      showcase(this.v,canvas,tier,key==='furniture'?this.index:-1,key==='shops'?this.stores[this.index].brand:-1)
    }
    const outfit=this.host.querySelector<HTMLCanvasElement>('#outfitpreview')
    if(outfit){
      const draw=()=>previewLook(this.v.renderer,outfit,key==='outfits'?this.index:e.a.outfit,key==='bags'?this.index:e.a.bag,this.rotation)
      let x=0
      outfit.onpointerdown=ev=>{outfit.setPointerCapture(ev.pointerId);x=ev.clientX}
      outfit.onpointermove=ev=>{
        if(!outfit.hasPointerCapture(ev.pointerId))return
        this.rotation+=(ev.clientX-x)*.016;x=ev.clientX;draw()
      }
      draw()
    }
  }
  select(op:string){
    const [action,id]=op.split(':'),e=this.e,g=this.g,i=this.index,tab=this.page,shop=this.stores[i]
    const branch=e.a.branches.findIndex(b=>b.id===shop?.id)
    const cat=tab as Category
    const costly=action==='buy'&&!e.owns(cat,i)&&categories[cat][i].price>=1000
    if((costly||['expand','release','invest'].includes(action))&&this.confirm!==op){
      this.confirm=op;e.message='再按一次確認，或按取消返回'
      this.render();return
    }
    g.sound('click');e.message='';this.confirm=''
    switch(action){
      case 'page':
        if(tab==='desk'&&id==='gear'){this.pickPage('gear',3);return}
        this.pickPage(id as Panel);return
      case 'item':this.index=+id;break
      case 'buy':e.buy(cat,i);break
      case 'spin':this.rotation+=Math.PI;break
      case 'goal':e.wish(cat,i);break
      case 'wish':if(e.goal)this.pickPage(e.goal.key,e.goal.index);return
      case 'visit':if(e.visit(i))return;break
      case 'directions':{
        const target=tab==='homes'?homeStore(i):shop
        if(g.campus.room>=0)g.campus.doorAction()
        g.change('play');g.setJob('free',0,target)
        g.pop('已導航到'+target.name+(g.street.room?'，請先離開室內':''),'pass')
        return
      }
      case 'invest':e.invest(shop);break
      case 'collect':e.collect(branch);break
      case 'expand':e.expand(branch);break
      case 'release':e.release(branch);break
      case 'claim':e.claim(+id);break
      case 'work':if(e.startWork(+id))return;break
    }
    this.render()
  }
  key(ev:KeyboardEvent){
    const page=this.page,idx=tabs.indexOf(page)
    if(ev.code==='ArrowRight'||ev.code==='ArrowLeft'){
      this.pickPage(tabs[(idx+tabs.length+(ev.code==='ArrowRight'?1:-1))%tabs.length])
    }else if(ev.code==='ArrowUp'||ev.code==='ArrowDown'){
      const rows=this.host.querySelectorAll<HTMLElement>('.pkRow')
      if(!rows.length)return
      const i=(this.index+rows.length+(ev.code==='ArrowDown'?1:-1))%rows.length
      this.select('item:'+i)
    }else if(ev.code==='Enter'&&document.activeElement===document.body){
      this.host.querySelector<HTMLButtonElement>('.pkColumn .purchase:not(:disabled),.pkJob:not(.lock),.claim:not(:disabled)')?.click()
    }else return
    ev.preventDefault()
  }
}
