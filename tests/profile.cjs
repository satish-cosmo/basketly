const {chromium,expect}=require("@playwright/test");
(async()=>{
 const b=await chromium.launch({channel:"chrome"});
 try{
 const p=await b.newPage({baseURL:process.env.PROFILE_URL||"http://127.0.0.1:3125",viewport:{width:375,height:850}});
 p.setDefaultTimeout(9000);
 let guest=true;
 await p.route("**/api",route=>route.fulfill({json:{hosted:true,uid:guest?"visitor":"test",user:guest?"Guest":"sathish@example.org",stock:[{},{},{}],role:"customer",orders:[],audit:[]}}));
 for(const path of ["login","signup","account","profile"]){
 if(path==="profile")guest=false;
 await p.goto(path==="profile"?"/account":"/"+path,{waitUntil:"networkidle"});
 await p.locator(".authCard,.profileHub").waitFor();
 if(path==="login"){
 await p.getByLabel("Show password").click();
 await expect(p.locator("#accountPassword")).toHaveAttribute("type","text");
 }
 for(const width of [320,375,1280]){
 await p.setViewportSize({width,height:850});
 expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 if(width===375)await p.screenshot({path:"node_modules/"+path+"-check.png"});
 }
 console.log(path,"ok")
 }
 await p.locator(".identity a").click();
 await p.locator("[name=displayName]").fill("Sathish");
 await p.getByRole("button",{name:"Save changes"}).click();
 await expect(p.locator(".identity h1")).toHaveText("Sathish");
 }finally{await b.close()}
})();
