import csv,gzip,numpy as np
R=[];
hdr=None
for f in ('ATHYG-Database/data/athyg_v32-1.csv.gz','ATHYG-Database/data/athyg_v32-2.csv.gz'):
    with gzip.open(f,'rt') as fh:
        rd=csv.reader(fh)
        for i,r in enumerate(rd):
            if hdr is None: hdr=r;I={k:j for j,k in enumerate(hdr)};continue
            if r[0]=='id' : continue
            try: ra=float(r[I['ra']])*15;de=float(r[I['dec']]);m=float(r[I['mag']])
            except: continue
            c=r[I['ci']]; R.append((ra,de,m,float(c) if c else np.nan))
a=np.array(R,np.float32);print(a.shape,np.isfinite(a[:,3]).mean(),np.percentile(a[:,2],[1,50,95,99]));np.save('athyg.npy',a)
