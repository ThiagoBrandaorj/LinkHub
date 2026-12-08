#!/usr/bin/env python3
"""Gera a família tipográfica 'Brasa Sans' (Light, Regular, Bold) do zero.
Cada letra é um esqueleto de traços (linhas e arcos) convertido em contornos.
Uso: python3 build_font.py  -> grava TTF e WOFF2 em ../
"""
import math, os, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

UPM, CAP, XH, ASC, DESC = 1000, 700, 500, 740, -200
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

# ---------------- geometria ----------------
def area(p): return sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))/2
def clockwise(p): return p if area(p) < 0 else p[::-1]
def clip_poly(poly, ymin, ymax):
    def half(pts, inside, inter):
        out=[]
        for i in range(len(pts)):
            a,b=pts[i],pts[(i+1)%len(pts)]
            ia,ib=inside(a),inside(b)
            if ia and ib: out.append(b)
            elif ia and not ib: out.append(inter(a,b))
            elif not ia and ib: out.append(inter(a,b)); out.append(b)
        return out
    def ix(y): return lambda a,b:(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]),y)
    if ymin is not None and poly: poly=half(poly,lambda p:p[1]>=ymin,ix(ymin))
    if ymax is not None and poly: poly=half(poly,lambda p:p[1]<=ymax,ix(ymax))
    return poly
def arc(cx,cy,rx,ry,a0,a1):
    n=max(6,int(abs(a1-a0)/5)); return [(cx+rx*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+ry*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def bez(p0,p1,p2,p3,n=18):
    out=[]
    for i in range(n+1):
        t=i/n; u=1-t
        out.append((u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0], u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]))
    return out
def stroke(pts,w,closed=False,cut=(False,False),miter=3.0,clip=None,k=0.0):
    h=w/2; P=[pts[0]]
    for p in pts[1:]:
        if math.hypot(p[0]-P[-1][0],p[1]-P[-1][1])>0.5: P.append(p)
    if closed and len(P)>2 and math.hypot(P[0][0]-P[-1][0],P[0][1]-P[-1][1])<0.5: P.pop()
    n=len(P); segs=n if closed else n-1; polys=[]; info=[]
    for i in range(segs):
        p,q=P[i],P[(i+1)%n]; dx,dy=q[0]-p[0],q[1]-p[1]; L=math.hypot(dx,dy); d=(dx/L,dy/L); nn=(-d[1],d[0]); info.append((p,q,d,nn))
    for i,(p,q,d,nn) in enumerate(info):
        a=(p[0]+nn[0]*h,p[1]+nn[1]*h); b=(q[0]+nn[0]*h,q[1]+nn[1]*h); c=(q[0]-nn[0]*h,q[1]-nn[1]*h); e=(p[0]-nn[0]*h,p[1]-nn[1]*h)
        if not closed and i==0 and cut[0] and k:
            a=(a[0]+d[0]*k,a[1]+d[1]*k); e=(e[0]-d[0]*k,e[1]-d[1]*k)
        if not closed and i==segs-1 and cut[1] and k:
            b=(b[0]+d[0]*k,b[1]+d[1]*k); c=(c[0]-d[0]*k,c[1]-d[1]*k)
        polys.append([a,b,c,e])
    rng=range(segs) if closed else range(1,segs)
    for i in rng:
        p1,q1,d1,n1=info[i-1]; p2,q2,d2,n2=info[i]; v=p2
        cr=d1[0]*d2[1]-d1[1]*d2[0]
        if abs(cr)<1e-6: continue
        s=-1 if cr>0 else 1
        A=(v[0]+s*n1[0]*h,v[1]+s*n1[1]*h); B=(v[0]+s*n2[0]*h,v[1]+s*n2[1]*h)
        den=1+n1[0]*n2[0]+n1[1]*n2[1]
        if den>1e-6 and 1/math.sqrt(den/2)<=miter:
            m=(v[0]+s*(n1[0]+n2[0])*h/den,v[1]+s*(n1[1]+n2[1])*h/den); polys.append([v,A,m,B])
        else: polys.append([v,A,B])
    if clip:
        polys=[clip_poly(p,clip[0],clip[1]) for p in polys]; polys=[p for p in polys if len(p)>=3]
    return polys
def rect(x0,y0,x1,y1): return [[(x0,y0),(x0,y1),(x1,y1),(x1,y0)]]
def flame(cx,y0,s,lean=0):
    """gota de fogo: ponta em cima, base redonda. s = largura."""
    pts=[(0.5,1.45)]
    pts+=bez((0.5,1.45),(0.46,1.05),(0.02,0.85),(0.02,0.42))[1:]
    pts+=bez((0.02,0.42),(0.02,0.1),(0.25,0),(0.5,0))[1:]
    pts+=bez((0.5,0),(0.75,0),(0.98,0.1),(0.98,0.42))[1:]
    pts+=bez((0.98,0.42),(0.98,0.72),(0.62,0.9),(0.5,1.45))[1:]
    return [[(cx+(x-0.5)*s+lean*(y*s*0.15),y0+y*s) for x,y in pts]]
def xf(pts,fn): return [fn(p) for p in pts]

# ---------------- desenho das letras ----------------
def make_glyphs(w):
    t=w/2; K=w*0.42; H=CAP; X=XH
    G={}      # nome -> (lista de (pts,kwargs) | polys prontos, cw)
    def S(pts,**kw): return ('s',pts,kw)
    def P(polys): return ('p',polys,{})
    def line(a,b,**kw): return S([a,b],**kw)
    E=120  # extensão para recorte limpo
    def bowl(xl,ytop,ybot,xr_,rx_frac=1.0):
        r=(ytop-ybot)/2; rx=r*rx_frac; xc=xr_-rx; return [(xl,ytop),(xc,ytop)]+arc(xc,ybot+r,rx,r,90,-90)+[(xl,ybot)]
    def ell(cx,cy,rx,ry): return S(arc(cx,cy,rx,ry,90,450),closed=True)
    # --- MAIÚSCULAS ---
    cw=620; xa=t+(cw/2-t)*0; 
    def diagL(cw,top=H,bottom=0): return ((t,bottom-E*0.0),(cw/2,top))
    # A
    cw=620; slope=(cw/2-t)/H
    apex=(cw/2,H); lft=(t+0-slope*E*0,0)
    G['A']=([S([(t-slope*E,-E),apex,(cw-t+slope*E,-E)],miter=14,clip=(0,H)),
             line((t+slope*190+8,190),(cw-t-slope*190-8,190),)],cw)
    # B
    cw=520; ym=H*0.53
    G['B']=([line((t,-E),(t,H+E),clip=(0,H)),S(bowl(t,H-t,ym,cw-t-30),cut=(False,False),miter=6),S(bowl(t,ym,t,cw-t),miter=6)],cw)
    # C
    cw=580
    G['C']=([S(arc(cw/2,H/2,cw/2-t,H/2-t,40,320),cut=(True,True),k=K)],cw)
    # D
    cw=580; xc=cw*0.38
    G['D']=([line((t,-E),(t,H+E),clip=(0,H)),S([(t,H-t),(xc,H-t)]+arc(xc,H/2,cw-t-xc,H/2-t,90,-90)+[(t,t)],miter=6)],cw)
    # E
    cw=480
    G['E']=([line((t,-E),(t,H+E),clip=(0,H)),line((t,H-t),(cw-t,H-t),cut=(False,True),k=K),line((t,H/2),(cw*0.84,H/2),cut=(False,True),k=K),line((t,t),(cw-t,t),cut=(False,True),k=K)],cw)
    # F
    cw=460
    G['F']=([line((t,-E),(t,H+E),clip=(0,H)),line((t,H-t),(cw-t,H-t),cut=(False,True),k=K),line((t,H*0.5),(cw*0.82,H*0.5),cut=(False,True),k=K)],cw)
    # G
    cw=620; cy=H/2
    G['G']=([S(arc(cw/2,cy,cw/2-t,H/2-t,40,360)+[(cw*0.52,cy)],cut=(True,False),k=K,miter=6)],cw)
    # H
    cw=580
    G['H']=([line((t,-E),(t,H+E),clip=(0,H)),line((cw-t,-E),(cw-t,H+E),clip=(0,H)),line((t,H/2),(cw-t,H/2))],cw)
    # I
    cw=w
    G['I']=([line((t,-E),(t,H+E),clip=(0,H))],cw)
    # J
    cw=430; r=min((cw-2*t)/2,170)
    G['J']=([S([(cw-t,H+E),(cw-t,t+r)]+arc(cw-t-r,t+r,r,r,0,-170)[1:],cut=(False,True),k=K,clip=(None,H))],cw)
    # K
    cw=560; ya=H*0.30
    G['K']=([line((t,-E),(t,H+E),clip=(0,H)),line((t+w*0.3,ya-E*0.35),(cw-t+0,H+E*0.35),clip=(0,H),),line((t+(cw-2*t)*0.38+w*0.1,H*0.52),(cw-t+10,-E*0.0),clip=(0,H))],cw)
    # L
    cw=440
    G['L']=([line((t,-E),(t,H+E),clip=(0,H)),line((t,t),(cw-t,t),cut=(False,True),k=K)],cw)
    # M
    cw=760
    G['M']=([line((t,-E),(t,H+E),clip=(0,H)),line((cw-t,-E),(cw-t,H+E),clip=(0,H)),S([(t+0,H+E*0.5),(cw/2,H*0.14),(cw-t,H+E*0.5)],miter=14,clip=(0,H))],cw)
    # N
    cw=620
    G['N']=([line((t,-E),(t,H+E),clip=(0,H)),line((cw-t,-E),(cw-t,H+E),clip=(0,H)),line((t,H+E*0.2),(cw-t,-E*0.2),clip=(0,H))],cw)
    # O
    cw=680
    G['O']=([ell(cw/2,H/2,cw/2-t,H/2-t)],cw)
    # P
    cw=490; yb=H*0.42
    G['P']=([line((t,-E),(t,H+E),clip=(0,H)),S(bowl(t,H-t,yb,cw-t),miter=6)],cw)
    # Q
    cw=680
    G['Q']=([ell(cw/2,H/2,cw/2-t,H/2-t),line((cw*0.58,H*0.26),(cw-t+30,-90),cut=(False,True),k=K)],cw)
    # R
    cw=520
    G['R']=([line((t,-E),(t,H+E),clip=(0,H)),S(bowl(t,H-t,yb,cw-t-30),miter=6),line((cw*0.42,yb-t*0.2),(cw-t,-E*0.0-20),clip=(0,H))],cw)
    # S
    def Sglyph(cw,Hh,y0=0):
        ry=(Hh/2-t)/2; rx=cw/2-t; cx=cw/2
        up=arc(cx,Hh/2+ry+y0,rx,ry,25,270); lo=arc(cx,Hh/2-ry+y0,rx,ry,90,-155)
        return S(up+lo[1:],cut=(True,True),k=K)
    cw=500; G['S']=([Sglyph(cw,H)],cw)
    # T
    cw=560
    G['T']=([line((0,H-t),(cw,H-t),clip=None),line((cw/2,-E),(cw/2,H),clip=(0,H))],cw)
    # U
    cw=580; ru=(cw-2*t)/2
    G['U']=([S([(t,H+E)]+[(t,ru+t)]+arc(cw/2,ru+t,cw/2-t,ru,180,360)[1:]+[(cw-t,H+E)],clip=(0,H),miter=4)],cw)
    # V
    cw=640; dx=(cw/2-t)/H
    G['V']=([S([(t-dx*E,H+E),(cw/2,0),(cw-t+dx*E,H+E)],miter=14,clip=(0,H))],cw)
    # W
    cw=900; dx=(cw/4-t)/H
    G['W']=([S([(t-dx*E,H+E),(cw*0.25,0),(cw*0.5,H*0.72),(cw*0.75,0),(cw-t+dx*E,H+E)],miter=14,clip=(0,H))],cw)
    # X
    cw=600
    G['X']=([line((t-60,H+E*0.3),(cw-t+60,-E*0.3),clip=(0,H)),line((cw-t+60,H+E*0.3),(t-60,-E*0.3),clip=(0,H))],cw)
    # Y
    cw=620
    G['Y']=([S([(t-30,H+E*0.4),(cw/2,H*0.44)],clip=(0,H)),S([(cw-t+30,H+E*0.4),(cw/2,H*0.44)],clip=(0,H)),line((cw/2,-E),(cw/2,H*0.5),clip=(0,H))],cw)
    # Z
    cw=520
    G['Z']=([S([(t,H-t),(cw-t,H-t),(t,t),(cw-t,t)],miter=8,cut=(True,True),k=K)],cw)
    # --- minúsculas ---
    cxh=X/2
    def o_ell(cw): return ell(cw/2,cxh,cw/2-t,X/2-t)
    cw=540; G['o']=([o_ell(cw)],cw)
    cw=500; G['c']=([S(arc(cw/2,cxh,cw/2-t,X/2-t,42,318),cut=(True,True),k=K)],cw)
    cw=540; G['e']=([S([(t,cxh),(cw-t,cxh)]+arc(cw/2,cxh,cw/2-t,X/2-t,0,318),cut=(False,True),k=K,miter=6)],cw)
    cw=540; G['a']=([o_ell(cw),line((cw-t,-E),(cw-t,X+E),clip=(0,X))],cw)
    cw=540; G['d']=([o_ell(cw),line((cw-t,-E),(cw-t,ASC+E),clip=(0,ASC))],cw)
    cw=540; G['b']=([o_ell(cw),line((t,-E),(t,ASC+E),clip=(0,ASC))],cw)
    cw=540; G['q']=([o_ell(cw),line((cw-t,DESC-E),(cw-t,X+E),clip=(DESC,X))],cw)
    cw=540; G['p']=([o_ell(cw),line((t,DESC-E),(t,X+E),clip=(DESC,X))],cw)
    cw=540; rh=(cw-2*t)/2*0.92
    G['g']=([o_ell(cw),S([(cw-t,X+E),(cw-t,DESC+t+rh)]+arc(cw-t-rh,DESC+t+rh,rh,rh,0,-160)[1:],cut=(False,True),k=K,clip=(None,X))],cw)
    def arch(x0,x1,ry):
        cy=X-t-ry; return [(x0,cy)]+arc((x0+x1)/2,cy,(x1-x0)/2,ry,180,0)[1:]+[(x1,cy),(x1,-E)]
    cw=540; ryn=X*0.36
    G['n']=([line((t,-E),(t,X+E),clip=(0,X)),S(arch(t,cw-t,ryn),clip=(0,None),miter=6)],cw)
    cw=540; G['h']=([line((t,-E),(t,ASC+E),clip=(0,ASC)),S(arch(t,cw-t,ryn),clip=(0,None),miter=6)],cw)
    cw=860; xm=(cw-2*t)/2+t
    G['m']=([line((t,-E),(t,X+E),clip=(0,X)),S(arch(t,xm,ryn),clip=(0,None),miter=6),S(arch(xm,cw-t,ryn),clip=(0,None),miter=6)],cw)
    cw=400
    G['r']=([line((t,-E),(t,X+E),clip=(0,X)),S([(t,X-t-ryn)]+arc(t+ (cw-2*t)*0.9,X-t-ryn,(cw-2*t)*0.9,ryn,180,60)[1:],cut=(False,True),k=K)],cw)
    cw=540; 
    G['u']=([line((cw-t,-E),(cw-t,X+E),clip=(0,X)),S([(t,X+E)]+[(t,X-t-(X-t-ryn))]+[(t,X-(X-t-ryn)-0)] ,clip=(0,X))],cw)
    # u = n girado 180
    def rot(items,cw_,hh):
        out=[]
        for kind,pts,kw in items:
            if kind=='s':
                kw=dict(kw); 
                if 'clip' in kw: kw['clip']=None
                out.append(('s',xf(pts,lambda p:(cw_-p[0],hh-p[1])),kw))
        return out
    G['u']=(rot([ ('s',[(t,X+E),(t,-E)],{}), ('s',arch(t,cw-t,ryn),{'miter':6}) ],cw,X),cw)
    G['u']=([S([(cw-p[0],X-p[1]) for p in [(t,-E),(t,X+E)]],clip=(0,X)),S([(cw-p[0],X-p[1]) for p in arch(t,cw-t,ryn)],clip=(None,X),miter=6)],cw)
    cw=w; G['i']=([line((t,-E),(t,X+E),clip=(0,X)),P(flame(t,X+95,w*1.55))],cw)
    cw=300; xj=cw-t; rj=min((cw-2*t)*0.9,150)
    G['j']=([S([(xj,X+E),(xj,DESC+t+rj)]+arc(xj-rj,DESC+t+rj,rj,rj,0,-160)[1:],cut=(False,True),k=K,clip=(None,X)),P(flame(xj,X+95,w*1.55))],cw)
    cw=w; G['l']=([line((t,-E),(t,ASC+E),clip=(0,ASC))],cw)
    cw=500; G['k']=([line((t,-E),(t,ASC+E),clip=(0,ASC)),line((t+w*0.2,X*0.28),(cw-t+30,X+E*0.3),clip=(0,X)),line((t+(cw-2*t)*0.34+w*0.3,X*0.55),(cw-t+10,-E*0.0-0),clip=(0,X))],cw)
    cw=380; rt=110; xs=t+8
    G['t']=([S([(xs,640+E),(xs,t+rt)]+arc(xs+rt,t+rt,rt,rt,180,290)[1:],cut=(False,True),k=K,clip=(None,640)),line((t-20,X-t),(cw-t,X-t),cut=(False,True),k=K)],cw)
    cw=400; xf_=t+60; rf=140
    G['f']=([S([(xf_,-E),(xf_,ASC-t-rf)]+arc(xf_+rf,ASC-t-rf,rf,rf,180,80)[1:],cut=(False,True),k=K,clip=(0,None)),line((t-10,X-t),(cw*0.9,X-t),cut=(False,True),k=K)],cw)
    cw=480; G['s']=([Sglyph(cw,X)],cw)
    cw=560; dx=(cw/2-t)/X
    G['v']=([S([(t-dx*E,X+E),(cw/2,0),(cw-t+dx*E,X+E)],miter=14,clip=(0,X))],cw)
    cw=820; dx=(cw/4-t)/X
    G['w']=([S([(t-dx*E,X+E),(cw*0.25,0),(cw*0.5,X*0.7),(cw*0.75,0),(cw-t+dx*E,X+E)],miter=14,clip=(0,X))],cw)
    cw=540
    G['x']=([line((t-50,X+E*0.3),(cw-t+50,-E*0.3),clip=(0,X)),line((cw-t+50,X+E*0.3),(t-50,-E*0.3),clip=(0,X))],cw)
    cw=560; # y
    xb=lambda y: (cw-t+40)+((t+60)-(cw-t+40))*((X+E*0.3)-y)/((X+E*0.3)-(DESC-E*0.2))
    G['y']=([line((t-40,X+E*0.3),(xb(70),70),clip=(0,X)),line((cw-t+40,X+E*0.3),(t+60,DESC-E*0.2),clip=(DESC,X))],cw)
    cw=480; G['z']=([S([(t,X-t),(cw-t,X-t),(t,t),(cw-t,t)],miter=8,cut=(True,True),k=K)],cw)
    # --- números ---
    cw=540; G['0']=([ell(cw/2,H/2,cw/2-t,H/2-t)],cw)
    cw=400; G['1']=([line((cw*0.62,-E),(cw*0.62,H),clip=(0,H)),line((t,H*0.74),(cw*0.62,H-t*0.2),cut=(True,False),k=K,clip=(None,H))],cw)
    cw=500; ry2=H*0.27
    G['2']=([S(arc(cw/2,H-t-ry2,cw/2-t,ry2,165,-40)+[(t,t),(cw-t,t)],cut=(True,True),k=K,miter=8)],cw)
    cw=500; ryU=(H/2-t)/2*1.0; rxU=cw/2-t-14; 
    G['3']=([S(arc(cw/2,H-t-ryU*1.0,rxU,ryU,155,-90),cut=(True,False),k=K),S(arc(cw/2,t+ryU*1.12,cw/2-t,ryU*1.12,90,-155),cut=(False,True),k=K),line((cw*0.36,H/2+t*0.1),(cw/2,H/2+t*0.1))],cw)
    cw=540
    G['4']=([line((cw*0.68,-E),(cw*0.68,H+E),clip=(0,H)),S([(cw*0.68,H),(t,H*0.3),(cw-t,H*0.3)],miter=14,clip=(0,H))],cw)
    cw=500; cyb=H*0.32; ryb=cyb-t; rxb=cw/2-t-10
    pb=(cw/2-10+rxb*math.cos(math.radians(135)),cyb+ryb*math.sin(math.radians(135)))
    G['5']=([S([(cw-t-10,H-t),(t+36,H-t),pb]+arc(cw/2-10,cyb,rxb,ryb,135,-150)[1:],cut=(True,True),k=K,miter=8)],cw)
    cw=520; cy6=H*0.33; ry6=cy6-t
    G['6']=([ell(cw/2,cy6,cw/2-t,ry6),S(bez((cw*0.86,H-t),(cw*0.32,H-t),(t,H*0.66),(t,cy6)),cut=(True,False),k=K)],cw)
    G['9']=([(kind,xf(pts,lambda p:(cw-p[0],H-p[1])),kw) for kind,pts,kw in G['6'][0]],cw)
    cw=480; G['7']=([S([(t,H-t),(cw-t,H-t),(cw*0.3,-E*0.0)],miter=10,clip=(0,H))],cw)
    cw=520; cb=H*0.27; rb=cb-t; ymid=cb+rb; yt=H-t; cyt=(ymid+yt)/2; ryt=(yt-ymid)/2
    G['8']=([ell(cw/2,cb,cw/2-t,rb),ell(cw/2,cyt,cw/2-t-26,ryt)],cw)
    # --- pontuação ---
    d=w*1.0
    G['.']=([P(rect(0,0,d,d))],d)
    G[',']=([P(rect(0,0,d,d)),line((d*0.7,d*0.2),(d*0.1,-d*1.6),clip=None)],d)
    G[':']=([P(rect(0,0,d,d)),P(rect(0,X-d,d,X))],d)
    G[';']=([P(rect(0,X-d,d,X)),P(rect(0,0,d,d)),line((d*0.7,d*0.2),(d*0.1,-d*1.6))],d)
    G['!']=([line((t,H),(t,260),clip=(None,H)),P(rect(0,0,w,w))],w)
    cw=440; ryq=H*0.26
    G['?']=([S(arc(cw/2,H-t-ryq,cw/2-t,ryq,170,-55)+[(cw/2,290),(cw/2,230)],cut=(True,False),k=K,miter=8),P(rect(cw/2-t,0,cw/2+t,w))],cw)
    G['-']=([line((0,X*0.5),(340,X*0.5))],340)
    G['–']=([line((0,X*0.5),(520,X*0.5))],520)
    G['—']=([line((0,X*0.5),(860,X*0.5))],860)
    G['·']=([P(rect(0,X*0.5-d/2,d,X*0.5+d/2))],d)
    G["'"]=([line((t,H),(t,H-230))],w)
    G['"']=([line((t,H),(t,H-230)),line((t+w*1.8,H),(t+w*1.8,H-230))],w*2.8)
    G['“']=([line((t+55,H),(t,H-230)),line((t+w*1.8+55,H),(t+w*1.8,H-230))],w*2.8+55)
    G['”']=([line((t+55,H),(t,H-230)),line((t+w*1.8+55,H),(t+w*1.8,H-230))],w*2.8+55)
    G['’']=([line((t+55,H),(t,H-230))],w+55)
    G['‘']=G['’']
    G['(']=([S(arc(430,H*0.42,380,800,148,212),cut=(True,True),k=K)],300)
    G[')']=([S(arc(-130,H*0.42,380,800,32,-32),cut=(True,True),k=K)],300)
    G['/']=([line((0,-120),(330,H+30))],330)
    G['+']=([line((0,X*0.52),(400,X*0.52)),line((200,X*0.52-200),(200,X*0.52+200))],400)
    G['…']=([P(rect(0,0,d,d)),P(rect(d*2,0,d*3,d)),P(rect(d*4,0,d*5,d))],d*5)
    return G

BEAR={'round':40,'straight':64,'diag':18}
RND=set('OCGQSoceadbpqgs0689235')
DIA=set('AVWXYvwxy7')
def bearings(ch,w):
    k=w/78.0
    if ch in DIA: return 30*k,30*k
    if ch in RND: return 54*k,54*k
    if ch in 'T': return 26*k,26*k
    if ch in 'frt': return 56*k,22*k
    if ch=='j': return 10*k,80*k
    if ch in '.,:;!?·-–—\'"“”‘’()/+…': return 50*k,50*k
    return 80*k,80*k

def to_polys(items,w):
    out=[]
    for kind,data,kw in items:
        if kind=='s': out+=stroke(data,w,**kw)
        else: out+=data
    return out

ACC=['ÁÀÂÃÉÊÍÓÔÕÚÜÇáàâãéêíóôõúüç']
ACCMAP={'Á':('A','acute'),'À':('A','grave'),'Â':('A','circ'),'Ã':('A','tilde'),'É':('E','acute'),'Ê':('E','circ'),'Í':('I','acute'),
        'Ó':('O','acute'),'Ô':('O','circ'),'Õ':('O','tilde'),'Ú':('U','acute'),'Ü':('U','diae'),'Ç':('C','ced'),
        'á':('a','acute'),'à':('a','grave'),'â':('a','circ'),'ã':('a','tilde'),'é':('e','acute'),'ê':('e','circ'),'í':('i_','acute'),
        'ó':('o','acute'),'ô':('o','circ'),'õ':('o','tilde'),'ú':('u','acute'),'ü':('u','diae'),'ç':('c','ced')}

def accent(kind,cx,top,w):
    wa=w*0.86; ya=top+70
    if kind=='acute': return stroke([(cx-48,ya),(cx+58,ya+122)],wa,cut=(True,True),k=wa*0.3)
    if kind=='grave': return stroke([(cx-58,ya+122),(cx+48,ya)],wa,cut=(True,True),k=wa*0.3)
    if kind=='circ': return stroke([(cx-90,ya),(cx,ya+100),(cx+90,ya)],wa,miter=6)
    if kind=='tilde':
        pts=[(cx-95+i*190/16, ya+55+28*math.sin(i/16*2*math.pi)) for i in range(17)]; return stroke(pts,wa)
    if kind=='diae': return rect(cx-100-wa/2,ya+10,cx-100+wa/2,ya+10+wa)+rect(cx+100-wa/2,ya+10,cx+100+wa/2,ya+10+wa)
    if kind=='ced': return stroke([(cx,10),(cx+10,-60),(cx-45,-120)],wa*0.9,cut=(False,True),k=wa*0.3,miter=6)
    return []

def bbox(polys):
    xs=[x for p in polys for x,_ in p]; return min(xs),max(xs)

def build_weight(w,family,style,out_name,weight_class):
    G=make_glyphs(w)
    glyphs={'.notdef':None}; order=['.notdef']; cmap={}; adv={}
    def add(name,uni,polys,bl,br):
        x0,x1=bbox(polys); dx=bl-x0
        polys=[[(x+dx,y) for x,y in p] for p in polys]
        pen=TTGlyphPen(None)
        for p in polys:
            p=[(round(x),round(y)) for x,y in clockwise(p)]
            if len(p)<3: continue
            pen.moveTo(p[0]); [pen.lineTo(q) for q in p[1:]]; pen.closePath()
        glyphs[name]=pen.glyph(); order.append(name); adv[name]=int(round(x1-x0+bl+br))
        if uni is not None: cmap[uni]=name
    def nm(c): return 'uni%04X'%ord(c)
    for ch,(items,cw) in G.items():
        polys=to_polys(items,w); bl,br=bearings(ch,w)
        add(nm(ch),ord(ch),polys,bl,br)
        if ch.isalpha() and ch.islower() and ch.upper() in G: pass
    # i sem ponto para acentuar
    inod=to_polys([G['i'][0][0]],w)
    # maiúsculas vazam pra minúsculas e vice-versa? não: cada uma tem desenho próprio. acentuadas:
    for ch,(base,kind) in ACCMAP.items():
        if base=='i_': bp=inod; top=XH; bw=G['i']; bch='i'
        else: bp=to_polys(G[base][0],w); bch=base; top=CAP if base.isupper() else XH
        x0,x1=bbox(bp); cx=(x0+x1)/2
        polys=bp+accent(kind,cx,top,w)
        bl,br=bearings(bch,w); add(nm(ch),ord(ch),polys,bl,br)
    # espaço
    sp=TTGlyphPen(None).glyph(); glyphs['space']=sp; order.append('space'); adv['space']=260; cmap[32]='space'; cmap[0xA0]='space'
    # .notdef: retângulo vazado
    pen=TTGlyphPen(None); 
    for ring,inv in [([(60,0),(60,700),(460,700),(460,0)],False),([(120,60),(400,60),(400,640),(120,640)],True)]:
        r=ring if not inv else ring[::-1]; pen.moveTo(r[0]); [pen.lineTo(q) for q in r[1:]]; pen.closePath()
    glyphs['.notdef']=pen.glyph(); adv['.notdef']=520
    order=['.notdef']+[n for n in order if n!='.notdef']
    fb=FontBuilder(UPM,isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap)
    fb.setupGlyf({n:glyphs[n] for n in order}); fb.setupHorizontalMetrics({n:(adv[n],0) for n in order})
    # lsb real
    from fontTools.ttLib.tables._g_l_y_f import Glyph
    gl=fb.font['glyf']; hm=fb.font['hmtx']
    for n in order:
        g=gl[n]; g.recalcBounds(gl) if hasattr(g,'recalcBounds') else None
        hm.metrics[n]=(adv[n],getattr(g,'xMin',0) if g.numberOfContours else 0)
    fb.setupHorizontalHeader(ascent=1000,descent=-350)
    fb.setupNameTable({'familyName':family,'styleName':style})
    fb.setupOS2(sTypoAscender=1000,sTypoDescender=-350,sTypoLineGap=0,usWinAscent=1100,usWinDescent=420,usWeightClass=weight_class,sxHeight=XH,sCapHeight=CAP,fsType=0)
    fb.setupPost(); fb.setupDummyDSIG() if False else None
    ttf=os.path.join(OUT,out_name+'.ttf'); fb.save(ttf)
    from fontTools.ttLib import TTFont
    f=TTFont(ttf); f.flavor='woff2'; f.save(os.path.join(OUT,out_name+'.woff2'))
    return len(order)

if __name__=='__main__':
    for w,style,cls in [(52,'Light',300),(78,'Regular',400),(122,'Bold',700)]:
        n=build_weight(w,'Brasa Sans',style,'BrasaSans-'+style,cls); print(style,n,'glifos')
