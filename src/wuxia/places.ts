import {toCity} from '../world'
import type {P} from '../map'

/** Campus survey coordinates (as in campusPlan) converted to the shared world frame. */
const ncu=(x:number,z:number):P=>toCity({x,z})

export type Seat={name:string,at:P,r:number}
/** Martial-arts scroll fragments. Each one rests on the highest point near `at`. */
export const scrolls:Seat[]=[
  {name:'總圖書館屋頂',at:ncu(0,-89),r:8},
  {name:'工程一館屋頂',at:ncu(-74,-150),r:8},
  {name:'依仁堂屋脊',at:ncu(5,-236),r:6},
  {name:'大禮堂松果頂',at:ncu(0,-168),r:6},
  {name:'國鼎光電大樓',at:ncu(188,-355),r:8},
  {name:'女十四舍屋頂',at:ncu(-162,-240),r:8},
  {name:'科學三館屋頂',at:ncu(206,-97),r:6},
  {name:'行政大樓屋頂',at:ncu(0,-46),r:8},
  {name:'鐘樓尖頂',at:{x:-39.9,z:30},r:4},
  {name:'新明街區高樓',at:{x:-150,z:-30},r:8},
  {name:'電子商場頂樓',at:{x:90,z:30},r:8},
  {name:'中壢車站屋頂',at:{x:150,z:90},r:12},
  {name:'夜市牌樓上方',at:{x:-90,z:90},r:8},
  {name:'宵夜街頂樓',at:{x:30,z:-30},r:8},
  {name:'南區倉庫屋頂',at:{x:30,z:150},r:8},
  {name:'青塘北路高樓',at:{x:150,z:-150},r:8},
]
export type Vista=Seat & {poem:string,by:string}
/** Look-outs. Index 3 is moved to the tallest downtown tower once the roofs are baked. */
export const vistas:Vista[]=[
  {name:'中大正門門樓',at:ncu(0,40),r:7,poem:'欲窮千里目，更上一層樓',by:'王之渙〈登鸛雀樓〉'},
  {name:'科學四館天文台',at:ncu(226,-178),r:9,poem:'會當凌絕頂，一覽眾山小',by:'杜甫〈望嶽〉'},
  {name:'湖心亭寶頂',at:ncu(182,-213),r:3,poem:'人生到處知何似，應似飛鴻踏雪泥',by:'蘇軾〈和子由澠池懷舊〉'},
  {name:'中壢最高樓',at:{x:90,z:30},r:6,poem:'十步殺一人，千里不留行',by:'李白〈俠客行〉'},
  {name:'仁安宮屋脊',at:{x:-90,z:-90},r:12,poem:'事了拂衣去，深藏身與名',by:'李白〈俠客行〉'},
  {name:'工程五館屋頂',at:ncu(-68,-378),r:10,poem:'長風破浪會有時，直掛雲帆濟滄海',by:'李白〈行路難〉'},
]
export type Course={name:string,start:P,rings:P[],limit:number}
export const courses:Course[]=[
  {name:'松濤飛渡',start:ncu(12,-30),limit:150,rings:[
    ncu(0,-46),ncu(0,-89),ncu(0,-125),ncu(0,-168),ncu(5,-236),
    ncu(-74,-206),ncu(-74,-150),ncu(-76,-90),ncu(-89,-47)
  ]},
  {name:'中壢簷影',start:{x:-69,z:40},limit:130,rings:[
    {x:-74.8,z:30},{x:-90,z:14.8},{x:-90,z:-14.8},{x:-74.8,z:-30},{x:-45.2,z:-30},
    {x:-14.8,z:-30},{x:14.8,z:-30},{x:30,z:-45.2},{x:30,z:-74.8},{x:45.2,z:-90},{x:78,z:-82}
  ]},
]
/** Unlocks by number of scrolls collected. */
export const milestones:[number,string,string][]=[
  [2,'踏雲三疊','空中可再跳兩次'],
  [4,'流光劍氣','按 2 發出劍氣'],
  [6,'飛簷走壁・精','一口氣攀牆高度由 26 提升至 64 公尺'],
  [8,'定身訣','按 3 定住附近的人'],
  [10,'水上漂','奔跑時可踏水而行'],
  [12,'內力精進','內力上限 +50'],
  [16,'松濤劍仙','輕功耗損減半'],
]
