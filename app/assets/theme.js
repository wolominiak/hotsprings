/* wczesnie, zanim cokolwiek sie narysuje: jasny czy ciemny wyglad */
window.sysDark=()=>window.Android&&Android.sysDark?Android.sysDark():matchMedia("(prefers-color-scheme:dark)").matches;
(()=>{let v="auto";try{v=JSON.parse(localStorage.getItem("theme"))||v}catch{}document.documentElement.dataset.theme=(v==="auto"?sysDark():v==="dark")?"dark":"light"})();
