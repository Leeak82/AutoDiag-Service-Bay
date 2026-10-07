import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {Vehicle} from './public/simulation.js';
import {publicCatalog,publicScenarioView} from './public/catalog.js';
const root=path.resolve(fileURLToPath(new URL('./public/',import.meta.url)));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.gltf':'model/gltf+json'};
const vendor=path.resolve(fileURLToPath(new URL('./node_modules/three/',import.meta.url)));
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/vehicles'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(publicCatalog()));return;}
 if(url.pathname==='/api/scenario'){const view=publicScenarioView(url.searchParams.get('id'));if(!view){res.writeHead(404,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Unknown scenario'}));return;}res.setHeader('Content-Type','application/json');res.end(JSON.stringify({id:view.id,vehicle:view.vehicle,engine:view.engine,complaint:view.complaint,platform:view.platform,title:view.title,category:view.category,kind:view.kind}));return;}
 if(url.pathname==='/api/health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,app:'AutoDiag Service Bay'}));return;}
 if(url.pathname==='/favicon.ico'){url.pathname='/favicon.svg';}
 if(url.pathname.startsWith('/vendor/three/')){
  try{const rel=decodeURIComponent(url.pathname.slice('/vendor/three/'.length));const file=path.resolve(vendor,rel);if(!file.startsWith(vendor+path.sep))throw Error('Invalid path');const data=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'public, max-age=86400'});res.end(data);}catch{res.writeHead(404);res.end('Not found');}
  return;
 }
 // Stateless replay API uses the same model as the browser. No shared user state.
 if(url.pathname==='/api/replay'&&req.method==='POST'){
  try{let body='';for await(const chunk of req){body+=chunk;if(body.length>100000)throw Error('Request too large');}const parsed=JSON.parse(body);const {actions=[]}=parsed;if(!Array.isArray(actions)||actions.length>1000)throw Error('Invalid action list');const v=new Vehicle(null,parsed.scenarioId);let results=[];
  for(const a of actions){switch(a.type){case 'act':results.push(v.act(a.target,a.tool));break;case 'ignition':if(!['KEY OFF','KEY ON','CRANKING'].includes(a.key))throw Error('Invalid ignition state');results.push(v.ignition(a.key));break;case 'tick':v.tick(Math.max(0,Math.min(10000,Number(a.ms)||0)));break;case 'release':v.release();break;case 'measure':results.push(v.measure(a.mode,a.red,a.black));break;case 'scope':results.push(v.waveform(a.red,a.black));break;case 'scan':results.push(v.scan(a.page));break;case 'clear':results.push(v.clearCodes());break;case 'finish':results.push(v.finish());break;default:throw Error('Unknown action');}}
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({results,state:v.key,evidence:v.evidence,verified:v.verified,score:v.score()}));
  }catch(e){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.message}));}return;
 }
 if(url.pathname==='/dev-assets/manifest.json'){const m=await readFile(path.join(root,'dev-assets','manifest.json')).catch(()=>null);res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(m||'{}');return;}  // optional local-only asset slot: empty manifest instead of a 404 on deploys
 try{const pathname=decodeURIComponent(url.pathname);const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep))throw Error('Invalid path');const data=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data);}catch{res.writeHead(404);res.end('Not found');}
});
const host=process.env.HOST||'0.0.0.0';
const port=Number(process.env.PORT)||0;
server.listen(port,host,()=>console.log(`AutoDiag Service Bay http://127.0.0.1:${server.address().port} (listening on ${host})`));
