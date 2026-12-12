export function rand(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export const sat=x=>Math.max(0,Math.min(1,x))
export const S=(a,b,x)=>{let v=sat((x-a)/(b-a));return v*v*(3-2*v)}
export const mix=(a,b,f)=>a+f*(b-a)
export const ease=(a,b,rate,dt)=>mix(a,b,1-Math.exp(-dt*rate))
export const TAU=2*Math.PI
const rnd=rand(52045),lut=Float32Array.from({length:65536},rnd)
function at(x,z){return lut[(x&255)+(z&255)*256]}
export function noise(x,z){
 let a=Math.floor(x),b=Math.floor(z),u=S(0,1,x-a),v=S(0,1,z-b)
 return mix(mix(at(a,b),at(a+1,b),u),mix(at(a,b+1),at(a+1,b+1),u),v)
}
export const gate=-42, pond=-97
export const shore=(x,z)=>Math.hypot(x*.80,(z-pond))+(noise(x*.23,z*.23)-.5)*1.45
export const track=z=>5*Math.sin((z+42)*.094)*Math.sin((z-34)*.035)
// A wind-scoured basin opens on the left of the first ghost gum.
export function pan(x,z){
 return S(16,34,-x)*S(-93,-54,z)*S(83,50,z)*S(-136,-91,x)
}
export function height(x,z){
 let r=Math.hypot(x,z+22)
 let side=S(6,32,Math.abs(x)), a=Math.abs(x-track(z))
 let n=(noise(x*.045+3,z*.035)-.5)*5.3+(noise(x*.115,z*.112)-.5)*.87
 let dune=Math.sin(z*.105+x*.091+noise(x*.033,z*.051)*2)*1.31+Math.sin(x*.34+z*.09)*.48
 let h=(n+dune)*(.23+.85*side)+(.25+noise(.12*x,.12*z))*S(2,15,a)*.8
 h+=S(31,100,Math.abs(x))*9+S(84,145,r)*7
 h+=S(6,38,z)*2.5+S(-35,-70,z)*1.7
 h*=S(6,14,Math.hypot(x*.38,z-gate))
 h+=.11*(noise(.7*x,z*.67)-.5)
 let d=shore(x,z)
 h=mix(.3+(d-11)*.34,h,S(11,20,d))
 return mix(h,2.5+.18*n+.28*dune+.024*z,pan(x,z))
}
