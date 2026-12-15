// One intent and idempotent sink; atomic durable writes, at most two crashes. Not a storage refinement.
function durableModel(mutant="none"){
 // durable phase 0 pending,1 intent,2 acknowledged,3 cancelled; volatile session 0/1;
 // sink dedup record and effect count, response pending; crash budget 2.
 const initial=[0,1,0,0,0,0], actions=["commit","cancel","deliver","ack","crash","restart","loseReply"];
 const q=[initial], paths=new Map([[initial.join(","),[]]]);let edges=0,bad=0,done=0,witness=null;
 for(let i=0;i<q.length;i++){
 const s=q[i], [phase,up,record,count,reply,crashes]=s;if(phase===2)done++;
 for(const op of actions){
 const n=s.slice();
 if(op==="commit"&&up&&phase===0)n[0]=1;
 else if(op==="cancel"&&up&&phase===0)n[0]=3;
 else if(op==="deliver"&&up&&(phase===1||(mutant==="early"&&phase===0))&&!reply){if(!record||mutant==="noDedup"){n[2]=1;n[3]=Math.min(2,count+1);}n[4]=1;}
 else if(op==="ack"&&up&&phase===1&&(reply||mutant==="falseAck")){n[0]=2;n[4]=0;}
 else if(op==="crash"&&up&&crashes<2){n[1]=0;n[4]=0;n[5]++;if(mutant==="volatileIntent"&&phase===1)n[0]=0;}
 else if(op==="restart"&&!up)n[1]=1;
 else if(op==="loseReply"&&reply)n[4]=0;
 else continue;
 edges++;
 const invalid=n[3]>1||n[2]!==Number(n[3]>0)||((n[0]===0||n[0]===3)&&n[3]>0)||(n[0]===2&&n[3]!==1)||(phase===1&&n[0]===0);
 const trace=[...paths.get(s.join(",")),op];if(invalid){bad++;if(!witness)witness=trace;}
 const k=n.join(",");if(!paths.has(k)){paths.set(k,trace);q.push(n);}
 }}
 return {states:q.length,edges,done,bad,witness};
}
function run(){const correct=durableModel(),mutants=Object.fromEntries(["early","noDedup","falseAck","volatileIntent"].map(m=>[m,durableModel(m)]));if(correct.bad||!correct.done||Object.values(mutants).some(x=>!x.bad))throw Error("durable outbox model failed");return {scope:"BOUNDED_DURABLE_OUTBOX_REFERENCE",correct,mutants};}
console.log(JSON.stringify(run(),null,2));
