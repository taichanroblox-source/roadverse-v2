export type Dent={x:number;z:number;nx:number;nz:number;depth:number;radius:number};
// Continuous local plastic displacement field, shared by all exterior parts.
export function crumple(x:number,y:number,z:number,dents:readonly Dent[]):[number,number,number]{
 let dx=0,dy=0,dz=0;
 for(const d of dents){
 const u=(x-d.x)*d.nx+(z-d.z)*d.nz;
 const v=-(x-d.x)*d.nz+(z-d.z)*d.nx;
 const r=d.radius, q=Math.hypot(u/(r*1.35),v/r);
 if(q>=1.65)continue;
 const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const core=smooth(1-q),envelope=smooth(1-q/1.65);
 const ridge=Math.exp(-Math.pow((q-.76)/.19,2))*envelope;
 const severity=Math.min(1,d.depth/.45);
 const crease=Math.sin(u*19+v*7+Math.sin(v*11)*.8);
 const buckle=Math.sin(u*12-v*5);
 const upper=smooth((y+.25)/.7);
 const inward=d.depth*(core*(.85+.15*crease)-ridge*.20);
 const sideways=d.depth*severity*envelope*(.16*buckle+.12*Math.sign(v)*ridge);
 dx+=d.nx*inward-d.nz*sideways;
 dz+=d.nz*inward+d.nx*sideways;
 dy+=d.depth*(upper*(ridge*.65+envelope*severity*crease*.19)-core*.16);
 }
 return [Math.max(-.9,Math.min(.9,dx)),Math.max(-.55,Math.min(.55,dy)),Math.max(-.9,Math.min(.9,dz))];
}
