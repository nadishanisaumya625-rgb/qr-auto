// Netlify Function. Configure these in Netlify > Site configuration > Environment variables:
// APPS_SCRIPT_URL = deployed Apps Script URL ending /exec
// API_KEY = same secret as Apps Script Script Property API_KEY
// STAFF_PIN = staff PIN. Never place these secrets in index.html.
exports.handler = async event => {
  const headers={"Content-Type":"application/json","Cache-Control":"no-store"};
  if(event.httpMethod!=="POST")return{statusCode:405,headers,body:JSON.stringify({ok:false,message:"POST only"})};
  const {APPS_SCRIPT_URL,API_KEY,STAFF_PIN}=process.env;
  if(!APPS_SCRIPT_URL||!API_KEY||!STAFF_PIN)return{statusCode:500,headers,body:JSON.stringify({ok:false,title:"Configuration Missing",message:"Set APPS_SCRIPT_URL, API_KEY and STAFF_PIN in Netlify environment variables."})};
  let p;try{p=JSON.parse(event.body||"{}");}catch(e){return{statusCode:400,headers,body:JSON.stringify({ok:false,message:"Invalid JSON"})};}
  if(String(p.staffPin||"")!==String(STAFF_PIN))return{statusCode:401,headers,body:JSON.stringify({ok:false,type:"error",title:"Incorrect Staff PIN",message:"The staff PIN is incorrect."})};
  try{
    const upstream=await fetch(APPS_SCRIPT_URL,{method:"POST",redirect:"follow",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({apiKey:API_KEY,rawInput:p.rawInput,mode:p.mode,source:p.source||"QR"})});
    const text=await upstream.text();let data;try{data=JSON.parse(text);}catch(e){throw new Error("Apps Script did not return JSON. Check the /exec URL and deployment permissions.");}
    return{statusCode:200,headers,body:JSON.stringify(data)};
  }catch(e){return{statusCode:502,headers,body:JSON.stringify({ok:false,type:"error",title:"Apps Script Connection Error",message:e.message||String(e)})};}
};
