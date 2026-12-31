# Reproduce local terrain samples used as visual reference for Zhongli After Hours.
# Source: Taiwan MOI, 2026 20 m DTM, Taoyuan county tiles 96224017 and 96224018.
# https://data.gov.tw/dataset/178729  |  https://data.gov.tw/license
# Approximate reference points checked against © OpenStreetMap contributors.
# https://www.openstreetmap.org/copyright
# No GIS dependency required; execute python sample.py in this directory.
from pathlib import Path
from urllib.request import urlopen
import csv
from urllib.parse import quote
url="https://www.tgos.tw/MDE/VirtualDir_TC/Product/6c64edb5-09e8-4d5a-8a15-ea5a77440d48/"+quote('分幅_桃園市20MDEM(2026).zip')
if not Path("taoyuan.zip").is_file():
    with urlopen(url,timeout=45) as r: Path('taoyuan.zip').write_bytes(r.read())

# Geographic to EPSG:3826 (TWD97 / TM2 zone 121), GRS80.
import math,zipfile
from math import sin, cos, tan, sqrt
def project(lat,lon):
    phi=math.radians(lat)
    L=math.radians(lon-121.)
    a=6378137.
    e=1-(1-1/298.257222101)**2
    ep=e/(1-e); k=.9999
    T=tan(phi)**2;A=L*cos(phi);C=ep*cos(phi)**2
    nm=a/sqrt(1-e*sin(phi)**2)
    M=a*((1-e/4-3*e**2/64-5*e**3/256)*phi-(3*e/8+3*e**2/32+45*e**3/1024)*sin(2*phi)+(15*e**2/256+45*e**3/1024)*sin(4*phi)-35*e**3/3072*sin(6*phi))
    x=250000.+k*nm*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120)
    y=k*(M+nm*tan(phi)*(A**2/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720))
    return x,y
X,Y=project(24.96822,121.19658)
f=zipfile.ZipFile('taoyuan.zip')
dem={}
for n in f.namelist():
    if not n.endswith('.hdr'):continue
    h=f.read(n).decode('big5',errors='ignore').splitlines()
    x,y=map(float,h[10:12])
    if n in ('96224017dem.hdr','96224018dem.hdr'):
        for a,b,z in map(bytes.split,f.read(n[:-3]+'grd').splitlines()):dem[int(a),int(b)]=float(z)
def alt(x,y):
    i,j=int(x//20)*20,int(y//20)*20
    a,b=(x-i)/20,(y-j)/20
    return sum(dem.get((i+20*u,j+20*v),-999.)*(a if u else 1-a)*(b if v else 1-b) for u in [0,1] for v in [0,1])

points=[
 ("中大路東段",24.96824,121.1999), ("中大路公車站",24.96826,121.19781),
 ("正門分流",24.96828,121.19658), ("圓環東北",24.96857,121.19640),
 ("圓環北側",24.96902,121.19615), ("圓環西北",24.9688,121.19584),
 ("圓環西側",24.96830,121.19582), ("行政大樓前路口",24.96828,121.19545),
 ("行政大樓",24.9683,121.19505), ("大講堂",24.96720,121.19589),
 ("總圖書館",24.96832,121.19426), ("第二行政中心",24.96834,121.19356),
 ("大禮堂",24.96829,121.19238), ("工程一館",24.96744,121.19262),
 ("工程五館",24.96703,121.18738), ("男三舍",24.96565,121.19333),
 ("松苑餐廳",24.96709,121.19068), ("科學四館",24.97134,121.19180),
 ("中大湖畔",24.97058,121.19077), ("依仁堂",24.96823,121.19083),
 ("田徑場",24.96870,121.18978), ("大草坪",24.9694,121.19193),
]
with open('ncu-dtm-reference.csv','w',newline='',encoding='utf-8-sig') as out:
    w=csv.writer(out)
    w.writerow(['point','latitude','longitude','TWD97_E_m','TWD97_N_m','TWVD2001_m_approx'])
    for p,lat,lon in points:
        e,n=project(lat,lon)
        h=alt(e,n)
        assert 90<h<160
        w.writerow([p,lat,lon,round(e),round(n),round(h,1)])
print('saved ncu-dtm-reference.csv')

