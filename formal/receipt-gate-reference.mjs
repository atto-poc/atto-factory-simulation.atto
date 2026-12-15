// Host-only predicate. Authentication is a trusted input, not a caller-provided permission.
function receiptGate(order,receipts){
 // Host reference. Caller must authenticate receipt issuer and immutable input snapshots.
 const gates=["test","proof"], fields=["job","source","spec","policy","epoch"];
 if(!order||!Array.isArray(receipts)||order.cancelled!==false||!Number.isSafeInteger(order.epoch)||order.epoch<=0||typeof order.producer!=="string"||!order.producer)return false;
 if(fields.slice(0,4).some(k=>typeof order[k]!=="string"||!order[k]))return false;
 if(receipts.length!==gates.length)return false;
 const accepted=new Set();
 for(const r of receipts){
  if(!r||!gates.includes(r.gate)||accepted.has(r.gate)||r.outcome!=="PASS"||r.authenticated!==true||typeof r.issuer!=="string"||!r.issuer||r.issuer===order.producer||r.issuer!==order.verifiers?.[r.gate]||fields.some(k=>r[k]!==order[k]))return false;
  accepted.add(r.gate);
 }
 return accepted.size===gates.length;
}
function exercise(){
 const order={job:"j",source:"s",spec:"q",policy:"p",epoch:1,cancelled:false,producer:"producer",verifiers:{test:"v1",proof:"v2"}};
 const base=g=>({job:"j",source:"s",spec:"q",policy:"p",epoch:1,gate:g,issuer:order.verifiers[g],outcome:"PASS",authenticated:true});
 const fields={job:["j","other",null],source:["s","other",null],spec:["q","other",null],policy:["p","other",null],epoch:[1,0,2,"1"],gate:["test","proof","other"],issuer:["v1","v2","producer","other",null],outcome:["PASS","FAIL","NOT_EXECUTED","UNSUPPORTED",null],authenticated:[true,false,null]};
 let cases=0,accepted=0;
 // Cartesian mutation of one receipt, with the other independently valid.
 const dims=Object.entries(fields);
 function visit(i,r){if(i===dims.length){for(const pair of [[r,base("proof")],[base("proof"),r]]){cases++;const expected=Object.keys(base("test")).every(k=>r[k]===base("test")[k]);const actual=receiptGate(order,pair);if(actual!==expected)throw Error("receipt oracle mismatch "+JSON.stringify(r));accepted+=Number(actual);}return;}
 const [k,values]=dims[i];for(const v of values)visit(i+1,{...r,[k]:v});}
 visit(0,{});
 const good=[base("test"),base("proof")];
 const negative=[[{...order,cancelled:true},good],[order,[]],[order,[good[0]]],[order,[...good,good[0]]],[{...order,verifiers:{}},good],[{...order,epoch:0},good],[order,[null,good[1]]]];
 for(const [o,r] of negative){cases++;if(receiptGate(o,r))throw Error("invalid input admitted");}
 if(!receiptGate(order,good))throw Error("positive control failed");
 return {scope:"HOST_RECEIPT_PREDICATE_ONLY",cases,accepted,negative:cases-accepted};
}
console.log(JSON.stringify(exercise(),null,2));
