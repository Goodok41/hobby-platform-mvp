// Leaflet and a locally rendered Moscow basemap. Positions are station entrances/centres,
// never invented street addresses for the demo venues. See assets/credits.md.
(() => {
  "use strict";
  const stations = GoodokCatalog.stations;
  const labels = [
    ["Хамовники",55.729225,37.572942], ["Сокольники",55.792331,37.686238],
    ["Марьина Роща",55.797831,37.610986], ["Раменки",55.701835,37.504106],
    ["Крылатское",55.762173,37.410872], ["Басманный",55.767279,37.669780],
    ["Щукино",55.800569,37.473056], ["Даниловский",55.707252,37.643516],
    ["Филёвский Парк",55.747055,37.492175], ["Мещанский",55.779168,37.627981],
    ["Хорошёво-Мнёвники",55.778757,37.480073], ["Останкинский",55.820429,37.617874],
    ["Лефортово",55.757404,37.704928], ["Кунцево",55.742634,37.397482],
    ["Строгино",55.801329,37.403061], ["Донской",55.705233,37.601631],
    ["Замоскворечье",55.735713,37.634568], ["Митино",55.845458,37.367055],
    ["Коптево",55.833325,37.522581], ["Академический",55.689742,37.576761],
    ["Текстильщики",55.703177,37.740591], ["Отрадное",55.864632,37.604485],
    ["Черёмушки",55.663535,37.561076], ["Измайлово",55.796613,37.78415],
    ["Перово",55.745763,37.773485], ["Можайский",55.716717,37.414863]
  ];
  const atlas = [[55.627996,37.265625],[55.924586,37.880859]];
  const credits = '<a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
  const grid = $("#results-grid"), panel = $("#map-results"), canvas = $("#moscow-map");
  const picker = $("#map-picked"), index = $("#map-index"), note = $("#map-feedback");
  const mobile = matchMedia("(max-width: 760px)");
  const escape = GoodokProduct.escape;
  let map, marks, mode = false, missing = false, suppressFocus = false;
  let results = [], local = [], remote = [], online = false, signature = "", emptyText = "";
  let picked = null, group = [], trigger = null, pinned = false, hoverTimer;

  function switchView(useMap) {
    mode = useMap;
    grid.hidden = mode;
    panel.hidden = !mode;
    $("#show-map").setAttribute("aria-pressed", String(mode));
    $("#show-grid").setAttribute("aria-pressed", String(!mode));
    if (mode) draw(true);
    else closePlace();
    $("#results").scrollIntoView({block:"start", behavior:"instant"});
  }

  function showMessage(message) {
    note.hidden = !message;
    note.textContent = message;
  }

  function init() {
    if (map || missing) return;
    if (!window.L) { missing = true; return; }
    map = L.map(canvas, {
      maxBounds: atlas, maxBoundsViscosity: 1, zoomControl: false, zoomSnap: .1, zoomDelta: .5,
      maxZoom: 14, trackResize: !window.ResizeObserver, scrollWheelZoom: false, doubleClickZoom: false, zoomAnimation: false, fadeAnimation: false,
      markerZoomAnimation: false, keyboard: true
    });
    map.attributionControl.setPrefix(false);
    L.imageOverlay("assets/moscow.webp", atlas, {attribution: credits}).on("error", () => {
      missing = true;
      draw(false);
    }).addTo(map);
    L.control.zoom({position:"topright",zoomInTitle:"Приблизить",zoomOutTitle:"Отдалить"}).addTo(map);
    marks = L.layerGroup().addTo(map);
    map.on("zoomend", () => drawPins());
    map.on("click", () => closePlace());
    if (window.ResizeObserver) {
      new ResizeObserver(() => {
        if (mode && canvas.offsetWidth) fit();
      }).observe(canvas);
    }
  }

  function fit() {
    if (!map || !canvas.offsetWidth || missing) return;
    map.stop();
    map.invalidateSize({pan:false});
    // A resize can start an automatic pan back inside the atlas. Finish it
    // before laying out markers in the new viewport (especially at 760/761px).
    map.stop();
    // Compute from the fixed atlas, never from a previous (possibly larger) screen's minZoom.
    const extent=map.project(atlas[0],12).subtract(map.project(atlas[1],12));
    const scale=Math.max(canvas.clientWidth/Math.abs(extent.x),canvas.clientHeight/Math.abs(extent.y));
    map.setMinZoom(Math.ceil(10*(12+Math.log2(scale)))/10);
    const points = local.map(a => stations.get(a.metro));
    if (points.length) map.fitBounds(points, {padding:[48,78], maxZoom:12.9, animate:false, reset:true});
    else map.setView([55.755863,37.617700], 12);
    map.stop();
    drawPins(true);
  }

  // One marker per station. At small scales, displace overlapping buttons in
  // screen pixels and draw a leader back to the actual station.
  function separate(point, placed, overview) {
    const width=canvas.clientWidth, height=canvas.clientHeight;
    const fits = p => {
      const {x,y}=map.layerPointToContainerPoint(p);
      if (overview && (x<28 || y<36 || x>width-33 || y>height-42 ||
          (y<78 && x<147) || (x>width-84 && y<130))) return false;
      return placed.every(c=>c.point.distanceTo(p)>=56);
    };
    if (fits(point)) return point;
    for (let distance=6; distance<=(overview ? 270 : 132); distance+=6) {
      for (let i=0; i<32; i++) {
        const angle=i*Math.PI/16;
        const p=point.add([distance*Math.cos(angle),distance*Math.sin(angle)]).round();
        if (fits(p)) return p;
      }
    }
    return point;
  }

  function drawPins(overview=false) {
    clearTimeout(hoverTimer);
    if (!marks || !mode || !canvas.offsetWidth) return;
    marks.clearLayers();
    const clusters = [];
    for (const [name,coords] of stations) {
      const items=local.filter(a=>a.metro===name);
      if (!items.length) continue;
      const origin=map.latLngToLayerPoint(coords);
      const point=separate(origin,clusters,overview);
      const anchor=map.layerPointToLatLng(point);
      if (point.distanceTo(origin)>26) {
        L.polyline([coords,anchor],{color:"#333a24",weight:1.5,interactive:false}).addTo(marks);
        L.circleMarker(coords,{radius:3,color:"#333a24",fillOpacity:1,interactive:false}).addTo(marks);
      }
      clusters.push({name,coords:anchor,point,items});
    }
    const used = clusters.map(c => ({x:c.point.x,y:c.point.y,w:30,h:30}));
    function reserve(x,y,w,h) {
      if (used.some(r => Math.abs(r.x-x)<w+r.w && Math.abs(r.y-y)<h+r.h)) return false;
      used.push({x,y,w,h});
      return true;
    }
    for (const {name,coords,point,items} of clusters) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "event-pin";
      button.dataset.activities = items.map(a => a.id).join(",");
      button.setAttribute("aria-label", name + ". Занятий: " + items.length);
      button.setAttribute("aria-controls","map-picked");
      button.innerHTML = '<img alt="" width="42" height="42" src="'+GoodokProduct.image(items[0])+'"><b>'+items.length+'</b>';
      const width=7+name.length*3.65;
      const left=map.layerPointToContainerPoint(point).x;
      const offset=Math.max(width+2-left,Math.min(0,canvas.clientWidth-left-width-2));
      for (const y of [40,-42]) {
        const top=map.layerPointToContainerPoint(point).y+y;
        if (top < 10 || top > canvas.clientHeight-30 ||
            (top<58 && left+offset-width<140) || (top<110 && left+offset+width>canvas.clientWidth-60)) continue;
        if (!reserve(point.x+offset,point.y+y,width,10)) continue;
        const label=document.createElement("span");
        label.textContent=name;
        label.style.left="calc(50% + "+offset+"px)";
        if (y<0) label.style.top="-29px";
        button.append(label);
        break;
      }
      const icon = L.divIcon({className:"map-point",html:button,iconSize:[48,48],iconAnchor:[24,24]});
      L.marker(coords,{icon,keyboard:false,interactive:false}).addTo(marks);
      L.DomEvent.disableClickPropagation(button);
      button.addEventListener("pointerenter", event => {
        if (event.pointerType !== "mouse" || mobile.matches || pinned || $("#event-chat").open) return;
        // Crossing another pin on the way to the card must not replace it immediately.
        clearTimeout(hoverTimer);
        hoverTimer=setTimeout(()=>select(items,0,button,false),picked ? 190 : 70);
      });
      button.addEventListener("pointerleave",()=>clearTimeout(hoverTimer));
      button.addEventListener("focus", () => {
        if (!mobile.matches && !suppressFocus && !pinned) select(items,0,button,false);
      });
      button.addEventListener("click", event => {
        select(items,0,button,true);
        if (!event.detail || mobile.matches) $("#pin-close").focus({preventScroll:true});
      });
    }
    for (const [name,lat,lon] of labels) {
      const pt = map.latLngToLayerPoint([lat,lon]);
      if (!reserve(pt.x,pt.y,10+name.length*4,15)) continue;
      const icon = L.divIcon({className:"borough",html:escape(name),iconSize:[150,16]});
      L.marker([lat,lon],{icon,interactive:false,keyboard:false,zIndexOffset:-5000}).addTo(marks);
    }
    highlight();
  }

  function highlight() {
    canvas.querySelectorAll(".event-pin").forEach(el => {
      const active = picked && el.dataset.activities.split(",").includes(String(picked.id));
      el.setAttribute("aria-expanded",String(!!active));
    });
  }

  function closePlace(restore=false) {
    clearTimeout(hoverTimer);
    pinned=false; picked=null; group=[];
    picker.hidden=true;
    index.hidden=false;
    $("#pin-body").replaceChildren();
    highlight();
    if (restore) {
      suppressFocus = true;
      (trigger?.isConnected ? trigger : $("#show-map")).focus({preventScroll:true});
      suppressFocus = false;
    }
    trigger=null;
  }

  function showIndex() {
    $("#map-offline").textContent="Очно · "+local.length;
    $("#map-online").textContent="Онлайн · "+remote.length;
    $("#map-offline").setAttribute("aria-pressed",String(!online));
    $("#map-online").setAttribute("aria-pressed",String(online));
    const pool = online ? remote : local;
    const day = new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short"});
    index.innerHTML = pool.map(a =>
      '<button class="map-row" type="button" data-activity="'+a.id+'">'+
      '<img alt="" width="72" height="72" src="'+GoodokProduct.image(a)+'"><span><strong>'+escape(a.title)+'</strong>'+
      '<small>'+escape(online ? 'Онлайн' : 'м. '+a.metro)+' · '+day.format(new Date(a.date+'T12:00:00'))+' · '+a.time+'</small>'+
      '<small>'+escape(GoodokProduct.money(a.firstPrice))+'</small></span></button>'
    ).join("");
    if (!pool.length) index.textContent = !results.length ? "Измени параметры и нажми «Найти занятия»." : online ? "Нет онлайн-занятий в этой подборке." : "Нет очных занятий в этой подборке.";
  }

  function select(items,position,opener,lock) {
    clearTimeout(hoverTimer);
    if (!items.length) return;
    group=items; picked=items[position]; trigger=opener; pinned=lock;
    if (online !== (picked.format==="Онлайн")) { online=!online; showIndex(); }
    const pos = String(position+1)+" из "+items.length;
    $("#pin-position").textContent=items.length>1 ? pos : "Занятие";
    $("#pin-prev").hidden=$("#pin-next").hidden=items.length<2;
    $("#pin-body").innerHTML=card(picked);
    const loc=stations.get(picked.metro);
    if (loc) {
      const [lat,lon]=loc;
      const link=document.createElement("a");
      link.className="yandex-link";
      link.href="https://yandex.ru/maps/213/moscow/?ll="+lon+"%2C"+lat+"&z=16&pt="+lon+"%2C"+lat+"%2Cpm2rdm";
      link.rel="noopener noreferrer";link.target="_blank";
      link.textContent="м. "+picked.metro+" в Яндекс Картах ↗";
      $("#pin-body .venue").after(link);
    }
    index.hidden=true;
    picker.hidden=false;
    $("#pin-body").scrollTop=0;
    highlight();
  }

  function draw(refit) {
    if (!mode || !panel.offsetWidth) return;
    init();
    canvas.hidden=missing;
    $("#all-pins").hidden=missing || !local.length;
    showMessage(!results.length ? emptyText : !local.length ? "Все найденные занятия проходят онлайн." :
      missing ? "Карта не загрузилась. Выбери занятие в списке и открой место в Яндекс Картах." : "");
    if (refit) fit();
    showIndex();
    if (picked) select(group,group.indexOf(picked),trigger,pinned);
  }

  function update(items, message) {
    const next=items.map(a=>[a.id,a.date,a.time].join("/")).join(",");
    const changed = next!==signature;
    results=items; emptyText=message; signature=next;
    local=items.filter(a=>a.format==="Очно" && stations.has(a.metro));
    remote=items.filter(a=>a.format==="Онлайн");
    if (changed) {
      closePlace();
      online=!local.length && !!remote.length;
      index.scrollTop=0;
    }
    draw(changed);
  }

  $("#pin-close").onclick=()=>closePlace(true);
  for (const step of [-1,1]) {
    $(step===1 ? "#pin-next" : "#pin-prev").onclick=()=>select(group,(group.indexOf(picked)+step+group.length)%group.length,trigger,true);
  }
  $("#map-offline").onclick=()=>{ online=false;closePlace();showIndex(); };
  $("#map-online").onclick=()=>{ online=true;closePlace();showIndex(); };
  $("#all-pins").onclick=()=>{ closePlace();fit(); };
  $("#show-map").onclick=()=>switchView(true);
  $("#show-grid").onclick=()=>switchView(false);
  index.addEventListener("click", event=>{
    const row=event.target.closest(".map-row");
    if (!row) return;
    const pool=online ? remote : local;
    const a=pool.find(item=>item.id===Number(row.dataset.activity));
    const nearby=online ? pool : pool.filter(item=>item.metro===a.metro);
    select(nearby,nearby.indexOf(a),row,true);
    if (!online && map && !missing) map.panInside(stations.get(a.metro),{padding:[50,60]});
    $("#pin-close").focus({preventScroll:true});
  });
  document.addEventListener("keydown",event=>{
    if (event.key==="Escape" && picked && panel.offsetWidth && !document.querySelector("dialog[open], #share-menu:not([hidden]), #share-fallback:not([hidden])")) closePlace(true);
  },true);
  $("#catalog-views").hidden=false;
  window.goodokMap={update, active:()=>mode};
  update(sortedResults(currentResults), "Подходящих занятий нет.");
  if (route()==="results" && new URLSearchParams(location.search).get("view")==="map") switchView(true);
})();
