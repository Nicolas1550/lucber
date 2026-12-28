'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
export default function Orbit(){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
 const el=host.current;if(!el || matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width: 760px)').matches) return;
 let renderer:THREE.WebGLRenderer;
 try{const canvas=document.createElement('canvas');const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});if(!context)return;renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0,0);el.appendChild(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.1,100);camera.position.z=8;
 const group=new THREE.Group();scene.add(group);
 const material=new THREE.MeshBasicMaterial({color:0xa9bdff,transparent:true,opacity:.33,depthWrite:false});
 const rings:THREE.Mesh[]=[];
 for(let i=0;i<3;i++){
 const geo=new THREE.TorusGeometry(2.05+i*.36,.006,6,128);
 const mesh=new THREE.Mesh(geo,material);mesh.rotation.set(.55+i*.45,.55+i*.55,i*.7);rings.push(mesh);group.add(mesh)
 }
 const points=new THREE.BufferGeometry();const vertices: number[]=[];
 for(let i=0;i<72;i++){const a=i*2.39996323, r=2.4+Math.sin(i*3.6)*.45;vertices.push(Math.cos(a)*r, Math.sin(a)*r*.8, Math.sin(i*1.7)*.7)}
 points.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 const pointsMat=new THREE.PointsMaterial({color:0xdce3ff,size:.026,transparent:true,opacity:.45});group.add(new THREE.Points(points,pointsMat));
 let x=0,y=0,frame=0,visible=false;const mouse=(e:PointerEvent)=>{const r=el.getBoundingClientRect();x=(e.clientX-r.left-r.width/2)/r.width;y=(e.clientY-r.top-r.height/2)/r.height}
 const resize=()=>{const r=el.getBoundingClientRect();if(!r.width||!r.height)return;camera.aspect=r.width/r.height;camera.updateProjectionMatrix();renderer.setSize(r.width,r.height)};
 const draw=()=>{frame=0;if(!visible)return;group.rotation.y+=(x*.35-group.rotation.y)*.035;group.rotation.x+=(-y*.25-group.rotation.x)*.035;rings.forEach((r,i)=>r.rotation.z+=(i%2===0?1:-1)*.0014);renderer.render(scene,camera);frame=requestAnimationFrame(draw)};
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!frame)draw();else if(!visible&&frame){cancelAnimationFrame(frame);frame=0;}});
 const ro=new ResizeObserver(resize);ro.observe(el);observer.observe(el);window.addEventListener('pointermove',mouse,{passive:true});resize();
 return()=>{observer.disconnect();ro.disconnect();window.removeEventListener('pointermove',mouse);cancelAnimationFrame(frame);rings.forEach(r=>r.geometry.dispose());material.dispose();points.dispose();pointsMat.dispose();renderer.dispose();renderer.domElement.remove()}
 },[]);
 return <div ref={host} className="orbit-webgl" aria-hidden="true"/>
}
