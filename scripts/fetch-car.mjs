import {mkdir,writeFile} from 'node:fs/promises';
const url='https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept/GLB/CarConcept.glb';
const response=await fetch(url);if(!response.ok)throw Error('Car model HTTP '+response.status);const data=Buffer.from(await response.arrayBuffer());if(data.length<1000000||data.toString('ascii',0,4)!=='glTF')throw Error('Invalid car GLB');await mkdir('public/models',{recursive:true});await writeFile('public/models/CarConcept.glb',data);
