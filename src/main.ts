import {Engine,Scene,ArcRotateCamera,Vector3,HemisphericLight,MeshBuilder,StandardMaterial,Color3,Color4} from "@babylonjs/core";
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
const worker=new Worker(new URL("./physics.worker.ts",import.meta.url),{type:"module"});
let paused=false,ticks=0,physicsMs=0,last=performance.now(),generation=0,ready=false;
const stats=document.querySelector("#stats")!;
worker.onmessage=(e:MessageEvent<{generation:number;nodes:typeof body.nodes;beams:typeof body.beams;ticks:number;ms:number}>)=>{const s=e.data;if(s.generation!==generation)return;body.nodes=s.nodes;body.beams=s.beams;ticks=s.ticks;physicsMs=s.ms;last=performance.now();ready=true;};
let failure="";worker.onerror=()=>{failure="Worker error";};
function send(type:string){worker.postMessage({type,generation,paused});}
function reset(type:string){generation++;ready=false;send(type);}
const stepButton=document.createElement("button");stepButton.textContent="Step";document.querySelector("#debug")!.append(stepButton);stepButton.onclick=()=>{if(paused)send("step");};
const moveButton=document.createElement("button");moveButton.textContent="Contact test";document.querySelector("#debug")!.append(moveButton);moveButton.onclick=()=>reset("contact");
document.querySelector("#reset")!.addEventListener("click",()=>reset("reset"));
document.querySelector("#pause")!.addEventListener("click",()=>{paused=!paused;send("pause");document.querySelector("#pause")!.textContent=paused?"Resume":"Pause";});
let previous=-1,previousGeneration=-1;
engine.runRenderLoop(()=>{if(ready&&(ticks!==previous||generation!==previousGeneration)){spheres.forEach((m,i)=>m.position.copyFrom(pos(i)));MeshBuilder.CreateLineSystem("beams",{lines:body.beams.map(b=>[pos(b.a),pos(b.broken?b.a:b.b)]),instance:lines},scene);previous=ticks;previousGeneration=generation;}scene.render();
stats.textContent="FPS: "+engine.getFps().toFixed(1)+"\nPhysics target: 120 Hz\nTicks: "+ticks+"\nWorker batch: "+physicsMs.toFixed(2)+" ms\nSnapshot age: "+(performance.now()-last).toFixed(0)+" ms\nNodes: "+body.nodes.length+" / Beams: "+body.beams.length+"\nMax strain: "+(body.maxStrain*100).toFixed(1)+"%\nPermanent deformation: "+(body.permanentDeformation*100).toFixed(1)+"%\nBroken beams: "+body.brokenCount+"\nWorker: "+(failure||(!ready?"waiting":paused?"paused":"running"));});
window.addEventListener("resize",()=>engine.resize());window.addEventListener("pagehide",e=>{if(!e.persisted)worker.terminate();});
