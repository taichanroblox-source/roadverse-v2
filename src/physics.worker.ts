import type {Collider} from "./collision";
import {SoftBody} from "./physics";
const body=new SoftBody();let paused=false,ticks=0,generation=0,acc=0,last=performance.now(),lastPublish=0;
const dt=1/120;
function publish(ms:number){self.postMessage({generation,nodes:body.nodes,beams:body.beams,wheels:body.wheels,ticks,ms,rpm:body.rpm,gear:body.gear,speed:body.speed,steer:body.steer,reversing:body.reversing,damage:body.damage,dents:body.dents});}
self.onmessage=(e:MessageEvent<{type:string;generation:number;paused:boolean;throttle?:number;brake?:number;steer?:number;reverse?:number;colliders?:Collider[]}>)=>{const m=e.data;if(m.type==='agents'){body.setAgents(m.colliders??[]);return;}if(m.type==='world'){body.setWorld(m.colliders??[]);return;}if(m.type==='input'){body.throttleTarget=m.throttle??0;body.reverseTarget=m.reverse??0;body.brake=m.brake??0;body.steerTarget=m.steer??0;return;}generation=m.generation;paused=m.paused;acc=0;last=performance.now();if(m.type==="reset"||m.type==="contact"){body.reset();ticks=0;if(m.type==="contact")for(const n of body.nodes){n.x+=2;n.y+=.5;}if(m.type==='contact')for(const w of body.wheels){w.x+=2;w.y+=.5;}}if(m.type==="step"&&paused){body.step(dt);ticks++;}publish(0);};
setInterval(()=>{const now=performance.now(),elapsed=Math.min(.1,(now-last)/1000);last=now;const start=performance.now();if(!paused){acc+=elapsed;let count=0;while(acc>=dt&&count<12){body.step(dt);ticks++;count++;acc-=dt;}}if(now-lastPublish>=1000/60){publish(performance.now()-start);lastPublish=now;}},4);
publish(0);
