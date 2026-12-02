(() => {
 const data=window.ARCHIVE, viewport=document.querySelector("#viewport"), canvas=document.querySelector("#canvas"), preview=document.querySelector("#preview");
 document.querySelector("#title").textContent=data.title;
 document.title=data.title;
 document.querySelector("#range").textContent=data.startYear+"–"+data.endYear;
 document.querySelector("#introduction").textContent=data.introduction;
 let unit=0, active=null, pinned=false, timer=null, drag=null, suppressClick=false;
 const buttons=new Map();
 let photoIndex=0;
 const photos=p=>p.images?.length?p.images:[p.image];
 const thumbs=document.querySelector('#preview-thumbnails');
 const setPhoto=i=>{if(!active)return;const list=photos(active);photoIndex=(i+list.length)%list.length;const img=document.querySelector('#preview-image');img.src=list[photoIndex];img.alt=active.title+' — image '+(photoIndex+1)+' of '+list.length;[...thumbs.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===photoIndex)));};
 document.querySelector('#previous-photo').onclick=()=>setPhoto(photoIndex-1);
 document.querySelector('#next-photo').onclick=()=>setPhoto(photoIndex+1);
 const close=()=>{clearTimeout(timer);preview.hidden=true;pinned=false;if(active)buttons.get(active.id)?.setAttribute("aria-expanded","false");active=null;};
 const scheduleClose=()=>{if(!pinned){clearTimeout(timer);timer=setTimeout(close,220);}};
 const position=button=>{
  const rect=button.getBoundingClientRect(), width=preview.offsetWidth, height=preview.offsetHeight;
  let x=rect.left,y=rect.bottom+9;
  if(y+height>innerHeight-12)y=Math.max(12,rect.top-height-9);
  x=Math.max(12,Math.min(x,innerWidth-width-12));
  preview.style.left=x+"px";preview.style.top=y+"px";
 };
 const show=(project,button)=>{
  clearTimeout(timer);
  if(pinned&&active?.id!==project.id)return;
  if(active)buttons.get(active.id)?.setAttribute("aria-expanded","false");
  active=project;preview.style.setProperty("--color",data.lanes[project.lane].color);button.setAttribute("aria-expanded","true");
  const list=photos(project);thumbs.replaceChildren();thumbs.hidden=list.length<2;document.querySelector('#photo-controls').hidden=list.length<2;
  if(list.length>1)list.forEach((src,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Show image '+(i+1));const img=document.createElement('img');img.src=src;img.alt='';b.append(img);b.onclick=()=>setPhoto(i);thumbs.append(b);});setPhoto(0);
  document.querySelector("#preview-image").alt=project.title;
  document.querySelector("#preview-title").textContent=project.title;
  document.querySelector("#preview-year").textContent=project.year;
  document.querySelector("#preview-dot").style.background=data.lanes[project.lane].color;
  const fields=document.querySelector("#preview-fields");fields.replaceChildren();
  [["Student",project.student],["Course",project.course],["Materials",project.material]].forEach(([key,value])=>{
   const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=key;dd.textContent=value||"";fields.append(dt,dd);
  });
  document.querySelector("#preview-description").textContent=project.description||"";
  const link=document.querySelector("#preview-link");link.hidden=!project.source;
  if(project.source)link.href=project.source;else link.removeAttribute("href");
  document.querySelector("#empty-source").hidden=!!project.source;
  preview.hidden=false;position(button);
 };
 function render(){
  const fraction=viewport.scrollWidth>viewport.clientWidth?viewport.scrollLeft/(viewport.scrollWidth-viewport.clientWidth):0;
  unit=150;
  canvas.style.width=((data.endYear-data.startYear)*unit+300)+"px";
  const axis=document.querySelector("#axis"),lanes=document.querySelector("#lanes"),materials=document.querySelector("#materials");
  axis.replaceChildren();lanes.replaceChildren();materials.replaceChildren();buttons.clear();
  for(let year=data.startYear;year<=data.endYear;year++){
   const tick=document.createElement("div");tick.className="tick"+(year%5===0||year===data.startYear?" major":"");
   tick.style.left=(25+(year-data.startYear)*unit)+"px";
   const text=document.createElement("span");text.textContent=year;tick.append(text);axis.append(tick);
   if(data.materialsByYear[year]){const label=document.createElement("span");label.className="material-label";label.style.left=tick.style.left;label.textContent=data.materialsByYear[year];materials.append(label);}
  }
  data.lanes.forEach((lane,index)=>{
   const row=document.createElement("div");row.className="lane";row.style.setProperty("--color",lane.color);
   if(lane.name){const name=document.createElement("span");name.className="lane-label";name.textContent=lane.name;row.append(name);}
   for(let year=data.startYear;year<=data.endYear;year++){const line=document.createElement("i");line.className="gridline";line.style.left=(22+(year-data.startYear)*unit)+"px";row.append(line);}
   const tracks=[];
   data.projects.filter(p=>p.lane===index).sort((a,b)=>a.year-b.year).forEach(project=>{
    const left=35+(project.year-data.startYear)*unit;
    let track=tracks.findIndex(end=>end+15<left);if(track<0)track=tracks.length;tracks[track]=left+130;
    const button=document.createElement("button");button.type="button";button.className="project";button.style.left=left+"px";
    if(track)button.style.top=(24+track*63)+"px";
    button.setAttribute("aria-expanded","false");button.setAttribute("aria-controls","preview");
    const img=document.createElement("img");img.src=photos(project)[0];img.alt="";
    const copy=document.createElement("span");copy.className="project-copy";
    const year=document.createElement("span");year.className="project-year";year.textContent=project.year;
    const title=document.createElement("span");title.className="project-name";title.textContent=project.title;
    const nameRow=document.createElement('span');nameRow.className='project-name-row';nameRow.append(title);copy.append(year,nameRow);button.append(img,copy);if(photos(project).length>1){const n=document.createElement('span');n.className='photo-count';n.textContent='+'+(photos(project).length-1);n.setAttribute('aria-label',(photos(project).length-1)+' more photos');nameRow.append(n);}buttons.set(project.id,button);
    button.addEventListener("pointerenter",event=>{if(event.pointerType==="mouse"&&!drag)show(project,button);});
    button.addEventListener("pointerleave",scheduleClose);
    button.addEventListener("focus",()=>show(project,button));
    button.addEventListener("blur",scheduleClose);
    button.addEventListener("click",event=>{event.stopPropagation();if(suppressClick)return;if(pinned&&active?.id===project.id){close();return;}pinned=false;show(project,button);pinned=true;});
    row.append(button);
   });
   if(tracks.length>1)row.style.height=(tracks.length*63+38)+"px";
   lanes.append(row);
  });
  viewport.scrollLeft=fraction*(viewport.scrollWidth-viewport.clientWidth);
  close();
 }
 preview.addEventListener("pointerenter",()=>clearTimeout(timer));
 preview.addEventListener("pointerleave",scheduleClose);
 preview.addEventListener("focusin",()=>clearTimeout(timer));
 preview.addEventListener("focusout",event=>{if(!preview.contains(event.relatedTarget))scheduleClose();});
 document.querySelector("#close-preview").addEventListener("click",close);
 document.addEventListener("click",event=>{if(!preview.contains(event.target)&&!event.target.closest(".project"))close();});
 document.addEventListener("keydown",event=>{if(event.key==="Escape")close();});
 viewport.addEventListener("keydown",event=>{if(event.target===viewport&&["ArrowLeft","ArrowRight","Home","End"].includes(event.key)){event.preventDefault();close();if(event.key==="Home")viewport.scrollLeft=0;else if(event.key==="End")viewport.scrollLeft=viewport.scrollWidth;else viewport.scrollLeft+=(event.key==="ArrowRight"?1:-1)*unit*3;}});
 viewport.addEventListener("wheel",event=>{
  if(event.ctrlKey)return;
  const scale=event.deltaMode===1?16:event.deltaMode===2?viewport.clientWidth:1;
  const delta=(Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY)*scale;
  if(!delta)return;
  event.preventDefault();viewport.scrollLeft+=delta;
 },{passive:false});
 viewport.addEventListener("pointerdown",event=>{if(event.pointerType!=="mouse"||event.button!==0)return;drag={x:event.clientX,scroll:viewport.scrollLeft,id:event.pointerId,moved:false};suppressClick=false;});
 viewport.addEventListener("pointermove",event=>{if(!drag)return;const dx=event.clientX-drag.x;if(Math.abs(dx)>5&&!drag.moved){drag.moved=true;viewport.setPointerCapture(event.pointerId);viewport.classList.add("dragging");close();}if(drag.moved)viewport.scrollLeft=drag.scroll-dx;});
 function stopDrag(){if(!drag)return;suppressClick=drag.moved;if(viewport.hasPointerCapture(drag.id))viewport.releasePointerCapture(drag.id);drag=null;viewport.classList.remove("dragging");setTimeout(()=>suppressClick=false,0);}
 viewport.addEventListener("pointerup",stopDrag);viewport.addEventListener("pointercancel",stopDrag);
 viewport.addEventListener("scroll",()=>{if(active){const button=buttons.get(active.id),rect=button.getBoundingClientRect();if(rect.right<0||rect.left>innerWidth)close();else position(button);}});
 new ResizeObserver(render).observe(viewport);
 render();
})();

