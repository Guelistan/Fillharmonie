"use strict";
const $=id=>document.getElementById(id);
const validImage=src=>typeof src==="string"&&(/^(bilder\/patienten\/[a-zA-Z0-9_.-]+\.(?:webp|jpe?g|png))$/i.test(src)||/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(src));
const items=(Array.isArray(window.PATIENTENGALERIE)?window.PATIENTENGALERIE:[]).filter(x=>x&&x.freigegeben===true&&typeof x.titel==="string"&&typeof x.kategorie==="string"&&validImage(x.bild)).map(x=>({...x}));
let editIndex=-1, newImage="", loading=false, dirty=false, generation=0;
const maxItems=40;
const status=(text,id="entry-status")=>{$(id).textContent=text;};
const make=(tag,text,cls)=>{let e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const imagePath=src=>src.startsWith("data:")?src:"../website/"+src;
const mark=()=>{dirty=true;status("Es gibt noch nicht exportierte Änderungen.","export-status");};
function clearEditor(){
 generation++;editIndex=-1;newImage="";loading=false;$("edit-form").reset();$("preview").hidden=true;$("preview").removeAttribute("src");$("editor-title").textContent="Neues Bild";$("save-entry").textContent="Bild hinzufügen";$("save-entry").disabled=false;$("cancel-edit").hidden=true;status("");
}
function render(){
 $("list").replaceChildren();$("count").textContent=items.length+" / "+maxItems+" Bilder";
 items.forEach((item,index)=>{
  const card=make("article",undefined,"admin-card"),img=make("img"),details=make("div"),actions=make("div",undefined,"admin-card-actions");
  img.src=imagePath(item.bild);img.alt=item.alt||item.titel;
  details.append(make("h3",item.titel),make("p",item.kategorie),make("p",item.beschreibung||""));
  function button(label,fn,disabled=false){const b=make("button",label,"chip");b.type="button";b.disabled=disabled;b.addEventListener("click",fn);actions.append(b);}
  button("↑",()=>move(index,-1),index===0);button("↓",()=>move(index,1),index===items.length-1);
  button("Bearbeiten",()=>{clearEditor();editIndex=index;$("editor-title").textContent="Bild bearbeiten";$("save-entry").textContent="Änderungen übernehmen";$("cancel-edit").hidden=false;$("title").value=item.titel;$("description").value=item.beschreibung||"";$("alt").value=item.alt||item.titel;if(!Array.from($("category").options).some(o=>o.value===item.kategorie))$("category").append(make("option",item.kategorie));$("category").value=item.kategorie;$("preview").src=imagePath(item.bild);$("preview").hidden=false;$("editor-title").scrollIntoView({block:"start"});$("title").focus();});
  button("Entfernen",()=>{if(confirm("Diesen Galerieeintrag entfernen? Erst der Export und das Ersetzen der Webdatei ändern die Online-Galerie.")){items.splice(index,1);clearEditor();mark();render();}});
  details.append(actions);card.append(img,details);$("list").append(card);
 });
}
function move(i,d){const j=i+d;if(j<0||j>=items.length)return;[items[i],items[j]]=[items[j],items[i]];clearEditor();mark();render();}
function processPhoto(file){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
   try{
    const scale=Math.min(1,1400/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    let data=canvas.toDataURL("image/webp",.83);if(!data.startsWith("data:image/webp"))data=canvas.toDataURL("image/jpeg",.84);
    if(data.length>900000){const shrink=.75;const small=document.createElement("canvas");small.width=Math.max(1,Math.round(canvas.width*shrink));small.height=Math.max(1,Math.round(canvas.height*shrink));small.getContext("2d").drawImage(canvas,0,0,small.width,small.height);data=small.toDataURL("image/jpeg",.78);}
    if(!validImage(data)||data.length>1500000)throw new Error("Bild ist nach der Optimierung zu groß. Bitte verkleinern.");
    resolve(data);
   }catch(e){reject(e);}finally{URL.revokeObjectURL(url);}
  };
  img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Die Datei konnte nicht als Bild gelesen werden."));};img.src=url;
 });
}
$("photo").addEventListener("change",async()=>{
 const token=++generation;newImage="";loading=false;
 const file=$("photo").files[0];
 function restorePreview(){if(editIndex>=0){$("preview").src=imagePath(items[editIndex].bild);$("preview").hidden=false;}else{$("preview").hidden=true;$("preview").removeAttribute("src");}}
 if(!file){restorePreview();return;} if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>20*1024*1024){$("photo").value="";restorePreview();status("Bitte eine JPG-, PNG- oder WebP-Datei bis 20 MB auswählen.");return;}
 loading=true;$("save-entry").disabled=true;status("Bild wird lokal verkleinert …");
 try{const data=await processPhoto(file);if(token!==generation)return;newImage=data;$("preview").src=newImage;$("preview").hidden=false;status("Bild vorbereitet. Es wurde lokal neu codiert; ursprüngliche EXIF-Metadaten werden nicht übernommen.");}catch(e){if(token!==generation)return;$("photo").value="";restorePreview();status(e.message);}finally{if(token===generation){loading=false;$("save-entry").disabled=false;}}
});
$("edit-form").addEventListener("submit",e=>{
 e.preventDefault();if(loading)return;
 if(editIndex<0&&items.length>=maxItems){status("Maximal "+maxItems+" Bilder für diese kompakte Galerie. Entfernen Sie zuerst einen Eintrag.");return;}
 const bild=newImage||(editIndex>=0?items[editIndex].bild:"");const titel=$("title").value.trim(),alt=$("alt").value.trim(),kategorie=$("category").value;
 if(!bild||!titel||!alt||!kategorie||!$("consent").checked){status("Bitte Bild, Titel, Kategorie, Bildbeschreibung und Freigabe vollständig angeben.");return;}
 const item={titel,kategorie,beschreibung:$("description").value.trim(),alt,bild,freigegeben:true};
 if(editIndex>=0)items[editIndex]=item;else items.push(item);
 clearEditor();render();mark();status("Eintrag übernommen. Zum Speichern die Galerie-Datei herunterladen.");
});
$("cancel-edit").addEventListener("click",clearEditor);
$("export").addEventListener("click",()=>{
 const content="// Freigegebene Einzelbilder – erstellt mit der lokalen Galeriepflege.\nwindow.PATIENTENGALERIE = "+JSON.stringify(items,null,2).replace(/</g,"\\u003c")+";\n";
 const blob=new Blob([content],{type:"text/javascript;charset=utf-8"});const url=URL.createObjectURL(blob);const a=make("a");a.href=url;a.download="galerie.js";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 dirty=false;status("Download erstellt. Ersetzen Sie damit website/galerie.js. Die Website ist noch nicht aktualisiert.","export-status");
});
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
render();
