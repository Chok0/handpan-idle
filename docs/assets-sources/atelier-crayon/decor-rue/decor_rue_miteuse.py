"""Décor « Rue miteuse » au format jeu : 1440 x 2340 unités (= téléphone 1080 x 2340 à 3x + 180 de débord de chaque côté).
Trait du décor en gris chaud, plus fin que celui du pan ; plaque réduite et en partie hors cadre ; zone du pan gardée calme."""
import json, math, random, re, os, colorsys
MODE=os.environ.get('MODE','B')
rnd=random.Random(7); U=rnd.uniform
W,H=1440,2340
BASE=1430                                   # pied du mur (~61 % de la hauteur)
base=lambda x:BASE-0.022*x
LN="#5a524b"; LO=.82                        # trait du décor : gris chaud
LW=3.4                                      # ~1.1 px CSS à l'écran
PAL={"brique":dict(base="#ecd3c2",t1="#cf9f86",t2="#9c6551",t3="#5e3427"),
     "bitume":dict(base="#e0dbd4",t1="#b3ada5",t2="#817a72",t3="#4c4741"),   # gris légèrement chaud
     "fonte":dict(base="#b8bcc0",t1="#8e949a",t2="#5f666d",t3="#343a40")}
def adj(h,ds,dl):
    r,g,b=(int(h[i:i+2],16)/255 for i in (1,3,5)); hh,l,ss=colorsys.rgb_to_hls(r,g,b)
    r,g,b=colorsys.hls_to_rgb(hh,max(0,min(1,l+dl)),max(0,min(1,ss*(1+ds))))
    return "#%02x%02x%02x"%tuple(round(v*255) for v in (r,g,b))
if MODE=="B":
    for p in PAL.values():
        for k in p: p[k]=adj(p[k],.18,-.07)
K=.9                                        # contraste du feutre du décor -10 %
def P(pts): return "M"+" L".join(f"{x:.1f} {y:.1f}" for x,y in pts)
def taper(pts,w,gel=False):
    n=len(pts)-1;L=[];R=[]
    for k,(x,y) in enumerate(pts):
        a=pts[max(0,k-1)];b=pts[min(n,k+1)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;dx/=l;dy/=l;f=k/n
        h=(w/2*(math.sin(math.pi*f/(2*.38)) if f<.38 else max(.08,1-(f-.38)/.62)**.8)) if gel else w/2*((.35 if w<25 else .1)+(.65 if w<25 else .9)*min(1,math.sin(math.pi*f)*(2.2 if w<25 else 1.6)))
        L.append((x-dy*h,y+dx*h));R.append((x+dy*h,y-dx*h))
    return P(L+R[::-1])+"Z"
def line(x0,y0,x1,y1,n=40,wob=1.2,bow=0):
    pts=[];ph=U(0,6)
    for k in range(n+1):
        f=k/n;x=x0+(x1-x0)*f;y=y0+(y1-y0)*f;nx,ny=-(y1-y0),(x1-x0);l=math.hypot(nx,ny) or 1
        o=wob*math.sin(f*5+ph)+bow*math.sin(math.pi*f);pts.append((x+nx/l*o,y+ny/l*o))
    return pts
def felt(pts,col,w,op=.42):
    return f'<path d="{taper(pts,w)}" fill="{col}" fill-opacity="{op*K:.2f}" style="mix-blend-mode:multiply"/>'
def arc(cx,cy,rx,ry,a0,a1,n=30):
    return [(cx+rx*math.cos(math.radians(a0+(a1-a0)*k/n)),cy+ry*math.sin(math.radians(a0+(a1-a0)*k/n))) for k in range(n+1)]
def pen(pts,w=LW,op=LO):
    q=[(x+U(-1.5,1.5),y+U(-1.2,1.2)) for x,y in pts]
    return f'<path d="{P(pts)}" fill="none" stroke="{LN}" stroke-width="{w:.2f}" stroke-opacity="{op}" stroke-linecap="round" stroke-linejoin="round"/><path d="{P(q)}" fill="none" stroke="{LN}" stroke-width="{w*.5:.2f}" stroke-opacity=".35" stroke-linecap="round"/>'
B,G,F=PAL["brique"],PAL["bitume"],PAL["fonte"]
# ---------- briques : 135 x 58 unités (≈ 45 x 19 px à l'écran) ----------
BW,RH=135,58; rows=int(BASE//RH)+1
def rowy(k,x): return base(x)-(rows-k)*RH
bricks=[];T=[];S=[]
for k in range(rows):
    off=U(0,60)+(BW/2 if k%2 else 0); x=-off
    while x<W: L=BW+U(-14,14); bricks.append((k,x,x+L)); x+=L
for k in range(rows+1):
    x=-5
    while x<W:
        x1=min(W+5,x+U(200,420)); T.append(pen(line(x,rowy(k,x)+U(-1.5,1.5),x1,rowy(k,x1)+U(-1.5,1.5),wob=1.2,bow=U(-2,2)),LW*(1.5 if k==rows else U(.85,1.1))))
        x=x1+U(-6,12) if x1<W+5 else W+99
for (k,x0,x1) in bricks:
    if x0>0 and rowy(k+1,x0)>0: T.append(pen(line(x0+U(-2,2),rowy(k,x0)+U(0,3),x0+U(-3,3),rowy(k+1,x0)-U(0,3),n=6,wob=.8),LW*U(.8,1)))
# ---------- couleur ----------
C=[f'<path d="{P([(0,0),(W,0),(W,base(W)),(0,base(0))])}Z" fill="{B["base"]}"/><path d="{P([(0,base(0)),(W,base(W)),(W,H),(0,H)])}Z" fill="{G["base"]}"/>']
for (k,x0,x1) in bricks:
    ya,yb=rowy(k,x0),rowy(k+1,x0)
    if yb<0: continue
    if U(0,1)<.3:
        cid=f"b{k}_{int(x0)}"
        S.append(f'<clipPath id="{cid}"><rect x="{x0+2:.1f}" y="{ya+2:.1f}" width="{x1-x0-4:.1f}" height="{yb-ya-4:.1f}"/></clipPath><g clip-path="url(#{cid})">'+felt(line(x0-U(10,30),(ya+yb)/2,x1+U(-25,25),(ya+yb)/2+U(-3,3),n=30,wob=.6),B["t1"],yb-ya+6,.34)+'</g>')
for k in range(rows):
    x=-5
    while x<W:
        x1=min(W+5,x+U(200,380)); S.append(felt(line(x,rowy(k,x)+6,x1,rowy(k,x1)+6,wob=.6),B["t2"],8,.36)); x=x1+U(10,40) if x1<W+5 else W+99
for (k,x0,x1) in bricks:
    if x0>0 and rowy(k+1,x0)>0: S.append(felt(line(x0+5,rowy(k,x0)+5,x0+5,rowy(k+1,x0)-5,n=6,wob=.4),B["t2"],6,.3))
def band(yo,w,op,col,up=True,lo=300,hi=520):
    x=-30
    while x<W:
        x1=min(W+30,x+U(lo,hi)); d=-yo if up else yo
        S.append(felt(line(x,base(x)+d,x1,base(x1)+d,wob=1.5),col,w,op)); x=x1-U(20,60) if x1<W+30 else W+99
for yo,w,op,c in ((150,90,.38,"t1"),(85,70,.4,"t1"),(40,44,.45,"t2"),(13,16,.5,"t3")): band(yo,w,op,B[c])
for yo,w,op,c in ((14,32,.5,"t3"),(38,50,.42,"t2"),(90,90,.36,"t1"),(170,90,.22,"t1")): band(yo,w,op,G[c],up=False)
for _ in range(10):
    y=U(base(0)+260,H-40); x=U(-60,W-400); L=U(380,760)
    S.append(felt(line(x,y,x+L,y+L*.03,wob=2),G["t1"],U(18,30),.2))
# ---------- plaque d'égout : réduite, en bas à gauche, en partie hors cadre ----------
cx,cy,rx,ry=285,1995,345,199
C.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{F["base"]}"/>')
for r,(a0,a1),c,w,op in ((.86,(-20,150),"t1",24,.42),(.72,(0,120),"t1",20,.35),(.95,(-10,140),"t2",10,.5),(.99,(0,120),"t3",6,.55)):
    S.append(felt(arc(cx,cy,rx*r,ry*r,a0+U(-8,8),a1+U(-8,8)),F[c],w,op))
S.append(felt(arc(cx+4,cy+5,rx*1.04,ry*1.06,10,160),G["t2"],10,.4))
def ell(rx_,ry_,a0=0,a1=360,n=90): return [(cx+rx_*math.cos(math.radians(a0+(a1-a0)*q/n)),cy+ry_*math.sin(math.radians(a0+(a1-a0)*q/n))) for q in range(n+1)]
mh=pen(ell(rx,ry,-3,363),LW*1.2)+pen(ell(rx*.86,ry*.85,-2,362),LW*.9)
for t in range(0,360,10):
    tt=math.radians(t); mh+=pen([(cx+rx*.89*math.cos(tt),cy+ry*.89*math.sin(tt)),(cx+rx*.955*math.cos(tt),cy+ry*.955*math.sin(tt))],LW*.6,.6)
lat="".join(pen(line(cx+j*36-fam*280,cy-170,cx+j*36+fam*280,cy+170,n=16,wob=.6),LW*.6,.6) for fam in (1,-1) for j in range(-10,11))
mh+=f'<clipPath id="mhin"><ellipse cx="{cx}" cy="{cy}" rx="{rx*.84:.1f}" ry="{ry*.83:.1f}"/></clipPath><g clip-path="url(#mhin)">{lat}</g>'
mh+=f'<ellipse cx="{cx}" cy="{cy}" rx="52" ry="30" fill="{F["t1"]}"/>'+pen(ell(52,30,0,360,40),LW*.8)+f'<rect x="{cx-24}" y="{cy-6}" width="48" height="12" rx="6" fill="{LN}"/>'
# ---------- tag (ton dessin, retracé lisse) : réduit et placé haut-gauche, hors de la zone du pan ----------
TAG=json.load(open("tag_paths.json"))
tag=f'<g transform="translate(60 175) scale(1.6)"><filter id="spray" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3.2"/></filter><path d="{" ".join(TAG)}" fill="#1f2a27" fill-rule="evenodd" fill-opacity=".28" filter="url(#spray)"/><path d="{" ".join(TAG)}" fill="#1f2a27" fill-rule="evenodd" fill-opacity=".92"/></g>'
# ---------- herbe ----------
gx,gy=1180,base(1180)+4; grass=""
for i in range(11):
    a=math.radians(-150+i*10.5+U(-6,6)); L=U(42,92); bend=U(-.35,.35); pts=[]
    for kk in range(16):
        f=kk/15; aa=a+bend*f*f; pts.append((gx+math.cos(aa)*L*f+(i-5)*1.8, gy+math.sin(aa)*L*f))
    grass+=f'<path d="{taper(pts,U(8,11),True)}" fill="{"#3f6a2c" if i%3==0 else "#6f9a45"}"/><path d="{P(pts)}" fill="none" stroke="{LN}" stroke-width="1.4" stroke-opacity=".5"/>'
# ---------- détritus de ton dessin (repris de la trace), sur le sol ----------
keep=json.load(open("scene_keep.json")); det=""
def bb(d):
    v=list(map(float,re.findall(r'-?\d+\.?\d*',d)));xs,ys=v[0::2],v[1::2];return min(xs),min(ys),max(xs),max(ys)
paper=[]
for d in keep:
    x0,y0,x1,y1=bb(d)
    if 80<x0<150 and 800<y0<860: paper.append(d); continue          # papier froissé : traité à part
    if 700<x0<715 and 775<y0<790: continue                          # mégot (le vrai) : redessiné
    if y0>720 and (x1-x0)<80 and (y1-y0)<80 and not (((x0-237)/170)**2+((y0-1122)/105)**2<1): det+=f'<path d="{d}"/>'
det=f'<g transform="translate(250 {base(0)-560}) scale(1.15)" fill="{LN}" fill-opacity=".9">{det}</g>'
# papier froissé : remonté, colorisé (blanc cassé + ombre au feutre)
def hull(pts):
    pts=sorted(set(pts))
    def cr(o,a,b): return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo=[];up=[]
    for p in pts:
        while len(lo)>=2 and cr(lo[-2],lo[-1],p)<=0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up)>=2 and cr(up[-2],up[-1],p)<=0: up.pop()
        up.append(p)
    return lo[:-1]+up[:-1]
pp=[]
for d in paper:
    v=list(map(float,re.findall(r'-?\d+\.?\d*',d))); pp+=list(zip(v[0::2],v[1::2]))
hp=hull(pp); ps=1.45; px,py=277,1555
tr=f"translate({px-113*ps:.1f} {py-831*ps:.1f}) scale({ps})"
PAPER=("#f2efe8" if MODE=="A" else "#f6f3ec")
pap=f'<g transform="{tr}"><path d="{P(hp)}Z" fill="{PAPER}"/></g>'
S.append(f'<g transform="{tr}">'+felt([(x,y) for x,y in hull(pp)][len(hp)//3:len(hp)//3*2+1],G["t1"],7,.45)+'</g>')
S.append(felt(line(px-30,py+40,px+44,py+44,n=10,wob=.6),G["t2"],10,.4))      # ombre au sol
papl=f'<g transform="{tr}" fill="{LN}" fill-opacity=".9">{"".join(f'<path d="{d}"/>' for d in paper)}</g>'
# mégot : écrasé et tordu (ligne médiane brisée, largeur irrégulière, bout froissé)
mx,my=1080,1787
MEG=.6                                                                            # taille du mégot (1 = livraison du 2026-12-09)
mid=[(-34,14),(-20,6),(-8,1),(2,-4),(10,-12),(17,-22),(25,-27),(33,-34)]      # coudé vers le haut
mid=[(mx+x*1.35*MEG,my+y*1.35*MEG) for x,y in mid]
wid=[w*MEG for w in (18,19,18,13,15,11,14,10)]                                    # écrasé : pincé puis aplati
def side(sg):
    out=[]
    for i,(x,y) in enumerate(mid):
        a_=mid[max(0,i-1)];b_=mid[min(len(mid)-1,i+1)];dx,dy=b_[0]-a_[0],b_[1]-a_[1];l=math.hypot(dx,dy) or 1
        h=wid[i]/2+U(-1.2,1.2)*MEG; out.append((x-dy/l*h*sg,y+dx/l*h*sg))
    return out
Ls,Rs=side(1),side(-1)
def seg(i0,i1): return P(Ls[i0:i1+1]+Rs[i0:i1+1][::-1])+"Z"
meg=f'<path d="{seg(0,2)}" fill="#d49a55"/><path d="{seg(2,6)}" fill="#f2eee6"/><path d="{seg(6,7)}" fill="#5f5953"/>'
S.append(felt(Rs[:3],"#9c6a3a",5*MEG,.5)); S.append(felt(Rs[2:7],G["t1"],5*MEG,.45))
S.append(felt([(x+8*MEG,y+10*MEG) for x,y in Rs],G["t2"],7*MEG,.38))            # ombre au sol
megl=pen(Ls+Rs[::-1]+[Ls[0]],LW*.8)+pen([Ls[2],Rs[2]],LW*.6)+pen([Ls[4],(mid[4][0]+U(-2,2)*MEG,mid[4][1])],LW*.5,.6)
for k in range(4):
    x,y=mid[k%3]; megl+=f'<circle cx="{x+U(-4,4)*MEG:.1f}" cy="{y+U(-3,3)*MEG:.1f}" r="{1.7*max(MEG,.75):.2f}" fill="#8a5a2b"/>'
megl+=f'<circle cx="{mid[-1][0]+3*MEG:.1f}" cy="{mid[-1][1]-2*MEG:.1f}" r="{3*max(MEG,.75):.2f}" fill="#3a3632" fill-opacity=".8"/>'     # braise éteinte
C.append(pap+meg)
# ---------- rehauts ----------
Hh=[]
def gel(pts,w,op=.9): Hh.append(f'<path d="{taper(pts,w,True)}" fill="#fff" fill-opacity="{op}"/>')
gel(arc(cx,cy,rx*.97,ry*.95,195,250,14),3.4)
for (k,x0,x1) in bricks[::6]:
    if x0>0 and x1<W and rowy(k,x0)>0: gel(line(x0+8,rowy(k,x0)+5,x0+8+U(20,40),rowy(k,x0)+5,n=6,wob=.3),2.4,.7)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs><filter id="tex" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="pigment"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="20" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.3 1.04" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>
<clipPath id="cadre"><rect width="{W}" height="{H}"/></clipPath></defs>
<g clip-path="url(#cadre)">
<g id="couleur" inkscape:groupmode="layer" inkscape:label="Couleur" filter="url(#pigment)">{"".join(C)}</g>
<g id="feutre" inkscape:groupmode="layer" inkscape:label="Feutre" filter="url(#pigment)"><g style="isolation:isolate">{"".join(S)}</g></g>
<g id="trait" inkscape:groupmode="layer" inkscape:label="Trait" filter="url(#tex)">{"".join(T)}{mh}{det}{papl}{megl}</g>
<g id="tag" inkscape:groupmode="layer" inkscape:label="Tag">{tag}</g>
<g id="herbe" inkscape:groupmode="layer" inkscape:label="Herbe">{grass}</g>
<g id="rehauts" inkscape:groupmode="layer" inkscape:label="Rehauts">{"".join(Hh)}</g>
</g></svg>'''
open(f"decor_rue_miteuse_jeu{"_B" if MODE=="B" else ""}.svg","w").write(svg)
print("ok")
