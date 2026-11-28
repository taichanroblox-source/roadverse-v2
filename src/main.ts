import "@babylonjs/loaders/glTF";
import {Engine,Scene,ArcRotateCamera,Vector3,HemisphericLight,MeshBuilder,StandardMaterial,Color3,Color4,Quaternion,TransformNode,PBRMaterial,SceneLoader,UniversalCamera,DirectionalLight,ShadowGenerator,DefaultRenderingPipeline,DynamicTexture} from "@babylonjs/core";
import {SoftBody} from "./physics";import "./style.css";
const canvas=document.querySelector<HTMLCanvasElement>("#view")!;
const engine=new Engine(canvas,true);const scene=new Scene(engine);scene.clearColor=new Color4(.12,.16,.21,1);
const camera=new ArcRotateCamera("orbit",-Math.PI/3,Math.PI/3,12,new Vector3(0,1,0),scene);camera.attachControl(canvas,true);camera.lowerRadiusLimit=3;camera.upperRadiusLimit=50;
const sky=new HemisphericLight("sky",new Vector3(0,1,0),scene);sky.intensity=.65;sky.groundColor=new Color3(.23,.25,.29);
scene.clearColor=new Color4(.65,.78,.91,1);
const sun=new DirectionalLight("sun",new Vector3(-.6,-1,.45),scene);sun.position.set(15,25,-12);sun.intensity=2;
const shadows=new ShadowGenerator(2048,sun);shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=24;
const pipeline=new DefaultRenderingPipeline("cinematic",true,scene,[camera]);pipeline.fxaaEnabled=true;pipeline.imageProcessingEnabled=true;pipeline.imageProcessing.contrast=1.15;pipeline.imageProcessing.exposure=1.05;pipeline.imageProcessing.toneMappingEnabled=true;
const ground=MeshBuilder.CreateGround("ground",{width:100,height:100},scene);const mat=new StandardMaterial("groundMat",scene);mat.diffuseColor=new Color3(.22,.25,.28);ground.material=mat;ground.receiveShadows=true;
const asphalt=new DynamicTexture("asphalt",{width:512,height:512},scene,false);const ctx=asphalt.getContext();ctx.fillStyle="#50535a";ctx.fillRect(0,0,512,512);let seed=42;for(let i=0;i<24000;i++){seed=(seed*1664525+1013904223)>>>0;const x=seed%512;seed=(seed*1664525+1013904223)>>>0;const y=seed%512;const v=65+seed%35;ctx.fillStyle="rgb("+v+","+v+","+v+")";ctx.fillRect(x,y,2,2);}asphalt.update();asphalt.uScale=25;asphalt.vScale=25;mat.diffuseTexture=asphalt;mat.diffuseColor=Color3.White();
const grid:Vector3[][]=[];for(let i=-25;i<=25;i++){grid.push([new Vector3(i,.01,-25),new Vector3(i,.01,25)],[new Vector3(-25,.01,i),new Vector3(25,.01,i)]);}MeshBuilder.CreateLineSystem("grid",{lines:grid},scene).isVisible=false;
const obstacle=MeshBuilder.CreateBox("testBlock",{width:1,height:1.5,depth:3},scene);obstacle.position.set(3.5,.75,0);const obstacleMat=new StandardMaterial("obstacle",scene);obstacleMat.diffuseColor=new Color3(.45,.48,.52);obstacle.material=obstacleMat;obstacle.receiveShadows=true;shadows.addShadowCaster(obstacle);
const body=new SoftBody();const nodeMat=new StandardMaterial("node",scene);nodeMat.diffuseColor=new Color3(.2,.75,1);
const spheres=body.nodes.map((_,i)=>{const m=MeshBuilder.CreateSphere("node"+i,{diameter:.16},scene);m.material=nodeMat;return m;});
const pos=(i:number)=>{const n=body.nodes[i];return new Vector3(n.x,n.y,n.z);};
const lines=MeshBuilder.CreateLineSystem("beams",{lines:body.beams.map(b=>[pos(b.a),pos(b.broken?b.a:b.b)]),updatable:true},scene);lines.color=new Color3(.9,.65,.25);
const tireMat=new StandardMaterial("tire",scene);tireMat.diffuseColor=new Color3(.035,.035,.04);
const tires=body.wheels.map((_,i)=>{const tire=MeshBuilder.CreateCylinder("tire"+i,{diameter:.68,height:.24,tessellation:32},scene);tire.rotationQuaternion=Quaternion.Identity();tire.material=tireMat;shadows.addShadowCaster(tire);return tire;});
const shell=new TransformNode("sedanPrototype",scene);
const paint=new PBRMaterial("paint",scene);paint.albedoColor=new Color3(.12,.15,.19);paint.metallic=.65;paint.roughness=.27;
const glass=new PBRMaterial("glass",scene);glass.albedoColor=new Color3(.045,.08,.12);glass.metallic=.25;glass.roughness=.12;
function part(name:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,mat:PBRMaterial){const b=MeshBuilder.CreateBox(name,{width:sx,height:sy,depth:sz},scene);b.parent=shell;b.position.set(x,y,z);b.material=mat;shadows.addShadowCaster(b);b.receiveShadows=true;return b;}
part("lower body",0,.12,0,1.86,.48,4.85,paint);
part("hood",0,.43,1.55,1.83,.24,1.7,paint);
part("trunk",0,.43,-1.72,1.83,.24,1.25,paint);
part("cabin",0,.77,-.15,1.55,.68,2.15,glass);
part("roof",0,1.13,-.15,1.57,.12,1.8,paint);
const lamp=new PBRMaterial("lamp",scene);lamp.emissiveColor=new Color3(.8,.8,.75);
const tail=new PBRMaterial("tail",scene);tail.emissiveColor=new Color3(.6,.025,.02);
for(const x of [-.65,.65]){part("headlight",x,.36,2.43,.43,.12,.05,lamp);part("tail light",x,.36,-2.43,.43,.12,.05,tail);}
const imported=new TransformNode("externalCar",scene);imported.parent=shell;
let modelState="Loading external car…";
const fallback=shell.getChildMeshes();
SceneLoader.ImportMeshAsync("","/models/","CarConcept.glb",scene).then(result=>{
 const roots=result.meshes.filter(mesh=>!mesh.parent);
 for(const root of roots)root.parent=imported;
 const bounds=imported.getHierarchyBoundingVectors(true);
 const size=bounds.max.subtract(bounds.min),center=bounds.min.add(bounds.max).scale(.5);
 if(size.z<=0||size.x<=0)throw Error("Invalid car dimensions");
 imported.scaling.set(1.86/size.x,1.55/size.y,4.85/size.z);
 imported.position.set(-center.x*imported.scaling.x,-bounds.min.y*imported.scaling.y-.38,-center.z*imported.scaling.z);
 for(const mesh of result.meshes){shadows.addShadowCaster(mesh);mesh.receiveShadows=true;}
 fallback.forEach(mesh=>mesh.setEnabled(false));tires.forEach(mesh=>mesh.setEnabled(false));
 modelState="Car Concept · loaded";
}).catch(error=>{imported.setEnabled(false);modelState="Model failed: "+String(error);console.error(error);});
const credit=document.createElement("a");credit.href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept";credit.textContent="Car Concept: Eric Chadwick / Darmstadt Graphics Group, CC BY 4.0";credit.target="_blank";credit.rel="noopener";document.querySelector("#debug")!.append(credit);
let showSkeleton=false;const toggle=document.createElement("button");toggle.textContent="Show skeleton";document.querySelector("#debug")!.append(toggle);
function visibility(){spheres.forEach(s=>s.isVisible=showSkeleton);lines.isVisible=showSkeleton;shell.setEnabled(!showSkeleton);}
toggle.onclick=()=>{showSkeleton=!showSkeleton;toggle.textContent=showSkeleton?"Show body":"Show skeleton";visibility();};visibility();
const worker=new Worker(new URL("./physics.worker.ts",import.meta.url),{type:"module"});
let paused=false,ticks=0,physicsMs=0,last=performance.now(),generation=0,ready=false;
const stats=document.querySelector("#stats")!;
worker.onmessage=(e:MessageEvent<{generation:number;nodes:typeof body.nodes;beams:typeof body.beams;wheels:typeof body.wheels;ticks:number;ms:number;rpm:number;gear:number;speed:number;steer:number;reversing:boolean}>)=>{const s=e.data;if(s.generation!==generation)return;body.nodes=s.nodes;body.beams=s.beams;body.wheels=s.wheels;body.rpm=s.rpm;body.gear=s.gear;body.speed=s.speed;body.steer=s.steer;body.reversing=s.reversing;ticks=s.ticks;physicsMs=s.ms;last=performance.now();ready=true;};
let failure="";worker.onerror=()=>{failure="Worker error";};
function send(type:string){worker.postMessage({type,generation,paused});}
function reset(type:string){generation++;ready=false;send(type);}
const stepButton=document.createElement("button");stepButton.textContent="Step";document.querySelector("#debug")!.append(stepButton);stepButton.onclick=()=>{if(paused)send("step");};
const moveButton=document.createElement("button");moveButton.textContent="Contact test";document.querySelector("#debug")!.append(moveButton);moveButton.onclick=()=>reset("contact");
document.querySelector("#reset")!.addEventListener("click",()=>reset("reset"));
document.querySelector("#pause")!.addEventListener("click",()=>{paused=!paused;send("pause");document.querySelector("#pause")!.textContent=paused?"Resume":"Pause";});
let walking=false,thirdPerson=false;
const walker=new UniversalCamera("walker",new Vector3(0,1.65,0),scene);walker.speed=.25;walker.angularSensibility=2500;walker.minZ=.05;
walker.keysUp=[];walker.keysDown=[];walker.keysLeft=[];walker.keysRight=[];
const avatar=MeshBuilder.CreateCapsule("player",{height:1.7,radius:.25},scene);avatar.isVisible=false;
const walkPos=new Vector3();
const rideButton=document.createElement("button");rideButton.textContent="Exit vehicle (E)";document.querySelector("#debug")!.append(rideButton);
const rideStatus=document.createElement("p");document.querySelector("#debug")!.append(rideStatus);
let exitPending=false;
function toggleWalk(){if(!ready){rideStatus.textContent="Waiting for physics";return;}if(!walking&&Math.abs(body.speed)>1){exitPending=true;keys.clear();controls();rideStatus.textContent="Stopping vehicle…";return;}if(walking&&Math.hypot(walkPos.x-pos(19).x,walkPos.z-pos(19).z)>3.5){rideStatus.textContent="Move closer to the vehicle";return;}
exitPending=false;rideStatus.textContent="";
walking=!walking;rideButton.textContent=walking?'Enter vehicle (E)':'Exit vehicle (E)';keys.clear();controls();
if(walking){walkPos.copyFrom(pos(19));const side=pos(20).subtract(pos(18)).normalize();walkPos.addInPlace(side.scale(-1.8));if(Math.abs(walkPos.x-3.5)<.8&&Math.abs(walkPos.z)<1.8)walkPos.addInPlace(side.scale(3.6));walkPos.y=1.65;walker.position.copyFrom(walkPos);camera.detachControl();scene.activeCamera=walker;walker.attachControl(canvas,true);}
else{walker.detachControl();scene.activeCamera=camera;camera.attachControl(canvas,true);avatar.isVisible=false;}}
rideButton.onclick=toggleWalk;
const keys=new Set<string>();const driveKeys=["KeyW","KeyS","KeyA","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"];
function controls(){worker.postMessage({type:"input",generation,paused,throttle:!walking&&!exitPending&&(keys.has("KeyW")||keys.has("ArrowUp"))?1:0,reverse:!walking&&!exitPending&&(keys.has("KeyS")||keys.has("ArrowDown"))?1:0,brake:walking||exitPending||keys.has("Space")?1:0,steer:walking?0:Number(keys.has("KeyD")||keys.has("ArrowRight"))-Number(keys.has("KeyA")||keys.has("ArrowLeft"))});}
window.addEventListener("keydown",e=>{if((e.code==="KeyE"||e.key.toLowerCase()==="e")&&!e.repeat){e.preventDefault();toggleWalk();return;}if(e.code==="KeyV"&&!e.repeat){thirdPerson=!thirdPerson;return;}if(driveKeys.includes(e.code)){e.preventDefault();if(!keys.has(e.code)){keys.add(e.code);controls();}}});
window.addEventListener("keyup",e=>{if(driveKeys.includes(e.code)){keys.delete(e.code);controls();}});
window.addEventListener("blur",()=>{keys.clear();controls();});
const help=document.createElement("p");help.textContent="W/↑ forward · S/↓ reverse · Space brake · E exit/enter · V view";document.querySelector("#debug")!.append(help);
let previous=-1,previousGeneration=-1;
engine.runRenderLoop(()=>{if(exitPending&&ready&&Math.abs(body.speed)<=1)toggleWalk();if(ready&&(ticks!==previous||generation!==previousGeneration)){spheres.forEach((m,i)=>m.position.copyFrom(pos(i)));tires.forEach((m,i)=>{const w=body.wheels[i];m.position.set(w.x,w.y,w.z);const left=pos(w.mount>=30?30:6),right=pos(w.mount>=30?32:8);
const x=right.subtract(left).normalize(),forward=pos(31).subtract(pos(7)).normalize();
const y=Vector3.Cross(forward,x).normalize(),z=Vector3.Cross(x,y).normalize();
if(y.lengthSquared()>.5){const q=Quaternion.RotationQuaternionFromAxis(x,y,z);m.rotationQuaternion=q.multiply(Quaternion.RotationAxis(Vector3.Up(),w.angle)).multiply(Quaternion.RotationAxis(Vector3.Right(),w.spin)).multiply(Quaternion.RotationAxis(Vector3.Forward(),-Math.PI/2));}});MeshBuilder.CreateLineSystem("beams",{lines:body.beams.map(b=>[pos(b.a),pos(b.broken?b.a:b.b)]),instance:lines},scene);const x=pos(20).subtract(pos(18)).normalize(),f=pos(31).subtract(pos(7)).normalize(),y=Vector3.Cross(f,x).normalize(),z=Vector3.Cross(x,y).normalize();if(y.lengthSquared()>.5){shell.position.copyFrom(pos(19));shell.rotationQuaternion=Quaternion.RotationQuaternionFromAxis(x,y,z);}
camera.target.copyFrom(pos(19));previous=ticks;previousGeneration=generation;}if(walking){const dt=Math.min(.05,engine.getDeltaTime()/1000),yaw=walker.rotation.y;
const f=Number(keys.has("KeyW"))-Number(keys.has("KeyS")),s=Number(keys.has("KeyD"))-Number(keys.has("KeyA")),scale=2.8*dt/Math.max(1,Math.hypot(f,s));
const nx=walkPos.x+(Math.sin(yaw)*f+Math.cos(yaw)*s)*scale,nz=walkPos.z+(Math.cos(yaw)*f-Math.sin(yaw)*s)*scale;
const c=pos(19),heading=pos(31).subtract(pos(7)),a=Math.atan2(heading.x,heading.z),dx=nx-c.x,dz=nz-c.z;
if(!(Math.abs(nx-3.5)<.8&&Math.abs(nz)<1.8)&&!(Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<1.2&&Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<2.7)){walkPos.x=nx;walkPos.z=nz;}
avatar.position.set(walkPos.x,.85,walkPos.z);avatar.isVisible=thirdPerson;
walker.position.set(walkPos.x-(thirdPerson?Math.sin(yaw)*3:0),thirdPerson?2.2:1.65,walkPos.z-(thirdPerson?Math.cos(yaw)*3:0));}scene.render();
stats.textContent="ROADVERSE · Phase 9.1\nFPS: "+engine.getFps().toFixed(1)+"\nPhysics target: 120 Hz\nTicks: "+ticks+"\nWorker batch: "+physicsMs.toFixed(2)+" ms\nSnapshot age: "+(performance.now()-last).toFixed(0)+" ms\nNodes: "+body.nodes.length+" / Beams: "+body.beams.length+"\nMax strain: "+(body.maxStrain*100).toFixed(1)+"%\nPermanent deformation: "+(body.permanentDeformation*100).toFixed(1)+"%\nBroken beams: "+body.brokenCount+"\nSpeed: "+(body.speed*3.6).toFixed(1)+" km/h\nRPM: "+body.rpm.toFixed(0)+" / Gear: "+(body.reversing?"R":body.gear)+"\nSteer input: "+body.steer.toFixed(2)+" / Front angle: "+(body.wheels[2].angle*180/Math.PI).toFixed(1)+"°\nGrounded wheels: "+body.wheels.filter(w=>w.grounded).length+"/4\nWorker: "+(failure||(!ready?"waiting":paused?"paused":"running"));});
window.addEventListener("resize",()=>engine.resize());window.addEventListener("pagehide",e=>{if(!e.persisted)worker.terminate();});
