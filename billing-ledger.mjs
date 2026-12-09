// Test-only persistence. Trusted server callers only; never grants subscriptions.
import {newIntent,recordTestVerification} from './billing.mjs';
const require=(ok,msg)=>{if(!ok)throw new Error(msg)};
export function createTestLedger(sql){
 sql.exec(`CREATE TABLE IF NOT EXISTS sq_test_payment (reference TEXT PRIMARY KEY, business TEXT NOT NULL, intent TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('prepared','creating','uncertain','linked','verified')), link_id TEXT UNIQUE, payment_id TEXT UNIQUE, proof TEXT)`);
 sql.exec(`CREATE UNIQUE INDEX IF NOT EXISTS sq_test_one_open ON sq_test_payment(business) WHERE state!='verified'`);
 const rows=(q,...args)=>Array.from(sql.exec(q,...args));
 const row=(business,ref)=>rows('SELECT * FROM sq_test_payment WHERE business=? AND reference=?',business,ref)[0];
 const read=(business,ref)=>{const r=row(business,ref);require(r,'Intent not found');return r};
 const view=r=>({...JSON.parse(r.intent),ledgerState:r.state,proof:r.proof?JSON.parse(r.proof):null});
 return {
  prepare(business,plan){const i=newIntent(business,plan);sql.exec('INSERT INTO sq_test_payment(reference,business,intent,state) VALUES(?,?,?,?)',i.reference,business,JSON.stringify(i),'prepared');return view(read(business,i.reference))},
  get(business,ref){return view(read(business,ref))},
  claim(business,ref){const r=read(business,ref);require(r.state==='prepared'&&JSON.parse(r.intent).expiresAt>Date.now(),'Intent not claimable');const won=rows("UPDATE sq_test_payment SET state='creating' WHERE business=? AND reference=? AND state='prepared' RETURNING *",business,ref);require(won.length===1,'Creation already claimed');return JSON.parse(won[0].intent)},
  uncertain(business,ref){const won=rows("UPDATE sq_test_payment SET state='uncertain' WHERE business=? AND reference=? AND state='creating' RETURNING *",business,ref);require(won.length===1,'Invalid state');return view(won[0])},
  // Only a server-verified create/reconciliation result can enter this method.
  attach(business,ref,link){const r=read(business,ref),i=JSON.parse(r.intent);require(['creating','uncertain'].includes(r.state),'Invalid state');require(link?.status==='link-created'&&link.mode==='test'&&['reference','business','plan','amount','currency','days','createdAt','expiresAt'].every(k=>link[k]===i[k])&&/^plink_[A-Za-z0-9]+$/.test(link.linkId),'Link mismatch');const url=new URL(link.shortUrl);require(url.protocol==='https:'&&url.hostname==='rzp.io'&&!url.username&&!url.password&&!url.port,'Invalid payment URL');const next={...i,status:'link-created',linkId:link.linkId,shortUrl:url.href};const won=rows("UPDATE sq_test_payment SET state='linked',intent=?,link_id=? WHERE business=? AND reference=? AND state IN ('creating','uncertain') RETURNING *",JSON.stringify(next),next.linkId,business,ref);require(won.length===1,'State changed');return view(won[0])},
  // Proof MUST come from a fresh server-side provider verification, not the client.
  verify(business,ref,proof){const r=read(business,ref),i=JSON.parse(r.intent);require(['linked','verified'].includes(r.state),'Invalid state');recordTestVerification([],i,proof);if(r.state==='verified'){require(r.payment_id===proof.paymentId,'Duplicate payment conflict');return {duplicate:true,intent:view(r)}}const safe={status:'test-verified',mode:'test',reference:ref,business,plan:i.plan,linkId:i.linkId,paymentId:proof.paymentId,amount:i.amount,currency:i.currency};const won=rows("UPDATE sq_test_payment SET state='verified',payment_id=?,proof=? WHERE business=? AND reference=? AND state='linked' RETURNING *",safe.paymentId,JSON.stringify(safe),business,ref);require(won.length===1,'State changed');return {duplicate:false,intent:view(won[0])}}
 };
}
