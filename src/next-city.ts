import {Scene,ShadowGenerator,MeshBuilder,Vector3,PBRMaterial,Color3,DynamicTexture,PhysicsAggregate,PhysicsShapeType} from "@babylonjs/core";
export function createCommercialDistrict(scene:Scene,shadows:ShadowGenerator,exhibit=false){
 function mat(name:string,hex:string,rough=.8,metal=0){const m=new PBRMaterial(name,scene);m.albedoColor=Color3.FromHexString(hex);m.roughness=rough;m.metallic=metal;return m;}
 const cream=mat("cream stucco","#d9cbb3"),brick=mat("terracotta","#975c49"),white=mat("white panels","#e4e5df"),charcoal=mat("charcoal cladding","#343b43"),blue=mat("blue panels","#385d85"),green=mat("green fascia","#39785b"),glass=mat("store glazing","#416477",.18,.45),steel=mat("metal trim","#aeb4b8",.35,.6),roof=mat("roof membrane","#62676a"),parking=mat("parking asphalt","#45494c"),line=mat("parking paint","#e7e6d9"),pink=mat("mall fascia","#a83f75"),orange=mat("restaurant fascia","#bd7537");
 function box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:PBRMaterial,solid=false){const b=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.material=m;b.receiveShadows=true;if(solid){shadows.addShadowCaster(b);if(!exhibit)new PhysicsAggregate(b,PhysicsShapeType.BOX,{mass:0},scene);}return b;}
 function sign(name:string,x:number,y:number,z:number,w:number,h:number,side:number,bg:string){const t=new DynamicTexture(name,{width:512,height:128},scene,false);const ctx=t.getContext() as unknown as CanvasRenderingContext2D;ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle="#ffffff";ctx.font="bold 48px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(name,256,64,490);t.update();const m=mat(name+" sign","#ffffff");m.albedoTexture=t;m.emissiveTexture=t;m.emissiveColor=new Color3(.25,.25,.25);const p=MeshBuilder.CreatePlane(name,{width:w,height:h},scene);p.position.set(x,y,z);p.rotation.y=side*Math.PI/2;p.material=m;m.backFaceCulling=false;}
 function storefront(side:number,x:number,z:number,d:number,h:number){const face=x-side*4.03;box("shop glazing",face,1.55,z,.06,2.7,d-.7,glass);for(let j=-d/2+.5;j<d/2;j+=1.3)box("window mullion",face-side*.04,1.55,z+j,.08,2.8,.055,steel);box("entrance frame",face-side*.07,1.35,z,.09,2.65,1.5,steel);box("entrance glass",face-side*.13,1.35,z,.06,2.5,1.36,glass);box("canopy",face-side*.6,h,z,1.35,.15,d-.3,charcoal);}
 let exhibitIndex=0;
 function shop(name:string,side:number,z:number,d:number,h:number,wall:PBRMaterial,accent:PBRMaterial,bg:string){if(exhibit){const index=exhibitIndex++;side=-1;z=index*40;}const x=side*15;if(exhibit){
 const b=(n:string,dx:number,y:number,dz:number,w:number,hh:number,dd:number,m:PBRMaterial)=>box(n,x+dx,y,z+dz,w,hh,dd,m);
 b("floor",0,.08,0,8,.16,d,tile);b("back wall",-3.9,h/2,0,.2,h,d,wall);for(const k of [-1,1])b("side wall",0,h/2,k*(d/2-.1),8,h,.2,wall);
 b("roof",0,h,0,8.4,.2,d+.4,roof);b("fascia",4,h-.55,0,.2,.9,d,accent);sign(name,x+4.13,h-.55,z,d-.5,.65,-1,bg);
 for(const k of [-1,1]){b("entrance pier",4,1.7,k*(d/2-.3),.25,3.4,.5,accent);for(let j=1.4;j<d/2-.3;j+=1.2)b("front mullion",4,1.7,k*j,.12,3.4,.08,steel);}
 b("entrance canopy",4.7,3.25,0,1.6,.18,d,charcoal);
 for(let j=-d/2+1;j<d/2-1;j+=2){b("ceiling fixture",0,h-.2,j,.9,.08,.5,warm);
 if(/CAFE|DINING/.test(name)){b("table",0,.78,j,1.2,.1,1,wood);for(const k of [-1,1]){b("chair seat",k*.9,.46,j,.5,.1,.5,darkWood);b("chair back",k*1.12,.78,j,.09,.6,.5,darkWood);}}
 else {for(const dx of [-2.5,0]){b("shelf frame",dx,1,j,.65,2,1.5,steel);for(let level=0;level<4;level++){b("shelf",dx,.3+level*.48,j,.75,.07,1.5,wood);for(let k=0;k<5;k++)b("display item",dx,.48+level*.48,j-.55+k*.27,.4,.28,.22,[cream,blue,green,orange,pink][(k+level)%5]);}}}}
 b("checkout",2.5,.55,-d/2+1.4,1.4,1.1,2,wood);b("checkout top",2.5,1.13,-d/2+1.4,1.5,.08,2.1,tile);b("register",2.5,1.3,-d/2+1.4,.35,.25,.4,charcoal);return;
 }box(name,x,h/2,z,8,h,d,wall,true);box("roof cap",x,h+.08,z,8.2,.16,d+.2,roof);storefront(side,x,z,d,3.0);box("fascia",x-side*4.08,h-.55,z,.15,.85,d-.2,accent);sign(name,x-side*4.18,h-.55,z,d-.5,.65,side,bg);box("roof HVAC",x,h+.45,z+1,1.6,.65,1.3,steel);box("forecourt",side*9.4,.018,z,3.1,.035,d,parking);for(let j=-d/2+.4;j<d/2;j+=2.5)box("parking stripe",side*9.4,.04,z+j,2.8,.015,.08,line);}
 const wood=mat("oak","#a77849"),darkWood=mat("walnut","#503628"),tile=mat("limestone","#d9d1bf"),bread=mat("baked crust","#b97b35"),leaf=mat("foliage","#416b38"),warm=mat("warm lamp","#fff0c4");warm.emissiveColor=new Color3(.8,.6,.3);
 function bakery(x:number,z:number){
 const b=(n:string,dx:number,y:number,dz:number,w:number,h:number,d:number,m:PBRMaterial)=>box(n,x+dx,y,z+dz,w,h,d,m);
 b("bakery floor",0,.08,0,10,.16,12,tile);b("rear plaster wall",-4.9,2,0,.2,4,12,cream);for(const side of [-1,1])b("side plaster wall",0,2,side*5.9,10,4,.2,cream);
 for(const side of [-1,1]){b("front oak pier",4.9,2,side*5.6,.3,4,.65,darkWood);b("front oak sill",4.9,.45,side*3.2,.3,.8,4.4,wood);for(let j=0;j<4;j++)b("display window frame",4.9,2,side*(1.4+j*1.2),.12,2.5,.09,darkWood);}
 b("front header",4.9,3.65,0,.35,.7,12,darkWood);sign("TSUKI BOULANGERIE",x+5.1,3.65,z,9,.55,-1,"#503628");
 for(const side of [-1,1]){const roofPanel=b("pitched roof",0,4.9,side*3.05,10.8,.2,6.8,charcoal);roofPanel.rotation.x=side*.32;}
 for(let j=0;j<12;j++){const awning=b("striped canvas awning",5.65,3.05,-5.5+j,1.65,.09,.96,j%2?cream:green);awning.rotation.z=-.15;}
 for(const dz of [-3.8,0,3.8]){b("oak display table",0,.85,dz,2,.12,1.3,wood);for(const dx of [-.8,.8])for(const zz of [-.5,.5])b("table leg",dx,.42,dz+zz,.09,.84,.09,darkWood);
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){const p=MeshBuilder.CreateSphere("artisan loaf",{diameter:1,segments:24},scene);p.position.set(x-.75+i*.36,1.02,z+dz-.42+j*.4);p.scaling.set(.29,.18,.32);p.material=bread;for(let k=0;k<2;k++)b("loaf scoring",-.75+i*.36,1.10,dz-.42+j*.4+(k-.5)*.09,.16,.012,.025,cream);}}
 b("cashier counter",-3.4,.55,3,1.1,1.1,4,wood);b("counter stone top",-3.4,1.13,3,1.2,.09,4.1,tile);b("cash register",-3.4,1.28,3,.35,.22,.42,charcoal);
 for(let j=0;j<4;j++){b("wall shelf",-4.45,1+j*.55,-2,.55,.08,5,wood);for(let k=0;k<7;k++)b("paper bread bag",-4.45,1.18+j*.55,-4+k*.65,.25,.32,.3,cream);}
 for(const dz of [-4,0,4]){b("pendant cable",0,3.65,dz,.025,.8,.025,charcoal);const lamp=MeshBuilder.CreateCylinder("pendant shade",{diameterTop:.12,diameterBottom:.55,height:.24,tessellation:32},scene);lamp.position.set(x,3.15,z+dz);lamp.material=warm;}
 for(const dz of [-5,5]){b("planter",5.6,.35,dz,.7,.7,.7,brick);const p=MeshBuilder.CreateSphere("planter foliage",{diameter:.9,segments:24},scene);p.position.set(x+5.6,1,z+dz);p.material=leaf;}
 }
 function mall(x:number,z:number){const b=(n:string,dx:number,y:number,dz:number,w:number,h:number,d:number,m:PBRMaterial)=>box(n,x+dx,y,z+dz,w,h,d,m);
 b("mall tiled concourse",0,.1,0,30,.2,32,tile);b("rear wall",14.9,5,0,.2,10,32,cream);for(const side of [-1,1]){b("mall side wall",0,5,side*15.9,30,10,.2,white);b("entrance wing",-14.9,5,side*11,.3,10,10,cream);b("upper gallery",0,5,side*10,30,.3,12,tile);for(let i=0;i<9;i++){b("gallery baluster",-13+i*3.2,5.65,side*4,.07,1.1,.07,steel);}b("gallery handrail",0,6.2,side*4,29,.08,.08,steel);}
 b("mall entrance canopy",-16,3.7,0,4,.3,12,charcoal);b("mall upper facade",-14.9,8.3,0,.3,3,12,pink);sign("HARBOR MALL",x-15.1,8.3,z,11,1.4,1,"#a83f75");
 for(let i=0;i<9;i++){b("atrium roof beam",-13+i*3.2,10,0,.18,.35,32,steel);b("atrium roof panel",-13+i*3.2,10.25,0,3.1,.12,32,glass);}
 for(const side of [-1,1])for(let i=0;i<4;i++){const dx=-10+i*6.5;b("tenant rear wall",dx,2.1,side*14,6,.0+4.2,.2,cream);b("tenant fascia",dx,3.7,side*8,6,.65,.2,[green,blue,orange,pink][i]);for(let j=0;j<3;j++)b("tenant display shelf",dx-2+j*2,.9,side*11,.8,1.8,3,wood);for(let j=0;j<3;j++)b("ceiling light",dx-2+j*2,4.7,side*10,.7,.08,.7,warm);}
 for(let i=0;i<24;i++)b("atrium staircase",-5+i*.42,.15+i*.21,0,.44,.30+i*.42,2.4,tile);
 for(const dx of [-10,7]){b("mall bench",dx,.48,0,3,.15,.65,wood);b("bench base",dx,.22,0,2.5,.4,.4,steel);}
 }
 if(exhibit){bakery(-15,280);mall(25,120);}
 shop("MORI MART",-1,-35,9,4.1,white,green,"#39785b");
 shop("KOHARU CAFE",-1,-23,10,4.4,brick,orange,"#975c49");
 shop("AOI BOOKS",-1,-10,11,5.1,cream,blue,"#385d85");
 shop("HINATA PHARMACY",-1,4,11,4.5,white,blue,"#385d85");
 shop("SORA DINING",-1,18,12,4.8,cream,orange,"#bd7537");
 shop("MIZUKI MARKET",-1,34,13,5.2,white,green,"#39785b");
 if(!exhibit){const mx=20,mz=-22;box("HARBOR MALL main",mx,5,mz,18,10,29,cream,true);box("mall upper volume",mx+1,11,mz+2,15,2,23,white,true);box("mall entrance atrium",10.9,3.2,mz,.2,6.1,9,glass);for(let j=-4;j<=4;j++)box("atrium mullion",10.75,3.2,mz+j,.15,6.2,.08,steel);box("mall canopy",9.5,3.4,mz,3,.23,10,charcoal);box("mall accent",10.85,8.6,mz,.2,2,28,pink);sign("HARBOR MALL",10.7,8.6,mz,12,1.6,1,"#a83f75");for(const z of [-32,-26,-18,-12])box("mall upper window",10.85,6.8,z,.08,1.4,3.8,glass);for(const z of [-29,-19,-9])box("mall rooftop equipment",22,12.5,z,3,.8,2,steel);
 box("mall parking",17,.025,exhibit?147:5,17,.05,19,parking);for(const x of [12,22])for(let z=exhibit?139:-3;z<=(exhibit?155:13);z+=2.6)box("mall parking bay",x,.06,z,4.5,.015,.09,line);
 }
 shop("NAGISA ELECTRONICS",1,23,12,6,white,blue,"#385d85");
 if(!exhibit)shop("TSUKI BAKERY",1,37,10,4.2,brick,orange,"#975c49");
}
