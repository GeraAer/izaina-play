// Short-lived local worker. Transfer each instrument once, then free the thread.
import {instrument,instrumentNames} from './sound-bank.js'
for(const name of instrumentNames){
 const samples=instrument(name)
 self.postMessage({name,samples},[samples.buffer])
}
self.postMessage(null)
self.close()
