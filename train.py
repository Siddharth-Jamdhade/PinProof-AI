"""Reproduce the synthetic patch classifier. No customer photographs are used."""
import numpy as np, json
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import confusion_matrix
from pathlib import Path
y,x=np.mgrid[-15:16,-15:16]/15
r=np.hypot(x,y)
bins=[(r<=.38), (r>.38)&(r<=.65),(r>.65)&(r<=.84),(r>.84)&(r<=1)]
masks=[b&q for b in bins for q in ((x>=0)&(y>=0),(x<0)&(y>=0),(x<0)&(y<0),(x>=0)&(y<0))]
def sample(seed,n):
    rng=np.random.default_rng(seed)
    u=rng.uniform
    features=[]; labels=[]
    for i in range(n):
        kind=i%3
        img=u(.55,.975)+u(-.125,.125)*x+u(-.11,.11)*y+rng.normal(0,u(.001,.064),x.shape)
        d=np.hypot(x-u(-.08,.08),y-u(-.08,.08))
        if kind==1 or (kind==2 and rng.random()<.5):
            img[d<u(.53,.71)]=u(.012,.25)+rng.normal(0,.021)
        if kind==0:
            if rng.random()<.5:
                img-=u(.24,.65)*np.exp(-((x-u(-.5,.5))**2/u(.02,.34)+(y-u(-.5,.5))**2/u(.02,.36)))
            if rng.random()<.5: img[abs(y-x*u(-1,1)-u(-.5,.5))<.065]*=.22
        if kind==2:
            if rng.random()<.52: img[abs(x-u(-.25,.25)+y*u(-1,1))<u(.26,.9)]=1
            else: img[x+y*u(-1,1)<u(-.12,1.5)]=u(.04,.24)
        img=img.clip(0,1)
        features.append([img[m].mean() for m in masks])
        labels.append(kind)
    return features,labels
X,Y=sample(2361,5400)
model=MLPClassifier((24,12),random_state=72,max_iter=320,early_stopping=True,validation_fraction=.15).fit(X,Y)
test,truth=sample(9122,1200)
def q(a):
    scale=abs(a).max()/127
    return dict(s=round(scale,10),v=np.rint(a/scale).astype(int).tolist())
layers=[dict(w=q(w),b=b.round(7).tolist()) for w,b in zip(model.coefs_,model.intercepts_)]
a=np.array(test)
for i,l in enumerate(layers):
    a=a@(np.array(l['w']['v'])*l['w']['s'])+l['b']
    if i<2:a=a.clip(0)
pred=a.argmax(1)
out=dict(layers=layers,train=len(Y),test=len(truth),correct=int((pred==truth).sum()),confusion=confusion_matrix(truth,pred).tolist())
print({k:v for k,v in out.items() if k!='layers'})
Path('model.js').write_text('const MODEL='+json.dumps(out,separators=(',',':'))+';\n')
