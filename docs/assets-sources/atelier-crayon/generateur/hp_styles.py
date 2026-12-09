"""Handpan dessiné par code — structure fixe (relevé du croquis), styles + chaos réglables."""
import math, random

C=(790,1020); R0=640
NOTES=[(565,570,130,60),(900,515,115,45),(1165,665,80,35),(325,875,140,55),(1300,920,75,30),
       (380,1280,140,65),(1255,1215,80,35),(690,1470,115,55),(1045,1440,90,40)]
DING=(820,1020,200,255,92,120)

STYLES={
 "crayon":   dict(bg="#ece8df", ink="#2e2c29", passes=4, w=1.3, chaos=1.0, hatch="diag", wash=None, guides=True,  grain=.10, disp=1.8, label="Crayon organique"),
 "encre":    dict(bg="#f3efe6", ink="#14181c", passes=1, w=2.4, chaos=.6,  hatch=None,   wash="#d9cdb4", guides=False, grain=.06, disp=.7, label="Encre, ligne claire"),
 "gravure":  dict(bg="#efe9dc", ink="#1b1712", passes=2, w=1.1, chaos=.5,  hatch="cross", wash=None, guides=False, grain=.08, disp=.6, label="Gravure"),
 "blueprint":dict(bg="#1f4e79", ink="#e8f1fb", passes=2, w=1.0, chaos=.35, hatch=None,   wash=None, guides="full", grain=.07, disp=.5, label="Blueprint atelier"),
 "lavis":    dict(bg="#f1ece2", ink="#3a3631", passes=2, w=.9,  chaos=.9,  hatch=None,   wash="#8a9aa6", guides=False, grain=.12, disp=1.2, label="Lavis"),
 "craie":    dict(bg="#24211e", ink="#ece4d4", passes=4, w=1.4, chaos=1.2, hatch="diag", wash=None, guides=True,  grain=.14, disp=2.4, label="Craie sur papier sombre"),
}

class Pen:
    def __init__(s,seed): s.r=random.Random(seed)
    def u(s,a,b): return s.r.uniform(a,b)

def stroke_loop(p,cx,cy,rx,ry,rot,amp,col,w,op,seg=8,lo=.82):
    """Un passage de crayon : ouvert ou en dépassement, rayon bruité, pression variable."""
    a0=p.u(0,2*math.pi); span=2*math.pi*p.u(lo,1.12)
    ph=[p.u(0,6.3) for _ in range(4)]; k=[p.u(.4,1) for _ in range(4)]
    drift=p.u(-1,1)*amp*.8           # spirale légère : le trait ne se referme pas pile
    n=max(40,int((rx+ry)*0.5)); pts=[]
    for i in range(n+1):
        f=i/n; t=a0+span*f
        d=sum(k[j]*math.sin((j+2)*t+ph[j]) for j in range(4))/4*amp + drift*f
        x=(rx+d)*math.cos(t); y=(ry+d)*math.sin(t)
        pts.append((cx+x*math.cos(rot)-y*math.sin(rot), cy+x*math.sin(rot)+y*math.cos(rot)))
    out=[]; pph=p.u(0,6.3)
    for i in range(0,n,seg):
        chunk=pts[i:i+seg+1]
        if len(chunk)<2: break
        f=i/n
        press=(0.55+0.45*math.sin(math.pi*f))*(0.8+0.3*math.sin(f*9+pph))   # attaque / relâche
        d="M%.1f %.1f"%chunk[0]+"".join(" L%.1f %.1f"%q for q in chunk[1:])
        out.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w*press:.2f}" stroke-linecap="round" stroke-linejoin="round" opacity="{op*min(1,press+.2):.2f}"/>')
    return out

def ring(p,cx,cy,rx,ry,rot,st,amp_k=1.0,wk=1.0,passes=None):
    out=[]; ch=st["chaos"]; amp=(1.2+0.025*max(rx,ry))*ch*amp_k
    for i in range(passes or st["passes"]):
        ox,oy=p.u(-1,1)*amp*.9,p.u(-1,1)*amp*.9
        main = i==0
        out+=stroke_loop(p,cx+ox,cy+oy,rx*p.u(.985,1.015),ry*p.u(.985,1.015),rot+p.u(-.05,.05),amp,
                         st["ink"],st["w"]*wk*(1 if main else p.u(.45,.8)),(.95 if main else p.u(.35,.65)),lo=(1.0 if st['passes']==1 else .82))
    return out

_id=[0]
def ring_clip(cx,cy,ri,rio,ro,roo,rot):
    _id[0]+=1; i=_id[0]
    def el(a,b): return f"M{cx-a} {cy} a{a} {b} 0 1 0 {2*a} 0 a{a} {b} 0 1 0 {-2*a} 0"
    deg=math.degrees(rot)
    return i, f'<clipPath id="c{i}"><path transform="rotate({deg:.1f} {cx} {cy})" d="{el(ro,roo)} {el(ri,rio)}Z" clip-rule="evenodd"/></clipPath>'

def hatch(p,cx,cy,ri,rio,ro,roo,rot,st,cross=False,flip=False):
    i,clip=ring_clip(cx,cy,ri,rio,ro,roo,rot)
    M=2.4*max(ro,roo)
    out=[clip,
      (f'<linearGradient id="g{i}" x1=".9" y1=".9" x2=".1" y2=".1">' if flip else f'<linearGradient id="g{i}" x1=".1" y1=".1" x2=".9" y2=".9">')+f'<stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>',
      f'<mask id="m{i}"><rect x="{cx-M}" y="{cy-M}" width="{2*M}" height="{2*M}" fill="url(#g{i})"/></mask>',
      f'<g clip-path="url(#c{i})" mask="url(#m{i})">']
    dirs=[1,-1] if cross else [1]
    for s in dirs:
        k=-M
        while k<M:
            j=p.u(-1,1)*st["chaos"]
            a=p.u(-.06,.06)*st["chaos"]
            x1,y1=cx+k-M/2*s, cy+M/2; x2,y2=cx+k+M/2*s+j*3, cy-M/2+a*M
            out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{st["ink"]}" stroke-width="{p.u(.4,.95)*(1.2 if cross else 1):.2f}" opacity="{p.u(.3,.65):.2f}" stroke-linecap="round"/>')
            k+=(4.2 if cross else 3.3)*p.u(.7,1.3)
    out.append('</g>')
    return out

def wash_blob(p,cx,cy,rx,ry,col,op,i):
    # tache de lavis : contour bruité + flou + bord plus foncé (effet "auréole")
    pts=[]; ph=[p.u(0,6.3) for _ in range(3)]
    for t in range(0,64):
        a=t/64*2*math.pi; d=1+.06*sum(math.sin((j+2)*a+ph[j]) for j in range(3))/3
        pts.append((cx+rx*d*math.cos(a)+p.u(-1,1), cy+ry*d*math.sin(a)+p.u(-1,1)))
    d="M"+" L".join("%.1f %.1f"%q for q in pts)+"Z"
    return [f'<path d="{d}" fill="{col}" opacity="{op:.2f}" filter="url(#wet)"/>',
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="2.2" opacity="{op*1.3:.2f}" filter="url(#wet)"/>']

def build(style="crayon", seed=7, W=800, chaos=None, notes=NOTES, ding=DING):
    st=dict(STYLES[style]); 
    if chaos is not None: st["chaos"]=chaos
    p=Pen(seed); _id[0]=0
    cx=cy=W/2; R=W*0.43; s=R/R0
    def pos(x,y): return cx+(x-C[0])*s*.98, cy+(y-C[1])*s*.98
    defs=f'''<defs>
<filter id="tex" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="{seed}" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="{st['disp']}" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="3"/>
<feColorMatrix values="0 0 0 0 .5  0 0 0 0 .48  0 0 0 0 .45  0 0 0 {st['grain']} 0"/></filter>
<filter id="wet"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="{seed}" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="10"/><feGaussianBlur stdDeviation="1.6"/></filter>
</defs>'''
    g=[f'<rect width="{W}" height="{W}" fill="{st["bg"]}"/><rect width="{W}" height="{W}" filter="url(#paper)"/>']
    ink=st["ink"]
    # traits de construction
    if st["guides"]:
        op=.22 if st["guides"]==True else .35
        L=R*1.12
        g.append(f'<g stroke="{ink}" opacity="{op}" stroke-width=".7" fill="none">')
        g.append(f'<line x1="{cx-L+p.u(-6,6):.0f}" y1="{cy+p.u(-3,3):.0f}" x2="{cx+L:.0f}" y2="{cy+p.u(-3,3):.0f}"/>')
        g.append(f'<line x1="{cx+p.u(-3,3):.0f}" y1="{cy-L:.0f}" x2="{cx+p.u(-3,3):.0f}" y2="{cy+L+p.u(-6,6):.0f}"/>')
        g.append(f'<circle cx="{cx}" cy="{cy}" r="{R*.66:.0f}" stroke-dasharray="{"6 5" if st["guides"]=="full" else "none"}"/>')
        if st["guides"]=="full":
            for (x,y,ro,ri) in notes:
                px,py=pos(x,y); a=math.atan2(py-cy,px-cx)
                g.append(f'<line x1="{cx:.0f}" y1="{cy:.0f}" x2="{cx+math.cos(a)*R:.0f}" y2="{cy+math.sin(a)*R:.0f}" stroke-dasharray="2 4"/>')
            g.append(f'<line x1="{cx-R:.0f}" y1="{cy+R+22:.0f}" x2="{cx+R:.0f}" y2="{cy+R+22:.0f}"/>')
        g.append('</g>')
        if st["guides"]=="full":
            g.append(f'<text x="{cx}" y="{cy+R+40:.0f}" fill="{ink}" font-family="monospace" font-size="13" text-anchor="middle" opacity=".8">Ø 530 — 9 + ding</text>')
    body=[]
    # coque
    body+=ring(p,cx,cy,R,R,0,st,amp_k=.55,wk=1.25)
    body+=ring(p,cx,cy,R*.972,R*.972,0,st,amp_k=.45,wk=.8,passes=max(1,st["passes"]-1))
    if style=="gravure":  # ombrage de la coque en arcs concentriques côté ombre
        for k in range(10):
            rr=R*(.80+k*.014); a0,a1=.15+p.u(-.1,.1),1.35+p.u(-.1,.1)
            body.append(f'<path d="M{cx+rr*math.cos(a0):.1f} {cy+rr*math.sin(a0):.1f} A{rr:.1f} {rr:.1f} 0 0 1 {cx+rr*math.cos(a1):.1f} {cy+rr*math.sin(a1):.1f}" fill="none" stroke="{ink}" stroke-width=".7" opacity=".5"/>')
    items=[(x,y,ro,ro,ri,ri) for (x,y,ro,ri) in notes]+[(ding[0],ding[1],ding[2],ding[3],ding[4],ding[5])]
    for n,(x,y,ro,roo,ri,rio) in enumerate(items):
        px,py=pos(x,y); jit=st["chaos"]*2
        px+=p.u(-jit,jit); py+=p.u(-jit,jit)
        ovx=1+p.u(-.04,.04)*st["chaos"]
        ro_,roo_=ro*s*ovx,roo*s/ovx; ri_,rio_=ri*s*1.05,rio*s*1.05
        rot=p.u(-.12,.12)*st['chaos']
        if st["wash"]:
            col=st["wash"]
            body.append(f'<g transform="rotate({math.degrees(rot):.1f} {px:.1f} {py:.1f})">'); body+=wash_blob(p,px+ro_*.06,py+roo_*.06,ro_*.98,roo_*.98,col,.35 if style=="lavis" else .5,n)
            if style=="lavis": body+=wash_blob(p,px+ri_*.12,py+rio_*.12,ri_*.85,rio_*.85,"#41505c",.30,n)
            body.append('</g>')
        if st["hatch"]:
            body+=hatch(p,px,py,ri_,rio_,ro_,roo_,rot,st,cross=st["hatch"]=="cross")
        body+=ring(p,px,py,ro_,roo_,rot,st,amp_k=1,wk=.95)
        body+=ring(p,px,py,ri_,rio_,rot,st,amp_k=.8,wk=1.15)
        if style not in ("blueprint",):
            hl="#ffffff" if st["bg"][1] in "ef" else "#ffffff"
            body.append(f'<path d="M{px-ri_*.6:.1f} {py-rio_*.15:.1f} Q{px-ri_*.5:.1f} {py-rio_*.6:.1f} {px-ri_*.05:.1f} {py-rio_*.62:.1f}" stroke="{hl}" stroke-width="{1.6 if ri_>25 else 1.1}" fill="none" opacity="{.75 if style!="craie" else .35}" stroke-linecap="round"/>')
        if style=="blueprint":
            body.append(f'<text x="{px:.0f}" y="{py+4:.0f}" fill="{ink}" font-family="monospace" font-size="{12 if n<9 else 15}" text-anchor="middle" opacity=".85">{"D" if n==9 else n+1}</text>')
    g.append(f'<g filter="url(#tex)">{"".join(body)}</g>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {W}" width="{W}" height="{W}">{defs}{"".join(g)}</svg>'

if __name__=="__main__":
    import sys, os
    os.makedirs("styles",exist_ok=True)
    for k in STYLES:
        open(f"styles/handpan_{k}.svg","w").write(build(k, seed=11))
    # planche HTML
    cells="".join(f'<figure><img src="handpan_{k}.svg"><figcaption>{v["label"]}</figcaption></figure>' for k,v in STYLES.items())
    open("styles/planche.html","w").write(f'''<html><body style="margin:0;background:#d8d3c8;font-family:Georgia,serif">
<h1 style="margin:28px 36px 6px;font-weight:normal;font-size:30px;color:#2a2622">Handpan 9 + ding — planche de styles</h1>
<p style="margin:0 36px 18px;color:#5a544c;font-size:15px">Même structure (relevée sur le croquis), six rendus</p>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:22px;padding:0 36px 36px">{cells}</div>
<style>figure{{margin:0}}img{{width:100%;display:block;box-shadow:0 2px 10px rgba(0,0,0,.18)}}figcaption{{padding:8px 2px;color:#2a2622;font-size:16px}}</style></body></html>''')
