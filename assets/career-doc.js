// Text-based A4 documents. Native printing preserves scripts outside the PDF base fonts.
export function careerDoc(name,title,subtitle,body,theme="Coastal"){
 const colors={Coastal:"#086658",Executive:"#233769",Classic:"#282828"},color=colors[theme]||colors.Coastal;
 const rows=[title,subtitle,...body.split("\n")].map(s=>String(s).replace(/^#+\s*/,"").replaceAll("**","").trim());
 if(!body.trim())throw Error("Add document content first.");
 const ascii=s=>s.replace(/[–—]/g,"-").replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[•·]/g,"-").replace(/₹/g,"INR ").replace(/\s/g," ");
 const heading=(s,i)=>i>1&&s.length<60&&s&&(s===s.toUpperCase()||s.endsWith(":"));
 if(rows.some(s=>/[^ -~]/.test(ascii(s)))){
  const w=window.open("","_blank");if(!w)throw Error("Allow the print window to save a multilingual PDF.");
  w.opener=null;w.document.title=name;
  const style=w.document.createElement("style");style.textContent="@page{size:A4;margin:18mm}body{font:11pt/1.5 sans-serif;color:#213048;border-top:6px solid "+color+"}h1,h3{color:"+color+";break-after:avoid}p{margin:4px 0;overflow-wrap:anywhere}";w.document.head.append(style);
  rows.forEach((s,i)=>{const p=w.document.createElement(i===0?"h1":heading(s,i)?"h3":"p");p.textContent=s;w.document.body.append(p)});
  w.print();return
 }
 const accent=color.slice(1).match(/../g).map(x=>(parseInt(x,16)/255).toFixed(3)).join(" ");
 const pages=[],ctx=document.createElement("canvas").getContext("2d");let y=0;
 function page(){pages.push(accent+" rg 0 827 595 15 re f\n");y=775}
 page();
 rows.forEach((raw,i)=>{
  const s=ascii(raw),h=heading(s,i),font=i===0?24:h?12:11,bold=!i||h,serif=theme==="Classic";
  if(!s){y-=8;return}
  if(h)y-=11;
  ctx.font=(bold?"bold ":"")+font+"px "+(serif?"Times New Roman":"Arial");
  let rest=s;
  while(rest){
   if(y<(h?90:55))page();
   let n=Math.min(rest.length,155);
   while(n>1&&ctx.measureText(rest.slice(0,n)).width>481)n--;
   if(n<rest.length&&rest.lastIndexOf(" ",n)>0)n=rest.lastIndexOf(" ",n);
   const line=rest.slice(0,n);rest=rest.slice(n).trimStart();
   const x=theme==="Executive"&&i<2?Math.max(50,(595-ctx.measureText(line).width)/2):52;
   pages[pages.length-1]+=(bold?accent:"0.12 0.18 0.24")+" rg BT /F"+(bold?2:1)+" "+font+" Tf "+x.toFixed(1)+" "+y+" Td ("+line.replace(/[()\\]/g,"\\$&")+") Tj ET\n";y-=font+5
  }
  if(i===1)y-=14
 });
 const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Count "+pages.length+" /Kids ["+pages.map((_,i)=>(5+2*i)+" 0 R").join(" ")+"] >>",...((theme==="Classic")?["Times-Roman","Times-Bold"]:["Helvetica","Helvetica-Bold"]).map(f=>"<< /Type /Font /Subtype /Type1 /BaseFont /"+f+" >>")];
 pages.forEach((s,i)=>objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+(6+i*2)+" 0 R >>","<< /Length "+s.length+" >>\nstream\n"+s+"endstream"));
 let doc="%PDF-1.4\n",xref="xref\n0 "+(objects.length+1)+"\n0000000000 65535 f \n";
 objects.forEach((o,i)=>{xref+=String(doc.length).padStart(10,"0")+" 00000 n \n";doc+=(i+1)+" 0 obj\n"+o+"\nendobj\n"});
 doc+=xref+"trailer\n<< /Root 1 0 R /Size "+(objects.length+1)+" >>\nstartxref\n"+doc.length+"\n%%EOF";
 const a=document.createElement("a");a.download=name+".pdf";a.href=URL.createObjectURL(new Blob([doc],{type:"application/pdf"}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
