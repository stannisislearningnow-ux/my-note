import {useEffect,useRef,useState} from 'react';
import {request} from '../services/auth/remoteAuthProvider';
import {localWorkspace} from '../services/offline';
export default function useWorkspaceSync(id,initial,data,ready){
 const [status,setStatus]=useState(initial.dirty?'Pending sync':'Saved');
 const state=useRef(initial), latest=useRef(JSON.stringify(initial.data)), queue=useRef(Promise.resolve());
 const [online,setOnline]=useState(navigator.onLine);
 function enqueue(task){queue.current=queue.current.catch(()=>{}).then(task);return queue.current;}
 async function flush(){
  if(!state.current.dirty)return;
  if(!navigator.onLine){setStatus('Offline — saved on this device');return;}
  try{setStatus('Synchronizing…');const result=await request('/workspace',{method:'PUT',body:JSON.stringify({...state.current.data,revision:state.current.revision})});state.current={...state.current,revision:result.revision,dirty:false};await localWorkspace(id,state.current);setStatus('Saved');}
  catch(e){setStatus(e.status===409?'Conflict — local changes retained. Export backup before resolving.':'Pending sync — '+e.message);}
 }
 useEffect(()=>{if(!ready)return;const serialized=JSON.stringify(data);if(serialized===latest.current)return;latest.current=serialized;setStatus('Saving locally…');enqueue(async()=>{state.current={...state.current,data:JSON.parse(serialized),dirty:true};try{await localWorkspace(id,state.current);await flush()}catch(e){setStatus('Local storage failed — '+e.message)}})},[id,data,ready]);
 useEffect(()=>{const reconnect=()=>{setOnline(navigator.onLine);enqueue(flush)};window.addEventListener('online',reconnect);window.addEventListener('offline',reconnect);const timer=setInterval(()=>{if(navigator.onLine&&state.current.dirty)enqueue(flush)},15000);enqueue(flush);return()=>{clearInterval(timer);window.removeEventListener('online',reconnect);window.removeEventListener('offline',reconnect)}},[id]);
 function exportBackup(){const url=URL.createObjectURL(new Blob([latest.current],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='notes-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 async function useServer(){if(!confirm('Replace local pending changes with server version? Export a backup first.'))return;await enqueue(async()=>{const remote=await request('/workspace');await localWorkspace(id,{...remote,dirty:false});location.reload()})}
 return {status,online,queue,retry:()=>enqueue(flush),exportBackup,useServer};
}
