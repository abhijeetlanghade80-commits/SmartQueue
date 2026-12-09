// Owner test checkout orchestration. No real entitlement or live payment changes.
import {createRazorpayTestAdapter} from './billing.mjs';
import {createTestLedger} from './billing-ledger.mjs';
export class CheckoutError extends Error {constructor(status,message){super(message);this.status=status}}
const require=(ok,status,msg)=>{if(!ok)throw new CheckoutError(status,msg)};
export function checkoutReady(env){try{createRazorpayTestAdapter(env);return true}catch{return false}}
export function createOwnerCheckout(sql,env,fetcher=fetch){
 require(checkoutReady(env),503,'Test checkout is not configured');
 const ledger=createTestLedger(sql),adapter=createRazorpayTestAdapter(env,fetcher);
 const latest=business=>Array.from(sql.exec('SELECT reference FROM sq_test_payment WHERE business=? ORDER BY rowid DESC LIMIT 1',business))[0]?.reference??null;
 const status=business=>{const ref=latest(business);if(!ref)return null;const i=ledger.get(business,ref);return {reference:i.reference,plan:i.plan,amount:i.amount,currency:i.currency,state:i.ledgerState,expiresAt:i.expiresAt,shortUrl:i.ledgerState==='linked'?i.shortUrl:null,mode:'test'}};
 return {status,async start(business,plan,expected){
  require(['starter','pro'].includes(plan),400,'Invalid test plan');
  require(expected===null||typeof expected==='string'&&/^sq_[a-f0-9]{32}$/.test(expected),400,'Checkout reference required');
  const current=status(business);require((current?.reference??null)===expected,409,'Checkout changed; refresh and retry');
  let i;if(!current||current.state==='verified'){i=ledger.prepare(business,plan)}else{require(current.state==='prepared'&&current.plan===plan,409,'Existing test checkout must be resolved first');i=ledger.get(business,current.reference)}
  require(i.expiresAt>Date.now(),409,'Test checkout expired; reconciliation required');
  const claimed=ledger.claim(business,i.reference);try{const link=await adapter.create(claimed);ledger.attach(business,i.reference,link)}catch{ledger.uncertain(business,i.reference);throw new CheckoutError(502,'Test link creation uncertain. Do not pay or retry; contact admin for reconciliation.')}
  return status(business);
 },async verify(business,ref){
  const i=status(business);require(i&&i.reference===ref,404,'Checkout not found');require(['linked','verified'].includes(i.state),409,'Checkout is not ready for verification');if(i.state==='verified')return i;
  let proof;try{proof=await adapter.verify(ledger.get(business,ref));if(proof.status==='test-verified')ledger.verify(business,ref,proof)}catch{throw new CheckoutError(502,'Test payment verification unavailable; no plan activated.')}
  return status(business);
 }};
}
