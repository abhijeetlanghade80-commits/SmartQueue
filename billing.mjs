// Test-mode-only provider adapter. This module is NOT wired to production routes.
// Never call from a browser. Caller must persist the intent before requesting a link.
const price = Object.freeze({starter:29900,pro:79900});
const idPattern=/^plink_[A-Za-z0-9]+$/;
const payPattern=/^pay_[A-Za-z0-9]+$/;
const refPattern=/^sq_[a-f0-9]{32}$/;
function require(ok,message){if(!ok)throw new Error(message)}
export function newIntent(business,plan,at=Date.now()){
 require(typeof business==='string'&&/^b-[a-f0-9]{16}$/.test(business),'Invalid business');
 require(Object.hasOwn(price,plan),'Invalid plan');
 require(Number.isSafeInteger(at)&&at>0,'Invalid clock');
 return {reference:'sq_'+crypto.randomUUID().replaceAll('-',''),business,plan,amount:price[plan],currency:'INR',days:30,createdAt:at,expiresAt:at+86400000,mode:'test',status:'prepared',linkId:null};
}
function validIntent(i){require(i?.mode==='test'&&refPattern.test(i.reference)&&Object.hasOwn(price,i.plan)&&i.amount===price[i.plan]&&i.currency==='INR'&&i.days===30&&/^b-[a-f0-9]{16}$/.test(i.business),'Invalid test intent')}
export function createRazorpayTestAdapter(env,fetcher=fetch){
 require(env.BILLING_TEST_ENABLED==='true','Test billing is disabled');
 const key=env.RAZORPAY_TEST_KEY_ID,secret=env.RAZORPAY_TEST_KEY_SECRET;
 require(typeof key==='string'&&/^rzp_test_[A-Za-z0-9]+$/.test(key)&&typeof secret==='string'&&secret.length>=12&&!/[:\r\n]/.test(secret),'Separate Razorpay test credentials required');
 async function request(path,body){const r=await fetcher('https://api.razorpay.com/v1'+path,{method:body===undefined?'GET':'POST',redirect:'error',headers:{Authorization:'Basic '+btoa(key+':'+secret),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(10000)});require(r.ok,'Provider request failed ('+r.status+')');return r.json()}
 function match(i,p){validIntent(i);require(p&&idPattern.test(p.id)&&(!i.linkId||p.id===i.linkId)&&p.reference_id===i.reference&&p.amount===i.amount&&p.currency===i.currency,'Provider link mismatch')}
 return {
  async create(i){validIntent(i);require(i.status==='prepared'&&!i.linkId&&i.expiresAt>Date.now(),'Intent not eligible');const p=await request('/payment_links',{amount:i.amount,currency:i.currency,reference_id:i.reference,description:'SmartQueue '+i.plan+' (TEST ONLY)',accept_partial:false,expire_by:Math.floor(i.expiresAt/1000),notify:{sms:false,email:false},reminder_enable:false});match(i,p);require(p.status==='created','Unexpected new link status');const url=new URL(p.short_url);require(url.protocol==='https:'&&url.hostname==='rzp.io'&&!url.username&&!url.password&&!url.port,'Invalid payment link URL');return {...i,status:'link-created',linkId:p.id,shortUrl:url.href}},
  async recover(i){validIntent(i);require(!i.linkId,'Link already known');const list=await request('/payment_links/?reference_id='+encodeURIComponent(i.reference));require(Array.isArray(list.payment_links),'Malformed provider search');const matches=list.payment_links.filter(p=>p.reference_id===i.reference);require(matches.length<=1,'Ambiguous payment reference');if(!matches.length)return null;const p=matches[0];match(i,p);const url=new URL(p.short_url);require(url.protocol==='https:'&&url.hostname==='rzp.io'&&!url.username&&!url.password&&!url.port,'Invalid payment link URL');return {...i,status:'link-created',linkId:p.id,shortUrl:url.href}},
  async verify(i){validIntent(i);require(idPattern.test(i.linkId),'Missing provider link');const p=await request('/payment_links/'+i.linkId);match(i,p);if(['expired','cancelled'].includes(p.status)&&p.amount_paid===0&&Array.isArray(p.payments)&&p.payments.length===0)return {status:'test-closed',mode:'test',reference:i.reference,business:i.business,linkId:i.linkId,reason:p.status};if(p.status!=='paid'||p.amount_paid!==i.amount)return {status:'unconfirmed'};require(Array.isArray(p.payments)&&p.payments.length===1&&payPattern.test(p.payments[0].payment_id),'Expected exactly one payment');const id=p.payments[0].payment_id;const payment=await request('/payments/'+id);require(payment.id===id&&payment.status==='captured'&&payment.captured===true&&payment.amount===i.amount&&payment.currency==='INR'&&payment.amount_refunded===0&&!payment.refund_status,'Payment not fully captured or refunded');require(typeof p.order_id==='string'&&/^order_[A-Za-z0-9]+$/.test(p.order_id)&&payment.order_id===p.order_id,'Payment order mismatch');return {status:'test-verified',reference:i.reference,business:i.business,plan:i.plan,linkId:i.linkId,paymentId:id,amount:i.amount,currency:'INR',mode:'test'};}
 };
}
// Ledger must be stored atomically with its caller's state. Never grants a real entitlement.
export function recordTestVerification(ledger,intent,proof){validIntent(intent);require(proof?.status==='test-verified'&&proof.mode==='test'&&proof.reference===intent.reference&&proof.business===intent.business&&proof.plan===intent.plan&&proof.linkId===intent.linkId&&idPattern.test(proof.linkId)&&payPattern.test(proof.paymentId)&&proof.amount===intent.amount&&proof.currency==='INR','Invalid verification');const existing=ledger.find(x=>x.reference===intent.reference||x.paymentId===proof.paymentId||x.linkId===proof.linkId);if(existing){require(existing.reference===proof.reference&&existing.paymentId===proof.paymentId&&existing.linkId===proof.linkId&&existing.business===proof.business,'Duplicate payment conflict');return {duplicate:true,ledger}}return {duplicate:false,ledger:[...ledger,{...proof}]}}
