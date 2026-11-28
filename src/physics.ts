export type Node={x:number;y:number;z:number;vx:number;vy:number;vz:number;mass:number};
export type Beam={a:number;b:number;rest:number;original:number; stiffness:number; damping:number; strain:number;broken:boolean};
export type Wheel={mount:number;x:number;y:number;z:number;vy:number;spin:number;load:number;compression:number;grounded:boolean};
export class SoftBody {
 nodes:Node[]=[]; beams:Beam[]=[]; wheels:Wheel[]=[];
 reset(){this.nodes=[];this.beams=[];this.wheels=[];
 for(let s=0;s<7;s++)for(let h=0;h<2;h++)for(let w=0;w<3;w++){
 const z=(s-3)*.8; const width=s===0||s===6?.78:.95;
 this.nodes.push({x:(w-1)*width,y:1.4+h*(s>=2&&s<=4?1.1:.55),z,vx:0,vy:0,vz:0,mass:h===0?65:25});
 }
 for(let a=0;a<this.nodes.length;a++)for(let b=a+1;b<this.nodes.length;b++){
 const p=this.nodes[a],q=this.nodes[b];if(Math.abs(p.z-q.z)>.81)continue;
 const l=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);if(l>2.3)continue;
 const k=p.y<1.5&&q.y<1.5?180000:85000;
 this.beams.push({a,b,rest:l,original:l,stiffness:k,damping:2*.65*Math.sqrt(k/(1/p.mass+1/q.mass)),strain:0,broken:false});
 }
 for(const mount of [6,8,30,32]){const n=this.nodes[mount];this.wheels.push({mount,x:n.x,y:n.y-.48,z:n.z,vy:0,spin:0,load:0,compression:0,grounded:false});}
 }
 constructor(){this.reset()}
 step(dt:number){const sub=dt/8;for(let i=0;i<8;i++)this.integrate(sub);}
 private integrate(dt:number){
 for(const n of this.nodes)n.vy-=9.81*dt;
 this.suspension(dt);
 for(const b of this.beams){if(b.broken)continue;const p=this.nodes[b.a],q=this.nodes[b.b],x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=Math.hypot(x,y,z);if(l<1e-8)continue;
 const nx=x/l,ny=y/l,nz=z/l;const v=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny+(q.vz-p.vz)*nz;
 b.strain=(l-b.rest)/b.rest;
 if(Math.abs(b.strain)>.45){b.broken=true;continue;}
 if(Math.abs(b.strain)>.08)b.rest=Math.max(b.original*.55,Math.min(b.original*1.45,b.rest+(l-b.rest)*Math.min(1,dt*8)));
 const impulse=(b.stiffness*(l-b.rest)+b.damping*v)*dt;
 p.vx+=nx*impulse/p.mass;p.vy+=ny*impulse/p.mass;p.vz+=nz*impulse/p.mass;
 q.vx-=nx*impulse/q.mass;q.vy-=ny*impulse/q.mass;q.vz-=nz*impulse/q.mass;
 }
 for(const n of this.nodes){n.x+=n.vx*dt;n.y+=n.vy*dt;n.z+=n.vz*dt;if(n.y<.08){n.y=.08;const impact=Math.max(0,-n.vy);n.vy=impact*.08;const speed=Math.hypot(n.vx,n.vz);const scale=speed>0?Math.max(0,1-.65*impact/speed):0;n.vx*=scale;n.vz*=scale;} this.contactBox(n);}
 for(let a=0;a<this.nodes.length;a++)for(let b=a+1;b<this.nodes.length;b++){const p=this.nodes[a],q=this.nodes[b];const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=Math.hypot(x,y,z);if(l>=.16||l<1e-8)continue;const f=(.16-l)/l,wp=q.mass/(p.mass+q.mass),wq=1-wp;p.x-=x*f*wp;p.y-=y*f*wp;p.z-=z*f*wp;q.x+=x*f*wq;q.y+=y*f*wq;q.z+=z*f*wq;}

 }
 private suspension(dt:number){
 for(const w of this.wheels){
 const n=this.nodes[w.mount];const radius=.34,rest=.48,mass=35;
 w.x=n.x;w.z=n.z;
 const length=n.y-w.y;
 const compression=rest-length;
 const force=36000*compression+3200*(w.vy-n.vy);
 const spring=Math.max(-12000,Math.min(30000,force));
 n.vy+=spring*dt/n.mass;
 w.vy+=(-9.81-spring/mass)*dt;
 w.y+=w.vy*dt;
 w.grounded=w.y<=radius;
 w.load=0;
 if(w.grounded){w.load=Math.max(0,-w.vy*mass/dt);w.y=radius;w.vy=0;
 const drag=Math.min(1,dt*1.5);n.vx*=1-drag;
 w.spin+=n.vz/radius*dt;
 }
 w.compression=compression;
 }
 }
 private contactBox(n:Node){
 const lo=[2.92,.0,-1.58],hi=[4.08,1.58,1.58],v=[n.x,n.y,n.z];
 if(v.some((x,i)=>x<=lo[i]||x>=hi[i]))return;
 let axis=0,side=0,best=Infinity;
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){const d=j?hi[i]-v[i]:v[i]-lo[i];if(d<best){best=d;axis=i;side=j;}}
 v[axis]=side?hi[axis]:lo[axis];[n.x,n.y,n.z]=v;
 const vel=[n.vx,n.vy,n.vz];if(vel[axis]*(side?1:-1)<0)vel[axis]*=-.1;[n.vx,n.vy,n.vz]=vel;
 }
 get brokenCount(){return this.beams.filter(b=>b.broken).length}
 get maxStrain(){return Math.max(0,...this.beams.map(b=>Math.abs(b.strain)))}
 get permanentDeformation(){return Math.max(0,...this.beams.map(b=>Math.abs(b.rest/b.original-1)))}
}