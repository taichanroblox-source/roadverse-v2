import {Scene,ShadowGenerator,TransformNode,Mesh,MeshBuilder,VertexData,Vector3,PBRMaterial,Color3} from "@babylonjs/core";
export function createSedan(scene:Scene,shadows:ShadowGenerator){
 const root=new TransformNode("Next sedan",scene); const wheels:{pivot:TransformNode;spin:TransformNode;front:boolean}[]=[];
 function mat(name:string,r:number,g:number,b:number,metal:number,rough:number){const m=new PBRMaterial(name,scene);m.albedoColor=new Color3(r,g,b);m.metallic=metal;m.roughness=rough;return m;}
 const paint=mat("deep blue clearcoat",.045,.12,.24,.65,.23);paint.clearCoat.isEnabled=true;paint.clearCoat.intensity=1;paint.clearCoat.roughness=.09;
 const glass=mat("dark glazing",.025,.045,.065,.35,.12),rubber=mat("rubber",.018,.018,.018,0,.9),alloy=mat("alloy",.65,.68,.72,.8,.25),black=mat("trim",.025,.025,.025,.1,.6),white=mat("headlamp",.8,.9,1,.2,.18),red=mat("tail lamp",.55,.015,.02,.2,.22);
 white.emissiveColor=new Color3(.25,.3,.4);red.emissiveColor=new Color3(.35,.01,.01);
 function attach(m:Mesh,material:PBRMaterial){m.parent=root;m.material=material;m.receiveShadows=true;shadows.addShadowCaster(m);return m;}
 function box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:PBRMaterial){const m=attach(MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene),material);m.position.set(x,y,z);return m;}
 // Independent curved panels sampled from a shared longitudinal surface.
 const profile=[[-2.4,.79,.65],[-2.15,.95,.82],[-1.5,1.01,.91],[-.7,.97,.91],[.7,.97,.88],[1.5,1.01,.82],[2.15,.94,.68],[2.4,.78,.57]];
 function panel(name:string,start:number,end:number,a0:number,a1:number,material:PBRMaterial){const p:number[]=[],ix:number[]=[],n:number[]=[];const rows=96,cols=64;
 for(let i=0;i<=rows;i++){const z=start+(end-start)*i/rows;let k=0;while(k<profile.length-2&&z>profile[k+1][0])k++;const t=(z-profile[k][0])/(profile[k+1][0]-profile[k][0]);const w=profile[k][1]*(1-t)+profile[k+1][1]*t,top=profile[k][2]*(1-t)+profile[k+1][2]*t;
 for(let j=0;j<=cols;j++){const a=a0+(a1-a0)*j/cols;const x=w*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.45);let y=.48+(top-.48)*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.5);const d=Math.min(Math.abs(z-1.48),Math.abs(z+1.48));if(Math.abs(x)>.76&&d<.38&&y<.55)y=Math.max(y,.34+Math.sqrt(.38*.38-d*d));p.push(x,y,z);}}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;ix.push(a,a+1,b,a+1,b+1,b);}
 VertexData.ComputeNormals(p,ix,n);const m=new Mesh(name,scene),v=new VertexData();v.positions=p;v.indices=ix;v.normals=n;v.applyToMesh(m);material.backFaceCulling=false;attach(m,material);}
 for(const [name,z0,z1] of [["rear bumper",-2.4,-2.08],["rear quarter",-2.08,-.85],["rear door",-.85,0],["front door",0,.9],["front fender",.9,2.08],["front bumper",2.08,2.4]] as [string,number,number][]){panel("left "+name,z0,z1,Math.PI/2,Math.PI*1.5,paint);panel("right "+name,z0,z1,-Math.PI/2,Math.PI/2,paint);}
 const cabin=attach(MeshBuilder.CreateSphere("glazed cabin",{diameter:1,segments:64},scene),glass);cabin.scaling.set(1.55,.94,2.6);cabin.position.set(0,.88,-.15);
 const roof=attach(MeshBuilder.CreateSphere("roof",{diameter:1,segments:64},scene),paint);roof.scaling.set(1.42,.14,1.65);roof.position.set(0,1.33,-.22);
 box("front grille",0,.47,2.41,1.12,.22,.045,black);
 for(let j=0;j<9;j++)box("grille slat",0,.38+j*.022,2.44,1.05,.008,.018,alloy);
 for(const side of [-1,1]){box("headlamp",side*.62,.64,2.26,.46,.09,.16,white);box("tail lamp",side*.62,.76,-2.24,.48,.085,.16,red);for(const z of [-1.48,1.48]){const pivot=new TransformNode("steering pivot",scene);pivot.parent=root;pivot.position.set(side*.91,.36,z);const spin=new TransformNode("wheel spin",scene);spin.parent=pivot;wheels.push({pivot,spin,front:z>0});const tire=attach(MeshBuilder.CreateCylinder("tire",{diameter:.72,height:.24,tessellation:96},scene),rubber);tire.rotation.z=Math.PI/2;tire.position.set(side*.91,.36,z);tire.setParent(spin);const rim=attach(MeshBuilder.CreateCylinder("rim",{diameter:.49,height:.025,tessellation:64},scene),alloy);rim.rotation.z=Math.PI/2;rim.position.set(side*1.04,.36,z);rim.setParent(spin);for(let j=0;j<10;j++){const a=j*Math.PI/5;const spoke=box("spoke",side*1.058,.36+Math.sin(a)*.12,z+Math.cos(a)*.12,.025,.045,.22,black);spoke.rotation.x=-a;spoke.setParent(spin);}}}
 const chrome=mat("polished chrome",.7,.73,.76,.95,.12);
 const lens=mat("optical lens",.75,.83,.9,.15,.1);lens.alpha=.35;
 function oval(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:PBRMaterial){const m=attach(MeshBuilder.CreateSphere(name,{diameter:1,segments:48},scene),material);m.position.set(x,y,z);m.scaling.set(w,h,d);return m;}
 for(const side of [-1,1]){
 oval("mirror shell",side*.96,1.02,.55,.30,.15,.24,paint);oval("mirror glass",side*.96,1.02,.43,.23,.10,.025,chrome);
 for(const z of [-.55,.45])oval("door handle",side*.99,.78,z,.045,.04,.19,chrome);
 box("window sill",side*.76,.91,-.1,.025,.025,1.95,chrome);
 for(let j=0;j<3;j++){oval("headlamp projector",side*.62+(j-1)*.12,.64,2.35,.09,.07,.06,chrome);oval("headlamp optical core",side*.62+(j-1)*.12,.64,2.38,.05,.05,.025,white);}
 oval("headlamp curved cover",side*.62,.64,2.39,.46,.11,.055,lens);
 for(let j=0;j<8;j++)oval("tail lamp LED",side*.62+(j-3.5)*.05,.76,-2.33,.035,.035,.025,red);
 box("lower side skirt",side*.96,.35,0,.07,.09,2.05,black);
 }
 box("rear license plate",0,.55,-2.415,.34,.15,.025,chrome);
 box("front license plate",0,.40,2.46,.34,.15,.025,chrome);
 const leather=mat("interior leather",.12,.085,.055,0,.8);
 const cabinParts:Mesh[]=[];
 function inside(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:PBRMaterial){const m=box(name,x,y,z,w,h,d,material);cabinParts.push(m);return m;}
 inside("interior floor",0,.53,-.1,1.45,.08,2.35,black);
 inside("dashboard",0,.91,.88,1.45,.20,.40,black);
 inside("center console",0,.70,.15,.22,.22,.85,black);
 for(const x of [-.39,.39]){inside("seat cushion",x,.66,-.12,.47,.15,.53,leather);const back=inside("seat back",x,.91,-.40,.47,.52,.14,leather);back.rotation.x=-.12;inside("headrest",x,1.22,-.44,.24,.17,.13,leather);inside("rear seat",x,.66,-.87,.58,.15,.48,leather);}
 const steeringWheel=attach(MeshBuilder.CreateTorus("steering wheel",{diameter:.34,thickness:.035,tessellation:64},scene),black);steeringWheel.rotation.x=Math.PI/2;steeringWheel.position.set(.39,.98,.58);cabinParts.push(steeringWheel);
 inside("steering hub",.39,.98,.58,.13,.09,.045,black);
 inside("instrument cluster",.39,1.02,.82,.33,.12,.04,black);
 inside("center display",0,1.03,.82,.26,.15,.035,black);
 const display=mat("instrument illumination",.08,.15,.22,0,.35);display.emissiveColor=new Color3(.12,.35,.65);
 for(const x of [.30,.48]){const dial=inside("instrument dial",x,1.025,.795,.125,.085,.012,display);for(let j=0;j<5;j++)inside("dial tick",x-.045+j*.022,1.05,.785,.006,.012,.006,white);}
 inside("infotainment glass",0,1.03,.795,.23,.12,.012,display);
 for(const x of [-.52,.52])for(let j=0;j<5;j++)inside("air vent",x,.95+j*.012,.67,.21,.006,.025,alloy);
 for(const x of [-.71,.71]){inside("door trim",x,.77,-.05,.07,.29,1.65,leather);inside("door armrest",x,.85,.05,.12,.07,.65,black);}
 inside("gear selector",0,.86,.35,.07,.13,.07,chrome);
 for(const x of [.32,.45])inside("pedal",x,.62,.79,.065,.12,.025,alloy);
 return {root,wheels,cabin,steeringWheel};
}
