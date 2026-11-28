import {Engine,Scene,ArcRotateCamera,Vector3,HemisphericLight,MeshBuilder,StandardMaterial,Color3,Color4,Quaternion} from "@babylonjs/core";
import {SoftBody} from "./physics";import "./style.css";
const canvas=document.querySelector<HTMLCanvasElement>("#view")!;
const engine=new Engine(canvas,true);const scene=new Scene(engine);scene.clearColor=new Color4(.12,.16,.21,1);
const camera=new ArcRotateCamera("orbit",-Math.PI/3,Math.PI/3,12,new Vector3(0,1,0),scene);camera.attachControl(canvas,true);camera.lowerRadiusLimit=3;camera.upperRadiusLimit=50;
new HemisphericLight("sky",new Vector3(0,1,0),scene);
const ground=MeshBuilder.CreateGround("ground",{width:100,height:100},scene);const mat=new StandardMaterial("groundMat",scene);mat.diffuseColor=new Color3(.22,.25,.28);ground.material=mat;
const grid:Vector3[][]=[];for(let i=-25;i<=25;i++){grid.push([new Vector3(i,.01,-25),new Vector3(i,.01,25)],[new Vector3(-25,.01,i),new Vector3(25,.01,i)]);}MeshBuilder.CreateLineSystem("grid",{lines:grid},scene).color=new Color3(.36,.42,.48);
const obstacle=MeshBuilder.CreateBox("testBlock",{width:1,height:1.5,depth:3},scene);obstacle.position.set(3.5,.75,0);const obstacleMat=new StandardMaterial("obstacle",scene);obstacleMat.diffuseColor=new Color3(.45,.48,.52);obstacle.material=obstacleMat;
const body=new SoftBody();const nodeMat=new StandardMaterial("node",scene);nodeMat.diffuseColor=new Color3(.2,.75,1);
const spheres=body.nodes.map((_,i)=>{const m=MeshBuilder.CreateSphere("node"+i,{diameter:.16},scene);m.material=nodeMat;return m;});
const pos=(i:number)=>{const n=body.nodes[i];return new Vector3(n.x,n.y,n.z);};
const lines=MeshBuilder.CreateLineSystem("beams",{lines:body.beams.map(b=>[pos(b.a),pos(b.broken?b.a:b.b)]),updatable:true},scene);lines.color=new Color3(.9,.65,.25);
const tireMat=new StandardMaterial("tire",scene);tireMat.diffuseColor=new Color3(.035,.035,.04);
const tires=body.wheels.map((_,i)=>{const tire=MeshBuilder.CreateCylinder("tire"+i,{diameter:.68,height:.24,tessellation:32},scene);tire.rotationQuaternion=Quaternion.Identity();tire.material=tireMat;return tire;});
const worker=new Worker(new URL("./physics.worker.ts",import.meta.url),{type:"module"});
let paused=false,ticks=0,physicsMs=0,last=performance.now(),generation=0,ready=false;
const stats=document.querySelector("#stats")!;
worker.onmessage=(e:MessageEvent<{generation:number;nodes:typeof body.nodes;beams:typeof body.beams;wheels:typeof body.wheels;ticks:number;ms:number;rpm:number;gear:number;speed:number;steer:number}>)=>{const s=e.data;if(s.generation!==generation)return;body.nodes=s.nodes;body.beams=s.beams;body.wheels=s.wheels;body.rpm=s.rpm;body.gear=s.gear;body.speed=s.speed;body.steer=s.steer;ticks=s.ticks;physicsMs=s.ms;last=performance.now();ready=true;};
let failure="";worker.onerror=()=>{failure="Worker error";};
function send(type:string){worker.postMessage({type,generation,paused});}
function reset(type:string){generation++;ready=false;send(type);}
const stepButton=document.createElement("button");stepButton.textContent="Step";document.querySelector("#debug")!.append(stepButton);stepButton.onclick=()=>{if(paused)send("step");};
const moveButton=document.createElement("button");moveButton.textContent="Contact test";document.querySelector("#debug")!.append(moveButton);moveButton.onclick=()=>reset("contact");
document.querySelector("#reset")!.addEventListener("click",()=>reset("reset"));
document.querySelector("#pause")!.addEventListener("click",()=>{paused=!paused;send("pause");document.querySelector("#pause")!.textContent=paused?"Resume":"Pause";});
const keys=new Set<string>();const driveKeys=["KeyW","KeyS","KeyA","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"];
function controls(){worker.postMessage({type:"input",generation,paused,throttle:keys.has("KeyW")||keys.has("ArrowUp")?1:0,brake:keys.has("KeyS")||keys.has("ArrowDown")||keys.has("Space")?1:0,steer:Number(keys.has("KeyD")||keys.has("ArrowRight"))-Number(keys.has("KeyA")||keys.has("ArrowLeft"))});}
window.addEventListener("keydown",e=>{if(driveKeys.includes(e.code)){e.preventDefault();if(!keys.has(e.code)){keys.add(e.code);controls();}}});
window.addEventListener("keyup",e=>{if(driveKeys.includes(e.code)){keys.delete(e.code);controls();}});
window.addEventListener("blur",()=>{keys.clear();controls();});
const help=document.createElement("p");help.textContent="W/↑ accelerate · S/↓/Space brake · A/D steer";document.querySelector("#debug")!.append(help);
let previous=-1,previousGeneration=-1;
engine.runRenderLoop(()=>{if(ready&&(ticks!==previous||generation!==previousGeneration)){spheres.forEach((m,i)=>m.position.copyFrom(pos(i)));tires.forEach((m,i)=>{const w=body.wheels[i];m.position.set(w.x,w.y,w.z);const left=pos(w.mount>=30?30:6),right=pos(w.mount>=30?32:8);
const x=right.subtract(left).normalize(),forward=pos(31).subtract(pos(7)).normalize();
const y=Vector3.Cross(forward,x).normalize(),z=Vector3.Cross(x,y).normalize();
if(y.lengthSquared()>.5){const q=Quaternion.RotationQuaternionFromAxis(x,y,z);m.rotationQuaternion=q.multiply(Quaternion.RotationAxis(Vector3.Up(),w.mount>=30?body.steer*.48:0)).multiply(Quaternion.RotationAxis(Vector3.Right(),w.spin)).multiply(Quaternion.RotationAxis(Vector3.Forward(),-Math.PI/2));}});MeshBuilder.CreateLineSystem("beams",{lines:body.beams.map(b=>[pos(b.a),pos(b.broken?b.a:b.b)]),instance:lines},scene);previous=ticks;previousGeneration=generation;}scene.render();
stats.textContent="FPS: "+engine.getFps().toFixed(1)+"\nPhysics target: 120 Hz\nTicks: "+ticks+"\nWorker batch: "+physicsMs.toFixed(2)+" ms\nSnapshot age: "+(performance.now()-last).toFixed(0)+" ms\nNodes: "+body.nodes.length+" / Beams: "+body.beams.length+"\nMax strain: "+(body.maxStrain*100).toFixed(1)+"%\nPermanent deformation: "+(body.permanentDeformation*100).toFixed(1)+"%\nBroken beams: "+body.brokenCount+"\nSpeed: "+(body.speed*3.6).toFixed(1)+" km/h\nRPM: "+body.rpm.toFixed(0)+" / Gear: "+body.gear+"\nGrounded wheels: "+body.wheels.filter(w=>w.grounded).length+"/4\nWorker: "+(failure||(!ready?"waiting":paused?"paused":"running"));});
window.addEventListener("resize",()=>engine.resize());window.addEventListener("pagehide",e=>{if(!e.persisted)worker.terminate();});
