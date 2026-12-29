const {chromium,expect}=require("@playwright/test");
(async()=>{
const baseURL=process.env.PROFILE_URL;
const b=await chromium.launch({channel:"chrome"});
try{
const p=await b.newPage({baseURL,viewport:{width:375,height:820}});
const guest=await p.request.post(baseURL+"/api",{data:{action:"read",adminView:true},headers:{Origin:baseURL}});
const data=await guest.json();
expect(data.role).toBe("customer");
expect(data.orders).toHaveLength(0);
expect(data.catalog.length).toBeGreaterThanOrEqual(239);
console.log("guest access restricted; live catalog loaded");
let saved;
await p.route("**/api",r=>{
const body=r.request().postDataJSON();
if(body.action!=="read") saved=body;
return r.fulfill({json:{...data,role:"admin",isAdmin:true,uid:"test",user:"Admin",orders:[{id:"test-order",total:200,cart:{0:1},store:0,status:0,address:"Test order",date:"2026-12-27",slot:"Tomorrow",payment:"COD"}]}});
});
await p.route("**/api/cart",r=>r.fulfill({json:{}}));
await p.route("**/api/account-sync",r=>r.fulfill({json:{name:"",wish:[],addresses:[],kitchen:{}}}));
await p.goto("/admin/products");
await p.getByRole("button",{name:"Add product"}).click();
for(const [name,value] of Object.entries({name:"Tea",brand:"Shop",unit:"1 pack",price:"15",mrp:"20",qty:"60"}))await p.locator("main input[name="+name+"]").fill(value);
await p.getByText("Save product",{exact:true}).click();
await expect.poll(()=>saved?.product?.price).toBe(15);
await p.locator(".manageLine").first().getByText("Edit").click();
await p.locator("main input[name=price]").fill("1");
await p.getByText("Save product",{exact:true}).click();
await expect.poll(()=>saved?.product?.price).toBe(1);
await p.goto("/admin/inventory");
await p.locator(".manageLine").first().getByText("Save").click();
await expect.poll(()=>saved?.action).toBe("stock");
await p.goto("/admin/orders");
await p.getByText("Mark Confirmed").click();
await expect.poll(()=>saved?.action).toBe("status");
console.log("mobile UI product creation, editing, inventory and order controls passed with simulated admin");
}finally{await b.close()}
})();
