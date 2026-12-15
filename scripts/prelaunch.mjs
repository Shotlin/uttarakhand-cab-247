// Run after building. No remote requests, production credentials or real orders.
import { readFileSync, existsSync } from "node:fs";
import { strict as assert } from "node:assert";
import { createHmac } from "node:crypto";
import middleware, { legacyOrigin } from "../middleware.js";
import createOrder from "../api/create-order.js";
import verifyPayment from "../api/verify-payment.js";

const read = path => readFileSync(path,"utf8");
const json = path => JSON.parse(read(path));
const root = "https://uttarakhand.cab";
const urls = [...read("dist/sitemap.xml").matchAll(/<loc>(.+?)<\/loc>/g)].map(m=>m[1]);
const paths = new Set(urls.map(url=>new URL(url).pathname));
assert.equal(paths.size, urls.length);
assert.deepEqual(new Set(json("dist/search-index.json").map(row=>row.path)), paths);
for (const path of Object.keys(json("content/data/live-head.json"))) assert(paths.has(path), path);
const config = json("vercel.json");
const pages = new Map([...paths, "/pay", "/pay/booking"].map(path=>[path,read("dist"+path+"/index.html")]));
const targets = new Set();
function checkLink(url, source) {
  const {pathname,hash,origin} = new URL(url,root+source);
  if(origin!==root) return;
  const path=pathname.replace(/(.)\/$/,"$1");
  assert(pages.has(path),source+" → "+url);
  if(path!==source) targets.add(path);
  if(hash) assert(pages.get(path).includes('id="'+decodeURIComponent(hash.slice(1))+'"'),source+" → "+url);
}
for (const [path,html] of pages) {
  if (!paths.has(path)) {
    assert(/content="noindex/.test(html));
    continue;
  }
  assert(!/&lt;br\s*\/?&gt;/i.test(html.split("<body").at(-1)), path+" has visible line break markup");
  if (["/taxi-rates","/tour-packages"].includes(path)) assert.equal(html.match(/class="trip"/g)?.length,11,path);
  if (path==="/taxi-rates") assert.equal(html.match(/class="fare-link"/g)?.length,85,path);
  if (path === "/") {
    for (const [name,count] of [["guide-route",8],["guide-review",8],["guide-car",3]]) {
      assert.equal(html.split('class="'+name+'"').length - 1, count, name);
    }
    assert(!/RishikeshGovindghat|Founded2011|5Based on verified/.test(html));
  }
  if (path==="/fleet") assert.equal(html.match(/class="car-link"/g)?.length,5,path);
  assert(html.includes('<link rel="canonical" href="'+root+path+'"'),path);
  assert(!/name="robots" content="[^"]*noindex/.test(html),path);
  for(const tag of ["title","h1"]) assert.equal([...html.matchAll(new RegExp("<"+tag+"\\b","g"))].length,1,path);
  for(const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  for(const m of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) checkLink(m[1],path);
  for(const m of html.matchAll(/<img\b[^>]*?\ssrc="(\/[^"]+)"/g))
    assert(existsSync("dist"+decodeURIComponent(new URL(m[1],root).pathname)),m[1]);
}
for(const path of paths) assert(targets.has(path),"Orphan "+path);
for(const r of config.redirects) if(!r.source.includes(":")) checkLink(r.destination,r.source);
console.log(paths.size, "pages passed sitemap, canonical, heading, JSON, local image and link checks");

assert.equal(legacyOrigin("https://uttarakhand.cab","preview.example"),null);
assert.equal(legacyOrigin("https://old.example","old.example"),null);
process.env.LEGACY_ORIGIN="https://old.example";
process.env.RAZORPAY_KEY_ID="test";
process.env.RAZORPAY_KEY_SECRET="local-test-only";
let confirms=0;
global.fetch = async (url,init) => {
  if (url==="https://old.example/duties") return Response.redirect("https://old.example/cab-admin",302);
  if (url==="https://api.razorpay.com/v1/orders") return Response.json({id:"order_fixture"});
  if (String(url).includes("?token=")) return Response.json({payable:true,amount_paise:15000,currency:"INR"});
  const body=JSON.parse(init.body);
  assert.equal(body.action,"confirm");
  assert.equal(body.amount_paise,15000);
  assert(body.proof);
  confirms++;
  return Response.json({confirmed:true});
};
const proxy = await middleware(new Request(root+"/duties"));
assert.equal(proxy.headers.get("location"),"/cab-admin");
assert.equal((await middleware(new Request(root+"/duties",{headers:{"x-uc247-proxied":"1"}}))).status,503);
async function post(fn,body,cookie="") {
  const res={headers:{}, setHeader(k,v){this.headers[k]=v}, end(raw){this.body=JSON.parse(raw)}};
  await fn({method:"POST",headers:{cookie},body},res);
  return res;
}
assert.equal((await post(createOrder,{amount:50})).statusCode,400);
assert.equal((await post(createOrder,{amount:500})).body.amount,500);
const order=await post(createOrder,{booking_token:"00000000-0000-4000-8000-000000000001"});
assert.equal(order.body.amount,15000);
const payment={razorpay_order_id:order.body.order_id,razorpay_payment_id:"pay_fixture",
  razorpay_signature:createHmac("sha256",process.env.RAZORPAY_KEY_SECRET).update("order_fixture|pay_fixture").digest("hex")};
const verified=await post(verifyPayment,payment,order.headers["Set-Cookie"].split(";")[0]);
assert(verified.body.verified && verified.body.booking_confirmed);
assert.equal((await post(verifyPayment,payment)).statusCode,400);
assert.equal(confirms,1);
console.log("Mocked proxy, order, payment and booking confirmation checks passed");

import { planner, seasonalPaths, reviewed } from "./seasonal.mjs";
const calendar = pages.get(planner);
const seasonal = json("dist/search-index.json").filter(row=>row.seasonal);
assert.deepEqual(new Set(seasonal.map(row=>row.path)),seasonalPaths);
assert(pages.get("/").includes(planner+"#travel-month"));
for (const path of seasonalPaths) {
  assert.equal(pages.get(path).split(" data-seasonal").length,2,path);
  assert(read("dist/sitemap.xml").includes(root+path+"</loc><lastmod>"+reviewed+"</lastmod>"),path);
}
for (let i=0; i<12; i++) {
  const month = new Date(2026,i,1).toLocaleString("en-IN",{month:"long"}).toLowerCase();
  assert(calendar.includes('href="#trip-'+month+'"') && calendar.includes('id="trip-'+month+'"'),month);
}
console.log("All 12 months and",seasonalPaths.size,"seasonal pages passed");
