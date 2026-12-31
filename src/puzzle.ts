// Local pipe-rotation puzzle. 0/1/2/3 = north/east/south/west.
const dx=[0,1,0,-1],dy=[-1,0,1,0]
export class Puzzle {
  n:number
  tiles:number[][]=[]
  cursor=0
  lit=new Set<number>()
  done=false
  turns=0
  solution:number[][]=[]
  constructor(chapter:number){
    this.n=chapter<3?3:chapter<5?4:5
    const n=this.n
    const r=()=>Math.floor(Math.random()*4)
    for(let i=0;i<n*n;i++){
      const start=r()
      this.tiles.push([start,(start+(Math.random()<.44?2:1))%4])
    }
    const path= n===3 ? [0,3,4,1,2,5,8] : n===4?[0,1,5,4,8,12,13,9,10,6,7,11,15]:
      [0,5,10,11,6,1,2,3,8,7,12,17,16,15,20,21,22,23,18,13,14,19,24]
    const way=(d:number)=>d===1?1:d===-1?3:d===n?2:0
    path.forEach((e,i)=>{
      const a=i===0?3:way(path[i-1]-e)
      const b=i===path.length-1?1:way(path[i+1]-e)
      this.tiles[e]=[a,b]
    })
    this.solution=this.tiles.map(v=>[...v])
    for(let i=0;i<n*n;i++)this.tiles[i]=this.tiles[i].map(x=>x)
    path.forEach(e=>{
      const j=e===0?1:r()
      this.tiles[e]=this.tiles[e].map(x=>(x+j)%4)
    })
    this.trace()
  }
  trace(){
    this.lit.clear();this.done=false
    let i=0,d=3
    while(this.tiles[i]&&this.tiles[i].includes(d)&&!this.lit.has(i)){
      this.lit.add(i)
      const exit=this.tiles[i].find(q=>q!==d)!
      if(i===this.tiles.length-1&&exit===1){this.done=true;return}
      const x=i%this.n+dx[exit], y=Math.floor(i/this.n)+dy[exit]
      if(x<0||y<0||x>=this.n||y>=this.n)return
      i=x+y*this.n;d=(exit+2)%4
    }
  }
  rotate(i:number){
    if(this.done)return
    this.cursor=i;this.turns++
    this.tiles[i]=this.tiles[i].map(x=>(x+1)%4)
    this.trace()
  }
  markup(){
    const cells=this.tiles.map(([a,b],i)=>{
      const line=(j:number)=>'L'+(25+dx[j]*25)+' '+(25+dy[j]*25)
      const path=(25+dx[a]*25)+' '+(25+dy[a]*25)
      return '<button data-do="pipe-'+i+'" class="'+(this.lit.has(i)?'lit ':'')+(i===this.cursor?'cursor':'')+'" aria-label="旋轉第 '+(i+1)+' 格"><svg viewBox="0 0 50 50"><path d="M'+path+' L25 25 '+line(b)+'" stroke-width="6" fill="none" stroke="currentColor" stroke-linejoin="round"/><circle cx="25" cy="25" r="4.5" fill="currentColor"/></svg></button>'
    }).join('')
    return '<div class="pipes" style="--cols:'+this.n+'"><b>IN ›</b>'+cells+'<b>› OUT</b></div>'
  }
}

