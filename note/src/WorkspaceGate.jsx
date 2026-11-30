import {useEffect,useState} from 'react';
import {request} from './services/auth/remoteAuthProvider';
import {localWorkspace} from './services/offline';
import App from './App';
export default function WorkspaceGate({account}) {
 const [workspace,setWorkspace]=useState(null),[error,setError]=useState('');
 useEffect(()=>{let active=true;(async()=>{try{const cached=await localWorkspace(account.user.id);let result=cached;if(!cached?.dirty){try{const remote=await request('/workspace');result={...remote,dirty:false};await localWorkspace(account.user.id,result)}catch(e){if(e.status===401||e.status===403||!cached)throw e;}}if(active)setWorkspace(result)}catch(e){if(active)setError(e.message)}})();return()=>{active=false}},[account.user.id]);
 if(error)return <div role="alert">{error} <button onClick={()=>location.reload()}>Retry</button></div>;
 if(!workspace)return <p>Loading your notes…</p>;
 return <App account={account} workspace={workspace.data} initialSync={workspace}/>;
}
