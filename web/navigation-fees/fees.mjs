import {quote} from './model.mjs';
const $=id=>document.getElementById(id),gt=$('gt'),visits=$('visits'),answer=$('answer'),share=$('share');
const money=c=>(c/100).toLocaleString('en-CA',{style:'currency',currency:'CAD'});
const q=new URLSearchParams(location.search);
if(quote(Number(q.get('gt')),Number(q.get('visits')))){
 gt.value=q.get('gt');visits.value=q.get('visits');
}
function add(parent,tag,text,cls){
 const node=document.createElement(tag);
 node.textContent=text;if(cls)node.className=cls;
 parent.append(node);return node;
}
function card(parent,name,rule,data,n){
 const box=add(parent,'article','','coast');
 add(box,'h3',name);
 add(box,'p',rule);
 add(box,'strong',money(data.total));
 add(box,'p',data.charged+' of '+n+' billed × '+money(data.rate));
 const strip=add(box,'div','','ships');strip.setAttribute('aria-hidden','true');
 for(let i=1;i<=n;i++)add(strip,'span',String(i),i<=data.charged?'paid':'');
 add(box,'p','Next visit in the same period adds '+money(data.next)+'.','next');
 return box;
}
function render(){
 const g=gt.valueAsNumber,n=visits.valueAsNumber,result=quote(g,n);
 $('count').value=n;
 for(const b of document.querySelectorAll('[data-gt]'))b.setAttribute('aria-pressed',String(+b.dataset.gt===g&&+b.dataset.n===n));
 answer.replaceChildren();share.hidden=!result;
 if(!result){add(answer,'p','Enter a ship size from 10 to 300,000 GT in multiples of 10.');return;}
 const pair=add(answer,'div','','pair');
 card(pair,'East · port arrivals','Three charges in 30 days at most',result.east,n);
 const west=card(pair,'West · regional entries','Twelve charges per calendar year at most',result.west,n);
 if(result.annual!==null)add(west,'p','Optional annual rate below 1,000 GT · '+money(result.annual)+'. The total above uses per-entry charges.');
 const url=new URL(location.href);
 url.search=new URLSearchParams({gt:g,visits:n});url.hash='calculator';share.href=url;
}
for(const b of document.querySelectorAll('[data-gt]'))b.onclick=()=>{gt.value=b.dataset.gt;visits.value=b.dataset.n;render()};
gt.oninput=visits.oninput=render;
$('expired').hidden=new Date().getFullYear()<=2026;
render();$('calculator').hidden=false;
