// Abstract atomic transitions, not actor runtime refinement.
function workerModel(mutant="none") {
 // 3 orders, 2 workers, queue capacity 2, epochs 0..2.
 // State per order: phase (0 new,1 queued,2 leased,3 complete,4 cancelled), epoch, owner (-1 or 0/1).
 const N=3, W=2, CAP=2;
 const init=Array.from({length:N},()=>[0,0,-1]);
 const key=s=>JSON.stringify(s);
 function next(s,i,op,w,e) {
  const [p,g,o]=s[i], q=s.filter(x=>x[0]===1).length, n=s.map(x=>x.slice());
  const free=!s.some(x=>x[0]===2&&x[2]===w);
  if(op==="accept"&&p===0&&(q<CAP||mutant==="overfill"))n[i]=[1,0,-1];
  else if(op==="claim"&&p===1&&(free||mutant==="doubleLease")&&g<2)n[i]=[2,g+1,w];
  else if(op==="complete"&&p===2&&(g===e&&o===w||mutant==="staleComplete"))n[i]=[3,g,-1];
  else if(op==="retry"&&p===2&&g<2&&q<CAP&&g===e&&o===w)n[i]=[1,g,-1];
  else if(op==="cancel"&&(p===1||p===2))n[i]=[4,g,-1];
  else return null;
  return n;
 }
 const queue=[init], seen=new Set([key(init)]), paths=new Map([[key(init),[]]]);
 let edges=0,bad=0,completed=0,witness=null;
 for(let h=0;h<queue.length;h++){
  const s=queue[h];if(s.some(x=>x[0]===3))completed++;
  for(let i=0;i<N;i++)for(const op of ["accept","claim","complete","retry","cancel"])for(let w=0;w<(op==="claim"||op==="complete"||op==="retry"?W:1);w++)for(let e=0;e<(op==="complete"||op==="retry"?3:1);e++){
   const n=next(s,i,op,w,e);if(!n)continue;edges++;
   const [p,g,o]=s[i];
   const invalid=n.filter(x=>x[0]===1).length>CAP||[0,1].some(a=>n.filter(x=>x[0]===2&&x[2]===a).length>1)||n.some(x=>(x[0]===2)!==(x[2]>=0))||(op==="complete"&&(p!==2||g!==e||o!==w))||n.some((x,j)=>j!==i&&key(x)!==key(s[j]));
   const trace=[...paths.get(key(s)),[i,op,w,e]];
   if(invalid){bad++;if(!witness)witness=trace;}
   const k=key(n);if(!seen.has(k)){seen.add(k);queue.push(n);paths.set(k,trace);}
  }
 }
 return {states:queue.length,edges,completed,bad,witness};
}
function main(){const correct=workerModel(),mutants=Object.fromEntries(["overfill","doubleLease","staleComplete"].map(m=>[m,workerModel(m)]));if(correct.bad||!correct.completed||Object.values(mutants).some(x=>!x.bad))throw Error("worker proof or mutation failure");return {scope:"BOUNDED_SERIALIZED_WORKER_REFERENCE",correct,mutants};}
console.log(JSON.stringify(main(),null,2));
