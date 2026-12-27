"use strict";
const $ = id => document.getElementById(id);
const praxis = window.PRAXIS || {};
const create = (tag, text, cls) => {const e=document.createElement(tag); if(text!==undefined)e.textContent=text; if(cls)e.className=cls; return e;};
const httpsUrl = input => {try{const u=new URL(input);return u.protocol==="https:"?u.href:null;}catch{return null;}};
const menu=$("menu-toggle"), nav=$("nav-links");
function closeMenu(){nav.classList.remove("open");menu.setAttribute("aria-expanded","false");menu.setAttribute("aria-label","Menü öffnen");}
menu.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));menu.setAttribute("aria-label",open?"Menü schließen":"Menü öffnen");});
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",closeMenu));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&nav.classList.contains("open")){closeMenu();menu.focus();}});
document.querySelectorAll("[data-treatment-filter]").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll("[data-treatment-filter]").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b));});
  document.querySelectorAll(".service").forEach(card=>{card.hidden=b.dataset.treatmentFilter!=="Alle"&&card.dataset.category!==b.dataset.treatmentFilter;});
}));
document.querySelectorAll("[data-treatment]").forEach(b=>b.addEventListener("click",()=>{
  $("treatment").value=b.dataset.treatment;
  $("request-preview").hidden=true;
  $("kontakt").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  $("treatment").focus({preventScroll:true});
}));
const priceGrid=$("price-grid");
for(const group of praxis.preise||[]){
 const card=create("article",undefined,"price-card");
 card.append(create("h3",group.titel));
 for(const [name,price] of group.zeilen){const row=create("div",undefined,"price-row");row.append(create("span",name),create("strong",price));card.append(row);}
 priceGrid.append(card);
}
$("price-note").textContent=praxis.preisstandBestaetigt ? "Stand: "+praxis.preisstand+". Individuelle Kosten nach ärztlicher Beratung." : "Preisorientierung gemäß vorliegender Preisliste vom "+(praxis.preisstand||"unbestätigten Datum")+". Die Aktualität bitte bei der Praxis erfragen.";
const instagram=httpsUrl(praxis.instagram)||"https://www.instagram.com/fillharmonie_karlsruhe/";
$("instagram-contact").href=instagram;
const booking=httpsUrl(praxis.terminplan);if(booking){$("booking-link").href=booking;$("booking-link").hidden=false;}
if(praxis.adresse){$("address").textContent=praxis.adresse;}
const contact=$("public-contact");
if(praxis.telefon&&/^[+\d\s()/-]+$/.test(praxis.telefon)){const a=create("a",praxis.telefon);a.href="tel:"+praxis.telefon.replace(/[^+\d]/g,"");contact.append(a);}
if(praxis.email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(praxis.email)){if(contact.childNodes.length)contact.append(create("br"));const a=create("a",praxis.email);a.href="mailto:"+praxis.email;contact.append(a);}
contact.hidden=!contact.childNodes.length;
const whatsapp=typeof praxis.whatsapp==="string"&&/^[1-9]\d{8,14}$/.test(praxis.whatsapp)?praxis.whatsapp:null;
$("contact-form").addEventListener("submit",e=>{
  e.preventDefault();
  const who=$("name").value.trim();
  // Keine Behandlungsdaten, Fotos oder Befunde automatisch übertragen.
  const text="Hallo Fillharmonie-Team, ich möchte einen persönlichen Beratungstermin vereinbaren."+(who?" Viele Grüße, "+who:"");
  $("request-text").value=text;
  $("request-treatment").textContent="Ihre Auswahl (nur lokal sichtbar): "+$("treatment").value;
  $("send-request").href=whatsapp?"https://wa.me/"+whatsapp+"?text="+encodeURIComponent(text):instagram;
  $("send-request").textContent=whatsapp?"WhatsApp öffnen ↗":"Instagram öffnen ↗";
  $("form-feedback").textContent="Die Nachricht wurde noch nicht gesendet. "+(whatsapp?"Prüfen und senden Sie sie selbst in WhatsApp.":"Kopieren Sie den Text und fügen Sie ihn selbst in eine Direktnachricht ein.");
  $("request-preview").hidden=false;
});
$("copy-request").addEventListener("click",async()=>{
 const input=$("request-text");try{await navigator.clipboard.writeText(input.value);$("form-feedback").textContent="Text kopiert. Sie können ihn in Ihre Anfrage einfügen.";}catch{input.focus();input.select();$("form-feedback").textContent="Bitte kopieren Sie den markierten Text manuell.";}
});
$("year").textContent=new Date().getFullYear();
const imageDialog=$("image-dialog"), legalDialog=$("legal-dialog");
document.querySelectorAll("[data-close-dialog]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
[imageDialog,legalDialog].forEach(d=>d.addEventListener("click",e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
document.querySelectorAll("[data-legal]").forEach(b=>b.addEventListener("click",()=>{
  const type=b.dataset.legal;$("legal-title").textContent=type==="impressum"?"Impressum":"Datenschutz";
  $("legal-body").replaceChildren(create("p",praxis[type]||"Diese rechtlichen Angaben sind noch nicht vollständig hinterlegt. Die Website ist ein Entwurf und muss vor einer öffentlichen Freischaltung vervollständigt werden."));
  legalDialog.showModal();
}));
// Nur lokale Bilder oder vom Editor erzeugte WebP-/JPEG-Daten zulassen.
const validImage = src => typeof src==="string"&&(/^(bilder\/patienten\/[a-zA-Z0-9_.-]+\.(?:webp|jpe?g|png))$/i.test(src)||/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(src));
const items=(Array.isArray(window.PATIENTENGALERIE)?window.PATIENTENGALERIE:[]).filter(x=>x&&x.freigegeben===true&&typeof x.titel==="string"&&typeof x.kategorie==="string"&&validImage(x.bild));
let selected="Alle", visible=[], imageIndex=0;
const filters=$("gallery-filters"), grid=$("gallery-grid");
const categories=["Alle",...new Set(items.map(x=>x.kategorie))]; 
function renderFilters(){
 filters.replaceChildren();
 for(const cat of categories){const b=create("button",cat,"chip"+(cat===selected?" active":""));b.type="button";b.setAttribute("aria-pressed",String(cat===selected));b.addEventListener("click",()=>{selected=cat;renderFilters();renderGallery();filters.querySelector('[aria-pressed="true"]')?.focus();});filters.append(b);}
 filters.hidden=items.length===0;
}
function renderGallery(){
 visible=items.filter(x=>selected==="Alle"||x.kategorie===selected);grid.replaceChildren();
 $("gallery-empty").hidden=visible.length!==0;
 visible.forEach((item,index)=>{
    const b=create("button",undefined,"gallery-card");b.type="button";
    const img=create("img");img.src=item.bild;img.alt=item.alt||item.titel;img.loading="lazy";img.decoding="async";
    const caption=create("span",undefined,"card-caption");caption.append(create("small",item.kategorie),create("strong",item.titel));
    b.append(img,caption);b.addEventListener("click",()=>{imageIndex=index;showImage();imageDialog.showModal();});grid.append(b);
 });
}
function showImage(){const x=visible[imageIndex];if(!x)return;$("image-full").src=x.bild;$("image-full").alt=x.alt||x.titel;$("image-title").textContent=x.titel;$("image-description").textContent=x.beschreibung||"";$("image-counter").textContent=(imageIndex+1)+" / "+visible.length;$("previous-image").disabled=imageIndex===0;$("next-image").disabled=imageIndex===visible.length-1;}
function moveImage(dir){const next=imageIndex+dir;if(next>=0&&next<visible.length){imageIndex=next;showImage();}}
$("previous-image").addEventListener("click",()=>moveImage(-1));$("next-image").addEventListener("click",()=>moveImage(1));imageDialog.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")moveImage(-1);if(e.key==="ArrowRight")moveImage(1);});
renderFilters();renderGallery();
