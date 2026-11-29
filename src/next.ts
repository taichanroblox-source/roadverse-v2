import {createSedan} from "./next-car";
import {Engine,Scene,Vector3,ArcRotateCamera,HemisphericLight,DirectionalLight,ShadowGenerator,MeshBuilder,PBRMaterial,Color3,CubeTexture,DefaultRenderingPipeline,SSAO2RenderingPipeline,HavokPlugin,PhysicsAggregate,PhysicsShapeType} from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";
async function start(){
 const canvas=document.querySelector<HTMLCanvasElement>("#view")!;
 const engine=new Engine(canvas,true);
 const scene=new Scene(engine);
 const camera=new ArcRotateCamera("camera",-Math.PI/2,1.1,12,new Vector3(0,1,0),scene);camera.attachControl(canvas,true);
 const sky=new HemisphericLight("sky",Vector3.Up(),scene);sky.intensity=.65;
 const sun=new DirectionalLight("sun",new Vector3(-.6,-1,.4),scene);sun.position.set(20,30,-20);sun.intensity=2;
 const shadows=new ShadowGenerator(2048,sun);shadows.useBlurExponentialShadowMap=true;
 scene.environmentTexture=CubeTexture.CreateFromPrefilteredData("https://assets.babylonjs.com/environments/environmentSpecular.env",scene);
 const pipeline=new DefaultRenderingPipeline("render",true,scene,[camera]);pipeline.fxaaEnabled=true;pipeline.samples=4;pipeline.bloomEnabled=true;pipeline.bloomWeight=.15;
 scene.createDefaultSkybox(scene.environmentTexture,true,1000,.25);
 scene.imageProcessingConfiguration.toneMappingEnabled=true;
 scene.imageProcessingConfiguration.exposure=1;
 const ao=new SSAO2RenderingPipeline("ambient occlusion",scene,{ssaoRatio:.5,blurRatio:.5});ao.radius=1.2;ao.totalStrength=.75;scene.postProcessRenderPipelineManager.attachCamerasToRenderPipeline("ambient occlusion",camera);
 const havok=await HavokPhysics();scene.enablePhysics(new Vector3(0,-9.81,0),new HavokPlugin(true,havok));
 const ground=MeshBuilder.CreateGround("test ground",{width:100,height:100},scene);ground.receiveShadows=true;
 const asphalt=new PBRMaterial("asphalt",scene);asphalt.albedoColor=new Color3(.13,.14,.15);asphalt.roughness=.94;ground.material=asphalt;
 new PhysicsAggregate(ground,PhysicsShapeType.BOX,{mass:0},scene);
 const road=new PBRMaterial("road markings",scene);road.albedoColor=new Color3(.85,.85,.8);road.roughness=.9;
 for(let i=-8;i<=8;i++){const stripe=MeshBuilder.CreateBox("lane marking",{width:.12,height:.012,depth:2.5},scene);stripe.position.set(0,.012,i*5);stripe.material=road;}
 const curbMat=new PBRMaterial("concrete",scene);curbMat.albedoColor=new Color3(.45,.45,.43);curbMat.roughness=.85;
 for(const side of [-1,1]){const curb=MeshBuilder.CreateBox("curb",{width:.35,height:.15,depth:90},scene);curb.position.set(side*5,.075,0);curb.material=curbMat;curb.receiveShadows=true;shadows.addShadowCaster(curb);new PhysicsAggregate(curb,PhysicsShapeType.BOX,{mass:0},scene);}
 createSedan(scene,shadows);
 camera.setTarget(new Vector3(0,.8,0));
 const box=MeshBuilder.CreateBox("physics test",{size:1},scene);box.position.set(4,4,0);const paint=new PBRMaterial("test paint",scene);paint.albedoColor=new Color3(.08,.2,.4);paint.metallic=.6;paint.roughness=.23;box.material=paint;shadows.addShadowCaster(box);
 const rigid=new PhysicsAggregate(box,PhysicsShapeType.BOX,{mass:10,restitution:.3},scene);
 document.querySelector("#drop")?.addEventListener("click",()=>{rigid.body.disablePreStep=false;box.position.set(4,4,0);rigid.body.setLinearVelocity(Vector3.Zero());rigid.body.setAngularVelocity(Vector3.Zero());});
 engine.runRenderLoop(()=>{scene.render();const status=document.querySelector("#status");if(status)status.textContent=engine.getFps().toFixed(0)+" FPS";});window.addEventListener("resize",()=>engine.resize());
}
start().catch(e=>{document.querySelector("#status")!.textContent=String(e);});
