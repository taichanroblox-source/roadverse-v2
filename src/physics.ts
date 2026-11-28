export type Node={x:number;y:number;z:number;vx:number;vy:number;vz:number;mass:number};
export type Beam={a:number;b:number;rest:number;original:number; stiffness:number; damping:number; strain:number};
export class SoftBody {
 nodes:Node[]=[]; beams:Beam[]=[];
 reset(){this.nodes=[];this.beams=[];
 for(let s=0;s<7;s++)for(let h=0;h<2;h++)for(let w=0;w<3;w++){
 const z=(s-3)*.8; const width=s===0||s===6?.78:.95;
 this.nodes.push({x:(w-1)*width,y:1.4+h*(s>=2&&s<=4?1.1:.55),z,vx:0,vy:0,vz:0,mass:h===0?65:25});
 }
 for(let a=0;a<this.nodes.length;a++)for(let b=a+1;b<this.nodes.length;b++){
 const p=this.nodes[a],q=this.nodes[b];if(Math.abs(p.z-q.z)>.81)continue;
 const l=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);if(l>2.3)continue;
 const k=p.y<1.5&&q.y<1.5?180000:85000;
 this.beams.push({a,b,rest:l,original:l,stiffness:k,damping:2*.65*Math.sqrt(k/(1/p.mass+1/q.mass)),strain:0});
 }}
 constructor(){this.reset()}
 step(dt:number){const sub=dt/8;for(let i=0;i<8;i++)this.integrate(sub);}
 private integrate(dt:number){
 for(const n of this.nodes)n.vy-=9.81*dt;
 for(const b of this.beams){const p=this.nodes[b.a],q=this.nodes[b.b],x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=Math.hypot(x,y,z);if(l<1e-8)continue;
 const nx=x/l,ny=y/l,nz=z/l;const v=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny+(q.vz-p.vz)*nz;
 b.strain=(l-b.rest)/b.rest;
 if(Math.abs(b.strain)>.08)b.rest=Math.max(b.original*.55,Math.min(b.original*1.45,b.rest+(l-b.rest)*Math.min(1,dt*8)));
 const impulse=(b.stiffness*(l-b.rest)+b.damping*v)*dt;
 p.vx+=nx*impulse/p.mass;p.vy+=ny*impulse/p.mass;p.vz+=nz*impulse/p.mass;
 q.vx-=nx*impulse/q.mass;q.vy-=ny*impulse/q.mass;q.vz-=nz*impulse/q.mass;
 }
 for(const n of this.nodes){n.x+=n.vx*dt;n.y+=n.vy*dt;n.z+=n.vz*dt;if(n.y<.08){n.y=.08;const impact=Math.max(0,-n.vy);n.vy=impact*.08;const speed=Math.hypot(n.vx,n.vz);const scale=speed>0?Math.max(0,1-.65*impact/speed):0;n.vx*=scale;n.vz*=scale;}}
 }
 get maxStrain(){return Math.max(0,...this.beams.map(b=>Math.abs(b.strain)))}
 get permanentDeformation(){return Math.max(0,...this.beams.map(b=>Math.abs(b.rest/b.original-1)))}
}