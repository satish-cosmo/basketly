const {chromium,expect}=require("@playwright/test");
const crypto=require("node:crypto");
(async()=>{
 const baseURL=process.env.PROFILE_URL;
 if(!baseURL) throw Error("Specify the test deployment");
 const b=await chromium.launch({channel:"chrome"});
 const email="basketly-cart-"+crypto.randomUUID().slice(0,10)+"@example.org",password=crypto.randomUUID()+"#9aZ";
 try{
 const desktop=await b.newPage({baseURL,viewport:{width:1280,height:900}});
 const phone=await b.newPage({baseURL,viewport:{width:375,height:820},isMobile:true,hasTouch:true});
 async function sign(p,path){
 p.setDefaultTimeout(20000);
 p.on("response",r=>{if(r.url().endsWith("/api/cart"))console.log(path,"sync",r.status())});
 await p.goto(path,{waitUntil:"networkidle"});
 await p.locator("#accountEmail").fill(email);
 await p.locator("#accountPassword").fill(password);
 await p.locator(".authBody .primary").click();
 await p.waitForURL("**/account");
 await p.locator(".identity a[href='/account/profile']").waitFor();
 }
 await sign(desktop,"/signup");
 await desktop.goto("/",{waitUntil:"networkidle"});
 const added=desktop.waitForResponse(r=>r.url().endsWith("/api/cart")&&r.request().postDataJSON().changes.length>0);
 await desktop.locator("main .add:enabled").first().click();
 expect((await added).status()).toBe(200);
 await sign(phone,"/login");
 await phone.goto("/cart",{waitUntil:"networkidle"});
 await expect(phone.locator("main .step").first()).toHaveText("1",{timeout:18000});
 console.log("desktop to phone ok");
 await desktop.goto("/cart",{waitUntil:"networkidle"});
 await phone.locator("main .step button").last().click();
 await expect(desktop.locator("main .step").first()).toHaveText("2",{timeout:22000});
 console.log("phone to open desktop ok");
 await desktop.getByText("Clear cart",{exact:true}).first().click();
 await expect(phone.locator("main .step")).toHaveCount(0,{timeout:22000});
 await phone.reload({waitUntil:"networkidle"});
 await expect(phone.locator("main .step")).toHaveCount(0);
 console.log("clear and reload ok");
 }finally{await b.close()}
})();
