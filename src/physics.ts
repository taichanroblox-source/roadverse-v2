import {terrainHeight} from "./terrain.ts";
import {CollisionGrid,type Collider} from "./collision.ts";
export type Node={x:number;y:number;z:number;vx:number;vy:number;vz:number;mass:number};
export type Beam={a:number;b:number;rest:number;original:number; stiffness:number; damping:number; strain:number;broken:boolean};
export type Wheel={mount:number;x:number;y:number;z:number;vy:number;spin:number;load:number;compression:number;grounded:boolean;angle:number};
export class SoftBody {
 damage=[0,0,0,0];
 engineHealth=1; tireHealth=[1,1,1,1];
 dents:{x:number;z:number;nx:number;nz:number;depth:number;radius:number}[]=[];
 private agents:Collider[]=[];
 setAgents(items:Collider[]){this.agents=items;}
 private recordDamage(nx:number,nz:number,box:Collider){
 const f=this.nodes[31],b=this.nodes[7],yaw=Math.atan2(f.x-b.x,f.z-b.z);
 const speed=Math.max(0,-this.nodes.reduce((sum,n)=>sum+n.vx*nx+n.vz*nz,0)/this.nodes.length);
 if(speed<2)return;
 const x=nx*Math.cos(yaw)-nz*Math.sin(yaw),z=nx*Math.sin(yaw)+nz*Math.cos(yaw);
 const index=Math.abs(z)>Math.abs(x)?(z<0?0:1):(x<0?2:3);
 this.damage[index]=Math.min(.65,this.damage[index]+(speed-2)*.018);
 const c=this.nodes[19],dx=box.x-c.x,dz=box.z-c.z;
 const px=Math.max(-1.03,Math.min(1.03,dx*Math.cos(yaw)-dz*Math.sin(yaw))),pz=Math.max(-2.425,Math.min(2.425,dx*Math.sin(yaw)+dz*Math.cos(yaw)));
 const hitX=Math.abs(x)>Math.abs(z)?-Math.sign(x)*1.03:px,hitZ=Math.abs(z)>=Math.abs(x)?-Math.sign(z)*2.425:pz;
 const depth=Math.min(.75,(speed-2)*.034),radius=Math.min(1.6,.48+Math.min(box.hx,box.hz)*.5+Math.min(.35,speed*.012));
 // Gameplay-only component wear derived from the existing cosmetic damage.
 this.engineHealth=Math.max(.15,1-this.damage[0]*1.3);
 this.tireHealth=[2,3,2,3].map((side,i)=>Math.max(.25,1-this.damage[side]*.85-this.damage[i<2?1:0]*.35));
 const old=this.dents.find(d=>Math.hypot(d.x-hitX,d.z-hitZ)<.25&&d.nx*x+d.nz*z>.7);
 if(old)old.depth=Math.min(.75,old.depth+depth);else if(this.dents.length<64)this.dents.push({x:hitX,z:hitZ,nx:x,nz:z,depth,radius});
 }

 private city=new CollisionGrid();
 setWorld(items:Collider[]){this.city=new CollisionGrid(items);}

 reverseTarget=0; reversing=false; throttle=0; brake=0; steer=0; steerTarget=0; throttleTarget=0; rpm=800; gear=1; speed=0;
 nodes:Node[]=[]; beams:Beam[]=[]; wheels:Wheel[]=[];
 reset(){this.engineHealth=1;this.tireHealth=[1,1,1,1];this.damage=[0,0,0,0];this.dents=[];this.nodes=[];this.beams=[];this.wheels=[];this.reverseTarget=0;this.reversing=false;this.rpm=800;this.gear=1;this.speed=0;this.steer=0;this.steerTarget=0;this.throttleTarget=0;this.throttle=0;this.brake=0;
 for(let s=0;s<7;s++)for(let h=0;h<2;h++)for(let w=0;w<3;w++){
 const z=(s-3)*.8; const width=s===0||s===6?.78:.95;
 this.nodes.push({x:(w-1)*width,y:.72+h*(s>=2&&s<=4?1.1:.55),z,vx:0,vy:0,vz:0,mass:h===0?65:25});
 }
 for(let a=0;a<this.nodes.length;a++)for(let b=a+1;b<this.nodes.length;b++){
 const p=this.nodes[a],q=this.nodes[b];if(Math.abs(p.z-q.z)>.81)continue;
 const l=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);if(l>2.3)continue;
 const k=a%6<3&&b%6<3?180000:85000;
 this.beams.push({a,b,rest:l,original:l,stiffness:k,damping:2*.65*Math.sqrt(k/(1/p.mass+1/q.mass)),strain:0,broken:false});
 }
 for(const mount of [6,8,30,32]){const n=this.nodes[mount];this.wheels.push({mount,x:n.x,y:n.y-.48,z:n.z,vy:0,spin:0,load:0,compression:0,grounded:false,angle:0});}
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
 for(const n of this.nodes){n.x+=n.vx*dt;n.y+=n.vy*dt;n.z+=n.vz*dt;if(n.y<terrainHeight(n.x,n.z)+.08){n.y=terrainHeight(n.x,n.z)+.08;const impact=Math.max(0,-n.vy);n.vy=impact*.08;const speed=Math.hypot(n.vx,n.vz);const scale=speed>0?Math.max(0,1-.65*impact/speed):0;n.vx*=scale;n.vz*=scale;} this.contactBox(n);}
 for(let a=0;a<this.nodes.length;a++)for(let b=a+1;b<this.nodes.length;b++){const p=this.nodes[a],q=this.nodes[b];const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=Math.hypot(x,y,z);if(l>=.16||l<1e-8)continue;const f=(.16-l)/l,wp=q.mass/(p.mass+q.mass),wq=1-wp;p.x-=x*f*wp;p.y-=y*f*wp;p.z-=z*f*wp;q.x+=x*f*wq;q.y+=y*f*wq;q.z+=z*f*wq;}

 this.shellContact();
 this.cityContact();
 }
 private cityContact(){
 const c=this.nodes[19],f=this.nodes[31],b=this.nodes[7];
 const yaw=Math.atan2(f.x-b.x,f.z-b.z),s=Math.sin(yaw),co=Math.cos(yaw);
 for(const box of [...this.city.nearby(c.x,c.z,3.2),...this.agents.filter(b=>Math.abs(b.x-c.x)<6&&Math.abs(b.z-c.z)<6)]){
 if(c.y-.5>box.height||c.y+1.2<0)continue;
 const axes=[[1,0],[0,1],[co,-s],[s,co]];
 let depth=Infinity,nx=0,nz=0;
 for(const [x,z] of axes){
 const width=1.06-Math.min(.18,(this.damage[2]+this.damage[3])*.12),length=2.48-Math.min(.35,(this.damage[0]+this.damage[1])*.22);
 const car=width*Math.abs(x*co-z*s)+length*Math.abs(x*s+z*co);
 const obstacle=box.hx*Math.abs(x)+box.hz*Math.abs(z);
 const d=(c.x-box.x)*x+(c.z-box.z)*z;
 const overlap=car+obstacle-Math.abs(d);
 if(overlap<=0){depth=0;break;}
 if(overlap<depth){depth=overlap;const sign=d>=0?1:-1;nx=x*sign;nz=z*sign;}
 }
 if(depth<=0||!Number.isFinite(depth))continue;
 if(box.height!==1.7)this.recordDamage(nx,nz,box);
 for(const n of this.nodes){n.x+=nx*(depth+.001);n.z+=nz*(depth+.001);const vn=n.vx*nx+n.vz*nz;if(vn<0){const bounce=.12*Math.min(1,Math.abs(vn)/5);n.vx-=vn*nx*(1+bounce);n.vz-=vn*nz*(1+bounce);}}
 for(const wheel of this.wheels){wheel.x=this.nodes[wheel.mount].x;wheel.z=this.nodes[wheel.mount].z;}
 }
 }
 private shellContact(){
 const c=this.nodes[19],f=this.nodes[31],b=this.nodes[7];
 const yaw=Math.atan2(f.x-b.x,f.z-b.z),s=Math.sin(yaw),co=Math.cos(yaw);
 if(c.y-.12>1.5||c.y+1.2<0)return;
 // Separating axis test: oriented vehicle footprint against the actual wall.
 const dx=c.x-3.5,dz=c.z;
 const axes=[[1,0],[0,1],[co,-s],[s,co]];
 let depth=Infinity,nx=0,nz=0;
 for(const [x,z] of axes){
 const width=.93-Math.min(.18,(this.damage[2]+this.damage[3])*.12),length=2.455-Math.min(.35,(this.damage[0]+this.damage[1])*.22);
 const car=width*Math.abs(x*co-z*s)+length*Math.abs(x*s+z*co);
 const wall=.5*Math.abs(x)+1.5*Math.abs(z);
 const d=dx*x+dz*z,overlap=car+wall-Math.abs(d);
 if(overlap<=0)return;
 if(overlap<depth){depth=overlap;const sign=d>=0?1:-1;nx=x*sign;nz=z*sign;}
 }
 this.recordDamage(nx,nz,{x:3.5,z:0,hx:.5,hz:1.5,height:1.5});
 for(const n of this.nodes){n.x+=nx*(depth+.001);n.z+=nz*(depth+.001);const vn=n.vx*nx+n.vz*nz;if(vn<0){const bounce=.12*Math.min(1,Math.abs(vn)/5);n.vx-=vn*nx*(1+bounce);n.vz-=vn*nz*(1+bounce);}}
 for(const w of this.wheels){w.x=this.nodes[w.mount].x;w.z=this.nodes[w.mount].z;}
 }
 private suspension(dt:number){
 const rear=this.nodes[7],front=this.nodes[31];
 const yaw=Math.atan2(front.x-rear.x,front.z-rear.z);
 const fx=Math.sin(yaw),fz=Math.cos(yaw);
 this.speed=this.nodes.reduce((s,n)=>s+n.vx*fx+n.vz*fz,0)/this.nodes.length;
 this.steer+=(this.steerTarget-this.steer)*Math.min(1,dt*3.5);
 if(this.reverseTarget&&this.speed<.15)this.reversing=true;
 if(this.throttleTarget&&this.speed>-.15)this.reversing=false;
 const directionBrake=(this.reverseTarget&&!this.reversing)||(this.throttleTarget&&this.reversing);
 const pedal=directionBrake?0:this.reversing?this.reverseTarget:this.throttleTarget;
 this.throttle+=(pedal-this.throttle)*Math.min(1,dt*1.5);
 const coasting=!this.throttleTarget&&!this.reverseTarget;
 const brake=Math.max(this.brake,directionBrake?1:0,coasting?.18:0);
 const ratios=[3.6,2.2,1.5,1.1,.85,.65];
 this.rpm=Math.max(800,Math.abs(this.speed)/.34*60/(2*Math.PI)*ratios[this.gear-1]*3.1);
 if(this.reversing)this.gear=1;else if(this.rpm>5200&&this.gear<6)this.gear++;else if(this.rpm<1500&&this.gear>1)this.gear--;
 for(const w of this.wheels){
 const n=this.nodes[w.mount];const radius=.34,rest=.48,mass=35;
 w.x=n.x;w.z=n.z;
 const length=n.y-w.y;
 const compression=rest-length;
 const condition=this.tireHealth[this.wheels.indexOf(w)];
 const force=(36000*compression+3200*(w.vy-n.vy))*(.7+.3*condition);
 const spring=Math.max(-12000,Math.min(30000,force));
 n.vy+=spring*dt/n.mass;
 w.vy+=(-9.81-spring/mass)*dt;
 w.y+=w.vy*dt;
 const surface=terrainHeight(w.x,w.z);w.grounded=w.y<=radius+surface;
 w.load=0;
 if(w.grounded){w.load=Math.max(0,-w.vy*mass/dt);w.y=radius+surface;w.vy=0;
 const center=this.steer*(.65+.35*condition)*Math.min(.65,Math.atan(3.2*8/Math.max(1,this.speed*this.speed))+.12);
 const radiusTurn=3.2/Math.max(.0001,Math.abs(Math.tan(center)));
 const inner=(w.mount===32&&center>0)||(w.mount===30&&center<0);
 w.angle=w.mount>=30?Math.sign(center)*Math.atan(3.2/Math.max(.5,radiusTurn+(inner?-.95:.95))):0;
 const angle=yaw+w.angle,sx=Math.sin(angle),sz=Math.cos(angle);
 const forward=n.vx*sx+n.vz*sz,lateral=n.vx*sz-n.vz*sx;
 const limit=w.load*1.05*condition;
 const speedLimit=this.reversing?5:22.22;
 const powerScale=.55*this.engineHealth*Math.max(0,Math.min(1,(speedLimit-Math.abs(this.speed))/3));
 const drive=w.mount<30&&!coasting?powerScale*(this.reversing?-1:1)*(1-brake)*this.throttle*(220+130*Math.sin(Math.min(Math.PI,this.rpm/6500*Math.PI)))*ratios[this.gear-1]*3.1/(2*radius):0;
 const braking=Math.min(Math.abs(forward)*n.mass/dt,brake*limit);
 let longitudinal=drive-Math.sign(forward)*braking-forward*18-Math.sign(forward)*Math.min(Math.abs(forward)*150,w.load*.012);
 // Blend low-speed static grip with a load-limited cornering stiffness model.
 const slip=Math.atan2(lateral,Math.max(.25,Math.abs(forward)));
 const stiffness=w.load*18;
 const effectiveMass=1/(.6*.6/n.mass+.25*.25/this.nodes[w.mount+(w.mount%6===0?1:-1)].mass+.15*.15/this.nodes[w.mount+3].mass);
 let side=-Math.sign(lateral)*Math.min(Math.abs(lateral)*effectiveMass/dt,limit,Math.max(Math.abs(stiffness*slip),Math.abs(lateral)*effectiveMass*12));
 const scale=Math.min(1,limit/Math.max(1,Math.hypot(longitudinal,side)));
 longitudinal*=scale;side*=scale;
 // Apply tire forces across the suspension attachment and adjacent chassis nodes.
 const mounts=[w.mount,w.mount+(w.mount%6===0?1:-1),w.mount+3];
 const weights=[.6,.25,.15];
 for(let i=0;i<mounts.length;i++){const a=this.nodes[mounts[i]];a.vx+=(sx*longitudinal+sz*side)*dt*weights[i]/a.mass;a.vz+=(sz*longitudinal-sx*side)*dt*weights[i]/a.mass;}
 w.spin+=forward/radius*dt;
 }
 if(!w.grounded)w.angle=w.mount>=30?this.steer*Math.min(.65,Math.atan(3.2*8/Math.max(1,this.speed*this.speed))+.12):0;
 w.compression=compression;
 }
 // Bicycle-model inspired yaw and sideslip assistance, applied as velocity impulses.
 if(this.wheels.filter(w=>w.grounded).length>=2){
 const mass=this.nodes.reduce((s,n)=>s+n.mass,0);
 let cx=0,cz=0,vx=0,vz=0;
 for(const n of this.nodes){cx+=n.x*n.mass/mass;cz+=n.z*n.mass/mass;vx+=n.vx*n.mass/mass;vz+=n.vz*n.mass/mass;}
 let inertia=0,momentum=0;
 for(const n of this.nodes){const x=n.x-cx,z=n.z-cz;inertia+=n.mass*(x*x+z*z);momentum+=n.mass*(z*(n.vx-vx)-x*(n.vz-vz));}
 const v=vx*fx+vz*fz,lat=vx*fz-vz*fx;
 const delta=(this.wheels[2].angle+this.wheels[3].angle)*.5;
 const targetYaw=v*Math.tan(delta)/3.2;
 const targetLat=v*Math.tan(delta)*.5;
 const dyaw=(targetYaw-momentum/Math.max(1,inertia))*Math.min(1,dt*65);
 const dlat=(targetLat-lat)*Math.min(1,dt*25);
 for(const n of this.nodes){n.vx+=fz*dlat+(n.z-cz)*dyaw;n.vz-=fx*dlat+(n.x-cx)*dyaw;}
 if(coasting&&Math.abs(v)<.12&&Math.abs(lat)<.12){for(const n of this.nodes){n.vx*=Math.max(0,1-dt*20);n.vz*=Math.max(0,1-dt*20);}}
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