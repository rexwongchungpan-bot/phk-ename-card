import React from 'react';import {createRoot} from 'react-dom/client';
import {LanguageProvider} from './app/components/LanguageProvider';
import CardManager from './app/components/CardManager';import PublicCard from './app/components/PublicCard';import UnavailableCard from './app/components/UnavailableCard';import './app/globals.css';
const root=createRoot(document.getElementById('root')!);
function show(el:React.ReactNode){root.render(<LanguageProvider>{el}</LanguageProvider>)}
async function start(){const id=new URLSearchParams(location.search).get('id')||location.hash.slice(1);if(location.hostname.endsWith('github.io')){location.replace('https://phk-ename-card.phk-office.workers.dev/'+(id?'#'+encodeURIComponent(id):''));return} const worker=location.hostname.endsWith('github.io')?(await (await fetch('./deployment.json')).json()).worker:location.origin;
if(!id){if(location.pathname==='/admin')show(<CardManager/>);else show(<main><h1>Panasonic Hong Kong Co., Limited</h1><p>請掃描個人名片 QR Code，或開啟收到嘅名片連結。</p><a href="/admin">管理員登入</a></main>);return}
const r=await fetch(worker+'/public/'+encodeURIComponent(id));if(r.status===404||r.status===410){show(<UnavailableCard inactive={r.status===410} canManage={false}/>);return}if(!r.ok)throw Error();const {card,company,isOwner}=await r.json();for(const [obj,key] of [[card,'portraitUrl'],[company,'coverUrl']])if(obj[key]?.startsWith('/media/'))obj[key]=worker+obj[key];(window as any).phkWorker=worker;show(<PublicCard card={card} company={company} isOwner={isOwner}/>)}
start().catch(()=>show(<main role="alert">名片服務暫未能連接，請稍後重新整理。</main>));
