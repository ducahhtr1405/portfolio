/* ==========================================================
   Persona 3 Reload–style portfolio menu — logic
   Điều khiển: W/A/S/D hoặc phím mũi tên để di chuyển,
   Space/Enter để vào, C/Esc/Backspace để quay lại, hoặc dùng chuột.
   ========================================================== */
(() => {
  "use strict";

  const D = window.PORTFOLIO;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const app = $("#app");
  const menuList = $(".menu__list");
  const pagesWrap = $(".pages");
  const pagesEl = $(".pages__list");
  const catVideo = $(".pages__video");
  const hudTitle = $(".hud__title");
  const hudSub = $(".hud__sub");
  const backLabel = $(".key__back");

  const state = {
    mode: "intro",      // intro | menu | page
    sel: 0,             // mục menu đang chọn
    rows: {},           // dòng đang chọn trong từng trang
    busy: false,
  };

  let menuItems = [];
  const pageCache = new Map();
  let selectRaf = 0;
  let enterRaf = 0;
  let swapRaf = 0;
  let transitionTimers = [];

  function clearTransitionTimers() {
    transitionTimers.forEach(clearTimeout);
    transitionTimers = [];
  }


  /* ---------------- Âm thanh ---------------- */
  const soundBtn = $(".sound");
  const bgm = new Audio("assets/colors_your_night.mp3");
  bgm.loop = true;
  bgm.preload = "auto";
  bgm.volume = 0;
  const BGM_VOL = 0.45;
  let muted = localStorage.getItem("p3-muted") === "1";
  let actx = null;
  let fadeRaf = 0;

  function fadeTo(target, ms, done) {
    cancelAnimationFrame(fadeRaf);
    const from = bgm.volume;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      bgm.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k < 1) fadeRaf = requestAnimationFrame(step);
      else if (done) done();
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function playBgm() {
    const p = bgm.play();
    if (p && p.then) {
      p.then(() => fadeTo(BGM_VOL, 1200)).catch(() => {});
    }
  }

  function applyMuteUi() {
    soundBtn.classList.toggle("is-muted", muted);
    soundBtn.setAttribute("aria-pressed", String(!muted));
  }

  function setMuted(v) {
    muted = v;
    localStorage.setItem("p3-muted", v ? "1" : "0");
    applyMuteUi();
    if (v) fadeTo(0, 300, () => bgm.pause());
    else playBgm();
  }

  function unlockAudio() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
    } catch (e) { actx = null; }
    if (!muted && bgm.paused) playBgm();
  }

  // Tiếng "ting" chọn mục: phân tích từ menu.mp4 — âm cơ bản ~1.72 kHz + hoà âm 2x/4x/5x/8x, rất ngắn
  const PARTIALS = [[1, 1], [2, 0.5], [4, 0.22], [5, 0.16], [8, 0.06]];
  function tone(f, dur, vol, delay = 0) {
    const t = actx.currentTime + delay;
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(actx.destination);
    PARTIALS.forEach(([m, a]) => {
      const o = actx.createOscillator();
      const pg = actx.createGain();
      o.type = "sine";
      o.frequency.value = f * m;
      pg.gain.value = a;
      o.connect(pg).connect(g);
      o.start(t);
      o.stop(t + dur + 0.02);
    });
  }
  function whoosh() {
    const len = Math.floor(actx.sampleRate * 0.55);
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = actx.createBufferSource();
    src.buffer = buf;
    const bp = actx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.1;
    const t = actx.currentTime;
    bp.frequency.setValueAtTime(260, t);
    bp.frequency.exponentialRampToValueAtTime(5200, t + 0.45);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
    src.connect(bp).connect(g).connect(actx.destination);
    src.start(t);
    src.stop(t + 0.56);
  }
  function sfx(name) {
    if (muted || !actx || actx.state !== "running") return;
    if (name === "enter") {
      whoosh();
      tone(1290, 0.28, 0.06);
      tone(1720, 0.34, 0.06, 0.07);
      tone(2580, 0.55, 0.07, 0.14);
      return;
    }
    if (name === "move") tone(1720, 0.11, 0.07);
    else if (name === "confirm") { tone(1720, 0.09, 0.07); tone(2580, 0.18, 0.07, 0.07); }
    else if (name === "back") { tone(1290, 0.09, 0.07); tone(860, 0.16, 0.06, 0.06); }
  }
  applyMuteUi();
  if (!muted) playBgm();   // thử tự phát ngay khi vào web (nếu trình duyệt cho phép)
  window.addEventListener("load", () => { if (!muted && bgm.paused) playBgm(); });
  ["mousemove", "wheel", "scroll"].forEach((ev) => document.addEventListener(ev, () => { if (!muted && bgm.paused) playBgm(); }, { passive: true, once: true }));
  ["pointerdown", "keydown", "touchstart", "click"].forEach((ev) => document.addEventListener(ev, unlockAudio, { capture: true }));
  soundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    unlockAudio();
    setMuted(!muted);
    soundBtn.blur();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === "m" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) setMuted(!muted);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) bgm.pause();
    else if (!muted) playBgm();
  });
  /* ---------------- Render ---------------- */
  // Độ lệch ngang bám sát mép phải nhân vật trên nền xanh và góc xòe quạt như menu.mp4
  const OFFSETS = ["0.5em", "0.15em", "-0.35em", "-0.7em", "-0.45em", "-0.15em"];
  const ROTS = ["-3deg", "-1deg", "1deg", "3deg", "4.5deg", "6deg"];
  const SKEWS = ["-15deg", "-24deg", "-9deg", "-27deg", "-12deg", "-21deg"];
  const TIPS = ["67%", "71%", "64%", "69%", "65%", "72%"];
  const SCALES = [".74", ".8", ".7", ".78", ".72", ".76"];

  function renderMenu() {
    menuList.innerHTML = D.menu.map((m, i) => `
      <li class="menu__item" role="menuitem" data-index="${i}" style="--x:${OFFSETS[i % OFFSETS.length]};--rot:${ROTS[i % ROTS.length]};--sk:${SKEWS[i % SKEWS.length]};--sc:${SCALES[i % SCALES.length]};--tip:${TIPS[i % TIPS.length]};--i:${i}">
        <span class="menu__text"><span class="menu__hl" aria-hidden="true"><span class="menu__redclip"><span class="menu__red">${esc(m.label)}</span></span></span>${esc(m.label)}</span>
      </li>`).join("");
    menuItems = $$(".menu__item", menuList);
  }

  function renderChrome() {
    const parts = String(D.name).trim().split(/\s+/);
    const last = parts.length > 1 ? parts.pop() : "";
    $(".name-vertical").innerHTML = `${esc(parts.join(" "))}${last ? ` <span>${esc(last)}</span>` : ""}`;
    $(".wallet__value").textContent = D.wallet?.value ?? "";
    $(".wallet__label").textContent = D.wallet?.label ?? "";
  }

  const anim = (type, d) => `data-anim="${type}" style="--d:${d}"`;

  function equipPage(id, title, data) {
    return `
      <section class="page eq" data-page="${id}" aria-label="${esc(title)}">
        <div class="eq__navy" ${anim("left", 0)}></div>
        <div class="eq__white" ${anim("spin", 1)}></div>
        <div class="ghost" ${anim("up", 4)}>${esc(title)}</div>
        <div class="eq__head" ${anim("left", 2)}>
          <div class="eq__tag"><span>${esc(data.tag)}</span></div>
          <div class="eq__name">${esc(D.name)}</div>
        </div>
        <ul class="eq__list">
          ${data.rows.map((r, i) => `
            <li class="eq__row" data-row="${i}" ${anim("left", 3 + i)}>
              <span class="eq__label">${esc(r.label)}</span>
              <div class="eq__body">
                <span class="eq__icon"></span>
                <span class="eq__value">${esc(r.value)}</span>
                ${r.stat ? `<span class="eq__stat">${esc(r.stat)}</span>` : ""}
              </div>
            </li>`).join("")}
        </ul>
        <div class="eq__info" ${anim("up", 6 + data.rows.length)}>
          <span class="eq__pill">${esc(data.info.effect)}</span>
          <span>${esc(data.info.text)}</span>
        </div>
      </section>`;
  }

  function partyPage(id, title, items, kind) {
    const rows = items.map((it, i) => {
      const isSkill = kind === "skills";
      const name = isSkill ? it.name : it.title;
      const tag = isSkill ? it.group : (i === 0 ? "NEW" : "");
      const color = isSkill ? it.color : ["#2bd1ff", "#e23cc4", "#2f62ff", "#e32a3c", "#f4d23a", "#ff8a2b"][i % 6];
      const stats = isSkill
        ? `<span class="pt__stat pt__stat--a"><small>EXP</small>${esc(it.exp)}</span>
           <span class="pt__stat pt__stat--b"><small>YRS</small>${esc(it.years)}</span>`
        : `<span class="pt__stat pt__stat--a"><small>YEAR</small>${esc(it.year)}</span>`;
      return `
        <li class="pt__row" data-row="${i}" ${anim("left", 1 + i)}>
          <div class="pt__portrait" style="--c:${esc(color)}"></div>
          ${tag ? `<span class="pt__tag">${esc(tag)}</span>` : ""}
          <div class="pt__bar">
            <span class="pt__name">${esc(name)}</span>
            ${isSkill ? `<span class="pt__lv">Lv <b>${esc(it.level)}</b></span>` : ""}
            <span class="pt__stats">${stats}</span>
          </div>
        </li>`;
    }).join("");

    return `
      <section class="page pt" data-page="${id}" data-kind="${kind}" aria-label="${esc(title)}">
        <div class="ghost" ${anim("left", 0)}>${esc(title)}</div>
        <ul class="pt__list">${rows}</ul>
        <div class="pt__detail" ${anim("right", 3)}>
          <div class="pt__card"></div>
        </div>
        <div class="pt__cost" ${anim("right", 5)}>
          <span class="pt__cost-label">${kind === "skills" ? "LEVEL" : "YEAR"}</span>
          <span class="pt__cost-val"></span>
        </div>
      </section>`;
  }

  function renderPages() {
    const title = (id) => D.menu.find((m) => m.id === id)?.label ?? id.toUpperCase();
    const html = D.menu.map((m) => {
      switch (m.id) {
        case "about":    return equipPage("about", "ABOUT", D.about);
        case "contact":  return equipPage("contact", "CONTACT", D.contact);
        case "skills":   return partyPage("skills", title("skills"), D.skills, "skills");
        case "projects": return partyPage("projects", title("projects"), D.projects, "projects");
        default:         return "";
      }
    }).join("");
    pagesEl.innerHTML = html;
    pageCache.clear();
    $$(".page", pagesEl).forEach((page) => {
      const id = page.dataset.page;
      const rows = $$("[data-row]", page);
      const card = $(".pt__card", page);
      const cost = $(".pt__cost-val", page);
      pageCache.set(id, { page, rows, card, cost, renderedRow: -1 });
      state.rows[id] = 0;
      if (rows.length) rows[0].classList.add("is-selected");
      if (page.dataset.kind) renderDetail(page, 0, false);
    });
  }

  function renderDetail(page, i, animate = true) {
    const kind = page.dataset.kind;
    if (!kind) return;
    const entry = pageCache.get(page.dataset.page);
    const card = entry?.card ?? $(".pt__card", page);
    const cost = entry?.cost ?? $(".pt__cost-val", page);
    if (entry && entry.renderedRow === i) return;
    if (entry) entry.renderedRow = i;

    if (kind === "skills") {
      const s = D.skills[i];
      card.innerHTML = `
        <div class="pt__card-head">
          <h3 class="pt__card-title">${esc(s.name)}</h3>
          <span class="pt__card-meta">${esc(s.group || "SKILL")}</span>
        </div>
        <ul class="pt__lines">${s.detail.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>`;
      cost.innerHTML = `${esc(s.level)}<small>LV</small>`;
    } else {
      const p = D.projects[i];
      card.innerHTML = `
        <div class="pt__card-head">
          <h3 class="pt__card-title">${esc(p.title)}</h3>
          <span class="pt__card-meta">${esc(p.year)}</span>
        </div>
        <div class="pt__media">IMAGE / VIDEO</div>
        <div class="pt__chips">${p.tags.map((t) => `<span class="pt__chip">${esc(t)}</span>`).join("")}</div>
        <p class="pt__text">${esc(p.desc)}</p>`;
      cost.innerHTML = `${esc(p.year)}`;
    }

    if (!animate) return;
    if (swapRaf) cancelAnimationFrame(swapRaf);
    card.classList.remove("is-swap");
    swapRaf = requestAnimationFrame(() => {
      swapRaf = 0;
      card.classList.add("is-swap");
    });
  }

  /* ---------------- Background video ---------------- */
  const REVEAL_AT = 1.85;   // giây — lúc menu bắt đầu hiện trong intro
  const introVideo = $(".bg__video--intro");
  const loopVideo = $(".bg__video--loop");
  const XFADE_LEAD = 0.07;  // giây — bật vòng lặp sớm trước khi intro hết
  const XFADE_MS = 90;
  let loopStarted = false;
  let pendingPlay = false;
  let introHidden = false;
  let catWarmed = false;

  function hideIntro() {
    if (introHidden) return;
    introHidden = true;
    introVideo.classList.add("is-hidden");
    introVideo.pause();
  }

  function warmCatVideo() {
    if (catWarmed || state.mode === "page") return;
    const p = catVideo.play();
    if (!p || typeof p.then !== "function") return;
    p.then(() => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(fallback);
        if (state.mode !== "page") catVideo.pause();
        catWarmed = true;
      };
      const fallback = setTimeout(finish, 150);
      if (typeof catVideo.requestVideoFrameCallback === "function") {
        catVideo.requestVideoFrameCallback(finish);
      } else {
        requestAnimationFrame(finish);
      }
    }).catch(() => {});
  }

  function startLoop() {
    if (loopStarted) return;
    loopStarted = true;
    loopVideo.loop = true;

    const p = loopVideo.play();
    let fading = false;
    // Cross-fade ngắn: vòng lặp đã chạy sẵn bên dưới nên không bị khựng khi đổi video
    const done = () => {
      clearTimeout(fallbackTimer);
      if (fading) return;
      fading = true;
      introVideo.classList.add("is-fading");
      setTimeout(hideIntro, XFADE_MS + 60);
      setTimeout(warmCatVideo, 1500);   // tránh giải mã thêm video lúc đang chuyển cảnh
    };
    const fallbackTimer = setTimeout(done, 160);

    if (typeof loopVideo.requestVideoFrameCallback === "function") {
      loopVideo.requestVideoFrameCallback(done);
    } else {
      requestAnimationFrame(() => requestAnimationFrame(done));
    }

    if (p && typeof p.catch === "function") {
      p.catch(() => {
        pendingPlay = true;
        done();
        reveal();
      });
    }
  }

  function resumeOnInteraction() {
    if (!pendingPlay) return;
    const target = state.mode === "page" ? catVideo : (loopStarted ? loopVideo : introVideo);
    target.play().then(() => {
      pendingPlay = false;
      if (state.mode === "page") catWarmed = true;
    }).catch(() => {});
  }

  function setupVideo() {
    function watchIntro() {
      if (loopStarted || state.mode === "page") return;
      if (state.mode === "intro" && introVideo.currentTime >= REVEAL_AT) reveal();
      if (introVideo.duration && introVideo.currentTime >= introVideo.duration - XFADE_LEAD) {
        startLoop();
        return;
      }
      requestAnimationFrame(watchIntro);
    }

    introVideo.addEventListener("ended", () => startLoop());
    introVideo.addEventListener("error", () => {
      startLoop();
      reveal();
    });

    loopVideo.load();
    // Làm nóng bộ giải mã vòng lặp (chạy thử rồi dừng ở frame 0) để lúc chuyển không bị khựng
    loopVideo.addEventListener("canplaythrough", () => {
      if (loopStarted) return;
      const w = loopVideo.play();
      if (w && w.then) w.then(() => { if (!loopStarted) { loopVideo.pause(); loopVideo.currentTime = 0; } }).catch(() => {});
    }, { once: true });
    const p = introVideo.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        pendingPlay = true;
        startLoop();
        reveal();
      });
    }

    catVideo.addEventListener("loadeddata", () => {
      if (loopStarted) warmCatVideo();
    }, { once: true });

    requestAnimationFrame(watchIntro);
    document.addEventListener("pointerdown", resumeOnInteraction, { once: true });
    document.addEventListener("keydown", resumeOnInteraction, { once: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      if (state.mode !== "page" && loopStarted && loopVideo.paused) loopVideo.play().catch(() => {});
      if (state.mode === "page" && catVideo.paused) catVideo.play().catch(() => {});
    });

    setTimeout(reveal, 3200); // dự phòng
  }

  /* ---------------- Bubbles ---------------- */
  function spawnBubbles(n = 18) {
    const host = $(".bubbles");
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const b = document.createElement("span");
      const size = 6 + Math.random() * 22;
      b.className = "bubble";
      b.style.cssText = `
        left:${Math.random() * 100}%;
        width:${size}px;height:${size}px;
        animation-duration:${8 + Math.random() * 10}s;
        animation-delay:${-Math.random() * 16}s;
        --drift:${(Math.random() * 2 - 1) * 60}px;`;
      frag.appendChild(b);
    }
    host.appendChild(frag);
  }

  /* ---------------- Intro ---------------- */
  function reveal() {
    if (state.mode !== "intro") return;
    state.mode = "menu";
    app.classList.remove("is-intro");
    select(state.sel, { silent: true });
    updateHud();

    // Mở thẳng trang nếu URL có #about, #skills...
    const hash = location.hash.slice(1);
    const idx = D.menu.findIndex((m) => m.id === hash);
    if (idx >= 0) setTimeout(() => { select(idx, { silent: true }); enterPage(); }, 700);
  }

  function skipIntro() {
    startLoop();
    reveal();
  }

  /* ---------------- Menu ---------------- */
  function warmPage(id) {
    if (state.mode !== "menu" || state.busy) return;
    pageCache.forEach((entry, key) => {
      entry.page.classList.toggle("is-warm", key === id && !entry.page.classList.contains("is-active"));
    });
  }

  function select(i, { silent = false } = {}) {
    const n = D.menu.length;
    i = (i + n) % n;
    const changed = i !== state.sel;
    state.sel = i;
    if (changed && !silent && state.mode === "menu") sfx("move");
    if (selectRaf) {
      cancelAnimationFrame(selectRaf);
      selectRaf = 0;
    }
    menuItems.forEach((el, k) => {
      if (k === i) {
        if (el.classList.contains("is-selected")) {
          // reset animation để "punch" lại mà không gây forced reflow
          el.classList.remove("is-selected");
          selectRaf = requestAnimationFrame(() => {
            selectRaf = 0;
            if (state.sel === i) el.classList.add("is-selected");
          });
        } else {
          el.classList.add("is-selected");
        }
      } else if (el.classList.contains("is-selected")) {
        el.classList.remove("is-selected");
      }
    });
    warmPage(D.menu[i]?.id);
    updateHud();
  }

  function currentPage() {
    const id = D.menu[state.sel]?.id;
    return pageCache.get(id)?.page ?? $(`.page[data-page="${id}"]`, pagesEl);
  }

  function enterPage() {
    if (state.busy || state.mode !== "menu") return;
    const page = currentPage();
    if (!page) return;
    state.busy = true;
    hoverArmed = false;
    sfx("confirm");
    clearTransitionTimers();
    if (enterRaf) {
      cancelAnimationFrame(enterRaf);
      enterRaf = 0;
    }

    // Tạm dừng video nền menu ngay để không giải mã hai video cùng lúc
    if (loopStarted) loopVideo.pause();
    else introVideo.pause();

    state.mode = "page";
    if (!catWarmed) {
      catWarmed = true;
      catVideo.play().catch(() => {});
    }
    app.classList.add("is-page");
    pagesWrap.classList.add("is-open");
    selectRow(state.rows[page.dataset.page] ?? 0, true, false);
    updateHud();

    // Tách việc kích hoạt nội dung trang sang frame kế tiếp để tránh dồn rasterize cùng lúc với fade-in
    enterRaf = requestAnimationFrame(() => {
      enterRaf = 0;
      if (state.mode === "page") {
        page.classList.remove("is-warm");
        page.classList.add("is-active");
      }
    });

    transitionTimers.push(
      setTimeout(() => {
        if (state.mode !== "page") return;
        if (catVideo.paused) catVideo.play().catch(() => {});
        history.replaceState(null, "", `#${page.dataset.page}`);
      }, 240),
      setTimeout(() => {
        state.busy = false;
      }, 320)
    );
  }

  function back() {
    if (state.busy || state.mode !== "page") return;
    const page = currentPage();
    state.busy = true;
    state.mode = "menu";
    hoverArmed = false;
    sfx("back");
    clearTransitionTimers();
    if (enterRaf) {
      cancelAnimationFrame(enterRaf);
      enterRaf = 0;
    }

    // Dừng video category ngay để toàn bộ GPU tập trung cho hiệu ứng quay lại menu
    catVideo.pause();
    pagesWrap.classList.remove("is-open");
    if (page) page.classList.remove("is-active");
    app.classList.remove("is-page");
    updateHud();

    transitionTimers.push(
      setTimeout(() => {
        if (state.mode === "menu") select(state.sel, { silent: true });
      }, 90),
      setTimeout(() => {
        if (state.mode !== "page") {
          history.replaceState(null, "", location.pathname + location.search);
          if (loopStarted) loopVideo.play().catch(() => {});
          else startLoop();
        }
        state.busy = false;
        warmPage(D.menu[state.sel]?.id);
      }, 260)
    );
  }

  /* ---------------- In-page rows ---------------- */
  function selectRow(i, force = false, animate = true) {
    const page = currentPage();
    if (!page) return;
    const id = page.dataset.page;
    const rows = pageCache.get(id)?.rows ?? $$("[data-row]", page);
    if (!rows.length) return;
    i = (i + rows.length) % rows.length;
    if (!force && i === state.rows[id]) return;
    state.rows[id] = i;
    if (animate) sfx("move");
    rows.forEach((el, k) => el.classList.toggle("is-selected", k === i));
    renderDetail(page, i, animate);
  }

  function confirmRow() {
    const page = currentPage();
    const id = page?.dataset.page;
    const i = state.rows[id] ?? 0;
    let href = "";
    if (id === "about") href = D.about.rows[i]?.href;
    if (id === "contact") href = D.contact.rows[i]?.href;
    if (id === "projects") href = D.projects[i]?.link;
    if (href) window.open(href, "_blank", "noopener");
  }

  /* ---------------- HUD ---------------- */
  function updateHud() {
    const m = D.menu[state.sel];
    const isPage = state.mode === "page";
    const title = isPage ? m.guide : m.desc;
    const sub = isPage ? "Guide" : "Command";
    const backText = isPage ? "Back" : "Close";
    if (hudTitle.textContent !== title) hudTitle.textContent = title;
    if (hudSub.textContent !== sub) hudSub.textContent = sub;
    if (backLabel.textContent !== backText) backLabel.textContent = backText;
  }

  /* ---------------- Input ---------------- */
  const PREV = ["w", "a", "arrowup", "arrowleft"];
  const NEXT = ["s", "d", "arrowdown", "arrowright"];
  const OK = [" ", "enter"];
  const BACK = ["c", "escape", "backspace"];
  let lastMove = 0;

  function move(dir) {
    const now = performance.now();
    if (now - lastMove < 85) return;
    lastMove = now;
    if (state.mode === "menu") select(state.sel + dir);
    else if (state.mode === "page") selectRow((state.rows[currentPage().dataset.page] ?? 0) + dir);
  }

  function confirm() {
    if (state.mode === "menu") enterPage();
    else if (state.mode === "page") confirmRow();
  }

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const known = [...PREV, ...NEXT, ...OK, ...BACK].includes(k);
    if (known) e.preventDefault();
    if (state.mode === "intro") { if (known) skipIntro(); return; }
    if (PREV.includes(k)) move(-1);
    else if (NEXT.includes(k)) move(1);
    else if (OK.includes(k) && !e.repeat) confirm();
    else if (BACK.includes(k) && !e.repeat) back();
  });

  // Chỉ cho hover đổi lựa chọn khi chuột THỰC SỰ di chuyển (tránh chuột đứng yên bị bố cục dịch dưới con trỏ)
  let hoverArmed = true;
  document.addEventListener("mousemove", (e) => { if (e.movementX || e.movementY) hoverArmed = true; }, { passive: true });
  document.addEventListener("keydown", () => { hoverArmed = false; }, true);
  document.addEventListener("pointerdown", () => { hoverArmed = true; }, true);

  // Chuột — menu
  menuList.addEventListener("mouseover", (e) => {
    if (!hoverArmed) return;
    const li = e.target.closest(".menu__item");
    if (!li || state.mode !== "menu") return;
    const i = +li.dataset.index;
    if (i !== state.sel) select(i);
  });
  menuList.addEventListener("click", (e) => {
    const li = e.target.closest(".menu__item");
    if (!li || state.mode !== "menu") return;
    const i = +li.dataset.index;
    if (i !== state.sel) select(i, { silent: true });
    enterPage();
  });

  // Chuột — dòng trong trang
  pagesEl.addEventListener("mouseover", (e) => {
    if (!hoverArmed) return;
    const row = e.target.closest("[data-row]");
    if (row && state.mode === "page") selectRow(+row.dataset.row);
  });
  pagesEl.addEventListener("click", (e) => {
    const row = e.target.closest("[data-row]");
    if (row && state.mode === "page") { selectRow(+row.dataset.row); confirmRow(); }
  });

  // Nút HUD
  $(".hud__keys").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    if (state.mode === "intro") return skipIntro();
    if (btn.dataset.action === "confirm") confirm();
    else back();
  });

  // Chuột phải = quay lại; click khi intro = bỏ qua
  document.addEventListener("contextmenu", (e) => {
    if (state.mode === "page") { e.preventDefault(); back(); }
  });
  app.addEventListener("click", () => { if (state.mode === "intro") skipIntro(); });

  /* ---------------- Boot ---------------- */
  renderChrome();
  renderMenu();
  renderPages();
  spawnBubbles();
  updateHud();
  // Màn hình nhấn để vào: cần 1 thao tác của người dùng thì trình duyệt mới cho phát nhạc
  const gate = document.getElementById("start");
  const gateName = gate && gate.querySelector(".start__name");
  if (gateName) gateName.textContent = String(D.name).toUpperCase();
  let gateOpen = false;
  function openGate(e) {
    if (gateOpen) return;
    gateOpen = true;
    if (e) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
    unlockAudio();
    const playEnter = () => sfx("enter");
    if (actx && actx.state !== "running") actx.resume().then(playEnter).catch(() => {}); else playEnter();
    gate.classList.add("is-leaving");
    setTimeout(() => gate.remove(), 650);
    setupVideo();
  }
  if (gate) {
    gate.addEventListener("click", openGate);
    document.addEventListener("keydown", (e) => {
      if (gateOpen || e.ctrlKey || e.metaKey || e.altKey || ["Shift", "Control", "Alt", "Meta", "Tab"].includes(e.key)) return;
      openGate(e);
    }, true);
  } else {
    setupVideo();
  }
})();
