// Preserve the published close-up link. There is no special rendering path here.
export const CLOSE_FOCUS=[-2.91238,5.75893,-1.80536],CLOSE_LEAF=.233;
export const CLOSE_EYE=[-2.81776,6.05084,-1.37046],CLOSE_LENS=.62;
export function closeEntry(search,id,seed,stage){
 const q=new URLSearchParams(search);
 if(q.get('la-gan')!=='1'||q.get('goc')!=='canh'||id!==0||seed!==2609||stage!==1)return null;
 return {eye:[...CLOSE_EYE],at:[...CLOSE_FOCUS],fov:CLOSE_LENS}
}
