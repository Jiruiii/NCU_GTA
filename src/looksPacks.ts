import * as T from 'three'
import {steel,ivory,type Kit,type V} from './actorsKit'
const black=0x202328,zip=0x151d23,leather=0x754126,brass=0xc8954a

/** These coordinates are relative to the student's thoracic spine. */
function harness(b:Kit,id:number){
  const shade=[0,0x483628,0x332625,0x203236][id]
  const piping=[0,0x977453,0xc14122,0x338778][id]
  for(const k of [-1,1]){
    const path:V[]=[[k*.139,-.094,-.183],[k*.19,-.062,-.021],[k*.173,.04,.175],[k*.144,.141,.209],[k*.125,.237,.184],[k*.118,.305,.148],[k*.116,.348,.062],[k*.119,.318,-.052],[k*.113,.236,-.137]]
    const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))).getPoints(23)
    // Under the arm, webbing runs vertically across the ribs. Rotate its
    // section as the strap bends over the chest so it stays visible side-on.
    const edge=(j:number,sign:number):V=>{
      const {x,y,z}=line[j],w=j<7?.016:id===3?.029:.024
      const turn=Math.max(0,Math.min(1,(8-j)/5))*Math.PI*.5
      return [x+sign*w*Math.cos(turn),y+sign*k*w*Math.sin(turn),z]
    }
    for(let i=1;i<line.length;i++){
      b.quad(shade,edge(i-1,-1),edge(i-1,1),edge(i,1),edge(i,-1))
      for(const e of [-1,1])b.tube(piping,edge(i-1,e),edge(i,e),.004,.004,5)
    }
    b.box(black,k*.16,.092,.20,.056,.029,.014,.005)
    b.box(id===1?brass:steel,k*.16,.093,.209,.048,.011,.004)
    if(id>1){
      b.box(piping,k*.141,.167,.207,.035,.061,.012,.004)
      b.box(id===2?ivory:0xb7d8c4,k*.141,.181,.213,.025,.012,.002)
      b.box(id===2?ivory:0xb7d8c4,k*.141,.157,.213,.025,.008,.002)
    }
  }
  b.box(black,0,.246,-.167,.294,.051,.114,.018)
  b.box(black,0,.319,-.149,.117,.016,.029,.006)
  for(const k of [-1,1])b.tube(black,[k*.087,.238,-.162],[k*.045,.317,-.149],.016,.01)
}
function buckle(b:Kit,x:number,y:number,z:number,leatherStyle=false){
  const alloy=leatherStyle?brass:steel
  b.box(alloy,x,y,z,.045,.037,.014,.006)
  b.box(leatherStyle?leather:zip,x,y,z-.006,.037,.03,.006,.003)
  b.box(alloy,x,y,z-.011,.008,.027,.005)
  b.box(alloy,x,y-.012,z-.011,.038,.004,.004)
}
function canvasRoll(b:Kit){
  const canvas=0xc8a270,sand=0xe5be8b,hemp=0xab855e
  b.loft(canvas,[[-.164,.111,.065,-.203],[-.144,.149,.099,-.203],[.024,.155,.092,-.195],[.139,.146,.104,-.185],[.20,.158,.084,-.195],[.248,.151,.049,-.187]],28,.45)
  b.loft(leather,[[-.17,.112,.063,-.203],[-.152,.15,.094,-.203],[-.112,.157,.105,-.201],[-.105,.158,.105,-.201]],28,.49)
  b.loft(0x5c3421,[[.137,.156,.05,-.252],[.173,.178,.046,-.249],[.215,.174,.055,-.236],[.239,.151,.054,-.215]],28,.42)
  b.loft(sand,[[.15,.162,.039,-.27],[.161,.178,.046,-.268],[.205,.177,.042,-.266],[.236,.17,.055,-.246],[.258,.158,.053,-.217]],28,.44)
  b.tube(hemp,[-.174,.24,-.201],[.174,.24,-.201],.042,.042,20)
  b.tube(sand,[-.173,.252,-.21],[.173,.252,-.21],.039,.039,20)
  b.box(hemp,0,-.044,-.288,.236,.146,.065,.016)
  b.box(sand,0,-.045,-.301,.237,.132,.058,.016)
  b.box(leather,0,-.037,-.332,.106,.056,.008,.003)
  b.box(0xc08c54,0,-.037,-.338,.101,.049,.005)
  const peaks:V[]=[[-.039,-.05,-.341],[-.018,-.025,-.341],[-.004,-.039,-.341],[.015,-.019,-.341],[.039,-.05,-.341]]
  for(let i=1;i<peaks.length;i++)b.tube(leather,peaks[i-1],peaks[i],.0034,.0034,5)
  b.oval(leather,-.034,-.022,-.341,.004,.004,.001,9)
  for(const k of [-1,1]){
    const x=.102*k
    b.box(leather,x,.142,-.314,.03,.209,.014,.006)
    b.box(leather,x,.27,-.222,.029,.043,.048,.006)
    b.box(leather,x,.253,-.258,.031,.039,.076,.008)
    b.box(leather,x,.227,-.295,.031,.04,.046,.005)
    b.box(leather,x,.052,-.33,.026,.118,.011,.004)
    for(let j=0;j<5;j++)b.box(black,x,.01+j*.014,-.337,.004,.004,.002)
    buckle(b,x,.103,-.33,true)
    for(let j=0;j<13;j++)b.box(0xdbc4a5,x-.011*k,.14+j*.007,-.322,.002,.003,.002)
    b.box(hemp,.152*k,-.05,-.191,.057,.156,.143,.016)
    b.box(leather,.152*k,.025,-.191,.062,.014,.144,.006)
    b.tube(hemp,[.171*k,.24,-.2],[.176*k,.24,-.2],.042,.041,20)
    b.tube(0x785538,[.176*k,.24,-.2],[.177*k,.24,-.2],.016,.016,18)
    b.oval(brass,x,.205,-.322,.004,.004,.002)
  }
}
function delivery(b:Kit){
  const red=0xcc351c,orange=0xfc6732,white=0xffeed0,reflect=0xfde89c
  // Insulated hard-sided delivery carrier with a two-piece lid.
  b.box(red,0,.037,-.256,.41,.434,.31,.038)
  b.box(orange,0,.026,-.264,.4,.401,.308,.028)
  b.box(black,0,-.161,-.26,.416,.059,.322,.019)
  b.box(black,0,.219,-.26,.417,.031,.32,.009)
  b.box(orange,0,.255,-.263,.432,.064,.334,.016)
  b.box(red,0,.289,-.264,.388,.014,.301,.007)
  b.box(white,0,.252,-.432,.382,.009,.004)
  for(const k of [-1,1]){
    b.box(red,k*.209,.008,-.262,.018,.251,.228,.006)
    b.box(white,k*.22,.036,-.273,.007,.018,.186)
    b.box(white,k*.22,.004,-.257,.007,.012,.164)
    b.box(white,k*.22,-.022,-.236,.007,.01,.122)
    b.box(black,k*.166,.035,-.421,.028,.372,.015,.004)
    b.box(black,k*.166,.192,-.429,.036,.104,.017,.005)
    buckle(b,k*.166,.165,-.442)
    b.box(red,k*.153,.09,-.426,.006,.103,.004)
    b.box(black,k*.193,.022,-.121,.028,.334,.033,.009)
    b.box(steel,k*.204,.184,-.26,.015,.013,.277)
    b.box(black,k*.211,.184,-.24,.014,.022,.061)
    b.box(reflect,k*.21,-.112,-.263,.008,.03,.281)
    for(let i=0;i<3;i++){
      const x=k*(.088+.016*i)
      b.box(white,x,.102-i*.018,-.422,.029-i*.006,.007,.005)
    }
  }
  b.box(reflect,0,-.105,-.421,.398,.024,.012)
  b.box(black,0,-.055,-.419,.21,.073,.008,.003)
  b.text('CS-03',0,-.056,-.427,.036,white,-1)
  // Stylized noodle bowl and steam, rendered as stitched geometric appliqué.
  b.loft(white,[[.008,.033,.002,-.42],[.017,.035,.004,-.42],[.041,.059,.004,-.42],[.074,.072,.005,-.42]],24,.84)
  b.tube(white,[-.082,.079,-.42],[.082,.079,-.42],.006,.006)
  for(const x of [-.038,0,.038]){
    for(let i=0;i<10;i++){
      const at=(i:number):V=>[x+.006*Math.sin(i*.72),.101+.007*i,-.422]
      b.tube(white,at(i),at(i+1),.004,.004,6)
    }
  }
}
function mountain(b:Kit){
  const teal=0x145958,panel=0x267d77,band=0x1d302f,accent=0xf8b24c,light=0x80d9bc
  b.loft(band,[[-.207,.119,.076,-.199],[-.155,.17,.104,-.202],[.102,.174,.107,-.197],[.219,.156,.082,-.193],[.255,.131,.079,-.186]],28,.53)
  b.loft(teal,[[-.194,.118,.069,-.222],[-.157,.164,.111,-.214],[.029,.167,.119,-.218],[.144,.161,.098,-.214],[.215,.15,.086,-.202],[.244,.122,.083,-.193]],28,.56)
  b.loft(panel,[[-.135,.074,.047,-.302],[-.07,.124,.055,-.298],[.076,.126,.059,-.284],[.17,.092,.058,-.266]],20,.6)
  b.loft(band,[[.13,.123,.068,-.246],[.164,.147,.091,-.239],[.224,.149,.086,-.221],[.24,.111,.099,-.21]],24,.62)
  b.loft(panel,[[.145,.132,.074,-.254],[.174,.151,.091,-.248],[.225,.16,.099,-.229],[.255,.112,.1,-.216]],24,.52)
  for(const k of [-1,1]){
    const x=k*.171
    b.box(band,x,-.05,-.222,.074,.195,.168,.029)
    b.box(teal,x,.002,-.221,.076,.129,.168,.019)
    b.box(black,x,.057,-.223,.08,.019,.174,.009)
    b.tube(steel,[x,.06,-.22],[x,.154,-.22],.042,.042,19)
    b.tube(band,[x,.153,-.22],[x,.166,-.22],.042,.032,19)
    b.tube(accent,[x,.166,-.22],[x,.186,-.22],.026,.026,19)
    b.box(band,k*.106,.048,-.347,.024,.215,.015,.005)
    b.tube(band,[k*.106,.14,-.347],[k*.106,.225,-.308],.012,.012)
    buckle(b,k*.106,.088,-.354)
    b.box(accent,k*.105,.047,-.36,.016,.035,.007)
    b.tube(band,[k*.121,-.16,-.288],[k*.105,-.038,-.35],.013,.013)
    b.tube(teal,[k*.146,.043,-.273],[k*.171,.017,-.304],.011,.011)
    const pts:V[]=[[k*.061,.054,-.35],[-k*.061,.018,-.357],[k*.061,-.029,-.36],[-k*.061,-.075,-.358]]
    for(let i=1;i<pts.length;i++)b.tube(band,pts[i-1],pts[i],.004,.004)
    for(const pt of pts)b.oval(light,...pt,.006,.006,.004)
  }
  b.box(black,0,.184,-.334,.103,.046,.01,.004)
  b.text('NCU',0,.184,-.341,.027,light,-1)
  // The rolled mat spans the full width, including visible compression straps and spiral foam edges.
  b.tube(0xb96e2e,[-.209,.297,-.234],[.209,.297,-.234],.064,.064,28)
  b.tube(accent,[-.205,.297,-.234],[.205,.297,-.234],.065,.065,28)
  for(const k of [-1,1]){
    b.tube(band,[k*.101,.297,-.234],[k*.129,.297,-.234],.067,.067,28)
    b.box(black,k*.115,.292,-.303,.029,.045,.02,.004)
    for(let i=0;i<57;i++){
      const at=(i:number):V=>[k*.21,.297+(.004+i*.00094)*Math.cos(i*.346),-.234+(.004+i*.00094)*Math.sin(i*.346)]
      b.tube(accent,at(i),at(i+1),.003,.003,5)
    }
  }
  b.box(band,0,-.137,-.333,.206,.043,.025,.009)
  b.box(light,0,-.135,-.348,.139,.008,.005)
}

export function packs(b:Kit,id:number){
  b.fabric=true
  harness(b,id)
  if(id===1)canvasRoll(b)
  else if(id===2)delivery(b)
  else mountain(b)
}

