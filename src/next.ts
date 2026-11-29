import {createSedan} from "./next-car";
import {Engine,Scene,Vector3,ArcRotateCamera,UniversalCamera,HemisphericLight,DirectionalLight,ShadowGenerator,DynamicTexture,MeshBuilder,PBRMaterial,Color3,CubeTexture,DefaultRenderingPipeline,SSAO2RenderingPipeline,HavokPlugin,PhysicsAggregate,PhysicsShapeType,Quaternion} from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";
async function start(){
 const canvas=document.querySelector<HTMLCanvasElement>("#view")!;
 const engine=new Engine(canvas,true);
 const scene=new Scene(engine);
 const camera=new ArcRotateCamera("camera",-Math.PI/2,1.1,12,new Vector3(0,1,0),scene);camera.attachControl(canvas,true);
 const sky=new HemisphericLight("sky",Vector3.Up(),scene);sky.intensity=.65;
 const sun=new DirectionalLight("sun",new Vector3(-.6,-1,.4),scene);sun.position.set(20,30,-20);sun.intensity=2;
 const shadows=new ShadowGenerator(4096,sun);shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=24;shadows.bias=.0005;
 scene.environmentTexture=CubeTexture.CreateFromPrefilteredData("https://assets.babylonjs.com/environments/environmentSpecular.env",scene);
 const pipeline=new DefaultRenderingPipeline("render",true,scene,[camera]);pipeline.fxaaEnabled=true;pipeline.samples=4;pipeline.bloomEnabled=true;pipeline.bloomWeight=.15;
 scene.createDefaultSkybox(scene.environmentTexture,true,1000,.25);
 scene.imageProcessingConfiguration.toneMappingEnabled=true;
 scene.imageProcessingConfiguration.exposure=1;
 const ao=new SSAO2RenderingPipeline("ambient occlusion",scene,{ssaoRatio:.5,blurRatio:.5});ao.radius=1.2;ao.totalStrength=.75;scene.postProcessRenderPipelineManager.attachCamerasToRenderPipeline("ambient occlusion",camera);
 const havok=await HavokPhysics();scene.enablePhysics(new Vector3(0,-9.81,0),new HavokPlugin(true,havok));
 const ground=MeshBuilder.CreateGround("test ground",{width:100,height:100},scene);ground.receiveShadows=true;
 const asphalt=new PBRMaterial("asphalt",scene);asphalt.albedoColor=new Color3(.13,.14,.15);asphalt.roughness=.94;ground.material=asphalt;
 const roadTexture=new DynamicTexture("asphalt grain",{width:512,height:512},scene,false);const ctx=roadTexture.getContext();ctx.fillStyle="#555555";ctx.fillRect(0,0,512,512);let seed=42;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<42000;i++){const g=65+Math.floor(rand()*45);ctx.fillStyle="rgb("+g+","+g+","+g+")";ctx.fillRect(rand()*512,rand()*512,1+rand()*2,1+rand()*2);}roadTexture.update();roadTexture.uScale=30;roadTexture.vScale=30;asphalt.albedoTexture=roadTexture;asphalt.albedoColor=new Color3(.65,.65,.65);
 new PhysicsAggregate(ground,PhysicsShapeType.BOX,{mass:0},scene);
 const road=new PBRMaterial("road markings",scene);road.albedoColor=new Color3(.85,.85,.8);road.roughness=.9;
 for(let i=-8;i<=8;i++){const stripe=MeshBuilder.CreateBox("lane marking",{width:.12,height:.012,depth:2.5},scene);stripe.position.set(0,.012,i*5);stripe.material=road;}
 const curbMat=new PBRMaterial("concrete",scene);curbMat.albedoColor=new Color3(.45,.45,.43);curbMat.roughness=.85;
 for(const side of [-1,1]){const curb=MeshBuilder.CreateBox("curb",{width:.35,height:.15,depth:90},scene);curb.position.set(side*5,.075,0);curb.material=curbMat;curb.receiveShadows=true;shadows.addShadowCaster(curb);new PhysicsAggregate(curb,PhysicsShapeType.BOX,{mass:0},scene);}
 const buildings=new PBRMaterial("building",scene);buildings.albedoColor=new Color3(.52,.55,.58);buildings.roughness=.8;
 const windows=new PBRMaterial("windows",scene);windows.albedoColor=new Color3(.12,.2,.28);windows.metallic=.4;windows.roughness=.25;
 for(const side of [-1,1])for(let i=0;i<8;i++){const height=4+(i%4)*2;const b=MeshBuilder.CreateBox("building",{width:8,height,depth:8},scene);b.position.set(side*12,height/2,-40+i*11);b.material=buildings;b.receiveShadows=true;shadows.addShadowCaster(b);new PhysicsAggregate(b,PhysicsShapeType.BOX,{mass:0},scene);
 for(let floor=1;floor<height;floor+=2)for(let j=-1;j<=1;j++){const w=MeshBuilder.CreateBox("window",{width:.025,height:.9,depth:1.5},scene);w.position.set(side*7.98,floor,b.position.z+j*2.2);w.material=windows;}}
 const trafficMat=new PBRMaterial("traffic",scene);trafficMat.albedoColor=new Color3(.65,.22,.13);trafficMat.metallic=.45;trafficMat.roughness=.35;
 const traffic=Array.from({length:6},(_,i)=>{const m=MeshBuilder.CreateBox("traffic",{width:1.65,height:.85,depth:3.8},scene);m.position.set(i%2?2.5:-2.5,.65,-40+i*14);m.material=trafficMat;return m;});
 let night=false,rain=false;document.querySelector("#night")?.addEventListener("click",()=>{night=!night;sun.intensity=night?.12:2;sky.intensity=night?.18:.65;scene.environmentIntensity=night?.3:1;});
 document.querySelector("#rain")?.addEventListener("click",()=>{rain=!rain;asphalt.roughness=rain?.22:.94;scene.fogMode=rain?Scene.FOGMODE_EXP2:Scene.FOGMODE_NONE;scene.fogDensity=.025;});
 let audio:AudioContext|undefined,osc:OscillatorNode|undefined,gain:GainNode|undefined;document.querySelector("#sound")?.addEventListener("click",()=>{if(!audio){audio=new AudioContext();osc=audio.createOscillator();gain=audio.createGain();osc.type="triangle";osc.frequency.value=45;gain.gain.value=.025;osc.connect(gain);gain.connect(audio.destination);osc.start();}else if(audio.state==="running"){void audio.suspend();return;}void audio.resume();});
 document.querySelector("#quality")?.addEventListener("click",()=>{const low=engine.getHardwareScalingLevel()===1;engine.setHardwareScalingLevel(low?1.5:1);pipeline.samples=low?1:4;});
 const pavement=new PBRMaterial("sidewalk",scene);pavement.albedoColor=new Color3(.48,.46,.42);pavement.roughness=.95;
 const poleMat=new PBRMaterial("utility concrete",scene);poleMat.albedoColor=new Color3(.38,.39,.4);poleMat.roughness=.85;
 for(const side of [-1,1]){
 const walk=MeshBuilder.CreateBox("sidewalk",{width:2.5,height:.14,depth:90},scene);walk.position.set(side*6.4,.07,0);walk.material=pavement;walk.receiveShadows=true;
 for(let i=0;i<7;i++){const z=-39+i*13;const pole=MeshBuilder.CreateCylinder("utility pole",{height:7,diameter:.22,tessellation:12},scene);pole.position.set(side*7,3.5,z);pole.material=poleMat;shadows.addShadowCaster(pole);
 const arm=MeshBuilder.CreateBox("utility crossbar",{width:1.5,height:.12,depth:.12},scene);arm.position.set(side*7,6.6,z);arm.material=poleMat;
 if(i<6)for(const offset of [-.5,.5]){const points=Array.from({length:9},(_,j)=>new Vector3(side*7+offset,6.6-.35*Math.sin(j*Math.PI/8),z+j*13/8));MeshBuilder.CreateLines("overhead cable",{points},scene);}
 }
 }
 for(const z of [-30,30])for(let j=0;j<10;j++){const stripe=MeshBuilder.CreateBox("crosswalk",{width:.55,height:.013,depth:2.6},scene);stripe.position.set(-4.05+j*.9,.015,z);stripe.material=road;}
 const model=createSedan(scene,shadows);const car=model.root;const cockpit=new UniversalCamera('cockpit',new Vector3(.39,1.16,-.05),scene);cockpit.parent=car;cockpit.rotation.set(0,0,0);cockpit.minZ=.025;let insideView=false;document.querySelector('#camera')?.addEventListener('click',()=>{insideView=!insideView;model.cabin.isVisible=!insideView;const previous=scene.activeCamera;const next=insideView?cockpit:camera;
 if(previous)previous.detachControl();
 scene.postProcessRenderPipelineManager.detachCamerasFromRenderPipeline("ambient occlusion",camera);
 scene.activeCamera=next;
 if(!insideView){camera.attachControl(canvas,true);scene.postProcessRenderPipelineManager.attachCamerasToRenderPipeline("ambient occlusion",camera);}
 canvas.focus();});let steering=0,previousSpeed=0,visualPitch=0,visualRoll=0;const wheelTravel=[0,0,0,0];
 const chassis=MeshBuilder.CreateBox("vehicle collider",{width:1.8,height:.65,depth:4.5},scene);chassis.position.set(0,.65,0);chassis.isVisible=false;chassis.rotationQuaternion=Quaternion.Identity();
 const vehicle=new PhysicsAggregate(chassis,PhysicsShapeType.BOX,{mass:1000,friction:.35,restitution:.1},scene);
 const detachable=car.getChildMeshes().filter(m=>/bumper|headlamp|tail lamp|grille/.test(m.name));
 const debris: {mesh:typeof detachable[number];original:Vector3;rotation:Vector3;fall:number}[]=[];
 document.querySelector("#damage")?.addEventListener("click",()=>{
 for(const mesh of detachable){if(debris.some(d=>d.mesh===mesh))continue;
 const original=mesh.position.clone(),rotation=mesh.rotation.clone();mesh.computeWorldMatrix(true);mesh.setParent(null);debris.push({mesh,original,rotation,fall:0});}
 });
 document.querySelector("#repair")?.addEventListener("click",()=>{for(const d of debris){d.mesh.parent=car;d.mesh.rotationQuaternion=null;d.mesh.position.copyFrom(d.original);d.mesh.rotation.copyFrom(d.rotation);}debris.length=0;});
 const keys=new Set<string>();window.addEventListener("keydown",e=>{keys.add(e.code);if(["KeyW","KeyA","KeyS","KeyD","Space"].includes(e.code))e.preventDefault();});window.addEventListener("keyup",e=>keys.delete(e.code));window.addEventListener("blur",()=>keys.clear());
 scene.onBeforeRenderObservable.add(()=>{
 const dt=Math.min(.05,engine.getDeltaTime()/1000);for(const d of debris){d.fall+=dt*2;d.mesh.position.y=Math.max(.08,d.mesh.position.y-d.fall*dt);if(d.mesh.position.y>.08){d.mesh.rotate(Vector3.Right(),dt*.8);d.mesh.rotate(Vector3.Up(),dt*.4);}}
 const forward=Vector3.TransformNormal(Vector3.Forward(),chassis.computeWorldMatrix(true)).normalize();
 const v=vehicle.body.getLinearVelocity();const speed=Vector3.Dot(v,forward);
 for(const m of traffic){m.position.z+=(m.position.x>0?1:-1)*4*dt;if(m.position.z>45)m.position.z=-45;if(m.position.z< -45)m.position.z=45;}if(osc&&audio)osc.frequency.setTargetAtTime(45+Math.abs(speed)*5,audio.currentTime,.1);
 const throttle=Number(keys.has("KeyW"))-Number(keys.has("KeyS"));
 const steer=Number(keys.has("KeyD"))-Number(keys.has("KeyA"));steering+=(steer-steering)*Math.min(1,dt*6);
 const brake=keys.has("Space");
 const target=brake?0:throttle>0?12:throttle<0?-5:0;
 const blend=1-Math.exp(-dt*(brake?5:throttle?0.8:.25));
 const flatForward=new Vector3(forward.x,0,forward.z).normalize();
 const along=Vector3.Dot(v,flatForward);
 const lateral=new Vector3(v.x,0,v.z).subtract(flatForward.scale(along));
 const desired=flatForward.scale(along+(target-along)*blend).add(lateral.scale(Math.exp(-dt*12)));
 vehicle.body.setLinearVelocity(new Vector3(desired.x,v.y,desired.z));
 vehicle.body.setAngularVelocity(new Vector3(0,steering*Math.min(.75,Math.abs(speed)*.15)*Math.sign(speed),0));
 car.position.copyFrom(chassis.position);car.position.y-=.325;visualPitch+=(Math.max(-.035,Math.min(.035,-(speed-previousSpeed)*.035))-visualPitch)*Math.min(1,dt*5);previousSpeed=speed;visualRoll+=(steering*Math.min(.035,Math.abs(speed)*.003)-visualRoll)*Math.min(1,dt*5);car.rotationQuaternion=chassis.rotationQuaternion!.multiply(Quaternion.RotationYawPitchRoll(0,visualPitch,visualRoll));for(const [i,w] of model.wheels.entries()){w.pivot.rotation.y=w.front?steering*.38:0;w.spin.rotation.x+=speed*dt/.36;const pose=.36+Math.sin(w.spin.rotation.x*2+i)*Math.min(.012,Math.abs(speed)*.001);wheelTravel[i]+=(pose-.36-wheelTravel[i])*Math.min(1,dt*9);w.pivot.position.y=.36+wheelTravel[i];}const meter=document.querySelector("#speed");if(meter)meter.textContent=Math.round(Math.abs(speed)*3.6)+" km/h";
 if(!insideView)camera.target=Vector3.Lerp(camera.target,car.position.add(new Vector3(0,.8,0)),Math.min(1,dt*6));
 });

 camera.setTarget(new Vector3(0,.8,0));
 const box=MeshBuilder.CreateBox("physics test",{size:1},scene);box.position.set(4,4,0);const paint=new PBRMaterial("test paint",scene);paint.albedoColor=new Color3(.08,.2,.4);paint.metallic=.6;paint.roughness=.23;box.material=paint;shadows.addShadowCaster(box);
 const rigid=new PhysicsAggregate(box,PhysicsShapeType.BOX,{mass:10,restitution:.3},scene);
 document.querySelector("#drop")?.addEventListener("click",()=>{rigid.body.disablePreStep=false;box.position.set(4,4,0);rigid.body.setLinearVelocity(Vector3.Zero());rigid.body.setAngularVelocity(Vector3.Zero());});
 engine.runRenderLoop(()=>{scene.render();const status=document.querySelector("#status");if(status)status.textContent=engine.getFps().toFixed(0)+" FPS";});window.addEventListener("resize",()=>engine.resize());
}
start().catch(e=>{document.querySelector("#status")!.textContent=String(e);});
