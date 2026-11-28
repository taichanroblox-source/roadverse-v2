import {Engine,Scene,ArcRotateCamera,Vector3,HemisphericLight,MeshBuilder,StandardMaterial,Color3,Color4} from "@babylonjs/core";
import {SoftBody} from "./physics";import "./style.css";
const canvas=document.querySelector<HTMLCanvasElement>("#view")!;
const engine=new Engine(canvas,true);const scene=new Scene(engine);scene.clearColor=new Color4(.12,.16,.21,1);
const camera=new ArcRotateCamera("orbit",-Math.PI/3,Math.PI/3,12,new Vector3(0,1,0),scene);camera.attachControl(canvas,true);camera.lowerRadiusLimit=3;camera.upperRadiusLimit=50;
new HemisphericLight("sky",new Vector3(0,1,0),scene);
const ground=MeshBuilder.CreateGround("ground",{width:100,height:100},scene);const mat=new StandardMaterial("groundMat",scene);mat.diffuseColor=new Color3(.22,.25,.28);ground.material=mat;
const grid:Vector3[][]=[];for(let i=-25;i<=25;i++){grid.push([new Vector3(i,.01,-25),new Vector3(i,.01,25)],[new Vector3(-25,.01,i),new Vector3(25,.01,i)]);}MeshBuilder.CreateLineSystem("grid",{lines:grid},scene).color=new Color3(.36,.42,.48);
const body=new SoftBody();const nodeMat=new StandardMaterial("node",scene);nodeMat.diffuseColor=new Color3(.2,.75,1);
const spheres=body.nodes.map((_,i)=>{const m=MeshBuilder.CreateSphere("node"+i,{diameter:.16},scene);m.material=nodeMat;return m;});
const pos=(i:number)=>{const n=body.nodes[i];return new Vector3(n.x,n.y,n.z);};
const lines=MeshBuilder.CreateLineSystem("beams",{lines:body.beams.map(b=>[pos(b.a),pos(b.b)]),updatable:true},scene);lines.color=new Color3(.9,.65,.25);
let accumulator=0,paused=false,ticks=0;const dt=1/120;
document.querySelector("#reset")!.addEventListener("click",()=>{body.reset();accumulator=0;ticks=0;});
document.querySelector("#pause")!.addEventListener("click",()=>{paused=!paused;accumulator=0;document.querySelector("#pause")!.textContent=paused?"Resume":"Pause";});
engine.runRenderLoop(()=>{if(!paused){accumulator+=Math.min(engine.getDeltaTime()/1000,.1);while(accumulator>=dt){body.step(dt);accumulator-=dt;ticks++;}}
 spheres.forEach((m,i)=>m.position.copyFrom(pos(i)));MeshBuilder.CreateLineSystem("beams",{lines:body.beams.map(b=>[pos(b.a),pos(b.b)]),instance:lines},scene);scene.render();
 document.querySelector("#stats")!.textContent="FPS: "+engine.getFps().toFixed(1)+"\nPhysics target: 120 Hz\nTicks: "+ticks+"\nNodes: "+body.nodes.length+" / Beams: "+body.beams.length+"\nMax strain: "+(body.maxStrain*100).toFixed(1)+"%\nPermanent deformation: "+(body.permanentDeformation*100).toFixed(1)+"%\nMode: experimental structural lab";});
window.addEventListener("resize",()=>engine.resize());