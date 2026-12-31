import type {Game} from '../game'
import {skills} from './jianghu'
import {courses,milestones,scrolls,vistas} from './places'
import {distance} from '../map'
import {groundAt} from './field'
import './wuxia.css'

const kbd=(t:string)=>'<kbd>'+t+'</kbd>'
const glyphs=['掌','劍','定','坐']

/** Inner energy, the four martial arts and the scroll tally, bottom right on foot. */
export function skillBar(g:Game){
  const j=g.jianghu
  if(g.car)return ''
  const slots=skills.map((s,i)=>{
    const locked=!j.unlocked(i)
    const cool=j.cooldown[i]/s.cool
    const active=i===3&&j.meditating
    const poor=!locked&&s.cost>0&&j.qi<s.cost*j.thrifty
    return '<div class="skill'+(locked?' locked':'')+(active?' on':'')+(poor?' poor':'')+'" style="--cd:'+Math.round(cool*100)+'%"><b>'+glyphs[i]+'</b>'+
      kbd(String(i+1))+(locked?'<span>'+s.need+' 卷</span>':'')+'</div>'
  }).join('')
  const qi=Math.round(j.qiRatio*100)
  return '<div class="qi"><label>內力</label><i><u style="width:'+qi+'%"></u></i><em>'+Math.round(j.qi)+'</em></div>'+
    '<div class="skills">'+slots+'</div>'+
    '<div class="tally">武學殘卷 <b>'+j.count+'</b> / '+scrolls.length+(j.blessing>0?'<span>祈福 '+Math.ceil(j.blessing)+'s</span>':'')+'</div>'
}

/** Context hints for light-body movement and E prompts for look-outs and trials. */
export function qinggongHint(g:Game){
  const j=g.jianghu,q=j.move
  if(g.car||g.street.room||j.vistaTime>0)return ''
  if(j.prompt)return kbd('E')+j.prompt
  if(j.meditating)return '打坐調息中　移動即可起身'
  if(q.wall)return kbd('W')+'按住攀升　'+kbd('Space')+'蹬牆後躍'
  if(q.glide)return '乘風而行　放開 '+kbd('Space')+' 落下　'+kbd('Shift')+kbd('Shift')+' 疾風步'
  if(q.air){
    const left=j.airJumps-q.jumps
    return (left>0?kbd('Space')+'踏雲'+(left>1?' ×'+left:'')+'　':'')+'按住 '+kbd('Space')+' 乘風　'+kbd('W')+' 撞牆可飛簷走壁'
  }
  if(q.perch)return '屋頂上　'+kbd('Shift')+'+'+kbd('W')+' 奔跑　'+kbd('Space')+' 跳起後按住滑翔'
  return ''
}

export function trialPanel(g:Game){
  const t=g.jianghu.trial
  if(!t)return ''
  const c=courses[t.course]
  const best=g.data.wuxia.trials[t.course]
  return '<b>'+c.name+'</b><div>'+t.index+' / '+c.rings.length+' 金環</div><strong>'+t.time.toFixed(1)+'</strong><small>'+(best?'最佳 '+best.toFixed(1)+' 秒':'限時 '+c.limit+' 秒')+'</small>'
}

/** Vertical calligraphy shown while contemplating at a look-out. */
export function poemPanel(g:Game){
  const j=g.jianghu
  if(j.vistaTime<=0||j.vistaId<0)return ''
  const v=vistas[j.vistaId]
  const lines=v.poem.split('，').map(l=>'<p>'+l+'</p>').join('')
  return '<div class="verse">'+lines+'</div><div class="by"><i>'+v.by+'</i><b>'+v.name+'</b></div>'
}

export function guideSection(){
  const row=(a:string,b:string)=>'<div class="ctl"><b>'+a+'</b><span>'+b.split(' ').map(kbd).join('')+'</span></div>'
  return '<section><h3>輕功與武學</h3>'+
    row('跳躍／空中再踏一步（踏雲）','Space')+row('落下時按住：乘風滑翔','按住Space')+
    row('奔跑撞牆：飛簷走壁，到頂自動翻上','Shift W')+row('疾風步（耗內力）','Shift Shift')+
    row('推雲掌／流光劍氣／定身訣','1 2 3')+row('打坐調息，回滿內力','4')+row('夜裡放天燈祈福','5')+
    '</section>'
}

/** Rows for the map's 江湖 tab: progress, unlocks and navigation targets. */
export function jianghuRows(g:Game){
  const j=g.jianghu,d=g.data.wuxia,me=g.pos
  const go=(op:string,label:string,extra:string,cl='')=>'<button class="row '+cl+'" data-do="'+op+'"><b>'+label+'</b><span>'+extra+'</span></button>'
  let html='<div class="stamps">武學殘卷 '+d.scrolls.length+' / '+scrolls.length+'　觀景 '+d.vistas.length+' / '+vistas.length+'</div><div class="shops">'
  const next=milestones.find(m=>m[0]>d.scrolls.length)
  if(next)html+='<p class="hint jhNext">下一式：集滿 '+next[0]+' 卷領悟「'+next[1]+'」，'+next[2]+'</p>'
  courses.forEach((c,i)=>{
    html+=go('jhtrial-'+i,'輕功挑戰「'+c.name+'」',(d.trials[i]?'最佳 '+d.trials[i].toFixed(1)+'s　':'')+Math.round(distance(me,c.start))+' m')
  })
  j.vistaSpots.forEach((v,i)=>{
    html+=go('jhvista-'+i,(d.vistas.includes(i)?'<em>✓</em> ':'')+'觀景　'+vistas[i].name,Math.round(distance(me,v))+' m')
  })
  j.scrollSpots.forEach((s,i)=>{
    if(d.scrolls.includes(i))return
    html+=go('jhscroll-'+i,'殘卷　'+scrolls[i].name,'高 '+Math.round(s.y-groundAt(s))+' m　'+Math.round(distance(me,s))+' m')
  })
  return html+'</div>'
}
