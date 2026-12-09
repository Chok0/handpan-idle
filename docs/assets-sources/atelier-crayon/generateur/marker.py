import math
_mid=[0]
def el(cx,cy,rx,ry,rot=0,fill="#fff"):
    return f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" transform="rotate({math.degrees(rot):.1f} {cx:.1f} {cy:.1f})" fill="{fill}"/>'

def marker(p,shape,color,op,cut=None,ang=-38,w=17,gap=13,blend="multiply"):
    """Aplat au marqueur : bandes larges parallèles qui se chevauchent, coupées par 'shape' (moins 'cut')."""
    _mid[0]+=1; i=_mid[0]
    cx,cy,rx,ry,rot=shape; M=max(rx,ry)*1.15
    defs=[f'<clipPath id="mk{i}">{el(cx,cy,rx+.8,ry+.8,rot)}</clipPath>']
    mask=''
    if cut:
        defs.append(f'<mask id="mm{i}"><rect x="{cx-M*2}" y="{cy-M*2}" width="{M*4}" height="{M*4}" fill="#fff"/>{el(*cut,fill="#000")}</mask>')
        mask=f' mask="url(#mm{i})"'
    a=math.radians(ang+p.u(-14,14)); ux,uy=math.cos(a),math.sin(a); nx,ny=-uy,ux
    lines=[]; k=-M
    while k<=M:
        j=p.u(-1.5,1.5); L=M*1.3
        x0,y0=cx+nx*(k+j)-ux*L*p.u(.9,1.1), cy+ny*(k+j)-uy*L*p.u(.9,1.1)
        x1,y1=cx+nx*(k+j*.6)+ux*L, cy+ny*(k+j*.6)+uy*L
        lines.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{color}" stroke-width="{w*p.u(.9,1.08):.1f}" stroke-opacity="{(op*.35 if blend=="normal" else op)*p.u(.92,1.05):.2f}" stroke-linecap="round"/>')
        k+=gap*p.u(.9,1.1)
    under=el(cx,cy,rx,ry,rot,fill=color).replace('/>',f' opacity="{op*.85:.2f}"/>') if blend=="normal" else ""
    body=f'<g clip-path="url(#mk{i})" style="mix-blend-mode:{blend}" filter="url(#mkedge)"><g{mask}>{under}{"".join(lines)}</g></g>'
    return "".join(defs), body

def marker_layer(p,P,shell,geo,rim):
    cx,cy,R=shell
    D=[]; B=[]
    def add(t): D.append(t[0]); B.append(t[1])
    lo,mid,base,lite=P["lo"],P["tf"],P["hi"],P["dp_hi"]
    # tôle : rebord, base, 2 niveaux d'ombre en croissant
    add(marker(p,(cx,cy,R,R,0),P["rim"],.85,blend="normal",w=22,gap=17))
    add(marker(p,(cx,cy,R*rim,R*rim,0),base,.9,blend="normal",w=22,gap=17))
    add(marker(p,(cx,cy,R*rim,R*rim,0),mid,.38,cut=(cx-R*.22,cy-R*.24,R*.98,R*.98,0)))
    add(marker(p,(cx,cy,R*rim,R*rim,0),lo,.32,cut=(cx-R*.07,cy-R*.08,R*rim,R*rim,0)))
    for (x,y,drx,dry,trx,tr_y,rot) in geo:
        add(marker(p,(x,y,trx,tr_y,rot),mid,.32,w=14,gap=11))                                   # cuvette
        add(marker(p,(x,y,trx,tr_y,rot),lo,.32,cut=(x+trx*.22,y+tr_y*.24,trx,tr_y,rot),w=14,gap=11))  # ombre haute-gauche (creux)
        add(marker(p,(x,y,drx,dry,rot),lite,.95,blend="normal",w=12,gap=9))                    # dôme clair
        add(marker(p,(x,y,drx,dry,rot),mid,.4,cut=(x-drx*.25,y-dry*.28,drx,dry,rot),w=12,gap=9))  # ombre du dôme bas-droite
    return "".join(D), "".join(B)
