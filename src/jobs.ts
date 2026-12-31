import {places as L,p,raceStart,type P} from './map'
export type Objective = {
  at?:P, title:string, detail?:string, action?:string, time?:number, pay?:number, radius?:number,
  kind?:'mount'|'drive'|'trace'|'escape'|'puzzle'|'heist'|'final'|'follow'|'passenger',
  heat?:number, foot?:boolean
}
export const chapterNames=['宵夜急件','消失的主機','紅車尾燈','散落的備份','倉庫疑雲','日出以前']
export const chapters: Objective[][]=[
  [
    {kind:'mount',title:'騎上薄荷綠機車',detail:'阿昌叔｜車修好了。替我跑趟宵夜街，學長訂的雞排要趁熱吃。'},
    {at:L.snacks,title:'到宵夜街拿雞排',action:'取餐',detail:'阿昌叔｜沿著黃色路線往北，路口直走就到了。'},
    {at:L.gate,title:'把雞排送到中央大學',action:'交給學長',time:85,pay:350,detail:'阿哲｜快！雞排要涼了。對了，實驗室剛才好像有人進去。'}
  ],
  [
    {at:L.gate,title:'在校門口讀取組員留言',foot:true,action:'讀取留言',detail:'宛庭｜明早就要展示了，裝著整組程式碼的主機不見了！快看一下群組。'},
    {at:p(-35.25,30),radius:3.4,foot:true,title:'到工程五館領取記憶卡',action:'撿起記憶卡',detail:'阿哲｜沿圓環繞上去，工程五館在操場後面。市區的鐘樓廣場也留有備份。'},
    {at:p(-35.25,30),radius:4,foot:true,title:'還原記憶卡的影像',kind:'puzzle',action:'修復檔案',detail:'宛庭｜這段是你大二圖論寫的拼接演算法吧？試著把路徑全接通。'},
    {at:L.tech,title:'到電子商場問零件行老闆',action:'打聽下落',pay:500,detail:'阿哲｜這台紅色廂型車我看過，常在電子商場卸貨。去問問看。'}
  ],
  [
    {at:L.tech,title:'回到車上，準備跟車',kind:'drive',action:'開始跟車',detail:'老闆｜載走主機的車剛走，往北開了。按 E 之後車頭會轉向北，準備好就出發。'},
    {kind:'follow',title:'跟緊紅色廂型車',detail:'宛庭｜跟著紅車走。落後超過 65 公尺太久，就會跟丟。'},
    {at:L.temple,title:'到廟口撿起掉落的收據',action:'撿起收據',foot:true,pay:800,detail:'阿哲｜司機在廟口停過，地上那張好像是我們的設備清單！'}
  ],
  [
    {at:L.market,kind:'drive',title:'騎車或開車到夜市找學妹',action:'接下快遞',detail:'小滿｜主機被當成廢五金回收了！想在天亮前攔下它，要先拿到另外三張提貨單。'},
    {at:p(-60,0),kind:'trace',time:48,title:'限時取件  1 / 3　新明路口'},
    {at:p(60,-60),kind:'trace',title:'限時取件  2 / 3　青塘路口'},
    {at:p(120,60),kind:'trace',title:'限時取件  3 / 3　站前路口'},
    {at:L.station,title:'在中壢車站拼出貨單編號',kind:'puzzle',action:'合併貨單',pay:1100,detail:'小滿｜三張單子的流水號全被雨淋糊了。把資料接起來，應該就找得到倉庫。'}
  ],
  [
    {at:L.depot,title:'到南區倉庫找到回收車',foot:true,action:'確認車號',detail:'宛庭｜提貨單最後一筆是南區倉庫。主機還在白色回收車上，先下車確認。'},
    {at:L.depot,title:'接管裝著主機的回收車',kind:'heist',action:'開走回收車',detail:'阿哲｜聯絡不上司機。先把車開回來，我去跟老闆解釋。'},
    {kind:'escape',title:'開著回收車擺脫追捕',heat:2,detail:'阿昌叔｜車主報失了！保持移動，轉進別條街，甩開巡邏車。'},
    {at:L.garage,kind:'drive',title:'把回收車開回機車行',action:'卸下主機',pay:1500,detail:'阿昌叔｜誤會解開了，車直接停我門口。你們檢查一下主機還能不能用。'}
  ],
  [
    {at:L.garage,title:'下車救回專題檔案',kind:'puzzle',foot:true,action:'還原備份',detail:'宛庭｜主機進水了。這次得把最後一段也接起來。好險你有寫備份。'},
    {at:L.water,title:'到青塘公園接宛庭',action:'讓宛庭上車',kind:'drive',detail:'宛庭｜程式能跑了！我在埤塘等你，順路載我回去吧。'},
    {at:L.gate,title:'趕回中央大學做專題展示',kind:'drive',time:65,action:'抵達校門',detail:'阿哲｜教室快開了！我們排第一組，校門口見。'},
    {at:p(-35.25,30),radius:3.5,title:'到工程五館提交專題',foot:true,action:'提交專題',pay:3000,detail:'宛庭｜主機我來搬。你沿著校內步道去工程五館交專題，鐘樓那邊也能收件！'}
  ]
]
export const credits='宛庭｜老師只問了一句，「為什麼不用版本控制？」\n\n專題通過。今晚的外送費和獎金，夠大家再吃好幾輪雞排了。'
export const races = [
  [raceStart,p(0,-60),p(-60,-60),p(-60,60),p(-120,60),p(-120,120),p(60,120),p(60,0),p(120,0),p(120,-120),p(0,-120),raceStart],
  [p(-149,180),p(-60,180),p(-60,120),p(0,120),p(0,0),p(120,0),p(120,-60),p(180,-60),p(180,-180),p(-120,-180),p(-120,-60),p(-180,-60),p(-180,180),p(-149,180)]
]
export type Job = 'story'|'food'|'race'|'taxi'|'free'|'tour'|'pursuit'
export const jobs:Record<Job,[string,string]> = {
  story:['專題失竊案','接續主線故事'],
  food:['深夜外送','限時送餐，賺取小費'],
  race:['街頭計時賽','挑戰個人最佳紀錄'],
  taxi:['末班接送','開車接送車站旅客'],
  pursuit:['三星脫逃','甩開三輛巡邏車'],
  tour:['中壢尋寶','收集 12 枚晶片'],
  free:['自由探索','可在地圖上設定目的地']
}
export function beginJob(job:Job,chapter:number,num:number,track:number):Objective[]{
  const other=[L.temple,L.water,L.market,L.tech,L.gate,L.station,L.depot,L.snacks]
  switch(job){
    case 'story':return chapters[chapter]??[]
    case 'race':return races[track].map((at,i)=> i?{
        at,kind:'trace',title:i===races[track].length-1?'衝過終點線！':'計時賽　'+i+' / '+(races[track].length-1),
        time:i===1?[110,145][track]:undefined, pay:i===races[track].length-1?1400:0
      }:{at,kind:'drive',title:'到起跑點，車頭朝'+(track?'東':'南'), action:'開始計時',detail:'經過所有金色標記，按順序跑完賽道。按住空白鍵可以甩尾過彎。'})
    case 'food': {
      const pickup=num%2?L.market:L.snacks, drop=[L.water,L.tech,L.gate,L.station,L.depot,L.temple][num%6]
      return [{at:pickup,title:'到'+pickup.name+'取餐',action:'接單取餐',kind:'drive'},
        {at:drop,title:'送餐到'+drop.name,action:'送達',time:55,pay:450}]
    }
    case 'pursuit': return [
      {at:L.depot,kind:'drive',title:'開車到南區倉庫，準備出發',action:'開始脫逃',detail:'阿昌叔｜膽子不小，敢挑戰三顆星。先找一輛好車再來。'},
      {kind:'escape',heat:3,title:'甩開三輛巡邏車',pay:1800,detail:'阿昌叔｜拉開距離、善用街角。倒數結束之前別讓他們追上來。'}
    ]
    case 'taxi': {
      const drop=other[(num*3)%5]
      return [{at:L.station,title:'開汽車到車站載客',action:'讓旅客上車',kind:'passenger',detail:'需要四輪車。附近的停車格有計程車，也可以按 G 呼叫自己的車。'},
        {at:drop,kind:'passenger',title:'送旅客到'+drop.name,action:'讓旅客下車',time:65,pay:650}]
    }
    default:return []
  }
}
