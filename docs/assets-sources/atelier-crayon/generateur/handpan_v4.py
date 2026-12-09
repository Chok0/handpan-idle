"""Générateur handpan — style de référence v4 (crayon organique + feutre rough designer, pointe large).

Usage :
    python handpan_v4.py disposition.json sortie.svg [--palette nitrure|ember|inox] [--seed 11]

disposition.json (repère 800 x 800, tôle centrée en 403,408, rayon 374) :
    {"notes": [[x, y, dimple_rx, dimple_ry, tonefield_rx, tonefield_ry], ...],
     "ding":  [x, y, dimple_rx, dimple_ry, tonefield_rx, tonefield_ry]}
Le premier élément de chaque note est la position du centre ; le ding est rendu en bosse, les notes en creux.
Sans fichier de disposition (« - »), la disposition du croquis d'origine est utilisée.
"""
import sys, json, argparse
import curve
from from_photo import build, PALETTES

PALETTES.update({
 "nitrure": dict(label="Acier nitruré", dp_hi="#a7bdd4", hi="#6f8cae", tf="#405c7d", lo="#223549", rim="#56687a", rim_light="#d3e2f0", dp_lo="#4b6886", spot="#6a4a3a"),
 "ember":   dict(label="Ember / bronze", dp_hi="#e8c8aa", hi="#c69b78", tf="#845c44", lo="#5a3a28", rim="#937861", rim_light="#f6e6d8", dp_lo="#9a7c62", spot="#3d2418"),
 "inox":    dict(label="Inox brossé", dp_hi="#f0f2f4", hi="#d1d7db", tf="#9ea8ae", lo="#768088", rim="#a0a8ac", rim_light="#fbfcfd", dp_lo="#aab3b9", spot="#7d7466"),
})
curve.V4_MODE[0] = True

def croquis_origine():
    import math
    from from_photo import SHELL
    C=(790,1020); R0=640
    SK=[(565,570,130,60),(900,515,115,45),(1165,665,80,35),(325,875,140,55),(1300,920,75,30),
        (380,1280,140,65),(1255,1215,80,35),(690,1470,115,55),(1045,1440,90,40)]
    cx,cy,R=SHELL["cx"],SHELL["cy"],SHELL["R"]; s=R/R0*0.98; inner=R*SHELL["rim"]-7
    notes=[]
    for x,y,ro,ri in SK:
        px,py=cx+(x-C[0])*s, cy+(y-C[1])*s; r_o=ro*s; r_i=ri*s*1.05
        d=math.hypot(px-cx,py-cy)
        if d+r_o>inner: k=(inner-r_o)/d; px,py=cx+(px-cx)*k, cy+(py-cy)*k
        notes.append((px,py,r_i,r_i*.97,r_o,r_o*.97))
    ding=(cx+(820-C[0])*s, cy, 92*s*1.05,120*s*1.05,200*s,255*s)
    # orientation retenue : rotation 90° puis 180° (= 270°)
    r90=lambda px,py:(cx-(py-cy), cy+(px-cx)); r180=lambda px,py:(2*cx-px,2*cy-py)
    notes=[(*r180(*r90(x,y)),b,a,d,c) for (x,y,a,b,c,d) in notes]
    ding=(*r180(*r90(ding[0],ding[1])),ding[3],ding[2],ding[5],ding[4])
    return notes,ding

if __name__=="__main__":
    ap=argparse.ArgumentParser(); ap.add_argument("disposition"); ap.add_argument("sortie")
    ap.add_argument("--palette",default="nitrure",choices=["nitrure","ember","inox"]); ap.add_argument("--seed",type=int,default=11)
    a=ap.parse_args()
    if a.disposition=="-": notes,ding=croquis_origine()
    else:
        j=json.load(open(a.disposition)); notes=[tuple(n) for n in j["notes"]]; ding=tuple(j["ding"])
    open(a.sortie,"w").write(build(seed=a.seed,notes_in=notes,ding_in=ding,clip=False,palette=a.palette,curved=True,wk=1.6,transparent=True))
    print("écrit :",a.sortie)
