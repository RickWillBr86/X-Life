(()=>{
const $=s=>document.querySelector(s),show=(s,v)=>$(s).classList.toggle('hide',!v);
const ALPHA='0123456789ABCDEFGHJKMNPQRSTVWXYZ',LS=window.localStorage;
const norm=c=>String(c||'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');
const chk=c=>{let s=0;for(let i=0;i<15;i++)s+=(ALPHA.indexOf(c[i])+1)*(i+1);return ALPHA[s%32]};
const codeOk=c=>c.length===16&&[...c].every(x=>ALPHA.includes(x))&&chk(c)===c[15];
const hex=u=>[...u].map(x=>x.toString(16).padStart(2,'0')).join('');
const b64u=u=>{let s='';u.forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const utf8=s=>new TextEncoder().encode(s),sha=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',utf8(s)));
const warn=m=>{$('#warn').textContent=m;show('#warn',!!m)};
if(!window.crypto||!crypto.subtle)warn('Seu navegador bloqueou a criptografia. Abra o aplicativo por um endereço seguro (https).');
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
const cpfOk=c=>{c=c.replace(/\D/g,'');if(c.length!==11||/^(\d)\1{10}$/.test(c))return false;for(const n of[9,10]){let s=0;for(let i=0;i<n;i++)s+=+c[i]*(n+1-i);if((s*10)%11%10!==+c[n])return false}return true};
const maskCpf=v=>{const d=v.replace(/\D/g,'').slice(0,11);return d.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2')};
const get=k=>{try{return JSON.parse(LS.getItem(k))}catch{return null}},set=(k,v)=>LS.setItem(k,JSON.stringify(v));
async function makeQr(code,p){
 const idx=hex(await sha('idx|'+code)).slice(0,12),key=await crypto.subtle.importKey('raw',await sha('xlife-qr-v2|'+code),'AES-GCM',false,['encrypt']),iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,utf8(JSON.stringify(p)))),all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);
 return 'XL2:'+idx+'.'+b64u(all)}
function screen(){const code=get('xl.code');show('#sAct',!code);show('#sMain',!!code);show('#sRes',false);show('#sHist',!!code&&(get('xl.hist')||[]).length>0);show('#tc',!!code);if(code){hist()}}
// ---- ativação
const cs=[0,1,2,3].map(i=>$('#c'+i));
cs.forEach((el,i)=>{el.addEventListener('input',()=>{el.value=norm(el.value).slice(0,4);if(el.value.length===4&&cs[i+1])cs[i+1].focus()});el.addEventListener('paste',e=>{const t=norm((e.clipboardData||window.clipboardData).getData('text'));if(t.length>4){e.preventDefault();cs.forEach((x,j)=>x.value=t.slice(j*4,j*4+4))}})});
$('#act').onclick=()=>{const c=norm(cs.map(x=>x.value).join(''));if(!codeOk(c)){show('#ce',true);return}show('#ce',false);set('xl.code',c);screen()};
$('#tc').onclick=()=>{if(confirm('Trocar o código do morador neste celular?')){LS.removeItem('xl.code');cs.forEach(x=>x.value='');screen()}};
// ---- formulário
const hoje=new Date(),z=n=>String(n).padStart(2,'0');$('#dia').value=`${hoje.getFullYear()}-${z(hoje.getMonth()+1)}-${z(hoje.getDate())}`;
const tp=()=>document.querySelector('input[name=tp]:checked').value,g=id=>$('#'+id).value.trim();
function val(){
 show('#vp',g('ent')==='Com veículo');show('#pv',tp()==='Prestador');show('#pp',g('per')==='Personalizado');
 const c=g('cpf'),cbad=c.replace(/\D/g,'').length>0&&!cpfOk(c);show('#cpfh',cbad);
 let ok=g('nome').split(/\s+/).filter(Boolean).length>=2&&!!g('dia')&&!cbad;
 if(g('per')==='Personalizado')ok=ok&&!!g('di')&&!!g('df')&&g('df')>g('di');
 $('#gq').disabled=!ok||!window.crypto||!crypto.subtle;return ok}
$('#cpf').addEventListener('input',e=>{e.target.value=maskCpf(e.target.value)});
document.querySelectorAll('#sMain input,#sMain select').forEach(i=>{i.addEventListener('input',val);i.addEventListener('change',val)});val();
let last=null;
$('#gq').onclick=async()=>{
 if(!val())return;const U=s=>s.toUpperCase(),p={v:2,ts:Date.now(),tp:tp(),nome:U(g('nome')),cpf:g('cpf'),tel:g('tel'),ent:g('ent'),placa:g('ent')==='Com veículo'?U(g('placa')):'',emp:tp()==='Prestador'?U(g('emp')):'',serv:tp()==='Prestador'?g('serv'):'',dia:g('dia'),per:g('per'),di:g('per')==='Personalizado'?g('di'):'',df:g('per')==='Personalizado'?g('df'):''};
 try{const qr=await makeQr(get('xl.code'),p);show_qr(qr,p);const h=get('xl.hist')||[];h.unshift({t:p.ts,n:p.nome,tp:p.tp,d:p.dia,q:qr});set('xl.hist',h.slice(0,30))}catch(e){warn('Não foi possível gerar o QRCode: '+e.message)}};
function show_qr(qr,p){last={qr,p};show('#sMain',false);show('#sRes',true);show('#sHist',false);$('#rt').textContent=`${p.tp}: ${p.nome} – ${p.dia.split('-').reverse().join('/')}`;const probe=new QRCode(document.createElement('div'),{text:qr,width:100,height:100,correctLevel:QRCode.CorrectLevel.L}),mods=probe._oQRCode.getModuleCount(),size=mods*6;$('#qr').innerHTML='';new QRCode($('#qr'),{text:qr,width:size,height:size,correctLevel:QRCode.CorrectLevel.L});window.scrollTo(0,0)}
const png=()=>new Promise(ok=>{const c=$('#qr canvas'),m=document.createElement('canvas');m.width=c.width+64;m.height=c.height+64;const x=m.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,m.width,m.height);x.drawImage(c,32,32);m.toBlob(ok,'image/png')});
$('#dl').onclick=async()=>{const b=await png(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='qrcode-xlife.png';document.body.append(a);a.click();a.remove()};
$('#sh').onclick=async()=>{const b=await png(),f=new File([b],'qrcode-xlife.png',{type:'image/png'}),t='QRCode de entrada – apresente na portaria.';
 try{if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:'QRCode X-Life',text:t});else await navigator.share({title:'QRCode X-Life',text:t})}catch(e){if(e.name!=='AbortError')$('#dl').click()}};
$('#nw').onclick=()=>{$('#nome').value='';$('#cpf').value='';$('#tel').value='';$('#placa').value='';$('#emp').value='';val();screen()};
function hist(){const h=get('xl.hist')||[];$('#hl').innerHTML='';h.slice(0,8).forEach(x=>{const d=document.createElement('div');d.className='hi';const s=document.createElement('span');s.textContent=`${x.n} · ${x.d.split('-').reverse().join('/')}`;const b=document.createElement('button');b.textContent='Ver QRCode';b.onclick=()=>show_qr(x.q,{tp:x.tp,nome:x.n,dia:x.d});d.append(s,b);$('#hl').append(d)})}
screen();
})();
