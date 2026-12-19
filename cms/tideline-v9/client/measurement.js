// Only public identifiers are accepted. The server uses this same parser.
function sfIdentifiers(input){
 const out={};
 for(const name of ['ga4','meta']){
  const id=String(input[name]??'').trim();
  if(id&&!(name==='ga4'?/^G-[A-Z0-9]{4,20}$/:/^[0-9]{6,22}$/).test(id))throw Error(name);
  out[name]=id;
  out[name+'On']=input[name+'On']===true;
  if(!id&&out[name+'On'])throw Error(name)
 }
 return out
}
