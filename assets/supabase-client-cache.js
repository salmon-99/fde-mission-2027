// All modules on a page must share one auth client for a given project.
export function sharedClientFactory(initialize){
  const clients = new Map();
  return (url,key,options={})=>{
    const project=String(url).replace(/\/+$/,"");
    const cacheKey=JSON.stringify([project,key]);
    if(!clients.has(cacheKey)){
      clients.set(cacheKey,initialize(project,key,{...options,auth:{
        persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,...options.auth
      }}));
    }
    return clients.get(cacheKey);
  };
}
