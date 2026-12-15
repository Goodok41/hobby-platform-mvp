// A local demo, not a relay. Keep each profile and each occurrence separate.
(() => {
  "use strict";
  const dialog = $("#event-chat"), list = $("#chat-list"), room = $("#chat-room");
  const field = $("#chat-text"), log = $("#chat-log");
  const MAX_MESSAGES = 50;
  const memory = new Map();
  let selected = null, owner = "", entries = [], volatile = false;
  const escape = GoodokProduct.escape;
  const samples = {
    1: ["Я хочу слепить кружку с широкой ручкой. Кто ещё впервые за кругом?", "Я тоже в первый раз. Давай встретимся у метро?"],
    2: ["Нас двое, ищем ещё пару на корт. Кто с нами?", "Я за! Играю впервые, подойдёт такой уровень?"],
    3: ["Какую тему обсудим на английском?", "Предлагаю рассказать о самой смешной поездке."],
    4: ["Кто идёт один? Можно вместе размяться перед занятием.", "Давай! Буду минут за десять до начала."],
    5: ["Какую песню хочется научиться играть?", "Мечтаю разобрать «Пачку сигарет». А ты?"],
    6: ["Кто-нибудь уже делал пасту вручную?", "Только однажды. На этот раз хочу попробовать равиоли."],
    7: ["Кто тоже идёт на йогу впервые?", "Я! Давайте дойдём от метро вместе."],
    8: ["Хочу нарисовать двор со старыми домами. А вы?", "Я люблю рисовать трамваи. Могу принести пару фото."],
    9: ["Можно вместе обсудить наши снимки после урока?", "Хорошая идея, я как раз снимаю на телефон."],
    10: ["Кто хочет потом попрактиковаться в паре?", "Я за! Особенно хочется попробовать бачату."],
    11: ["Кто ещё снимает на плёнку?", "Я беру старый «Зенит». Давай прогуляемся вместе."],
    12: ["Я пока знаю только ходы фигур. Сыграем после урока?", "Да, давай без таймера, чтобы можно было подумать."],
    13: ["Немного волнуюсь перед первой импровизацией. Кто ещё идёт один?", "Я тоже. Давай познакомимся до начала."],
    14: ["Какие цветы будем вышивать?", "Я хочу попробовать васильки. А ты?"],
    15: ["Кто идёт на хип-хоп с нуля?", "Я! Буду у метро за четверть часа до занятия."],
    16: ["Какую начинку вы любите кроме корицы?", "Хочу попробовать добавить апельсиновую цедру."],
    17: ["Кто тоже до сих пор пел только дома?", "Я обычно пою в машине. Давай знакомиться!"],
    18: ["Какой букет хочется собрать?", "Попробую сочетать разные оттенки зелёного."],
    19: ["Покажем друг другу первые наброски?", "Давай. Я хочу научиться рисовать тени."],
    20: ["Есть желающие после урока сыграть ещё одну партию?", "Да, я могу остаться на полчаса."]
  };
  const names = ["Лена","Саша","Ира","Миша","Аня","Лёша","Вика","Марина"];
  const when = a => a.date + "T" + a.time;
  const same = (a,b) => a.id === b.id && when(a) === when(b);
  const key = () => "goodok.chats.v1:" + encodeURIComponent(owner);
  const valid = a => a && activities.some(item=>item.id===a.id) && validSchedule(a) &&
    Array.isArray(a.messages) && a.messages.length<=MAX_MESSAGES &&
    a.messages.every(m=>m && typeof m.text==="string" && m.text.length<=500 && Number.isFinite(m.at) && Math.abs(m.at)<8.64e15);

  function load() {
    owner=ownerKey();
    entries=memory.get(key()) || [];
    volatile=memory.has(key());
    if (volatile) return;
    try {
      const raw=localStorage.getItem(key());
      if (raw) {
        const saved=JSON.parse(raw);
        if (Array.isArray(saved)) entries=saved.filter(valid);
      }
    } catch { volatile=true; }
  }

  function store() {
    try {
      localStorage.setItem(key(),JSON.stringify(entries));
      memory.delete(key());
      volatile=false;
    } catch {
      memory.set(key(),entries);
      volatile=true;
    }
  }

  function joined(a) {
    if (owner!==ownerKey()) load();
    return entries.some(e=>same(e,a));
  }

  function sync() {
    document.querySelectorAll(".chat-link").forEach(button=>{
      const a={id:Number(button.dataset.chatId),date:button.dataset.date,time:button.dataset.time};
      button.querySelector("span").textContent=joined(a) ? "Открыть чат" : "Присоединиться к чату";
    });
    $("#chat-mode").textContent = volatile
      ? "Учебный чат. Хранилище недоступно, сообщения останутся до перезагрузки."
      : "Учебный чат. Сообщения видны только в этом браузере и не отправляются другим людям.";
  }

  function info(a) {
    const day = new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long"}).format(new Date(a.date+"T12:00:00"));
    return '<img alt="" width="54" height="54" src="'+GoodokProduct.image(a)+'"><span><strong>'+escape(a.title)+'</strong><small>'+
      day+" · "+a.time+" мск · "+escape(a.metro ? "м. "+a.metro : "Онлайн")+'</small></span>';
  }

  function open() {
    load();
    sync();
    if (!dialog.open) dialog.showModal();
  }

  function openList() {
    open();
    selected=null;
    $("#chat-title").textContent="Чаты";
    $("#chat-back").hidden=room.hidden=true;
    list.hidden=false;
    list.replaceChildren();
    function section(title,items) {
      if (!items.length) return;
      const heading=document.createElement("h3");
      heading.textContent=title;
      list.append(heading);
      for (const a of items) {
        const button=document.createElement("button");
        button.className="chat-row";
        button.type="button";
        button.dataset.room=a.id;
        button.innerHTML=info(a);
        button.onclick=()=>openRoom(a);
        list.append(button);
      }
    }
    const mine=entries.map(e=>({...activities.find(a=>a.id===e.id),date:e.date,time:e.time}));
    section("Мои чаты",mine.sort(byDate));
    section(mine.length ? "Другие занятия" : "Выбери занятие",activities.filter(a=>!joined(a)).sort(byDate));
    list.scrollTop=0;
    $("#chat-close").focus();
  }

  function bubble(author, text, mine=false) {
    const item=document.createElement("div");
    item.className=mine ? "chat-message mine" : "chat-message";
    const by=document.createElement("strong");
    by.textContent=author;
    const body=document.createElement("p");
    body.textContent=text;
    item.append(by,body);
    log.append(item);
  }

  function validate() {
    $("#chat-send").disabled = !field.value.trim() || field.value.length>500;
    $("#chat-limit").textContent=field.value.length+" / 500";
  }

  function renderRoom() {
    sync();
    const entry=entries.find(e=>same(e,selected));
    $("#chat-welcome").hidden=!!entry;
    $("#chat-compose").hidden=!entry;
    $("#chat-leave").hidden=false;
    $("#chat-confirm").hidden=true;
    log.replaceChildren();
    const metro=activities.find(a=>a.id===selected.id)?.metro;
    const demo=samples[selected.id] || (metro
      ? ["Кто тоже едет на метро?", "Я! Давайте встретимся на станции «" + metro + "» за 15 минут до занятия."]
      : ["Привет! Кто идёт на занятие впервые?","Я! Давай знакомиться."]);
    demo.forEach((text,i)=>bubble(names[(selected.id*3+i)%names.length]+" · демо",text));
    if (entry) {
      const fmt=new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
      for (const message of entry.messages) bubble("Вы · "+fmt.format(message.at),message.text,true);
    }
    validate();
    log.scrollTop=log.scrollHeight;
  }

  function openRoom(a) {
    open();
    selected={id:a.id,date:a.date,time:a.time};
    list.hidden=true;
    room.hidden=$("#chat-back").hidden=false;
    $("#chat-title").textContent="Чат занятия";
    $("#chat-event").innerHTML=info(a);
    field.value="";
    renderRoom();
    $("#chat-close").focus();
  }

  function close() {
    if (dialog.open) dialog.close();
    selected=null;
    field.value="";
    list.replaceChildren();
    log.replaceChildren();
  }

  function send() {
    const text=field.value.trim();
    if (!selected || !text || field.value.length>500 || owner!==ownerKey()) return;
    load();
    const entry=entries.find(e=>same(e,selected));
    if (!entry) { renderRoom(); return; }
    entry.messages.push({text,at:Date.now()});
    entry.messages=entry.messages.slice(-MAX_MESSAGES);
    store();
    field.value="";
    renderRoom();
    field.focus();
  }

  $("#chat-join").onclick=()=>{
    if (!selected || owner!==ownerKey()) return;
    load();
    if (!joined(selected)) entries.push({...selected,messages:[]});
    store();
    renderRoom();
    field.focus();
  };
  $("#chat-leave").onclick=()=>{
    $("#chat-leave").hidden=true;
    $("#chat-confirm").hidden=false;
    $("#chat-stay").focus();
  };
  $("#chat-stay").onclick=()=>{
    $("#chat-leave").hidden=false;
    $("#chat-confirm").hidden=true;
    field.focus();
  };
  $("#chat-remove").onclick=()=>{
    if (!selected || owner!==ownerKey()) return;
    load();
    entries=entries.filter(e=>!same(e,selected));
    store();
    field.value="";
    renderRoom();
    $("#chat-join").focus();
  };
  field.oninput=validate;
  field.onkeydown=event=>{
    if (event.key==="Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      send();
    }
  };
  $("#chat-send").onclick=send;
  $("#chat-back").onclick=openList;
  $("#chat-close").onclick=close;
  dialog.addEventListener("cancel", event=>{event.preventDefault();close();});
  $("#chat-hub").onclick=openList;
  $("#chat-hub").hidden=false;
  document.addEventListener("click",event=>{
    const button=event.target.closest(".chat-link");
    if (!button) return;
    const a=activities.find(item=>item.id===Number(button.dataset.chatId));
    if (a) openRoom({...a,date:button.dataset.date,time:button.dataset.time});
  });
  window.addEventListener("storage", event=>{
    if (event.key && event.key!==key()) return;
    load();
    if (dialog.open && selected) renderRoom();
    else if (dialog.open) openList();
    else sync();
  });
  function openLinkedRoom() {
    if (new URLSearchParams(location.search).get("view") !== "chat") return;
    const link=$("#detail-body > .product-detail > .card .chat-link");
    if (detailId(route()) !== null && link && !dialog.open) link.click();
  }
  window.goodokChats={joined,close,openLinkedRoom};
  load();
  sync();
  document.documentElement.classList.add("chats-ready");
})();
