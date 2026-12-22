if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./study-worker.js").catch(error=>console.warn("Offline study unavailable",error));
}
window.addEventListener("beforeinstallprompt",event=>{
  event.preventDefault();
  window.missionInstall=event;
  window.dispatchEvent(new Event("mission-install-ready"));
});
window.addEventListener("appinstalled",()=>{window.missionInstall=null;});