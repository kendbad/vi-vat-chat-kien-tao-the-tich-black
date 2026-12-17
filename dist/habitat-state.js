export const isHabitatView=id=>id===6||id===7;
export function habitatPreferences(storage,layouts){
 const key='vmm-terrain-room-habitat',allowed=new Set(layouts),initial=layouts[0];
 let data={last:6,views:{}};
 try{
   const value=JSON.parse(storage?.getItem(key));
   if(value&&typeof value==='object'){
     // Retain only supported room preferences. A removed last room falls back
     // to the first available room without copying its settings there.
     const views=Object.fromEntries([6,7].filter(id=>value.views?.[id]).map(id=>[id,sanitise(value.views[id])]));
     data={last:isHabitatView(value.last)?value.last:6,views};
   }
 }catch{}
 function sanitise(x={}){
   return {seed:Number.isInteger(x?.seed)&&x.seed>=0&&x.seed<99991?x.seed:2609,
     stage:Number.isFinite(x?.stage)?Math.min(1,Math.max(.2,x.stage)):1,
     preset:Number.isInteger(x?.preset)?Math.min(4,Math.max(0,x.preset)):0,
     layout:allowed.has(x?.layout)?x.layout:initial};
 }
 return {
   load:id=>sanitise(data.views[id]),
   last:()=>data.last,
   remember(id,value){
     if(!isHabitatView(id))return;
     data.views={...data.views,[id]:sanitise(value)};data.last=id;
     try{storage?.setItem(key,JSON.stringify(data))}catch{}
   }
 };
}

