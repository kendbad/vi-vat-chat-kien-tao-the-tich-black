export const isHabitatView=id=>id===6||id===7||id===8;
export function habitatPreferences(storage,layouts){
 const key='vmm-terrain-room-habitat',allowed=new Set(layouts),initial=layouts[0];
 let data={last:6,views:{}};
 try{
   const value=JSON.parse(storage?.getItem(key));
   if(value&&typeof value==='object')data={last:isHabitatView(value.last)?value.last:6,views:value.views??{}};
 }catch{}
 function sanitise(x={}){
   return {seed:Number.isInteger(x?.seed)&&x.seed>=0&&x.seed<99991?x.seed:2609,
     stage:Number.isFinite(x?.stage)?Math.min(1,Math.max(.2,x.stage)):1,
     preset:Number.isInteger(x?.preset)?Math.min(4,Math.max(0,x.preset)):0,
     layout:allowed.has(x?.layout)?x.layout:initial};
 }
 return {
   load:id=>id===8?{...sanitise(data.views[id]),yenOpen:data.views[id]?.yenOpen!==false}:sanitise(data.views[id]),
   last:()=>data.last,
   remember(id,value){
     if(!isHabitatView(id))return;
     data.views={...data.views,[id]:id===8?{...sanitise(value),yenOpen:value.yenOpen!==false}:sanitise(value)};data.last=id;
     try{storage?.setItem(key,JSON.stringify(data))}catch{}
   }
 };
}

