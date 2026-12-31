#!/usr/bin/env python3
"""Happy New Year clip. deps: numpy, pillow, ffmpeg.  Usage: python new_year.py [--preview]"""
import sys, math, random, subprocess, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

W,H,FPS,DUR = 3840,2160,30,13.0
INK,PAPER,ACCENT,MUTED = (18,16,12),(247,245,240),(228,87,46),(150,143,132)
PALETTE=[ACCENT,PAPER,(255,190,70),(255,138,101),(94,196,182),(236,110,150)]
random.seed(2027)

def font(sz,bold=True):
    for p in ["/usr/share/fonts/truetype/google-fonts/Poppins-%s.ttf"%("Bold" if bold else "Regular"),
              "/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf"%("-Bold" if bold else "")]:
        if os.path.exists(p): return ImageFont.truetype(p,sz)
    return ImageFont.load_default(sz)

clamp=lambda x:max(0.0,min(1.0,x))
ease=lambda x:1-(1-clamp(x))**3
def back(x):
    x=clamp(x)-1; return 1+2.7*x**3+1.7*x**2

def put(img,spr,cx,cy,a=1.0):
    x,y=int(cx-spr.width/2),int(cy-spr.height/2)
    if x>=W or y>=H or x+spr.width<=0 or y+spr.height<=0 or a<=0: return
    if a<1:
        spr=spr.copy(); spr.putalpha(spr.getchannel("A").point(lambda v:int(v*a)))
    img.alpha_composite(spr,(max(x,0),max(y,0)),(max(-x,0),max(-y,0)))

# ---------- background ----------
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
g=np.clip(1-np.hypot((xx-W/2)/W,(yy-H*.45)/H)*1.6,0,1)[...,None]
noise=np.random.default_rng(1).normal(0,1.2,(H,W,1))
BG=Image.fromarray(np.clip(np.array(INK)+g*np.array([22,15,10])+noise,0,255).astype(np.uint8)).convert("RGBA")
del yy,xx,g,noise

# ---------- balloons (shaded, glossy) ----------
def balloon(color,r):
    w,h=int(r*2.2),int(r*2.8)
    y,x=np.mgrid[0:h,0:w].astype(np.float32)
    nx=(x-w/2)/r; ny=(y-r*1.3)/(r*1.22)
    nx=nx/(1-0.13*np.clip(ny,0,1))          # taper toward the knot
    d=np.sqrt(nx*nx+ny*ny); nz=np.sqrt(np.clip(1-d*d,0,1))
    lit=np.clip(-.45*nx-.55*ny+.70*nz,0,1)
    spec=np.exp(-(((nx+.38)/.20)**2+((ny+.45)/.27)**2))
    rim=np.clip(d-.6,0,1)*np.clip(nx+ny,0,1)
    rgb=np.array(color,np.float32)*(.28+.82*lit)[...,None]+255*(.75*spec+.45*rim)[...,None]
    a=np.clip((1-d)*r,0,1)*245
    im=Image.fromarray(np.dstack([np.clip(rgb,0,255),a]).astype(np.uint8),"RGBA")
    k=r*1.3+r*1.22
    ImageDraw.Draw(im).polygon([(w/2,k-4),(w/2-r*.1,k+r*.14),(w/2+r*.1,k+r*.14)],fill=color+(255,))
    return im

BALLOONS=[]
def add_balloon(x,r,t0,speed,blur=0):
    s=balloon(random.choice([ACCENT,ACCENT,(255,180,60),PAPER,(94,196,182),(236,110,150)]),r)
    if blur: s=s.filter(ImageFilter.GaussianBlur(blur))
    BALLOONS.append((x,r,t0,speed,blur,s,random.random()*6.28))
for i in range(12):   # far, soft
    add_balloon(random.uniform(.03,.97)*W,random.randint(70,110),random.uniform(-4,5),random.uniform(170,230),5)
for i,x in enumerate([.07,.17,.29,.72,.84,.93,.12,.89,.50,.23,.78]):
    add_balloon(x*W,random.randint(150,220),.1+i*.22 if i<6 else 2+(i-6)*1.5,random.uniform(360,480))

def draw_balloons(img,t,near,dim):
    d=ImageDraw.Draw(img)
    for x,r,t0,v,blur,s,ph in BALLOONS:
        if (blur==0)!=near or t<t0: continue
        cy=H+r*1.6-v*(t-t0); cx=x+math.sin(t*1.3+ph)*r*.35
        if cy<-r*6: continue
        if not blur:
            top=cy+s.height/2-r*.1
            pts=[(cx+math.sin(k*.55-t*3+ph)*k*2.6,top+k*r*.13) for k in range(18)]
            d.line(pts,fill=tuple(int(c*dim) for c in MUTED),width=4,joint="curve")
        put(img,s,cx,cy,(.45 if blur else 1)*dim)

# ---------- confetti (drag, gravity, flutter) ----------
def chip(color,w,h,rot,flip):
    fw=max(3,int(w*abs(math.cos(flip))))
    shade=1.0 if math.cos(flip)>=0 else .62
    im=Image.new("RGBA",(fw*3,h*3),tuple(int(c*shade) for c in color)+(255,))
    return im.rotate(rot,expand=True,resample=Image.BICUBIC).reduce(3)
CACHE={}
def sprite(c,size,rot,flip):
    k=(c,size,int(rot//15)%24,int(flip/(math.pi/8))%16)
    if k not in CACHE: CACHE[k]=chip(PALETTE[c],size[0],size[1],k[2]*15,k[3]*math.pi/8)
    return CACHE[k]

CONF=[]
def emit(n,t0,x,y,ang,spread,v0,v1):
    for _ in range(n):
        a=math.radians(ang+random.uniform(-spread,spread)); v=random.uniform(v0,v1)
        CONF.append(dict(t0=t0+random.random()*.15,x=x,y=y,vx=math.cos(a)*v,vy=-math.sin(a)*v,
          c=random.randrange(len(PALETTE)),s=random.choice([(24,40),(30,52),(18,60),(34,34)]),
          r=random.uniform(0,360),vr=random.uniform(-260,260),f=random.uniform(0,6),vf=random.uniform(4,11),
          term=random.uniform(230,430)))
for t0,n in [(.25,230),(1.9,150),(9.2,120)]:      # corner cannons
    emit(n,t0,0,H,58,22,1500,5200); emit(n,t0,W,H,122,22,1500,5200)
for i in range(340):                              # steady rain
    emit(1,random.uniform(.5,11),random.uniform(0,W),-60,-90,30,50,250)

def draw_confetti(img,t,dim):
    k=1.9
    for p in CONF:
        a=t-p["t0"]
        if a<0: continue
        e=(1-math.exp(-k*a))/k
        x=p["x"]+p["vx"]*e+math.sin(a*2.6+p["f"])*45*min(a,1)
        y=p["y"]+p["vy"]*e+p["term"]*(a-e)
        if y>H+80: continue
        put(img,sprite(p["c"],p["s"],p["r"]+p["vr"]*a,p["f"]+p["vf"]*a),x,y,dim)

# ---------- fireworks (quarter-res glow layer) ----------
FW=[]
for t0,x,y,c in [(.6,.2,.24,2),(1.3,.8,.2,0),(2.4,.55,.14,4),(3.1,.12,.4,5),(3.7,.88,.38,2),(9.6,.82,.2,0),(10.7,.9,.62,2),(11.5,.74,.3,4)]:
    FW.append((t0,x*W/4,y*H/4,PALETTE[c],[(random.uniform(0,6.283),random.uniform(.35,1)**.5*520) for _ in range(150)]))

def fireworks(img,t,dim):
    lay=Image.new("RGB",(W//4,H//4)); d=ImageDraw.Draw(lay); live=False
    for t0,x,y,col,parts in FW:
        a=t-t0
        if not 0<a<1.7: continue
        live=True
        def pos(ang,v,a):
            e=(1-math.exp(-2.6*a))/2.6
            return x+math.cos(ang)*v*e, y+math.sin(ang)*v*e+35*a*a
        for ang,v in parts:
            for j in range(5):
                aa=a-j*.035
                if aa<=0: break
                f=clamp(1-a/1.7)**1.3*(1-j/5)*dim
                d.line([pos(ang,v,aa),pos(ang,v,max(0,aa-.035))],fill=tuple(int(c*f) for c in col),width=2)
    if not live: return img
    lay=ImageChops.add(lay,lay.filter(ImageFilter.GaussianBlur(7)))
    return ImageChops.screen(img.convert("RGB"),lay.resize((W,H),Image.BILINEAR)).convert("RGBA")

# ---------- title ----------
def glyph(ch,f,color):
    l,t,r,b=f.getbbox(ch); asc,desc=f.getmetrics(); p=60
    im=Image.new("RGBA",(int(f.getlength(ch))+2*p,asc+desc+2*p))
    ImageDraw.Draw(im).text((p,p),ch,font=f,fill=color+(255,))
    sh=Image.new("RGBA",im.size,(0,0,0,0)); sh.putalpha(im.getchannel("A").filter(ImageFilter.GaussianBlur(20)))
    sh.alpha_composite(im); return sh
LETTERS=[]
for text,sz,cy,col,start in [("HAPPY NEW YEAR",290,H*.33,PAPER,.5),("2027",780,H*.60,ACCENT,1.45)]:
    f=font(sz); x=(W-f.getlength(text))/2
    for i,ch in enumerate(text):
        adv=f.getlength(ch)
        if ch!=" ": LETTERS.append((glyph(ch,f,col),x+adv/2,cy,start+i*(.055 if sz<500 else .13)))
        x+=adv

def title(img,t):
    out=ease((t-4.9)/.5)
    if out>=1: return
    for g,x,y,t0 in LETTERS:
        a=(t-t0)/.55
        if a<=0: continue
        s=max(.05,back(a))
        spr=g if a>=1 else g.resize((max(1,int(g.width*s)),max(1,int(g.height*s))),Image.BICUBIC)
        bob=math.sin(t*3+x/260)*9*clamp(a-1)
        put(img,spr,x,y+bob-out*260,clamp(a*3)*(1-out))

# ---------- cards ----------
def card_oss():
    im=Image.new("RGBA",(2100,1620)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((0,0,2099,1619),36,fill=(27,24,19,242),outline=PAPER+(255,),width=8)
    d.rectangle((40,70,58,1550),fill=ACCENT)
    d.text((150,120),"Powered by open source",font=font(130),fill=PAPER)
    for i,s in enumerate(["NVIDIA DGX Spark","Qwen3.8 Flash Next FP4 (local)","DeepSeek Harness","FFmpeg 9.0",
                          "HyperFrames 0.8.3","WhisperX 3.8.6","Node 26.5.0","Python + NumPy + Pillow"]):
        d.text((150,400+i*140),s,font=font(92,False),fill=PAPER)
    return im
def card_connect():
    im=Image.new("RGBA",(2100,1940)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((0,0,2099,1939),36,fill=(27,24,19,242),outline=PAPER+(255,),width=8)
    d.rectangle((40,70,58,1870),fill=ACCENT)
    d.text((150,100),"C O N N E C T",font=font(84),fill=ACCENT)
    y=280
    for label,vals in [("like and subscribe",["AI for the Working Data Engineer","@snudurupati"]),("linkedin",["in/snudurupati"]),
                       ("x",["@srnudurupati"]),("github",["github.com/snudurupati"]),("blog",["nudurupati.co/"])]:
        d.text((150,y),label,font=font(68,False),fill=MUTED); y+=92
        for v in vals: d.text((150,y),v,font=font(96),fill=PAPER); y+=130
        y+=56
    return im
CARDS=[(card_oss(),5.2,8.6),(card_connect(),8.9,99)]

def frame(t):
    img=BG.copy()
    dim=1-.55*ease((t-5.0)/.6)          # calm the party behind the cards
    img=fireworks(img,t,dim)
    draw_balloons(img,t,False,dim)
    draw_confetti(img,t,dim)
    draw_balloons(img,t,True,dim)
    title(img,t)
    for c,a,b in CARDS:
        i=ease((t-a)/.6); o=ease((t-b)/.35)
        if i>0 and o<1: put(img,c,W/2,H/2+(1-i)*180-o*120,i*(1-o))
    return img.convert("RGB")

if "--preview" in sys.argv:
    sheet=Image.new("RGB",(1920,1620))
    for n,t in enumerate([.6,1.5,2.6,4.2,7.5,12]):
        sheet.paste(frame(t).resize((960,540)),((n%2)*960,(n//2)*540))
    sheet.save("preview.png")
else:
    ff=subprocess.Popen(["ffmpeg","-y","-v","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
        "-c:v","libx264","-preset","veryfast","-crf","18","-pix_fmt","yuv420p","-movflags","+faststart","happy_new_year_2027.mp4"],stdin=subprocess.PIPE)
    for i in range(int(DUR*FPS)): ff.stdin.write(frame(i/FPS).tobytes())
    ff.stdin.close(); sys.exit(ff.wait())
