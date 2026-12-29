// Short, mono 32 kHz PCM transients. Each voice is decoded once per mixer.
// No fetching, streaming, compression library or timing-dependent noise.
import {pcm} from './foley.js'
export const sampleRate=32000
export const instrumentNames=Object.keys(pcm)
export function instrument(name){
 if(!Object.hasOwn(pcm,name))throw Error('Unknown sound '+name)
 const bytes=atob(pcm[name]),out=new Float32Array(bytes.length>>1)
 for(let i=0;i<out.length;i++){
   const word=bytes.charCodeAt(i*2)|(bytes.charCodeAt(2*i+1)<<8)
   out[i]=(word<<16>>16)/32768
 }
 return out
}
