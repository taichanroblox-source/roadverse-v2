import {crumple} from "./crumple";
import {terrainHeight,roadCurve} from "./terrain";
import {CollisionGrid,type Collider} from "./collision";
import {Engine,Scene,ArcRotateCamera,Vector3,HemisphericLight,MeshBuilder,StandardMaterial,Color3,Color4,Quaternion,TransformNode,PBRMaterial,Mesh,VertexData,CubeTexture,UniversalCamera,DirectionalLight,ShadowGenerator,DefaultRenderingPipeline,DynamicTexture} from "@babylonjs/core";
import {SoftBody} from "./physics";import "./style.css";
const canvas=document.querySelector<HTMLCanvasElement>("#view")!;
const engine=new Engine(canvas,true);const scene=new Scene(engine);scene.clearColor=new Color4(.12,.16,.21,1);
const camera=new ArcRotateCamera("orbit",-Math.PI/3,Math.PI/3,12,new Vector3(0,1,0),scene);camera.attachControl(canvas,true);camera.lowerRadiusLimit=3;camera.upperRadiusLimit=50;
const sky=new HemisphericLight("sky",new Vector3(0,1,0),scene);sky.intensity=1.05;sky.groundColor=new Color3(.23,.25,.29);
scene.clearColor=new Color4(.65,.78,.91,1);
scene.environmentTexture=CubeTexture.CreateFromPrefilteredData("https://assets.babylonjs.com/environments/environmentSpecular.env",scene);scene.environmentIntensity=.85;
const sun=new DirectionalLight("sun",new Vector3(0,-1,0),scene);sun.intensity=1.8;
sun.shadowFrustumSize=160;sun.shadowMinZ=1;sun.shadowMaxZ=260;sun.autoUpdateExtends=false;
const shadows=new ShadowGenerator(2048,sun);shadows.usePercentageCloserFiltering=true;shadows.bias=.0005;shadows.normalBias=.025;
const solarDisc=MeshBuilder.CreateSphere("visible sun",{diameter:18,segments:24},scene);
const solarMat=new StandardMaterial("solar disc",scene);solarMat.disableLighting=true;solarMat.emissiveColor=new Color3(1,.92,.65);solarDisc.material=solarMat;solarDisc.isPickable=false;
let solarElevation=42;const solarAzimuth=135*Math.PI/180;
const solarControl=document.createElement("input");solarControl.type="range";solarControl.min="8";solarControl.max="85";solarControl.value="42";solarControl.setAttribute("aria-label","Sun elevation");
const solarLabel=document.createElement("label");solarLabel.textContent="Sun elevation: 42° ";solarLabel.append(solarControl);document.querySelector("#debug")!.append(solarLabel);
solarControl.oninput=()=>{solarElevation=Number(solarControl.value);solarLabel.firstChild!.textContent="Sun elevation: "+solarElevation+"° ";};
function updateSun(){const e=solarElevation*Math.PI/180;const toward=new Vector3(Math.sin(solarAzimuth)*Math.cos(e),Math.sin(e),Math.cos(solarAzimuth)*Math.cos(e));const focus=scene.activeCamera?.globalPosition??Vector3.Zero();sun.direction.copyFrom(toward.scale(-1));sun.position.copyFrom(new Vector3(focus.x,0,focus.z).add(toward.scale(110)));solarDisc.position.copyFrom(focus.add(toward.scale(450)));sun.intensity=1.8*Math.sqrt(Math.sin(e));}

const pipeline=new DefaultRenderingPipeline("cinematic",true,scene,[camera]);pipeline.fxaaEnabled=true;pipeline.imageProcessingEnabled=true;pipeline.imageProcessing.contrast=1.02;pipeline.imageProcessing.exposure=1.05;pipeline.imageProcessing.toneMappingEnabled=true;
// Flat world: the existing physics ground is y=0.
const ground=MeshBuilder.CreateGround("terrain",{width:2400,height:2400,subdivisions:240},scene);
const grass=new StandardMaterial("grass",scene);grass.diffuseColor=new Color3(.23,.34,.17);grass.specularColor=Color3.Black();ground.material=grass;ground.receiveShadows=true;ground.position.y=-.025;
function conform(mesh:Mesh,offset=0){const v=mesh.getVerticesData("position")!,uv=mesh.getVerticesData("uv"),idx=mesh.getIndices()!;for(let i=0;i<v.length;i+=3){v[i+1]=terrainHeight(v[i]+mesh.position.x,v[i+2]+mesh.position.z)+offset;if(uv&&mesh.material===roadMat){uv[i/3*2]=(v[i]+mesh.position.x)/5;uv[i/3*2+1]=(v[i+2]+mesh.position.z)/5;}}mesh.setVerticesData("position",v);if(uv)mesh.setVerticesData("uv",uv);const normals:number[]=[];VertexData.ComputeNormals(v,idx,normals);mesh.setVerticesData("normal",normals);mesh.refreshBoundingInfo();}

const asphalt=new DynamicTexture("asphalt",{width:512,height:512},scene,false);const ctx=asphalt.getContext();ctx.fillStyle="#50535a";ctx.fillRect(0,0,512,512);let seed=42;for(let i=0;i<32000;i++){seed=(seed*1664525+1013904223)>>>0;const x=seed>>>23;seed=(seed*1664525+1013904223)>>>0;const y=seed>>>23;const v=65+(seed>>>16)%35;ctx.fillStyle="rgb("+v+","+v+","+v+")";ctx.fillRect(x,y,2,2);}asphalt.update();
const roadMat=new StandardMaterial("asphalt material",scene);roadMat.diffuseTexture=asphalt;roadMat.specularColor=new Color3(.025,.025,.025);
conform(ground);
const pavement=new StandardMaterial("pavement",scene);pavement.diffuseColor=new Color3(.57,.57,.55);pavement.specularColor=Color3.Black();
const white=new StandardMaterial("road paint",scene);white.diffuseColor=new Color3(.9,.9,.86);white.specularColor=Color3.Black();
const yellow=new StandardMaterial("center marking",scene);yellow.diffuseColor=new Color3(.94,.67,.14);yellow.specularColor=Color3.Black();
const batches=new Map<StandardMaterial,Mesh[]>();
function slab(name:string,x:number,z:number,w:number,d:number,y:number,mat:StandardMaterial){const mesh=MeshBuilder.CreateGround(name,{width:w,height:d,subdivisionsX:Math.max(1,Math.ceil(w/5)),subdivisionsY:Math.max(1,Math.ceil(d/5))},scene);mesh.position.set(x,y,z);mesh.material=mat;conform(mesh);mesh.receiveShadows=true;const list=batches.get(mat)||[];list.push(mesh);batches.set(mat,list);return mesh;}
const roads=[-320,-160,0,160,320];
for(const x of roads){slab("north south road",x,0,10,1000,0,roadMat);for(const side of [-1,1])slab("sidewalk",x+side*6.25,0,2.5,1000,.003,pavement);}
for(const z of roads){slab("east west road",0,z,1000,10,.001,roadMat);for(const side of [-1,1])slab("sidewalk",0,z+side*6.25,1000,2.5,.004,pavement);}
for(const x of roads)for(const z of roads){slab("junction",x,z,15,15,.006,roadMat);for(const side of [-1,1])for(let j=0;j<8;j++){slab("crosswalk",x-4.2+j*1.2,z+side*6.1,.55,2,.009,white);slab("crosswalk",x+side*6.1,z-4.2+j*1.2,2,.55,.009,white);}}
for(const x of roads)for(let z=-490;z<490;z+=10){if(roads.some(v=>Math.abs(z-v)<12))continue;slab("center dash",x,z,.13,4,.009,yellow);for(const side of [-1,1])slab("edge line",x+side*4.6,z,.12,10,.009,white);}
for(const z of roads)for(let x=-490;x<490;x+=10){if(roads.some(v=>Math.abs(x-v)<12))continue;slab("center dash",x,z,4,.13,.009,yellow);for(const side of [-1,1])slab("edge line",x,z+side*4.6,10,.12,.009,white);}
// Curved hill road outside the city.
for(let z=500;z<900;z+=5){const x=roadCurve(z),next=roadCurve(z+5);const seg=slab("hill road",x,z,8,5.5,.025,roadMat);seg.rotation.y=Math.atan2(next-x,5);}
for(const [mat,meshes] of batches){const merged=Mesh.MergeMeshes(meshes,true,true);if(merged){merged.material=mat;merged.receiveShadows=true;merged.freezeWorldMatrix();}}

// Procedural city blocks, batched by material.
const cityColliders:Collider[]=[];
const cityBatches=new Map<StandardMaterial,Mesh[]>();
function cityMat(name:string,r:number,g:number,b:number){const m=new StandardMaterial(name,scene);m.diffuseColor=new Color3(r,g,b);m.specularColor=new Color3(.04,.04,.04);return m;}
const walls=[cityMat("ivory",.76,.73,.65),cityMat("concrete",.55,.57,.59),cityMat("brick",.52,.36,.29),cityMat("cream",.83,.79,.68)];
const roofMat=cityMat("roof tiles",.22,.25,.28),windowMat=cityMat("blue windows",.19,.31,.40),frameMat=cityMat("window frames",.76,.77,.76),doorMat=cityMat("entrance",.24,.19,.15),leafMat=cityMat("leaves",.20,.40,.16),trunkMat=cityMat("bark",.29,.20,.13),poleMat=cityMat("street metal",.35,.37,.39);
function batch(mesh:Mesh,mat:StandardMaterial){mesh.material=mat;const list=cityBatches.get(mat)||[];list.push(mesh);cityBatches.set(mat,list);return mesh;}
function block(name:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:StandardMaterial){const b=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);b.position.set(x,y,z);return batch(b,mat);}
function building(x:number,z:number,w:number,d:number,floors:number,kind:number){const h=floors*3,mat=walls[kind%walls.length];cityColliders.push({x,z,hx:w/2,hz:d/2,height:h});block("building",x,h/2,z,w,h,d,mat);block("foundation",x,.15,z,w+.3,.3,d+.3,walls[1]);cityColliders.push({x,z,hx:w/2+.15,hz:d/2+.15,height:.3});
if(floors<=2){const roof=MeshBuilder.CreateCylinder("hip roof",{diameterTop:0,diameterBottom:1,height:1.7,tessellation:4},scene);roof.rotation.y=Math.PI/4;roof.scaling.set(w*1.5,1,d*1.5);roof.position.set(x,h+.85,z);batch(roof,roofMat);}else{block("flat roof",x,h+.15,z,w+.35,.3,d+.35,roofMat);block("roof equipment",x,h+.8,z,2,1.2,2,mat);}
for(let f=0;f<floors;f++){const y=1.65+f*3;for(let i=0;i<Math.floor(w/2.4);i++){const wx=x-w/2+1.2+i*2.4;for(const side of [-1,1]){block("window frame",wx,y,z+side*(d/2+.035),1.45,1.45,.08,frameMat);block("window",wx,y,z+side*(d/2+.085),1.27,1.25,.035,windowMat);}}for(let i=0;i<Math.floor(d/3);i++)for(const side of [-1,1])block("side window",x+side*(w/2+.045),y,z-d/2+1.5+i*3,.08,1.3,1.4,windowMat);}
block("entrance",x,.99,z-d/2-.08,1.2,1.98,.12,doorMat);cityColliders.push({x,z:z-d/2-.08,hx:.6,hz:.06,height:1.98});block("entrance canopy",x,2.15,z-d/2-.4,1.8,.16,.9,roofMat);for(let f=1;f<floors;f++){block("balcony slab",x,f*3+.25,z-d/2-.55,w-.8,.18,1.1,walls[1]);block("balcony railing",x,f*3+.8,z-d/2-1.04,w-.8,.65,.08,frameMat);}}
function tree(x:number,z:number){cityColliders.push({x,z,hx:.125,hz:.125,height:2.4});block("tree trunk",x,1.2,z,.25,2.4,.25,trunkMat);const crown=MeshBuilder.CreateSphere("tree crown",{diameter:3.3,segments:6},scene);crown.position.set(x,3,z);crown.scaling.y=1.25;batch(crown,leafMat);}
for(let bx=0;bx<4;bx++)for(let bz=0;bz<4;bz++){const x=roads[bx],z=roads[bz];const commercial=(bx+bz)%3===0;
for(let i=0;i<4;i++)for(let j=0;j<3;j++){const px=x+24+i*37,pz=z+28+j*49;building(px,pz,commercial?19:12,commercial?22:13,commercial?3+(i+j)%5:1+(i+j)%2,(i+j+bx+bz)%4);}
for(let k=0;k<5;k++){tree(x+10,z+20+k*29);tree(x+20+k*29,z+10);}
const lotX=x+80,lotZ=z+145;block("parking lot",lotX,.012,lotZ,45,.024,15,roadMat);for(let k=0;k<14;k++)block("parking stripe",lotX-20+k*3,.03,lotZ,.10,.015,5,white);
}
for(const x of roads)for(let z=-440;z<=440;z+=40){if(roads.some(v=>Math.abs(z-v)<15))continue;cityColliders.push({x:x+7,z,hx:.065,hz:.065,height:6});block("streetlight pole",x+7,3,z,.13,6,.13,poleMat);block("streetlight arm",x+5.8,6,z,2.5,.13,.13,poleMat);block("streetlight head",x+4.7,5.92,z,.55,.14,.32,frameMat);}
const signalDark=cityMat("signal housing",.055,.06,.065);
const signalMaterials=[new StandardMaterial("red signal",scene),new StandardMaterial("amber signal",scene),new StandardMaterial("green signal",scene)];
const signalColors=[new Color3(1,.025,.015),new Color3(1,.55,.015),new Color3(.025,.9,.32)];
const signalLamps:{mesh:Mesh;axis:number;index:number}[]=[];
for(const x of roads)for(const z of roads)for(const axis of [0,1]){
 const px=x+(axis?6:-6),pz=z+(axis?-6:6);
 block("signal pole",px,2.8,pz,.18,5.6,.18,poleMat);cityColliders.push({x:px,z:pz,hx:.09,hz:.09,height:5.6});
 const housing=block("signal housing",px,5.3,pz,axis?.24:1.2,.42,axis?1.2:.24,signalDark);
 for(let i=0;i<3;i++){const lamp=MeshBuilder.CreateSphere("signal lens",{diameter:.28,segments:8},scene);lamp.position.set(px+(axis?-.16:(i-1)*.36),5.3,pz+(axis?(i-1)*.36:-.16));lamp.material=signalMaterials[i];signalLamps.push({mesh:lamp,axis,index:i});}
 block("stop line",x+(axis?8:2.5),.012,z+(axis?2.5:8),axis?.25:4.5,.018,axis?4.5:.25,white);
}
const offSignal=cityMat("unlit signal",.07,.075,.08);
function updateSignals(){const t=(performance.now()/1000)%60;for(let i=0;i<3;i++){signalMaterials[i].diffuseColor=signalColors[i];signalMaterials[i].emissiveColor=signalColors[i].scale(.8);}for(const l of signalLamps){const q=(t+l.axis*30)%60;const active=q<25?2:q<28?1:0;l.mesh.material=l.index===active?signalMaterials[l.index]:offSignal;}}
for(const x of roads)for(let z=-300;z<320;z+=40){if(roads.some(v=>Math.abs(z-v)<15))continue;block("utility pole",x-7,4,z,.24,8,.24,poleMat);cityColliders.push({x:x-7,z,hx:.12,hz:.12,height:8});if(!roads.some(v=>v>z&&v<z+40)){const wire=MeshBuilder.CreateLines("overhead wire",{points:[new Vector3(x-7,7.5,z),new Vector3(x-7,7.1,z+20),new Vector3(x-7,7.5,z+40)]},scene);wire.color=new Color3(.12,.12,.13);}}
for(const x of roads)for(let z=-300;z<320;z+=20){if(roads.some(v=>Math.abs(z-v)<15))continue;for(const side of [-1,1])block("curb",x+side*5.1,.06,z,.2,.12,18,pavement);}
for(const [mat,meshes] of cityBatches){const merged=Mesh.MergeMeshes(meshes,true,true);if(merged){merged.material=mat;merged.receiveShadows=true;merged.freezeWorldMatrix();shadows.addShadowCaster(merged);}}

const grid:Vector3[][]=[];for(let i=-25;i<=25;i++){grid.push([new Vector3(i,.01,-25),new Vector3(i,.01,25)],[new Vector3(-25,.01,i),new Vector3(25,.01,i)]);}MeshBuilder.CreateLineSystem("grid",{lines:grid},scene).isVisible=false;
const obstacle=MeshBuilder.CreateBox("testBlock",{width:1,height:1.5,depth:3},scene);obstacle.position.set(3.5,.75,0);const obstacleMat=new StandardMaterial("obstacle",scene);obstacleMat.diffuseColor=new Color3(.45,.48,.52);obstacle.material=obstacleMat;obstacle.receiveShadows=true;shadows.addShadowCaster(obstacle);
const body=new SoftBody();const nodeMat=new StandardMaterial("node",scene);nodeMat.diffuseColor=new Color3(.2,.75,1);
const spheres=body.nodes.map((_,i)=>{const m=MeshBuilder.CreateSphere("node"+i,{diameter:.16},scene);m.material=nodeMat;return m;});
const pos=(i:number)=>{const n=body.nodes[i];return new Vector3(n.x,n.y,n.z);};
const lines=MeshBuilder.CreateLineSystem("beams",{lines:body.beams.map(b=>[pos(b.a),pos(b.broken?b.a:b.b)]),updatable:true},scene);lines.color=new Color3(.9,.65,.25);
const tireMat=new PBRMaterial("matte rubber",scene);tireMat.albedoColor=new Color3(.035,.035,.038);tireMat.metallic=0;tireMat.roughness=.98;tireMat.specularIntensity=.12;
const tires=body.wheels.map((_,i)=>{const tire=MeshBuilder.CreateCylinder("tire"+i,{diameter:.68,height:.24,tessellation:128},scene);tire.rotationQuaternion=Quaternion.Identity();tire.material=tireMat;shadows.addShadowCaster(tire);return tire;});
const shell=new TransformNode("sedanPrototype",scene);
function material(name:string,color:Color3,metal:number,rough:number){const p=new PBRMaterial(name,scene);p.albedoColor=color;p.metallic=metal;p.roughness=rough;return p;}
const paint=material("metallic graphite",new Color3(.085,.17,.25),.65,.19);paint.clearCoat.isEnabled=true;paint.clearCoat.intensity=1;paint.clearCoat.roughness=.10;
const glass=material("smoked glass",new Color3(.035,.065,.095),.35,.12);
const chrome=material("polished alloy",new Color3(.75,.78,.82),.55,.28);
const black=material("grille",new Color3(.025,.028,.033),.15,.5);
const lamp=material("headlamp",new Color3(.8,.85,.9),.2,.15);lamp.emissiveColor=new Color3(.45,.48,.5);
const tail=material("tail lamp",new Color3(.55,.015,.02),.2,.2);tail.emissiveColor=new Color3(.22,.005,.005);
function loft(name:string,sections:number[][],mat:PBRMaterial,arch=false){
 const vertices:number[]=[],indices:number[]=[],normals:number[]=[];const count=192,steps=(sections.length-1)*24;
 for(let i=0;i<=steps;i++){const k=Math.min(sections.length-2,Math.floor(i/24)),t=i/24-k;const q=sections[k].map((v,j)=>{const a=sections[Math.max(0,k-1)][j],b=v,c=sections[k+1][j],d=sections[Math.min(sections.length-1,k+2)][j];return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);});const [z,w,low,high]=q;
 for(let j=0;j<count;j++){const angle=j/count*Math.PI*2,x=Math.sign(Math.cos(angle))*Math.pow(Math.abs(Math.cos(angle)),.48)*w;let y=(low+high)/2+Math.sign(Math.sin(angle))*Math.pow(Math.abs(Math.sin(angle)),.48)*(high-low)/2;if(arch&&Math.abs(x)>.67&&Math.sin(angle)<0){const d=Math.min(Math.abs(z-1.6),Math.abs(z+1.6));if(d<.39)y=Math.max(y,-.32+Math.sqrt(.39*.39-d*d));}vertices.push(x,y,z);}
 }
 for(let i=0;i<steps;i++)for(let j=0;j<count;j++){const a=i*count+j,b=i*count+(j+1)%count,c=a+count,d=b+count;const z=(vertices[a*3+2]+vertices[c*3+2])/2;const angle=(j+.5)/count*Math.PI*2;if(arch&&z> -1.45&&z<1.25&&Math.sin(angle)>.08&&Math.abs(Math.cos(angle))<.58)continue;if(arch&&z>-.03&&z<.92&&Math.cos(angle)>.58)continue;if(name==="curved glazing"&&Math.sin(angle)<0)continue;indices.push(a,b,c,b,d,c);}
 for(let j=1;j<count-1;j++){indices.push(0,j+1,j,steps*count,steps*count+j,steps*count+j+1);}
 VertexData.ComputeNormals(vertices,indices,normals);const data=new VertexData();data.positions=vertices;data.indices=indices;data.normals=normals;const mesh=new Mesh(name,scene);data.applyToMesh(mesh);mesh.parent=shell;mesh.material=mat;mat.backFaceCulling=false;shadows.addShadowCaster(mesh);mesh.receiveShadows=true;return mesh;
}
const exteriorBody=loft("sculpted body",[[-2.425,.83,-.31,.30],[-2.32,.95,-.39,.40],[-2.05,1.00,-.42,.46],[-1.65,1.06,-.43,.51],[-1.25,1.02,-.43,.53],[-.8,.99,-.43,.53],[0,.98,-.43,.52],[.85,1.00,-.43,.50],[1.35,1.05,-.43,.47],[1.65,1.06,-.43,.43],[2.05,1.02,-.40,.37],[2.30,.94,-.35,.30],[2.425,.86,-.29,.26]],paint,true);
glass.alpha=.94;glass.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHABLEND;
const glazing=loft("curved glazing",[[-1.45,.68,.42,.48],[-1.10,.76,.43,.78],[-.65,.78,.44,1.03],[-.25,.78,.44,1.10],[.35,.76,.44,1.08],[.80,.73,.43,.84],[1.25,.66,.42,.48]],glass);
// Close the side window openings between the beltline and roof.
for(const side of [-1,1]){
 const positions:number[]=[],indices:number[]=[],normals:number[]=[];
 const sections=[[-1.45,.91,.48,.68,.48],[-1.0,.94,.48,.70,.89],[-.55,.95,.48,.70,1.08],[.35,.95,.48,.69,1.10],[.8,.95,.48,.67,.90],[1.25,.92,.48,.66,.48]];
 for(const [z,bx,by,tx,ty] of sections)positions.push(side*bx,by,z,side*tx,ty,z);
 for(let i=0;i<sections.length-1;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 VertexData.ComputeNormals(positions,indices,normals);
 const data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;
 const pane=new Mesh("side glazing "+side,scene);data.applyToMesh(pane);pane.parent=shell;pane.material=glass;
}
loft("roof",[[-.85,.61,.84,.91],[-.5,.76,.94,1.09],[.35,.74,.96,1.11],[.65,.68,.85,.94]],paint);
function detail(name:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,mat:PBRMaterial){const b=MeshBuilder.CreateSphere(name,{diameter:1,segments:24},scene);b.scaling.set(sx,sy,sz);b.position.set(x,y,z);b.parent=shell;b.material=mat;return b;}
function trim(name:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:PBRMaterial){const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);mesh.parent=shell;mesh.position.set(x,y,z);mesh.material=mat;return mesh;}
trim("grille surround",0,.015,2.425,1.25,.34,.045,chrome);
trim("grille insert",0,.015,2.45,1.17,.28,.025,black);
for(let i=0;i<7;i++)trim("grille slat",0,-.105+i*.04,2.47,1.02,.009,.012,chrome);
trim("lower intake",0,-.24,2.42,1.35,.12,.04,black);
trim("rear bumper insert",0,-.25,-2.42,1.42,.11,.04,black);
for(const x of [-1,1]){
 trim("side sill",x*.955,-.34,0,.035,.09,2.35,paint);
 for(const z of [-.95,.08,.99])trim("door shut line",x*.973,.08,z,.009,.65,.012,black);
 trim("beltline chrome",x*.965,.43,0,.022,.018,2.25,chrome);
 trim("B pillar",x*.75,.78,-.05,.035,.51,.09,black);
 trim("front lamp housing",x*.59,.27,2.39,.49,.13,.08,black);
 trim("LED signature",x*.59,.29,2.44,.43,.035,.025,lamp);
 trim("rear lamp housing",x*.59,.31,-2.40,.49,.12,.08,black);
 trim("rear LED",x*.59,.32,-2.45,.43,.035,.025,tail);
}

for(const x of [-.63,.63]){}
for(const x of [-.91,.91]){detail("mirror mount",x*.86,.60,.66,.25,.09,.15,black);detail("mirror",x*.94,.65,.66,.28,.15,.23,paint);for(const z of [-.65,.45])detail("door handle",x*1.06,.34,z,.035,.035,.19,chrome);}
const brakeMetal=material("brushed brake steel",new Color3(.36,.37,.39),.65,.48);
const treadMat=material("tread grooves",new Color3(.012,.012,.014),0,1);treadMat.specularIntensity=.04;
for(const tire of tires){
 const ring=MeshBuilder.CreateTorus("alloy outer lip",{diameter:.44,thickness:.026,tessellation:64},scene);ring.parent=tire;ring.position.y=.137;ring.material=chrome;
 const other=ring.clone("inner lip");other.position.y=-.137;
 const disc=MeshBuilder.CreateCylinder("brake disc",{diameter:.35,height:.018,tessellation:48},scene);disc.parent=tire;disc.position.y=.125;disc.material=brakeMetal;
 const disc2=disc.clone("reverse disc");disc2.position.y=-.125;
 for(const side of [-1,1]){for(let j=0;j<24;j++){const angle=j*Math.PI/12;const vent=MeshBuilder.CreateBox("brake rotor detail",{width:.012,height:.004,depth:.035},scene);vent.parent=tire;vent.position.set(Math.sin(angle)*.145,side*.138,Math.cos(angle)*.145);vent.rotation.y=angle;vent.material=treadMat;}}
 const hub=MeshBuilder.CreateCylinder("wheel hub",{diameter:.105,height:.29,tessellation:32},scene);hub.parent=tire;hub.material=chrome;
 for(const side of [-1,1]){
 const shoulder=MeshBuilder.CreateTorus("rubber shoulder",{diameter:.61,thickness:.065,tessellation:64},scene);shoulder.parent=tire;shoulder.position.y=side*.10;shoulder.material=tireMat;
 for(let j=0;j<10;j++){const angle=j*Math.PI/5;const spoke=MeshBuilder.CreateBox("alloy spoke",{width:.027,height:.018,depth:.17},scene);spoke.parent=tire;spoke.position.set(Math.sin(angle)*.125,side*.145,Math.cos(angle)*.125);spoke.rotation.y=angle;spoke.material=chrome;}
 for(let j=0;j<5;j++){const angle=j*Math.PI*2/5;const lug=MeshBuilder.CreateCylinder("lug nut",{diameter:.018,height:.012,tessellation:6},scene);lug.parent=tire;lug.position.set(Math.sin(angle)*.038,side*.15,Math.cos(angle)*.038);lug.material=brakeMetal;}
 }
 for(const y of [-.065,0,.065]){const groove=MeshBuilder.CreateTorus("circumferential tread",{diameter:.679,thickness:.008,tessellation:64},scene);groove.parent=tire;groove.position.y=y;groove.material=treadMat;}
}
const lens=material("clear lamp lens",new Color3(.8,.85,.92),0,.12);lens.alpha=.22;lens.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHABLEND;
for(const side of [-1,1]){
 for(let j=0;j<3;j++){trim("LED projector",side*.59+(j-1)*.12,.265,2.438,.085,.045,.028,lamp);}
 trim("headlamp lens",side*.59,.275,2.465,.48,.115,.018,lens);
 for(let j=0;j<5;j++)trim("tail LED segment",side*.59+(j-2)*.08,.29,-2.455,.045,.025,.02,tail);
 trim("rear reflector",side*.66,-.20,-2.41,.20,.035,.035,tail);
 trim("exhaust surround",side*.62,-.31,-2.37,.23,.10,.16,chrome);
 trim("exhaust opening",side*.62,-.31,-2.46,.18,.065,.025,black);
 trim("underbody rail",side*.58,-.40,0,.12,.06,2.5,black);
}
// Separate exterior trim and panel details.
for(const side of [-1,1]){
 const seam=trim("bonnet panel seam",side*.73,.455,1.58,.012,.012,1.05,black);seam.rotation.y=side*.10;
 trim("front bumper side intake",side*.76,-.15,2.37,.24,.10,.035,black);
 trim("front intake accent",side*.76,-.205,2.39,.24,.018,.025,chrome);
 trim("rear bumper seam",side*.68,-.12,-2.43,.38,.012,.018,black);
 trim("rear door lower trim",side*.975,-.23,-.63,.018,.025,.78,chrome);
}
trim("bonnet leading seam",0,.385,2.19,1.44,.012,.018,black);
trim("trunk panel seam",0,.405,-2.17,1.42,.012,.018,black);
for(const side of [-1,1]){
 trim("window lower seal",side*.948,.47,-.1,.026,.025,2.18,black);
 trim("rear quarter trim",side*.91,.43,-1.24,.025,.023,.38,chrome);
 for(let j=0;j<9;j++)trim("intake vertical fin",side*.76+(j-4)*.024,-.15,2.393,.008,.085,.015,chrome);
 for(let j=0;j<4;j++)trim("lamp internal reflector",side*.59+(j-1.5)*.09,.245,2.445,.065,.012,.014,chrome);
 detail("mirror glass",side*.86,.65,.55,.20,.105,.025,chrome);
}
trim("front badge",0,.235,2.478,.09,.065,.018,chrome);
trim("rear badge",0,.25,-2.46,.09,.065,.018,chrome);
trim("rear plate recess",0,-.04,-2.44,.40,.14,.025,black);
trim("rear plate",0,-.04,-2.46,.32,.10,.012,chrome);
for(const side of [-1,1]){
 detail("sculpted front bumper corner",side*.77,-.13,2.29,.39,.30,.32,paint);
 detail("sculpted rear bumper corner",side*.77,-.14,-2.29,.39,.30,.32,paint);
 trim("sport rocker accent",side*.99,-.30,-.05,.045,.055,2.35,black);
}
trim("front splitter",0,-.32,2.34,1.66,.055,.24,black);
trim("rear diffuser",0,-.32,-2.34,1.43,.09,.24,black);
trim("undertray",0,-.39,0,1.12,.06,3.1,black);
const leather=material("leather",new Color3(.20,.12,.075),0,.83);
const dashMat=material("dashboard",new Color3(.045,.05,.055),0,.85);
const cabin=new TransformNode("interior",scene);cabin.parent=shell;
function inside(name:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:PBRMaterial){const b=trim(name,x,y,z,w,h,d,mat);b.parent=cabin;return b;}
for(const x of [-.43,.43]){for(const z of [-.65,.35]){inside("seat cushion",x,.03,z,.43,.15,.47,leather);const back=inside("seat back",x,.29,z-.22,.43,.52,.13,leather);back.rotation.x=-.12;inside("headrest",x,.60,z-.23,.24,.16,.13,leather);}}
inside("dashboard",0,.46,.94,1.48,.23,.38,dashMat);
inside("center console",0,.17,.32,.23,.26,.75,dashMat);
inside("floor",0,-.29,-.12,1.65,.08,2.65,dashMat);
for(const side of [-1,1])inside("interior door trim",side*.80,.10,-.75,.10,.58,1.1,leather);
inside("front bulkhead",0,.05,1.12,1.65,.62,.12,dashMat);
inside("rear bulkhead",0,.14,-1.45,1.65,.65,.12,dashMat);
inside("gear selector base",0,.32,.35,.19,.04,.32,black);
const selector=inside("gear selector lever",0,.43,.35,.075,.18,.075,chrome);
const selectorKnob=inside("gear selector grip",0,.53,.35,.105,.075,.09,dashMat);
const shiftTexture=new DynamicTexture("PRND",{width:128,height:256},scene,false);
const shiftMat=material("selector labels",new Color3(.1,.1,.1),0,.8);shiftMat.emissiveTexture=shiftTexture;shiftMat.emissiveColor=Color3.White();
const shiftLabel=MeshBuilder.CreatePlane("PRND labels",{width:.065,height:.25},scene);shiftLabel.parent=cabin;shiftLabel.rotation.x=Math.PI/2;shiftLabel.position.set(.08,.345,.35);shiftLabel.material=shiftMat;shiftMat.backFaceCulling=false;

const accelerator=inside("pedal accelerator",.56,-.13,.96,.07,.13,.035,chrome);
const brakePedal=inside("pedal brake",.39,-.13,.96,.10,.10,.035,chrome);
const steering=MeshBuilder.CreateTorus("steering wheel",{diameter:.32,thickness:.035,tessellation:40},scene);steering.parent=cabin;steering.position.set(.43,.48,.67);steering.rotation.x=Math.PI/2;steering.material=dashMat;
const hub=inside("steering hub",.43,.48,.67,.15,.075,.055,dashMat);const steeringPivot=new TransformNode("steering pivot",scene);steeringPivot.parent=cabin;steeringPivot.position.set(.43,.48,.67);for(const part of [steering,hub]){part.parent=steeringPivot;part.position.set(0,0,0);}
const gaugeTexture=new DynamicTexture("live instruments",{width:512,height:256},scene,false);
const gaugeMat=material("instrument display",new Color3(.08,.08,.08),0,.8);gaugeMat.emissiveTexture=gaugeTexture;gaugeMat.emissiveColor=Color3.White();
const gauge=MeshBuilder.CreatePlane("instruments",{width:.36,height:.18},scene);gauge.parent=cabin;gauge.position.set(.43,.60,.745);gauge.material=gaugeMat;gaugeMat.backFaceCulling=false;
inside("navigation screen",0,.59,.76,.25,.15,.025,black);
inside("rearview mirror",0,.91,.67,.24,.065,.04,chrome);
const door=new TransformNode("driver door overlay",scene);door.parent=shell;door.position.set(.96,.04,.92);
// The door skin uses the same cross-section as the surrounding body.
const panel=new Mesh("curved driver door",scene);panel.parent=door;panel.material=paint;panel.receiveShadows=true;shadows.addShadowCaster(panel);
{
 const source=exteriorBody.getVerticesData("position")!;
 // Calculate normals on the complete continuous surface before splitting the door.
 const fullIndices:number[]=[],normal:number[]=[];
 const ring=192,ringRows=source.length/3/ring;
 for(let i=0;i<ringRows-1;i++)for(let j=0;j<ring;j++){const a=i*ring+j,b=i*ring+(j+1)%ring,c=a+ring,d=b+ring;fullIndices.push(a,b,c,b,d,c);}
 VertexData.ComputeNormals(source,fullIndices,normal);
 exteriorBody.setVerticesData("normal",normal);
 const positions:number[]=[],normals:number[]=[],indices:number[]=[];
 const count=192,rows=source.length/3/count;
 for(let i=0;i<rows-1;i++)for(let j=0;j<count;j++){
 const a=i*count+j,b=i*count+(j+1)%count,c=a+count,d=b+count;
 const z=(source[a*3+2]+source[c*3+2])/2;
 if(z<=-.03||z>=.92||Math.cos((j+.5)/count*Math.PI*2)<=.58)continue;
 const base=positions.length/3;
 for(const v of [a,b,c,d]){positions.push(source[v*3]-.96,source[v*3+1]-.04,source[v*3+2]-.92);normals.push(normal[v*3],normal[v*3+1],normal[v*3+2]);}
 indices.push(base,base+1,base+2,base+1,base+3,base+2);
 }
 const data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;data.applyToMesh(panel);
}
const doorTrim=trim("driver inner trim",0,0,0,.045,.72,.88,leather);doorTrim.parent=door;doorTrim.position.set(-.095,.01,-.48);
const handle=trim("driver door handle",0,0,0,.04,.035,.18,chrome);handle.parent=door;handle.position.set(.045,.30,-.70);
const modelState="Original curved sedan";
let showSkeleton=false;const toggle=document.createElement("button");toggle.textContent="Show skeleton";document.querySelector("#debug")!.append(toggle);
function visibility(){spheres.forEach(s=>s.isVisible=showSkeleton);lines.isVisible=showSkeleton;shell.setEnabled(!showSkeleton);}
toggle.onclick=()=>{showSkeleton=!showSkeleton;toggle.textContent=showSkeleton?"Show body":"Show skeleton";visibility();};visibility();
const worker=new Worker(new URL("./physics.worker.ts",import.meta.url),{type:"module"});
const cityCollision=new CollisionGrid(cityColliders);worker.postMessage({type:"world",colliders:cityColliders});
// Permanent visual deformation, updated only when damage changes.
// Shared deformation field for body and all attached exterior geometry.
// Reference concept: Rigs of Rods FlexBody; implementation written independently.
// Partition the existing continuous exterior into independent panel meshes.
{
 const positions=exteriorBody.getVerticesData("position")!;
 const normals=exteriorBody.getVerticesData("normal")!;
 const indices=exteriorBody.getIndices()!;
 const groups=new Map<string,number[]>();
 for(let i=0;i<indices.length;i+=3){
 const a=indices[i],b=indices[i+1],c=indices[i+2];
 const x=(positions[a*3]+positions[b*3]+positions[c*3])/3;
 const y=(positions[a*3+1]+positions[b*3+1]+positions[c*3+1])/3;
 const z=(positions[a*3+2]+positions[b*3+2]+positions[c*3+2])/3;
 const side=x<0?"left":"right";
 const name=z>2.12?"front bumper":z< -2.12?"rear bumper":z>1.12?(y>.27&&Math.abs(x)<.77?"bonnet":side+" front fender"):z< -1.12?(y>.27&&Math.abs(x)<.77?"trunk":side+" rear fender"):y< -.24?side+" rocker":side+(z>0?" front door":" rear door");
 const list=groups.get(name)||[];list.push(a,b,c);groups.set(name,list);
 }
 for(const [name,list] of groups){
 const map=new Map<number,number>(),p:number[]=[],n:number[]=[],ix:number[]=[];
 for(const old of list){let v=map.get(old);if(v===undefined){v=p.length/3;map.set(old,v);p.push(positions[old*3],positions[old*3+1],positions[old*3+2]);n.push(normals[old*3],normals[old*3+1],normals[old*3+2]);}ix.push(v);}
 const mesh=new Mesh(name,scene),data=new VertexData();data.positions=p;data.normals=n;data.indices=ix;data.applyToMesh(mesh);mesh.parent=shell;mesh.material=paint;mesh.receiveShadows=true;shadows.addShadowCaster(mesh);
 }
 exteriorBody.setEnabled(false);
}
for(const side of [-1,1]){
 for(let j=0;j<3;j++){
 const x=side*.59+(j-1)*.12;
 detail("projector chrome bowl",x,.265,2.448,.105,.075,.035,chrome);
 detail("projector optical lens",x,.265,2.475,.065,.052,.035,lens);
 detail("projector light core",x,.265,2.47,.036,.034,.016,lamp);
 }
 detail("curved headlight cover",side*.59,.275,2.474,.49,.125,.048,lens);
 for(let j=0;j<9;j++)detail("rear optical LED",side*.59+(j-4)*.045,.315,-2.468,.034,.027,.018,tail);
}
const damageMeshes=[...shell.getChildMeshes(true).filter((mesh):mesh is Mesh=>mesh instanceof Mesh&&mesh!==exteriorBody),panel];
const originalDamageMeshes=damageMeshes.map(mesh=>({mesh,positions:Array.from(mesh.getVerticesData("position")??[]),normals:Array.from(mesh.getVerticesData("normal")??[]),indices:Array.from(mesh.getIndices()??[]),offset:mesh.position.clone(),scale:mesh.scaling.clone()})).filter(item=>item.positions.length>0);
const looseParts=damageMeshes.filter(mesh=>/lamp housing|mirror|rear bumper insert|grille surround|^front bumper$|^rear bumper$/.test(mesh.name)).map(mesh=>({mesh,parent:mesh.parent,original:mesh.position.clone(),rotation:mesh.rotation.clone(),scale:mesh.scaling.clone(),velocity:new Vector3(),loose:false}));
function updateLooseParts(dt:number){
 for(const part of looseParts){
 if(!body.dents.length){if(part.loose){part.mesh.parent=part.parent;part.mesh.rotationQuaternion=null;part.mesh.position.copyFrom(part.original);part.mesh.rotation.copyFrom(part.rotation);part.mesh.scaling.copyFrom(part.scale);}part.loose=false;continue;}
 if(!part.loose){
 const center=part.mesh.getBoundingInfo().boundingBox.center;
 const x=center.x*part.scale.x+part.original.x,z=center.z*part.scale.z+part.original.z;
 if(body.dents.some(d=>d.depth>.42&&Math.hypot(d.x-x,d.z-z)<d.radius*.7)){
 part.mesh.computeWorldMatrix(true);part.mesh.setParent(null);part.velocity.set(0,0,0);part.loose=true;
 }}
 if(part.loose){part.velocity.y-=9.81*dt;part.mesh.position.addInPlace(part.velocity.scale(dt));const floor=terrainHeight(part.mesh.position.x,part.mesh.position.z)+.12;if(part.mesh.position.y<floor){part.mesh.position.y=floor;part.velocity.y=0;}}
 }
}
let damageKey="";
function updateDamage(){
 const key=JSON.stringify(body.dents);if(key===damageKey)return;damageKey=key;
 const clean=body.dents.length===0;
 for(const item of originalDamageMeshes){
 const v=item.positions.slice(),isDoor=item.mesh===panel;
 const ox=isDoor?.96:item.offset.x,oy=isDoor?.04:item.offset.y,oz=isDoor?.92:item.offset.z;
 const sx=item.scale.x,sy=item.scale.y,sz=item.scale.z;
 for(let i=0;i<v.length;i+=3){
 const x=v[i]*sx+ox,z=v[i+2]*sz+oz;
 const y=v[i+1]*sy+oy;
 const displacement=crumple(x,y,z,body.dents);
 const rigid=/lamp|LED|grille|chrome|reflector/.test(item.mesh.name);const factor=rigid?.82:1;
 v[i]+=factor*displacement[0]/sx;v[i+1]+=factor*displacement[1]/sy;v[i+2]+=factor*displacement[2]/sz;

 }
 const normals:number[]=[];if(clean)normals.push(...item.normals);else VertexData.ComputeNormals(v,item.indices,normals);
 item.mesh.setVerticesData("position",v,true);item.mesh.setVerticesData("normal",normals,true);item.mesh.refreshBoundingInfo();
 }
}

// Lightweight traffic and pedestrian agents on the existing road grid.
const trafficCars:{root:TransformNode;axis:number;lane:number;dir:number;s:number;speed:number}[]=[];
const npcPaint=[new StandardMaterial("npc silver",scene),new StandardMaterial("npc blue",scene),new StandardMaterial("npc white",scene)];
npcPaint[0].diffuseColor=new Color3(.55,.57,.61);npcPaint[1].diffuseColor=new Color3(.12,.24,.42);npcPaint[2].diffuseColor=new Color3(.85,.85,.82);
const npcGlass=new StandardMaterial("npc glass",scene);npcGlass.diffuseColor=new Color3(.10,.16,.22);
const npcRubber=new StandardMaterial("npc rubber",scene);npcRubber.diffuseColor=new Color3(.045,.045,.045);npcRubber.specularColor=Color3.Black();
function npcBox(root:TransformNode,name:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:StandardMaterial){const b=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);b.parent=root;b.position.set(x,y,z);b.material=mat;return b;}
for(let i=0;i<30;i++){
 const axis=i%2,dir=i%4<2?1:-1,lane=i<4?0:roads[Math.floor(i/2)%5],root=new TransformNode("traffic "+i,scene);
 npcBox(root,"body",0,.56,0,1.8,.65,4.3,npcPaint[i%3]);npcBox(root,"cabin",0,1.02,-.15,1.45,.55,2.1,npcGlass);
 for(const x of [-.85,.85])for(const z of [-1.35,1.35]){const wheel=MeshBuilder.CreateCylinder("npc wheel",{diameter:.64,height:.22,tessellation:12},scene);wheel.parent=root;wheel.position.set(x,.32,z);wheel.rotation.z=Math.PI/2;wheel.material=npcRubber;}
 root.rotation.y=axis?dir*Math.PI/2:dir===1?0:Math.PI;
 trafficCars.push({root,axis,lane,dir,s:i<4?25+i*12:-440+((i*97)%880),speed:0});
}
const pedestrians:{root:TransformNode;legs:TransformNode[];knees:TransformNode[];arms:TransformNode[];axis:number;lane:number;s:number;dir:number;phase:number}[]=[];
function personMat(name:string,r:number,g:number,b:number){const mat=new StandardMaterial(name,scene);mat.diffuseColor=new Color3(r,g,b);mat.specularColor=new Color3(.04,.04,.04);return mat;}
const skins=[personMat("skin warm",.66,.48,.35),personMat("skin light",.84,.66,.53),personMat("skin deep",.36,.23,.17)];
const clothes=[personMat("navy jacket",.13,.19,.28),personMat("cream shirt",.75,.70,.60),personMat("olive coat",.26,.32,.23),personMat("burgundy shirt",.43,.15,.18)];
const pants=[personMat("denim",.15,.22,.32),personMat("charcoal trousers",.19,.19,.20)];
const hair=personMat("hair",.075,.052,.038),eyes=personMat("eyes",.12,.09,.07),eyeWhite=personMat("eye white",.78,.76,.70);
function oval(parent:TransformNode,name:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:StandardMaterial,segments=10){const mesh=MeshBuilder.CreateSphere(name,{diameter:1,segments},scene);mesh.parent=parent;mesh.position.set(x,y,z);mesh.scaling.set(w,h,d);mesh.material=mat;return mesh;}
function joint(parent:TransformNode,name:string,x:number,y:number,z:number){const j=new TransformNode(name,scene);j.parent=parent;j.position.set(x,y,z);return j;}
function createPerson(i:number){
 const root=new TransformNode("person "+i,scene);
 const skin=skins[i%3],shirt=clothes[i%4],trousers=pants[i%2];root.scaling.setAll(.94+(i%5)*.035);
 oval(root,"pelvis",0,.89,0,.32,.24,.23,trousers);
 oval(root,"waist",0,1.05,0,.30,.32,.22,shirt);
 oval(root,"chest",0,1.29,0,.43,.43,.25,shirt);
 oval(root,"neck",0,1.49,0,.105,.16,.11,skin);
 oval(root,"head",0,1.65,0,.205,.275,.21,skin,16);
 oval(root,"jaw",0,1.58,.025,.165,.13,.17,skin,12);
 oval(root,"hair crown",0,1.72,-.025,.215,.16,.22,hair,12);
 oval(root,"hair back",0,1.65,-.075,.20,.21,.09,hair);
 oval(root,"nose",0,1.65,.105,.038,.057,.048,skin);
 for(const side of [-1,1]){oval(root,"ear",side*.104,1.65,0,.038,.067,.045,skin);oval(root,"eye",side*.044,1.68,.092,.036,.019,.018,eyeWhite);oval(root,"pupil",side*.044,1.68,.102,.014,.015,.008,eyes);}
 const legs:TransformNode[]=[],knees:TransformNode[]=[],arms:TransformNode[]=[];
 for(const side of [-1,1]){
 const hip=joint(root,"hip",side*.095,.88,0);legs.push(hip);
 oval(hip,"thigh",0,-.20,0,.165,.44,.18,trousers);
 const knee=joint(hip,"knee",0,-.40,0);knees.push(knee);
 oval(knee,"calf",0,-.19,0,.12,.39,.135,trousers);
 oval(knee,"shoe",0,-.425,.055,.135,.105,.25,npcRubber);
 const shoulder=joint(root,"shoulder",side*.205,1.39,0);arms.push(shoulder);
 oval(shoulder,"upper arm",side*.025,-.14,0,.13,.32,.14,shirt);
 const elbow=joint(shoulder,"elbow",side*.035,-.28,0);elbow.rotation.x=-.12;
 oval(elbow,"forearm",0,-.12,0,.095,.26,.105,shirt);
 oval(elbow,"hand",0,-.285,.012,.083,.13,.07,skin);
 }
 oval(root,"mouth",0,1.59,.104,.065,.012,.012,eyes);
 for(const side of [-1,1])oval(root,"eyebrow",side*.044,1.704,.095,.045,.009,.012,hair);
 return {root,legs,knees,arms,phase:i};
}
for(let i=0;i<24;i++){const axis=i%2,dir=i%4<2?1:-1,lane=(i<4?0:roads[Math.floor(i/2)%5])+(i%3===0?-6.3:6.3);pedestrians.push({...createPerson(i),axis,lane,s:i<4?12+i*7:-300+(i*73)%600,dir});}
const playerPerson=createPerson(25);playerPerson.root.setEnabled(false);
function animatePerson(p:ReturnType<typeof createPerson>,moving:boolean,dt:number){if(moving)p.phase+=dt*7;p.legs.forEach((leg,i)=>{const swing=moving?Math.sin(p.phase+i*Math.PI):0;const blend=Math.min(1,dt*12);leg.rotation.x+=(swing*.42-leg.rotation.x)*blend;p.knees[i].rotation.x+=((moving?Math.max(0,-swing)*.65:0)-p.knees[i].rotation.x)*blend;p.arms[i].rotation.x+=(-swing*.32-p.arms[i].rotation.x)*blend;});}

let agentSync=0;
function updateAgents(dt:number){
 const time=(performance.now()/1000)%60;
 for(const c of trafficCars){
 const cross=roads.find(v=>(v-c.s)*c.dir>0&&(v-c.s)*c.dir<22);
 const q=(time+c.axis*30)%60;let target=10;
 if(cross!==undefined&&q>=25)target=Math.min(target,Math.max(0,((cross-c.s)*c.dir-9)*.7));
 for(const other of trafficCars){if(other===c||other.axis!==c.axis||other.lane!==c.lane||other.dir!==c.dir)continue;const gap=(other.s-c.s)*c.dir;if(gap>0&&gap<20)target=Math.min(target,Math.max(0,(gap-6)*.65));}
 const lateral=c.lane+(c.axis?c.dir:-c.dir)*2.5;
 const player=body.nodes[19];if(player){const gap=((c.axis?player.x:player.z)-c.s)*c.dir;if(gap>0&&gap<20&&Math.abs((c.axis?player.z:player.x)-lateral)<2.3)target=Math.min(target,Math.max(0,(gap-6)*.65));}
 c.speed+=Math.max(-5*dt,Math.min(2*dt,target-c.speed));c.s+=c.dir*c.speed*dt;if(Math.abs(c.s)>480)c.s=-c.dir*480;
 const x=c.axis?c.s:lateral,z=c.axis?lateral:c.s;c.root.position.set(x,terrainHeight(x,z),z);
 }
 for(const p of pedestrians){const cross=roads.find(v=>(v-p.s)*p.dir>=0&&(v-p.s)*p.dir<8);const q=(time+p.axis*30)%60;const moving=cross===undefined||q<25;p.s+=moving?p.dir*1.25*dt:0;if(Math.abs(p.s)>320)p.s=-p.dir*320;
 const x=p.axis?p.s:p.lane,z=p.axis?p.lane:p.s;p.root.position.set(x,terrainHeight(x,z)+.02,z);p.root.rotation.y=p.axis?p.dir*Math.PI/2:p.dir===1?0:Math.PI;animatePerson(p,moving,dt);
 }
}

let paused=false,ticks=0,physicsMs=0,last=performance.now(),generation=0,ready=false;
const stats=document.querySelector("#stats")!;
worker.onmessage=(e:MessageEvent<{generation:number;nodes:typeof body.nodes;beams:typeof body.beams;wheels:typeof body.wheels;ticks:number;ms:number;rpm:number;gear:number;speed:number;steer:number;reversing:boolean;damage:number[];dents:typeof body.dents}>)=>{const s=e.data;if(s.generation!==generation)return;body.nodes=s.nodes;body.beams=s.beams;body.wheels=s.wheels;body.rpm=s.rpm;body.gear=s.gear;body.speed=s.speed;body.steer=s.steer;body.reversing=s.reversing;body.damage=s.damage;body.dents=s.dents;ticks=s.ticks;physicsMs=s.ms;last=performance.now();ready=true;};
let failure="";worker.onerror=()=>{failure="Worker error";};
function send(type:string){worker.postMessage({type,generation,paused});}
function reset(type:string){generation++;ready=false;send(type);}
const stepButton=document.createElement("button");stepButton.textContent="Step";document.querySelector("#debug")!.append(stepButton);stepButton.onclick=()=>{if(paused)send("step");};
const moveButton=document.createElement("button");moveButton.textContent="Contact test";document.querySelector("#debug")!.append(moveButton);moveButton.onclick=()=>reset("contact");
document.querySelector("#reset")!.addEventListener("click",()=>reset("reset"));
document.querySelector("#pause")!.addEventListener("click",()=>{paused=!paused;send("pause");document.querySelector("#pause")!.textContent=paused?"Resume":"Pause";});
let walking=false,thirdPerson=false,cockpitView=false,doorAngle=0,doorTarget=0,transition=0,entering=false;
const walker=new UniversalCamera("walker",new Vector3(0,1.65,0),scene);walker.speed=.25;walker.angularSensibility=2500;walker.minZ=.05;
pipeline.addCamera(walker);
const cockpit=new UniversalCamera("cockpit",new Vector3(.43,.79,.05),scene);cockpit.parent=shell;cockpit.keysUp=[];cockpit.keysDown=[];cockpit.keysLeft=[];cockpit.keysRight=[];cockpit.inputs.removeByType("FreeCameraMouseWheelInput");cockpit.minZ=.035;cockpit.fov=1.05;pipeline.addCamera(cockpit);
function driveView(){camera.detachControl();cockpit.detachControl();scene.activeCamera=cockpitView?cockpit:camera;if(cockpitView)cockpit.attachControl(canvas,true);else camera.attachControl(canvas,true);glazing.setEnabled(true);exteriorBody.setEnabled(true);cabin.setEnabled(true);}
cabin.setEnabled(true);

walker.keysUp=[];walker.keysDown=[];walker.keysLeft=[];walker.keysRight=[];
const avatar=MeshBuilder.CreateCapsule("player",{height:1.7,radius:.25},scene);avatar.isVisible=false;
const walkPos=new Vector3();
const rideButton=document.createElement("button");rideButton.textContent="Exit vehicle (E)";document.querySelector("#debug")!.append(rideButton);
const rideStatus=document.createElement("p");document.querySelector("#debug")!.append(rideStatus);
let exitPending=false;
let selectorMode="AUTO";const shiftModes=["P","R","N","D","AUTO"];const shiftButton=document.createElement("button");shiftButton.textContent="AT: AUTO (G)";document.querySelector("#debug")!.append(shiftButton);function shift(){if(walking||transition>0||Math.abs(body.speed)>.5)return;selectorMode=shiftModes[(shiftModes.indexOf(selectorMode)+1)%shiftModes.length];shiftButton.textContent="AT: "+selectorMode+" (G)";keys.clear();controls();}shiftButton.onclick=shift;
function toggleWalk(){if(transition>0)return;if(!ready){rideStatus.textContent="Waiting for physics";return;}if(!walking&&Math.abs(body.speed)>1){exitPending=true;keys.clear();controls();rideStatus.textContent="Stopping vehicle…";return;}if(walking&&Math.hypot(walkPos.x-pos(19).x,walkPos.z-pos(19).z)>3.5){rideStatus.textContent="Move closer to the vehicle";return;}
exitPending=false;rideStatus.textContent="";
entering=walking;transition=1.1;doorTarget=1.05;keys.clear();controls();}
function finishRide(){walking=!entering;rideButton.textContent=walking?'Enter vehicle (E)':'Exit vehicle (E)';keys.clear();controls();
if(walking){walkPos.copyFrom(pos(19));const side=pos(20).subtract(pos(18)).normalize();walkPos.addInPlace(side.scale(1.8));if(Math.abs(walkPos.x-3.5)<.8&&Math.abs(walkPos.z)<1.8)walkPos.addInPlace(side.scale(-3.6));walkPos.y=terrainHeight(walkPos.x,walkPos.z)+1.65;walker.position.copyFrom(walkPos);camera.detachControl();cockpit.detachControl();glazing.setEnabled(true);exteriorBody.setEnabled(true);cabin.setEnabled(true);scene.activeCamera=walker;walker.attachControl(canvas,true);}
else{walker.detachControl();driveView();avatar.isVisible=false;}}
rideButton.onclick=toggleWalk;
const keys=new Set<string>();const driveKeys=["KeyW","KeyS","KeyA","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"];
function controls(){worker.postMessage({type:"input",generation,paused,throttle:(selectorMode==="AUTO"||selectorMode==="D")&&!walking&&!exitPending&&transition<=0&&keys.has("KeyW")?1:0,reverse:(selectorMode==="AUTO"||selectorMode==="R")&&!walking&&!exitPending&&transition<=0&&(selectorMode==="R"?keys.has("KeyW"):keys.has("KeyS"))?1:0,brake:selectorMode==="P"||(selectorMode!=="AUTO"&&keys.has("KeyS"))||walking||exitPending||transition>0||keys.has("Space")?1:0,steer:walking?0:Number(keys.has("KeyD"))-Number(keys.has("KeyA"))});}
window.addEventListener("keydown",e=>{if((e.code==="KeyE"||e.key.toLowerCase()==="e")&&!e.repeat){e.preventDefault();toggleWalk();return;}if(e.code==="KeyV"&&!e.repeat){if(walking)thirdPerson=!thirdPerson;else{cockpitView=!cockpitView;driveView();}return;}if(e.code==='KeyG'&&!e.repeat){shift();return;}if(e.code==='KeyO'&&!e.repeat&&Math.abs(body.speed)<.5&&transition<=0){doorTarget=doorTarget?0:1.05;return;}if(driveKeys.includes(e.code)){e.preventDefault();if(!keys.has(e.code)){keys.add(e.code);controls();}}});
window.addEventListener("keyup",e=>{if(driveKeys.includes(e.code)){keys.delete(e.code);controls();}});
window.addEventListener("blur",()=>{keys.clear();controls();});
const help=document.createElement("p");help.textContent="W forward · S reverse · Arrows look · Space brake · E exit/enter · V view · O door · G shift";document.querySelector("#debug")!.append(help);
let previous=-1,previousGeneration=-1;
engine.runRenderLoop(()=>{const frame=Math.min(.05,engine.getDeltaTime()/1000);const lookX=Number(keys.has("ArrowRight"))-Number(keys.has("ArrowLeft")),lookY=Number(keys.has("ArrowDown"))-Number(keys.has("ArrowUp"));if(scene.activeCamera===camera){camera.alpha+=lookX*frame*1.5;camera.beta=Math.max(.12,Math.min(Math.PI-.12,camera.beta+lookY*frame*1.5));}else{const look=scene.activeCamera===cockpit?cockpit:walker;look.rotation.y+=lookX*frame*1.5;look.rotation.x=Math.max(-1.35,Math.min(1.35,look.rotation.x+lookY*frame*1.5));}doorAngle+=(doorTarget-doorAngle)*Math.min(1,frame*7);door.rotation.y=-doorAngle;cockpit.position.set(.43,.79,.05);steeringPivot.rotation.z=-body.steer*1.5;accelerator.rotation.x=keys.has("KeyW")?.28:0;brakePedal.rotation.x=keys.has("Space")||keys.has("KeyS")?.28:0;if(transition>0){transition-=frame;if(transition<=0){transition=0;finishRide();doorTarget=0;}}if(cockpitView&&!walking){const si=Math.max(0,shiftModes.indexOf(selectorMode));selector.position.z=selectorKnob.position.z=.45-Math.min(3,si)*.065;const sc=shiftTexture.getContext();sc.fillStyle="#101722";sc.fillRect(0,0,128,256);sc.font="bold 42px sans-serif";for(let i=0;i<4;i++){sc.fillStyle=shiftModes[i]===selectorMode?"#8ee9ff":"#cccccc";sc.fillText(shiftModes[i],45,48+i*58);}shiftTexture.update();const ctx=gaugeTexture.getContext();ctx.fillStyle='#101722';ctx.fillRect(0,0,512,256);ctx.fillStyle='#e6f2ff';ctx.font='bold 80px sans-serif';ctx.fillText(Math.abs(body.speed*3.6).toFixed(0),25,110);ctx.font='30px sans-serif';ctx.fillText('km/h     '+(body.reversing?'R':body.gear),25,155);ctx.fillText('RPM '+body.rpm.toFixed(0),25,210);gaugeTexture.update();}if(exitPending&&ready&&Math.abs(body.speed)<=1)toggleWalk();if(ready&&(ticks!==previous||generation!==previousGeneration)){spheres.forEach((m,i)=>m.position.copyFrom(pos(i)));tires.forEach((m,i)=>{const w=body.wheels[i];m.position.set(w.x,w.y,w.z);const left=pos(w.mount>=30?30:6),right=pos(w.mount>=30?32:8);
const x=right.subtract(left).normalize(),forward=pos(31).subtract(pos(7)).normalize();
const y=Vector3.Cross(forward,x).normalize(),z=Vector3.Cross(x,y).normalize();
if(y.lengthSquared()>.5){const q=Quaternion.RotationQuaternionFromAxis(x,y,z);m.rotationQuaternion=q.multiply(Quaternion.RotationAxis(Vector3.Up(),w.angle)).multiply(Quaternion.RotationAxis(Vector3.Right(),w.spin)).multiply(Quaternion.RotationAxis(Vector3.Forward(),-Math.PI/2));}});MeshBuilder.CreateLineSystem("beams",{lines:body.beams.map(b=>[pos(b.a),pos(b.broken?b.a:b.b)]),instance:lines},scene);const x=pos(20).subtract(pos(18)).normalize(),f=pos(31).subtract(pos(7)).normalize(),y=Vector3.Cross(f,x).normalize(),z=Vector3.Cross(x,y).normalize();if(y.lengthSquared()>.5){shell.position.copyFrom(pos(19));shell.rotationQuaternion=Quaternion.RotationQuaternionFromAxis(x,y,z);}
updateDamage();camera.target.copyFrom(pos(19));previous=ticks;previousGeneration=generation;}if(walking&&transition<=0){const dt=Math.min(.05,engine.getDeltaTime()/1000),yaw=walker.rotation.y;
const f=Number(keys.has("KeyW"))-Number(keys.has("KeyS")),s=Number(keys.has("KeyD"))-Number(keys.has("KeyA")),scale=2.8*dt/Math.max(1,Math.hypot(f,s));
const nx=walkPos.x+(Math.sin(yaw)*f+Math.cos(yaw)*s)*scale,nz=walkPos.z+(Math.cos(yaw)*f-Math.sin(yaw)*s)*scale;
const c=pos(19),heading=pos(31).subtract(pos(7)),a=Math.atan2(heading.x,heading.z),dx=nx-c.x,dz=nz-c.z;
if(!cityCollision.blocked(nx,nz,.28)&&!(Math.abs(nx-3.5)<.8&&Math.abs(nz)<1.8)&&!(Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<1.2&&Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<2.7)){walkPos.x=nx;walkPos.z=nz;}
avatar.isVisible=false;playerPerson.root.position.set(walkPos.x,terrainHeight(walkPos.x,walkPos.z),walkPos.z);playerPerson.root.rotation.y=yaw;animatePerson(playerPerson,!!(f||s),frame);
walker.position.set(walkPos.x-(thirdPerson?Math.sin(yaw)*3:0),terrainHeight(walkPos.x,walkPos.z)+(thirdPerson?2.2:1.65),walkPos.z-(thirdPerson?Math.cos(yaw)*3:0));}playerPerson.root.setEnabled(walking&&thirdPerson);glass.alpha=scene.activeCamera===cockpit?.12:.98;updateSun();updateSignals();updateAgents(frame);agentSync+=frame;if(agentSync>=.05){agentSync=0;worker.postMessage({type:"agents",colliders:[...trafficCars.flatMap(c=>[-1.45,0,1.45].map((offset,i)=>({x:c.root.position.x+(c.axis?offset:0),z:c.root.position.z+(c.axis?0:offset),hx:c.axis?.725:(i===1?.9:.84),hz:c.axis?(i===1?.9:.84):.725,height:i===1?1.3:.89}))),...pedestrians.map(p=>({x:p.root.position.x,z:p.root.position.z,hx:.35,hz:.35,height:1.7}))]});}updateLooseParts(frame);scene.render();
stats.textContent="ROADVERSE · Phase 11.4 / 14.5\nFPS: "+engine.getFps().toFixed(1)+"\nPhysics target: 120 Hz\nTicks: "+ticks+"\nWorker batch: "+physicsMs.toFixed(2)+" ms\nSnapshot age: "+(performance.now()-last).toFixed(0)+" ms\nNodes: "+body.nodes.length+" / Beams: "+body.beams.length+"\nMax strain: "+(body.maxStrain*100).toFixed(1)+"%\nPermanent deformation: "+(body.permanentDeformation*100).toFixed(1)+"%\nBroken beams: "+body.brokenCount+"\nSpeed: "+(body.speed*3.6).toFixed(1)+" km/h\nRPM: "+body.rpm.toFixed(0)+" / Gear: "+(body.reversing?"R":body.gear)+"\nSteer input: "+body.steer.toFixed(2)+" / Front angle: "+(body.wheels[2].angle*180/Math.PI).toFixed(1)+"°\nGrounded wheels: "+body.wheels.filter(w=>w.grounded).length+"/4\nWorker: "+(failure||(!ready?"waiting":paused?"paused":"running"));});
window.addEventListener("resize",()=>engine.resize());window.addEventListener("pagehide",e=>{if(!e.persisted)worker.terminate();});
