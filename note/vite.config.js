import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const server={port:5173,strictPort:true,allowedHosts:['.trycloudflare.com'],proxy:{'/api':{target:'http://127.0.0.1:8000',changeOrigin:true}}};
// Generate an app-shell service worker from actual build output; never cache API responses.
function offlineShell(){return {name:'offline-shell',apply:'build',generateBundle(_,bundle){const assets=['/','/index.html','/manifest.webmanifest','/icon-192.png','/icon-512.png',...Object.keys(bundle).filter(x=>!x.endsWith('.map')).map(x=>'/'+x)];const version=createHash('sha256').update(JSON.stringify(assets)+Date.now()).digest('hex').slice(0,12);this.emitFile({type:'asset',fileName:'sw.js',source:`const CACHE='notes-shell-${version}';const ASSETS=${JSON.stringify(assets)};\n`+readFileSync(new URL('./sw-template.js',import.meta.url),'utf8')});}}}
export default defineConfig({plugins:[react(),offlineShell()],server,preview:server});
