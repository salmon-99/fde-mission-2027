// Arrange the student workspace controls without replacing their event handlers.
function arrangeWorkspaceHeader() {
  const toolbar=document.querySelector("main > .mission-toolbar");
  const menu=toolbar?.querySelector(".mission-profile");
  if(!menu)return;
  const backup=document.getElementById("fde-export");
  if(backup && backup.parentElement!==toolbar)toolbar.insertBefore(backup,menu);
  let content=menu.querySelector(".workspace-account-content");
  if(!content){
    content=document.createElement("div");
    content.className="workspace-account-content";
    menu.append(content);
    for(const child of [...menu.children]){
      if(child!==content && child.tagName!=="SUMMARY")content.append(child);
    }
  }
  for(const id of ["fde-auth-identity"]){
    const item=document.getElementById(id);
    if(item && item.parentElement!==content)content.prepend(item);
  }
  const adminLink=document.getElementById("fde-admin-dashboard-link");
  if(adminLink && adminLink.parentElement!==toolbar)toolbar.insertBefore(adminLink,menu);
}
const observer=new MutationObserver(arrangeWorkspaceHeader);
observer.observe(document.body,{childList:true,subtree:true});
arrangeWorkspaceHeader();
