import credits from '../CREDITS.md?raw'
import {Game} from './game'
import {View} from './view'
import {UI} from './ui'
import {loadActors} from './actors'
import {AudioWorld} from './sound'

async function init(){
  const license=document.createElement('pre')
  license.id='credits';license.hidden=true;license.textContent=credits
  document.body.append(license)
  const loading=document.getElementById('loading-text')!
  const game=new Game()
  loading.textContent='準備人物與載具…'
  await loadActors()
  loading.textContent='建立中壢街區…'
  await new Promise(requestAnimationFrame)
  const view=new View(game)
  const ui=new UI(game,view)
  const audio=new AudioWorld(game)
  if(import.meta.env.DEV)Object.assign(window,{game,view,ui,audio})
  let prev=0,accum=0
  const tick=1/90
  loading.textContent='準備光影…'
  await new Promise(requestAnimationFrame)
  const start=performance.now()
  while(!(view.world.uniform.dawnMap.value.image.height>1) && performance.now()-start<5000)await new Promise(requestAnimationFrame)
  view.render(1/60,true)
  document.getElementById('loading')!.remove()
  let lastMode=''
  function loop(ts:number){
    const delta=Math.max(.001,Math.min(.1,(ts-(prev||ts-16))/1000))
    prev=ts;accum+=delta
    while(accum>=tick){game.step(tick);accum-=tick}
    if(game.active||game.mode==='title'||lastMode!==game.mode||game.prefs.quality!==view.quality){
      view.render(delta,ui.title)
      lastMode=game.mode
    }
    ui.update()
    audio.update(ui.muted,view.world.rain)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
init().catch(e=>{
  console.error(e)
  const info=document.getElementById('loading-text')
  if(info)info.textContent='載入失敗，請使用開啟硬體加速的 Chrome 或 Edge。'+e.message
})
