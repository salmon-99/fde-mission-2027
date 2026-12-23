const base="https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/";
importScripts(base+"sql-wasm.js");
onmessage=async({data})=>{
 try{
  const SQL=await initSqlJs({locateFile:name=>base+name});
  const db=new SQL.Database();
  db.run("CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,dept TEXT,score INTEGER);INSERT INTO students VALUES(1,'Asha','CS',87),(2,'Ali','IT',72),(3,'Meera','CS',95),(4,'Ravi','IT',81),(5,'Ria','EC',65);CREATE TABLE offers(student_id INTEGER,company TEXT);INSERT INTO offers VALUES(1,'North'),(3,'Orbit'),(4,'North');");
  db.run("CREATE TABLE jobs(company TEXT, role TEXT, annual_inr INTEGER);INSERT INTO jobs VALUES('North','Engineer',650000),('Orbit','Analyst',550000),('North','Designer',450000),('Vale','Engineer',720000);");
  if(data.length>10000)throw Error("Use a shorter query.");
  const r=db.exec(data).at(-1);
  postMessage({columns:r?.columns||[],values:r?.values.slice(0,100)||[],count:r?.values.length||0});db.close();
 }catch(e){postMessage({error:e.message})}
};
