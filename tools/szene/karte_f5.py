from fit4 import *
pp=np.load('pa0.npy')
print('pano');warp('pano-nachher.jpg',lambda V,W,H:pano(pp,V,W,H,0),'pano',((2.6,34,25,1),(3,30,50,2),(3.4,22,90,2),(4,16,200,3),(4.6,10,350,3),(5.2,7,700,4),(5.8,5,1300,4),(6.3,3.5,2200,5)),4.2)
# p2 neu: freie quadratische Startanpassung
M=dict(vega=(729,185),deneb=(472,409),altair=(947,647),sadr=(556,424))
