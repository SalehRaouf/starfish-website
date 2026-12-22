import {reviewsService} from "./google-places.mjs";
const googleReviews=reviewsService();
import {createServer} from "node:http";
import {timingSafeEqual} from "node:crypto";
import {readFileSync} from "node:fs";
let inventory;
const password=process.env.CMS_PREVIEW_PASSWORD;
if(!password||password.length<24)throw Error("Set CMS_PREVIEW_PASSWORD");
const key=Buffer.from("Basic "+Buffer.from("starfish:"+password).toString("base64"));
const html=readFileSync("dist/Star-Fish-CMS.html");
createServer((req,res)=>{
 res.setHeader("Cache-Control","private, no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("Content-Security-Policy","frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
 res.setHeader("X-Robots-Tag","noindex, nofollow");
 res.setHeader("X-Frame-Options","DENY");
 res.setHeader("Referrer-Policy","no-referrer");
 if(req.url==="/healthz")return res.end("ok");
 if(req.url.split("?")[0]==="/guest-reviews")return googleReviews(req,res,false);
 const auth=Buffer.from(req.headers.authorization||"");
 if(auth.length!==key.length||!timingSafeEqual(key,auth)){
  res.writeHead(401,{"WWW-Authenticate":'Basic realm="Star Fish CMS preview"'});
  return res.end("Sign in to preview Star Fish CMS.");
 }
 if(req.url.split("?")[0]==="/shared-inventory"){
  inventory??=import('./inventory.mjs').then(m=>m.inventoryHandler(process.env.SF_INVENTORY_FILE));
  return inventory.then(handle=>handle(req,res)).catch(()=>{if(!res.headersSent)res.writeHead(503);res.end()})
 }
 if(req.url.split("?")[0]==="/manage-reviews")return googleReviews(req,res,true);
 if(req.url.split("?")[0]!=="/"){res.writeHead(404);return res.end()}
 if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{"Allow":"GET, HEAD"});return res.end()}
 res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
 res.end(html)
}).listen(Number(process.env.PORT||10000),"0.0.0.0");

