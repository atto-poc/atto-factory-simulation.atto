// Executable bounded reference, not an Atto guest or runtime refinement.
function factoryModel() {
  // One work order, two required independent gates, two source revisions,
  // two worker lease epochs, two policy versions, and a single release.
  // An atomic admission transition models the required compare-and-commit.
  const initial=[0,0,0,0,0,0,0,0,0]; // rev, epoch, policy, phase, test receipt, proof receipt, released, cancelled, forged receipt
  const key=s=>s.join(",");
  const stamp=(r,e,p)=>1+r+2*e+4*p;
  function next(s, op, mutant) {
    const [r,e,p,phase,t,v,out,c]=s, k=stamp(r,e,p);
    const n=s.slice();
    if(op===0 && phase===0 && !c) n[3]=1; // accept
    else if(op===1 && phase===1 && !c) n[3]=2; // claim
    else if(op===2 && phase===2 && !r && !c) {n[0]=1;n[3]=1;} // repair
    else if(op===3 && phase===2 && !e && !c) {n[1]=1;n[3]=1;} // crash/retry
    else if(op===4 && !p && !out && !c) n[2]=1; // policy change
    else if(op===5 && phase===2 && !c) n[4]=k; // independent test
    else if(op===6 && phase===2 && !c) n[5]=k; // independent proof
    else if(op===7 && phase===2 && !c && mutant==="forged") {n[4]=k;n[5]=k;n[6]=1;n[3]=3;n[8]=1;} // unauthorized producer
    else if(op===8 && phase===2 && (!c || mutant==="cancel") &&
      (mutant==="stale"?t>0&&v>0:t===k&&(mutant==="skip"||v===k))) {n[6]=1;n[3]=3;}
    else if(op===9 && phase>0 && phase<3 && !c) n[7]=1;
    else if(op===10 && out && mutant==="duplicate") n[6]=2;
    else return null;
    return n;
  }
  function violation(s) {
    const [r,e,p,phase,t,v,out,c]=s;
    return out!==0 && (s[8]!==0||out!==1||phase!==3||c!==0||t!==stamp(r,e,p)||v!==stamp(r,e,p));
  }
  function explore(mutant) {
    const q=[initial], seen=new Set([key(initial)]), paths=new Map([[key(initial),[]]]);
    let edges=0, releases=0, bad=0, witness=null;
    for(let i=0;i<q.length;i++) {
      const s=q[i]; if(s[6]===1) releases++;
      if(violation(s)){bad++; if(witness===null) witness=paths.get(key(s));}
      for(let op=0;op<=10;op++) {
        const n=next(s,op,mutant); if(!n)continue; edges++;
        if(!seen.has(key(n))){seen.add(key(n));q.push(n);paths.set(key(n),[...paths.get(key(s)),op]);}
      }
    }
    return {states:q.length,edges,releases,bad,witness};
  }
  const correct=explore("none"), mutants={};
  if(correct.bad||!correct.releases)throw Error("reference admission failed");
  for(const m of ["stale","skip","forged","cancel","duplicate"]){mutants[m]=explore(m);if(!mutants[m].bad)throw Error("undetected mutant "+m);}
  return {scope:"BOUNDED_ABSTRACT_ADMISSION_ONLY",correct,mutants};
}
console.log(JSON.stringify(factoryModel(), null, 2));
