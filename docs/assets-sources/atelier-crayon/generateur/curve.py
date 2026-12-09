import math
from marker import el
_c=[0]
def arcs(p,shape,color,op,off,r0,r1,ang_c,span,w,gap,blend="multiply",pool=True,clip=True,span_j=.18,chaos=1.0):
    """Traits de feutre courbes qui suivent la forme : arcs (dans le repère unitaire de l'ellipse)
    centrés en 'off', rayons r0..r1, centrés sur l'angle ang_c (deg), ouverture 'span' (deg)."""
    _c[0]+=1; i=_c[0]
    cx,cy,rx,ry,rot=shape; c,s=math.cos(rot),math.sin(rot); scale=(rx+ry)/2
    def W(u,v):
        x,y=u*rx,v*ry; return cx+x*c-y*s, cy+x*s+y*c
    out=[]
    r=r0+p.u(0,gap/scale)
    while r<=r1:
        a0=math.radians(ang_c-span/2*p.u(1-span_j,1+span_j)); a1=math.radians(ang_c+span/2*p.u(1-span_j,1+span_j))
        n=max(16,int(abs(a1-a0)*r*scale/5))
        rr=r+p.u(-.25,.25)*gap/scale
        # chaos : rayon ondulant à basse fréquence + petit décalage du centre -> pas d'arc parfait
        ph1,ph2=p.u(0,6.3),p.u(0,6.3); am=chaos*p.u(.6,1.2)
        ox,oy=off[0]+p.u(-.03,.03)*chaos,off[1]+p.u(-.03,.03)*chaos
        pts=[]
        for k in range(n+1):
            f=k/n; t=a0+(a1-a0)*f
            rk=rr*(1+am*(.007*math.sin(3*t+ph1)+.004*math.sin(7*t+ph2)))
            pts.append(W(ox+rk*math.cos(t), oy+rk*math.sin(t)))
        ww=w*p.u(.9,1.08)
        # trait = polygone à largeur variable : attaque et sortie douces, sans bavure
        L=[];Rg=[]
        for k,(x,y) in enumerate(pts):
            x0,y0=pts[max(0,k-1)]; x1,y1=pts[min(n,k+1)]
            dx,dy=x1-x0,y1-y0; l=math.hypot(dx,dy) or 1
            nx,ny=-dy/l,dx/l; f=k/n
            h=ww/2*(0.35+0.65*min(1,math.sin(math.pi*f)*2.2))
            L.append((x+nx*h,y+ny*h)); Rg.append((x-nx*h,y-ny*h))
        poly=L+Rg[::-1]
        d="M"+" L".join("%.1f %.1f"%q for q in poly)+"Z"
        out.append(f'<path d="{d}" fill="{color}" fill-opacity="{op*p.u(.88,1.04):.2f}"/>')
        r+=gap/scale*p.u(.88,1.12)
    cp=''; defs=''
    if clip:
        defs=f'<clipPath id="cc{i}">{el(cx,cy,rx+1,ry+1,rot)}</clipPath>'; cp=f' clip-path="url(#cc{i})"'
    return defs, f'<g{cp} style="mix-blend-mode:{blend}">{"".join(out)}</g>'

V4_MODE=[False]
def curved_layer(p,P,shell,geo,rim,wk=1.0,ding_idx=None):
    """Lumière diffuse haut-gauche. Tôle = plateau clair au centre qui plonge vers un anneau sombre,
    rebord clair. Tonefields et dimples = creux (ombre côté lumière). Ding = bosse."""
    cx,cy,R=shell; D=[]; B=[]
    if ding_idx is None: ding_idx=len(geo)-1
    def add(t): D.append(t[0]); B.append(t[1])
    Rr=R*rim; light=225; shadow=45
    S=(cx,cy,R,R,0); Si=(cx,cy,Rr,Rr,0)
    # 1. teinte la plus claire sur tout l'objet + passage clair pour une texture homogène
    D.append(''); B.append(f'<circle cx="{cx}" cy="{cy}" r="{R:.1f}" fill="{P["dp_hi"]}" opacity=".9"/>')
    add(arcs(p,S,P["dp_hi"],.2,(-.1,-.1),.15,1.2,shadow,280,30*wk,22*wk,span_j=.25))
    # 2. la tôle plonge vers le rebord : anneau d'ombre sur le tiers extérieur, plus dense côté ombre
    # les ombres de la tôle s'arrêtent aux notes (masque troué), les notes sont des surfaces à part
    holes="".join(el(x,y,trx*.985,tr_y*.985,r,fill="#000000") for n_,(x,y,drx,dry,trx,tr_y,r) in enumerate(geo) if n_!=ding_idx)
    D.append(f'<mask id="holes" maskUnits="userSpaceOnUse" x="0" y="0" width="{cx*3}" height="{cy*3}"><rect width="{cx*3}" height="{cy*3}" fill="#fff"/>{holes}</mask>')
    sh=[]
    for t in (arcs(p,Si,P["hi"],.42,(-.07,-.08),.6,1.02,shadow,300,30*wk,24*wk,span_j=.22),
              arcs(p,Si,P["tf"],.42,(-.04,-.05),.78,1.01,shadow,230,24*wk,18*wk,span_j=.22),
              arcs(p,Si,P["lo"],.42,(-.01,-.01),.9,1.0,shadow,170,13*wk,9*wk,span_j=.25)):
        D.append(t[0]); sh.append(t[1])
    B.append('<g>'+"".join(sh)+'</g>')   # la tôle passe en entier sur les notes
    # 3. rebord clair, juste après la zone sombre
    add(arcs(p,S,P["rim_light"],.95,(0,0),rim+.003,1.0,light,360,7*wk,5*wk,blend="normal",span_j=.1))
    add(arcs(p,S,P["rim"],.22,(0,0),rim+.01,1.0,shadow,120,6*wk,5*wk))
    for n,(x,y,drx,dry,trx,tr_y,r) in enumerate(geo):
        T=(x,y,trx,tr_y,r); Dm=(x,y,drx,dry,r)
        k=(trx+tr_y)/2/60
        # fond de note : surface quasi plate, teintée à la valeur locale de la tôle,
        # traits qui suivent l'ellipse de la note (et non la courbure de la tôle)
        # tonefield (creux) : anneau d'ombre presque complet, plus fort côté lumière
        if n==ding_idx:
            add(arcs(p,T,P["tf"],.36,(.06,.07),.78,1.02,light,300,14*wk*k+3,10*wk*k+2,span_j=.12))
            add(arcs(p,T,P["lo"],.40,(.12,.14),.9,1.04,light,130,7*wk*k+2,5*wk*k+1.5))
        else:
            # creux de la v4 (ombre côté lumière) ...
            add(arcs(p,T,P["tf"],.36,(.06,.07),.78,1.02,light,300,14*wk*k+3,10*wk*k+2,span_j=.12))
            add(arcs(p,T,P["lo"],.40,(.12,.14),.9,1.04,light,130,7*wk*k+2,5*wk*k+1.5))
            # ... + la paroi d'en face qui accroche la lumière : croissant clair bas-droite, à l'intérieur du bord
            if V4_MODE[0]: continue_light=False
            else: continue_light=True
            # lumière locale : même couverture que les ombres de la tôle à cet endroit
            dx_,dy_=(x-cx)/Rr,(y-cy)/Rr; rn=math.hypot(dx_,dy_)
            th=abs((math.degrees(math.atan2(dy_,dx_))-shadow+180)%360-180)
            def sm(e0,e1,v):
                t=max(0,min(1,(v-e0)/(e1-e0))); return t*t*(3-2*t)
            cov=lambda r0,half: sm(r0-.08,r0+.08,rn)*(1-sm(half-20,half+20,th))
            depth=min(1,.5*cov(.6,150)+.3*cov(.78,115)+.35*cov(.9,85))
            lit=1-.85*depth
            if continue_light: add(arcs(p,T,P["rim_light"],.5*lit,(-.07,-.08),.84,1.0,shadow,150,9*wk*k+2,6*wk*k+1.5,blend="normal",span_j=.15))
            if continue_light and lit>.35: add(arcs(p,T,"#ffffff",.35*lit,(-.03,-.035),.93,1.0,shadow,90,4*wk*k+1,3*wk*k+1,blend="normal"))
        if n==ding_idx:
            # ding : bosse -> ombre côté opposé à la lumière
            add(arcs(p,Dm,P["tf"],.5,(-.35,-.4),.8,1.45,shadow,150,10*wk*k+2,8*wk*k+1.5))
            add(arcs(p,Dm,P["lo"],.45,(-.1,-.12),.9,1.1,shadow,110,5*wk*k+1.5,3.5*wk*k+1))
        else:
            # dimple : creux -> paroi sombre côté lumière, fond clair
            add(arcs(p,Dm,P["tf"],.55,(.3,.34),.8,1.4,light,150,9*wk*k+2,7*wk*k+1.5))
            add(arcs(p,Dm,P["lo"],.55,(.1,.12),.9,1.08,light,110,5*wk*k+1.5,3.5*wk*k+1))
    hi=[]
    # rehauts : bord clair du rebord côté lumière, reflets de paroi au fond des creux, sommet du ding
    a0=math.radians(198+p.u(-4,4)); a1=math.radians(252+p.u(-4,4))
    hi.append(gel(p,arc_pts(cx,cy,R*.985,R*.985,a0,a1,40),3.0*wk*.8,wob=.9))
    b0=math.radians(214+p.u(-3,3)); b1=b0+math.radians(p.u(14,22))
    hi.append(gel(p,arc_pts(cx+p.u(-1.5,1.5),cy+p.u(-1.5,1.5),R*.975,R*.975,b0,b1,14),2.0,op=.7,wob=.5))
    for n,(x,y,drx,dry,trx,tr_y,r) in enumerate(geo):
        if n==ding_idx:
            s0=math.radians(215+p.u(-10,10)); cxh,cyh=x-drx*.05,y-dry*.05
        else:
            s0=math.radians(25+p.u(-10,10)); cxh,cyh=x+drx*.03,y+dry*.03
        s1=s0+math.radians(p.u(18,32))
        hi.append(gel(p,arc_pts(cxh,cyh,drx*.6,dry*.66,s0,s1,8),max(2.2,drx*.11),op=.9,wob=.25))
    # grande lumière douce sur le plateau central (finition mate)
    D.append(f'<radialGradient id="sheen"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>')
    B.append(f'<ellipse cx="{cx-R*.18:.1f}" cy="{cy-R*.2:.1f}" rx="{R*.42:.1f}" ry="{R*.34:.1f}" fill="url(#sheen)"/>')
    return "".join(D), "".join(B)+"".join(hi)

def gel(p,pts,w,op=.92,col="#fff",wob=.6):
    """Rehaut au blanc fait main : trait effilé (attaque fine, ventre, levé), tremblé léger, opacité irrégulière."""
    n=len(pts)-1; ph=p.u(0,6.3); out=[]
    P=[]
    for k,(x,y) in enumerate(pts):
        f=k/n; P.append((x+wob*math.sin(f*7+ph)*p.u(.5,1), y+wob*math.cos(f*5+ph)*p.u(.5,1)))
    L=[];R=[]
    skew=p.u(.3,.45)   # ventre du trait décalé vers le début
    for k,(x,y) in enumerate(P):
        x0,y0=P[max(0,k-1)]; x1,y1=P[min(n,k+1)]
        dx,dy=x1-x0,y1-y0; l=math.hypot(dx,dy) or 1; nx,ny=-dy/l,dx/l; f=k/n
        h=w/2*(math.sin(math.pi*min(1,f/(2*skew))) if f<skew else max(.08,1-(f-skew)/(1-skew))**.8)
        L.append((x+nx*h,y+ny*h)); R.append((x-nx*h,y-ny*h))
    d="M"+" L".join("%.1f %.1f"%q for q in L+R[::-1])+"Z"
    return f'<path d="{d}" fill="{col}" fill-opacity="{op*p.u(.8,1):.2f}"/>'

def arc_pts(cx,cy,rx,ry,a0,a1,n=24):
    return [(cx+rx*math.cos(a0+(a1-a0)*k/n), cy+ry*math.sin(a0+(a1-a0)*k/n)) for k in range(n+1)]
