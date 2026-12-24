const t=e=>new Promise((o,n)=>{const r=new FileReader;r.onload=()=>o(String(r.result??"")),r.onerror=()=>n(r.error),r.readAsText(e)});export{t as r};
