// Shared height field: flat city, rolling outskirts.
export function terrainHeight(x:number,z:number){const d=Math.max(Math.abs(x),Math.abs(z));const t=Math.max(0,Math.min(1,(d-350)/180));return t*t*(3-2*t)*(5+3*Math.sin(x/85)*Math.cos(z/90));}
export function roadCurve(z:number){return 390+24*Math.sin((z-550)/65);}
