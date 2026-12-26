import numpy as np,cv2,os
for f,w,h,o in (('a.bin',1920,1080,'loch.webp'),('b.bin',900,1400,'loch-hoch.webp')):
    x=np.fromfile(f,np.float32).reshape(h,w,3);b=np.clip(x-.5,0,4)
    g=x+sum(a*cv2.GaussianBlur(b,(0,0),s) for s,a in((5,.16),(18,.12),(60,.10)))
    g=g*np.array([1.0,.97,.93]);y=(g*(2.51*g+.03))/(g*(2.43*g+.59)+.14);y=np.clip(y,0,1)**(1/2.1);y+=np.random.default_rng(1).normal(0,.006,y.shape)
    y=(np.clip(y,0,1)*255).astype(np.uint8)[...,::-1];cv2.imwrite(o,y,[cv2.IMWRITE_WEBP_QUALITY,76]);cv2.imwrite(o.replace('webp','png'),y);print(o,os.path.getsize(o)//1024)
