// Calendar 2026. Monetary results in CAD cents. A 10 GT step gives exact western entry cents.
export function quote(gt,n){
 if(!Number.isInteger(gt)||gt<10||gt>300000||gt%10||!Number.isInteger(n)||n<1||n>16)return null;
 const coast=(rate,cap)=>({rate,charged:Math.min(n,cap),total:Math.min(n,cap)*rate,next:n<cap?rate:0});
 return {east:coast(gt<=150?36954:gt<=22500?61590:184771,3),
         west:coast(78835+31*(gt/10),12),annual:gt<1000?36954+1169*gt:null};
}
