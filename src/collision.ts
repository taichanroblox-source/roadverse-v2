export type Collider={x:number;z:number;hx:number;hz:number;height:number};
export class CollisionGrid {
 private cells=new Map<string,Collider[]>();
 constructor(items:Collider[]=[]){for(const b of items)for(let x=Math.floor((b.x-b.hx)/16);x<=Math.floor((b.x+b.hx)/16);x++)for(let z=Math.floor((b.z-b.hz)/16);z<=Math.floor((b.z+b.hz)/16);z++){const k=x+","+z;const list=this.cells.get(k)||[];list.push(b);this.cells.set(k,list);}}
 nearby(x:number,z:number,r:number){const found=new Set<Collider>();for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++)for(const b of this.cells.get(i+","+j)||[])found.add(b);return found;}
 blocked(x:number,z:number,r:number){for(const b of this.nearby(x,z,r))if(Math.abs(x-b.x)<b.hx+r&&Math.abs(z-b.z)<b.hz+r)return true;return false;}
}
