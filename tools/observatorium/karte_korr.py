ci=a[:,3].copy();rg=np.random.default_rng(2)
for lo in range(0,90,5):
    q=(np.abs(b)>=lo)&(np.abs(b)<lo+5);miss=q&~np.isfinite(ci);ok=np.where(q&np.isfinite(ci))[0];ci[miss]=a[rg.choice(ok,miss.sum()),3]
