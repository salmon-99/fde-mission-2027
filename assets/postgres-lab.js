// Dedicated worker. Each playground owns a disposable in-memory database.
let ready;
async function start(){
 const {PGlite}=await import("https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.6.4/dist/index.js");
 const db=new PGlite();
 await db.exec("CREATE TABLE results(student text,score int); INSERT INTO results VALUES ('Anu',82),('Jay',75),('Sam',94)");
 return db
}
onmessage=async({data})=>{
 try{
 const db=await(ready??=start());
 const result=await db.exec(data);
 postMessage(result.map(x=>x.rows.length?JSON.stringify(x.rows.slice(0,200),null,2):"OK · affected "+(x.affectedRows||0)).join("\n").slice(0,50000))
 }catch(e){postMessage("Error: "+e.message)}
}
