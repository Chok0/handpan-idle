"""Pan pour le jeu : v4 + contour appuyé, traits épaissis pour un affichage ~320 px, couleurs v4 éclaircies de 3 % (version B validée),
ombre flottante livrée à part (pour l'animer)."""
import re, colorsys, sys
import handpan_v4 as H
from from_photo import build, PALETTES
DISPLAY=320/800          # échelle d'affichage visée (pan de 800 unités affiché à ~320 px CSS)
def adj(hexc,ds=.10,dl=-.05,plus=.02):
    r,g,b=(int(hexc[i:i+2],16)/255 for i in (1,3,5)); h,l,s=colorsys.rgb_to_hls(r,g,b)
    r,g,b=colorsys.hls_to_rgb(h,max(0,min(1,l+dl)),max(0,min(1,s*(1+ds)+plus)))
    return "#%02x%02x%02x"%tuple(round(v*255) for v in (r,g,b))
def pan(palette="nitrure",seed=11,ds=0,dl=.03,plus=0):
    P=dict(PALETTES[palette]); PALETTES[palette+"_jeu"]=P
    for k in ("dp_hi","hi","tf","lo","rim","dp_lo"): P[k]=adj(P[k],ds,dl,plus)
    notes,ding=H.croquis_origine()
    s=build(seed=seed,notes_in=notes,ding_in=ding,clip=False,palette=palette+"_jeu",curved=True,wk=1.6,transparent=True)
    # épaisseurs : contour de la tôle ~3 px à l'écran, traits intérieurs ~1.5 px
    def scale_layer(svg,lid,f):
        a=svg.index(f'<g id="{lid}"'); depth=0; i=a
        while True:
            o=svg.find("<g",i+1); c=svg.find("</g>",i+1)
            if o!=-1 and o<c: depth+=1; i=o
            else:
                if depth==0: b=c; break
                depth-=1; i=c
        seg=re.sub(r'stroke-width="([0-9.]+)"',lambda m:f'stroke-width="{float(m.group(1))*f:.2f}"',svg[a:b])
        return svg[:a]+seg+svg[b:]
    s=scale_layer(s,"tole",4.2); s=s.replace('<g id="tole"','<g id="tole" stroke-opacity="1"',1)
    s=re.sub(r'(<g id="tole"[^>]*>)',r'\1',s)
    for lid in ("rebord","notes","ding-layer"): s=scale_layer(s,lid,2.3)
    # contour franchement graphite
    s=s.replace('<g id="tole"','<g id="tole" style="--c:#1d1c1a"',1)
    s=re.sub(r'(<circle cx="403" cy="408" r="374\.0" fill="#[0-9a-f]+") opacity="\.9"/>',r'\1 opacity="1"/>',s)   # tôle opaque
    col=re.search(r'<circle cx="403" cy="408" r="374\.0" fill="(#[0-9a-f]+)"',s).group(1)
    s=s.replace('<g id="couleur"',f'<circle id="fond-opaque" cx="403" cy="408" r="373" fill="{col}"/><g id="couleur"',1)  # le grain ne laisse plus voir le décor
    return s
OMBRE='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 160" width="800" height="160">
<defs><filter id="f" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="10"/></filter></defs>
<ellipse cx="410" cy="80" rx="300" ry="46" fill="#3b3631" fill-opacity=".32" filter="url(#f)"/>
<ellipse cx="410" cy="80" rx="200" ry="28" fill="#3b3631" fill-opacity=".22" filter="url(#f)"/></svg>'''
if __name__=="__main__":
    for p in ("nitrure","ember","inox"):
        open(f"../pan_jeu_{p}.svg","w").write(pan(p))
    open("../pan_ombre.svg","w").write(OMBRE)
    print("ok")
