import math
from marker import el
_r=[0]
def _ell_hit(px,py,ux,uy,e):
    """Intervalle [t0,t1] où la droite P+t*u est dans l'ellipse e=(cx,cy,rx,ry,rot), ou None."""
    cx,cy,rx,ry,rot=e; c,s_=math.cos(-rot),math.sin(-rot)
    x0,y0=px-cx,py-cy; X0,Y0=x0*c-y0*s_, x0*s_+y0*c; UX,UY=ux*c-uy*s_, ux*s_+uy*c
    A=(UX/rx)**2+(UY/ry)**2; B=2*(X0*UX/rx**2+Y0*UY/ry**2); C=(X0/rx)**2+(Y0/ry)**2-1
    d=B*B-4*A*C
    if d<=0: return None
    r=math.sqrt(d); return ((-B-r)/(2*A),(-B+r)/(2*A))

def swipe(p,shape,color,op,cut=None,ang=-32,w=22,gap=17,cover=(.55,1.25),pool=True,clip=True,feather=.45):
    """Passages de marqueur : chaque trait s'arrête près de la limite d'ombre, à une distance aléatoire
    (pas de masque net -> la démarcation est faite par les fins de traits, comme à la main)."""
    _r[0]+=1; i=_r[0]
    cx,cy,rx,ry,rot=shape; M=max(rx,ry)*1.1
    defs=[]; cp=''
    if clip:
        defs.append(f'<clipPath id="rc{i}">{el(cx,cy,rx+1,ry+1,rot)}</clipPath>'); cp=f' clip-path="url(#rc{i})"'
    a=math.radians(ang+p.u(-6,6)); ux,uy=math.cos(a),math.sin(a); nx,ny=-uy,ux
    L=[]; k=-M
    def seg(t0,t1,ww,o,pool_end=True):
        if t1-t0<ww*.6: return
        x0,y0=cx+nx*o+ux*t0,cy+ny*o+uy*t0; x1,y1=cx+nx*o+ux*t1,cy+ny*o+uy*t1
        L.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{color}" stroke-width="{ww:.1f}" stroke-opacity="{op*p.u(.85,1.05):.2f}" stroke-linecap="round"/>')
        if pool and pool_end:
            L.append(f'<line x1="{x1-ux*ww*.25:.1f}" y1="{y1-uy*ww*.25:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{color}" stroke-width="{ww:.1f}" stroke-opacity="{op*.5:.2f}"/>')
    while k<=M:
        o=k+p.u(-2,2); ww=w*p.u(.85,1.1)
        t0=-M*p.u(*cover); t1=M*p.u(*cover)
        if cut:
            h=_ell_hit(cx+nx*o,cy+ny*o,ux,uy,cut)
            if h:
                j=min(7,max(rx,ry)*feather*.12)+ww*.15
                c0=h[0]+p.u(-j,j); c1=h[1]+p.u(-j,j)
                if p.u(0,1)<.12: c0+=p.u(0,j*1.5)      # quelques traits mordent dans la lumière
                seg(t0,min(t1,c0)-ww*.5,ww,o,False); seg(max(t0,c1)+ww*.5,t1,ww,o)
            else:
                seg(t0,t1,ww,o)
        else:
            seg(t0,t1,ww,o)
        k+=gap*p.u(.85,1.15)
    return "".join(defs), f'<g{cp} style="mix-blend-mode:multiply">{"".join(L)}</g>'

def rough_layer(p,P,shell,geo,rim,W=800):
    cx,cy,R=shell; D=[]; B=[]
    def add(t): D.append(t[0]); B.append(t[1])
    # aplat de fond façon planche de designer (bande inclinée derrière l'objet)
    add(swipe(p,(cx+R*.22,cy+R*.28,R*1.22,R*.5,math.radians(-16)),P["hi"],.38,ang=-16,w=34,gap=26,cover=(.75,1.1),clip=True))
    D.append(''); B.append(f'<circle cx="{cx}" cy="{cy}" r="{R+1.5:.1f}" fill="{P['dp_hi']}"/>')   # l'objet masque l'aplat de fond
    Rr=R*rim
    add(swipe(p,(cx,cy,Rr,Rr,0),P["hi"],.55,cut=(cx-R*.42,cy-R*.46,R*.78,R*.78,0),w=26,gap=20))         # ton de base, réserve en haut-gauche
    add(swipe(p,(cx,cy,Rr,Rr,0),P["tf"],.45,cut=(cx-R*.16,cy-R*.2,R*.97,R*.97,0),w=22,gap=17))          # ombre propre
    add(swipe(p,(cx,cy,R,R,0),P["lo"],.65,cut=(cx-R*.05,cy-R*.07,R*.99,R*.99,0),w=10,gap=8,pool=False)) # accent sombre en bord
    for (x,y,drx,dry,trx,tr_y,r) in geo:
        add(swipe(p,(x,y,trx,tr_y,r),P["tf"],.45,cut=(x+trx*.32,y+tr_y*.36,trx,tr_y,r),w=13,gap=10,ang=-40))   # creux : ombre haut-gauche
        add(swipe(p,(x,y,trx,tr_y,r),P["lo"],.55,cut=(x+trx*.12,y+tr_y*.14,trx,tr_y,r),w=7,gap=5,pool=False))  # accent
        add(swipe(p,(x,y,drx,dry,r),P["tf"],.5,cut=(x-drx*.32,y-dry*.38,drx,dry,r),w=9,gap=7,ang=-55))        # dôme : ombre bas-droite
        add(swipe(p,(x,y,drx,dry,r),P["lo"],.6,cut=(x-drx*.1,y-dry*.12,drx,dry,r),w=5,gap=4,pool=False))
    # rehauts au blanc (gel) : arc sur le bord haut-gauche de la tôle + tics
    hi=[]
    a0,a1=math.radians(200),math.radians(250)
    hi.append(f'<path d="M{cx+Rr*.97*math.cos(a0):.1f} {cy+Rr*.97*math.sin(a0):.1f} A{Rr*.97:.1f} {Rr*.97:.1f} 0 0 1 {cx+Rr*.97*math.cos(a1):.1f} {cy+Rr*.97*math.sin(a1):.1f}" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>')
    for (x,y,drx,dry,trx,tr_y,r) in geo:
        hi.append(f'<circle cx="{x-drx*.35:.1f}" cy="{y-dry*.45:.1f}" r="{max(1.2,drx*.07):.1f}" fill="#fff" opacity=".95"/>')
    return "".join(D), "".join(B)+"".join(hi)
