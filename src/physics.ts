export type Node={x:number;y:number;z:number;vx:number;vy:number;vz:number};
export type Beam={a:number;b:number;rest:number};
export class SoftBody {
 nodes:Node[]=[]; beams:Beam[]=[];
 reset(){this.nodes=[];this.beams=[];for(const y of [2,3])for(const z of [-2,2])for(const x of [-.9,.9])this.nodes.push({x,y,z,vx:0,vy:0,vz:0});for(let a=0;a<this.nodes.length;a++)for(let b=a+1;b<this.nodes.length;b++){const p=this.nodes[a],q=this.nodes[b];this.beams.push({a,b,rest:Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)});}}
 constructor(){this.reset()}
 step(dt:number){for(const n of this.nodes)n.vy-=9.81*dt;
 for(const b of this.beams){const p=this.nodes[b.a],q=this.nodes[b.b],x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=Math.hypot(x,y,z);if(l<1e-8)continue;const nx=x/l,ny=y/l,nz=z/l;const v=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny+(q.vz-p.vz)*nz;const impulse=(900*(l-b.rest)+12*v)*dt; p.vx+=nx*impulse;p.vy+=ny*impulse;p.vz+=nz*impulse;q.vx-=nx*impulse;q.vy-=ny*impulse;q.vz-=nz*impulse;}
 for(const n of this.nodes){n.x+=n.vx*dt;n.y+=n.vy*dt;n.z+=n.vz*dt;if(n.y<.08){n.y=.08;n.vy=Math.max(0,-n.vy*.15);n.vx*=.98;n.vz*=.98;}}}
}