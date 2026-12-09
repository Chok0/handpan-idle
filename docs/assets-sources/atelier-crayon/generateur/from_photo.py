import math, sys
sys.path.insert(0,'.')
from hp_styles import Pen, ring, hatch, STYLES
import hp_styles

# Relevé sur photo_sq.png (800x800, perspective corrigée) — coordonnées en px
SHELL=dict(cx=403,cy=408,R=374,rim=.958)
# (cx, cy, dimple_rx, dimple_ry, tonefield_rx, tonefield_ry) — axes déjà orientés comme sur la photo
NOTES=[(205,182,28,23,55,52),(360,100,31,25,58,46),(527,135,31,25,66,60),(663,270,25,32,60,70),
       (115,347,25,33,58,75),(682,490,23,33,62,76),(140,557,28,33,65,80),(310,707,37,30,82,70),(540,690,37,30,85,80)]
DING=(408,390,66,56,158,150)
INK="http://www.inkscape.org/namespaces/inkscape"

def layer(lid,label,inner,filt=True):
    f=' filter="url(#tex)"' if filt else ''
    return f'<g id="{lid}" inkscape:groupmode="layer" inkscape:label="{label}"{f}>{"".join(inner)}</g>'

PALETTES={
 "nitrure":{'label': 'Acier nitruré', 'dp_hi': '#a8bed5', 'hi': '#7794b2', 'tf': '#3a5675', 'lo': '#273d54', 'rim': '#617483', 'rim_light': '#d3e2f0', 'dp_lo': '#4b6886', 'spot': '#6a4a3a'},
 "ember":{'label': 'Ember / bronze', 'dp_hi': '#e8c8aa', 'hi': '#c69b78', 'tf': '#845c44', 'lo': '#5a3a28', 'rim': '#937861', 'rim_light': '#f6e6d8', 'dp_lo': '#9a7c62', 'spot': '#3d2418'},
 "inox":{'label': 'Inox brossé', 'dp_hi': '#f0f2f4', 'hi': '#d1d7db', 'tf': '#9ea8ae', 'lo': '#768088', 'rim': '#a0a8ac', 'rim_light': '#fbfcfd', 'dp_lo': '#aab3b9', 'spot': '#7d7466'},
}
def build(seed=11,chaos=1.0,W=800,notes_in=None,ding_in=None,clip=True,palette=None,clean=False,mk=False,rough=False,curved=False,wk=1.0,transparent=False):
    geo=[]
    notes_in=notes_in or NOTES; ding_in=ding_in or DING
    st=dict(STYLES["crayon"]); st["chaos"]=chaos
    if rough and palette: st["bg"]=PALETTES[palette]["dp_hi"]
    p=Pen(seed); hp_styles._id[0]=0
    cx,cy,R=SHELL["cx"],SHELL["cy"],SHELL["R"]
    defs=f'''<defs>
<filter id="tex" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="{seed}" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="{st['disp']}" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="3"/>
<feColorMatrix values="0 0 0 0 .5  0 0 0 0 .48  0 0 0 0 .45  0 0 0 {st['grain']} 0"/></filter>
<filter id="wet" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="{seed+5}" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="{2.5 if clean else 9}"/><feGaussianBlur stdDeviation="{.4 if clean else 1.2}"/></filter>
<filter id="pigment"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="{seed+9}" result="t"/>
<feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.3 1.04" result="a"/>
<feComposite in="SourceGraphic" in2="a" operator="in"/></filter>
<clipPath id="surface"><circle cx="{cx}" cy="{cy}" r="{R*SHELL['rim']-1:.1f}"/></clipPath></defs>'''
    out=[layer("fond","Fond",[],False)] if transparent else [layer("fond","Fond papier",[f'<rect width="{W}" height="{W}" fill="{st["bg"]}"/><rect width="{W}" height="{W}" filter="url(#paper)"/>'],False)]
    col=[]; P=PALETTES.get(palette) if palette else None
    def grad(gid,hi,lo):
        return f'<radialGradient id="{gid}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="{hi}"/><stop offset="1" stop-color="{lo}"/></radialGradient>'
    if P:
        out.append('<defs>'+grad("gshell",P["hi"],P["lo"])+grad("gdp",P["dp_hi"],P["dp_lo"])+
          f'<radialGradient id="gtf" cx="30%" cy="28%" r="85%"><stop offset="0" stop-color="{P["hi"]}" stop-opacity=".0"/><stop offset=".55" stop-color="{P["tf"]}" stop-opacity=".55"/><stop offset="1" stop-color="{P["lo"]}" stop-opacity=".95"/></radialGradient></defs>')
        if mk: ox,oy=0,0
        elif True: pass
        ox,oy=(0,0) if (clean or mk) else (p.u(-4,4),p.u(-4,4))
        col.append(f'<circle cx="{cx+ox:.1f}" cy="{cy+oy:.1f}" r="{R*1.0:.1f}" fill="{P["rim"]}" opacity=".85" filter="url(#wet)"/>')
        col.append(f'<circle cx="{cx+ox:.1f}" cy="{cy+oy:.1f}" r="{R*SHELL["rim"]:.1f}" fill="url(#gshell)" opacity=".92" filter="url(#wet)"/>')
        for _ in range(35 if (clean or mk) else 140):   # patine
            a=p.u(0,6.283); rr=R*.93*math.sqrt(p.u(0,1))
            col.append(f'<circle cx="{cx+rr*math.cos(a):.1f}" cy="{cy+rr*math.sin(a):.1f}" r="{p.u(.6,2.6):.1f}" fill="{P["spot"]}" opacity="{p.u(.08,.25):.2f}"/>')
    tole=ring(p,cx,cy,R,R,0,st,amp_k=.55,wk=1.25)
    rebord=ring(p,cx,cy,R*SHELL["rim"],R*SHELL["rim"],0,st,amp_k=.45,wk=.8,passes=3)
    out.append(layer("tole","Tôle",tole))
    out.append(layer("rebord","Rebord",rebord))
    def part(n,label,x,y,drx,dry,trx,tr_y,is_ding=False):
        jit=chaos*1.5; x+=p.u(-jit,jit); y+=p.u(-jit,jit); rot=p.u(-.06,.06)*chaos
        if P and (mk or rough or curved):
            geo.append((x,y,drx,dry,trx,tr_y,rot))
        elif P:
            dx,dy=(0,0) if clean else (p.u(-3,3),p.u(-3,3)); deg=math.degrees(rot)
            col.append(f'<g transform="rotate({deg:.1f} {x:.1f} {y:.1f})" filter="url(#wet)"><ellipse cx="{x+dx:.1f}" cy="{y+dy:.1f}" rx="{trx:.1f}" ry="{tr_y:.1f}" fill="url(#gtf)"/>'
                       f'<ellipse cx="{x+dx*.5:.1f}" cy="{y+dy*.5:.1f}" rx="{drx:.1f}" ry="{dry:.1f}" fill="url(#gdp)"/></g>')
        tf=hatch(p,x,y,drx*1.02,dry*1.02,trx,tr_y,rot,st,flip=True)+ring(p,x,y,trx,tr_y,rot,st,amp_k=1.1,wk=.75)
        dp=ring(p,x,y,drx,dry,rot,st,amp_k=.7,wk=1.2)
        from curve import gel, arc_pts
        if is_ding: _a0=math.radians(160+p.u(-8,8)); _a1=math.radians(250+p.u(-10,6))
        else: _a0=math.radians(-5+p.u(-8,8)); _a1=math.radians(75+p.u(-6,10))
        dp.append(gel(p,arc_pts(x,y,drx*.68,dry*.68,_a0,_a1,18),2.6 if drx>40 else 1.9,op=.85,wob=.35))
        kind="ding" if is_ding else "note"
        return (f'<g id="{kind}-{n}" inkscape:groupmode="layer" inkscape:label="{label}" data-part="{kind}">'
                f'<g id="{kind}-{n}-tonefield" inkscape:label="Tonefield" data-part="tonefield">{"".join(tf)}</g>'
                f'<g id="{kind}-{n}-dimple" inkscape:label="Dimple" data-part="dimple">{"".join(dp)}</g></g>')
    notes=[part(i+1,f"Note {i+1}",*n) for i,n in enumerate(notes_in)]
    out.append(f'<g{" clip-path=\"url(#surface)\"" if clip else ""}><g id="notes" inkscape:groupmode="layer" inkscape:label="Notes" filter="url(#tex)">{"".join(notes)}</g></g>')
    out.append(f'<g id="ding-layer" inkscape:groupmode="layer" inkscape:label="Ding" filter="url(#tex)">{part(0,"Ding",*ding_in,is_ding=True)}</g>')
    if P and (mk or rough or curved):
        from marker import marker_layer
        from rough import rough_layer
        from curve import curved_layer
        if curved: d,b=curved_layer(p,P,(cx,cy,R),geo,SHELL["rim"],wk)
        else: d,b=(rough_layer if rough else marker_layer)(p,P,(cx,cy,R),geo,SHELL["rim"])
        spots=[c for c in col if c.startswith('<circle') and 'r="' in c][2:]
        col=[f'<defs>{d}<filter id="mkedge"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="{seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2"/></filter></defs>',b]+([] if (rough or curved) else spots[:25])
    if P:
        out.insert(2 if not out[1].startswith('<defs>') else 2, layer("couleur","Couleur",["<g>" if (clean or mk) else "<g filter='url(#pigment)'>"]+col+["</g>"],False))
    return f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="{INK}" viewBox="0 0 {W} {W}" width="{W}" height="{W}">{defs}{"".join(out)}</svg>'

if __name__=="__main__":
    open("handpan_reel_crayon.svg","w").write(build())
    open("comparaison.html","w").write('''<html><body style="margin:0;background:#d8d3c8;font-family:Georgia,serif;color:#2a2622">
<h1 style="margin:26px 32px 4px;font-weight:normal;font-size:28px">Photo vs dessin, même relevé</h1>
<p style="margin:0 32px 16px;color:#5a544c;font-size:15px">Perspective de la photo corrigée · superposition à 50 % pour vérifier le calage</p>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;padding:0 32px 32px">
<figure><img src="photo_sq.png"><figcaption>Photo</figcaption></figure>
<figure><img src="handpan_reel_crayon.svg"><figcaption>Crayon organique</figcaption></figure>
<figure style="position:relative"><div style="position:relative"><img src="photo_sq.png"><img src="handpan_reel_crayon.svg" style="position:absolute;inset:0;opacity:.55;mix-blend-mode:multiply"></div><figcaption>Superposition</figcaption></figure>
</div><style>figure{margin:0}img{width:100%;display:block}figcaption{padding:8px 2px;font-size:16px}</style></body></html>''')
