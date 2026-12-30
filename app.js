/* ============================================================
   منطق التطبيق — كل جزء معزول في try/catch
   أي خطأ في جزء ما يوقفش الصفحة ولا يمنع الدخول أو التنقل.
   التنقل نفسه بالهاش (:target) وشغال من غير جافاسكريبت خالص.
   ============================================================ */
(function () {
  "use strict";

  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  var C = safe(function () { return window.CONFIG || {}; }) || {};
  function $(s, r) { return safe(function () { return (r || document).querySelector(s); }); }
  function $$(s, r) { return safe(function () { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }) || []; }
  function txt(sel, t) { var el = $(sel); if (el) { el.textContent = t; } }

  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function dayIndex(d) { return Math.floor((startOfDay(d) - new Date(1970, 0, 1)) / 86400000); }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function pad(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function mmss(sec) {
    if (!isFinite(sec) || sec < 0) { sec = 0; }
    return Math.floor(sec / 60) + ":" + two(Math.floor(sec % 60));
  }
  function fmtDate(d) {
    return safe(function () {
      return new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" }).format(d);
    }) || d.toDateString();
  }

  /* ---------- غبار ذهبي (رسمة ثابتة، من غير أي حلقة رسم) ---------- */
  safe(function () {
    var cv = $("#dust");
    if (!cv || !cv.getContext) { return; }
    var ctx = cv.getContext("2d"), parts = [], w = 0, h = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      w = cv.clientWidth || window.innerWidth;
      h = cv.clientHeight || window.innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function build() {
      var n = Math.round(Math.min(42, Math.max(18, w * h / 14000)));
      parts = [];
      for (var i = 0; i < n; i++) {
        parts.push({
          x: Math.random() * w, y: Math.random() * h,
          r: 0.5 + Math.random() * 1.7,
          a: 0.12 + Math.random() * 0.42
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        ctx.beginPath();
        ctx.fillStyle = "rgba(233,201,126," + p.a.toFixed(3) + ")";
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    resize(); build(); draw();
    window.addEventListener("resize", function () { safe(function () { resize(); build(); draw(); }); });
  });

  /* ---------- العدّاد ---------- */
  function paintCounter() {
    safe(function () {
      var since = C.sinceDate ? new Date(C.sinceDate + "T00:00:00") : null;
      var days = 0;
      if (since && !isNaN(since.getTime())) {
        days = Math.floor((startOfDay(new Date()) - startOfDay(since)) / 86400000);
        if (days < 0) { days = 0; }
      }
      txt("#dayCount", String(days));
      txt("#sinceLabel", C.sinceLabel || "");
    });
  }

  /* ---------- رسالة اليوم ---------- */
  var msgs = (C.dailyMessages && C.dailyMessages.length) ? C.dailyMessages : null;
  function paintDaily() {
    safe(function () {
      if (msgs) {
        var i = ((dayIndex(new Date()) % msgs.length) + msgs.length) % msgs.length;
        txt("#homeDaily", msgs[i]);
        txt("#dailyFull", msgs[i]);
      }
      var d = fmtDate(new Date());
      txt("#homeDate", d);
      txt("#dailyDayLabel", d);
    });
  }

  /* ---------- التنقل: الهاش هو المسؤول، إحنا بس بنكمّل ---------- */
  var titles = { home: C.herName || "", daily: "رسالة النهاردة", memories: "ذكرياتنا", song: "أغنية", newyear: "رأس السنة" };
  function route() {
    safe(function () {
      var h = String(location.hash || "").replace("#", "") || "home";
      if (h === "app") { h = "home"; }
      if (!titles[h]) { return; }
      var t = titles[h];
      txt("#pageTitle", (t === C.herName || !t) ? (C.herName || "") : t);
      $$(".tab").forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("data-go") === h); });
      safe(function () { window.scrollTo(0, 0); });
      if (h === "newyear") { startCountdown(); }
    });
  }
  window.addEventListener("hashchange", route);
  safe(function () {
    $$(".tab").forEach(function (a) {
      a.addEventListener("click", function () {
        safe(function () { txt("#pageTitle", titles[a.getAttribute("data-go")] || ""); });
      });
    });
  });

  /* ---------- الذكريات ---------- */
  function openLightbox(file, cap) {
    safe(function () {
      var lb = $("#lightbox"), img = $("#lightboxImg");
      if (!lb || !img) { return; }
      img.src = file; img.alt = cap || "";
      txt("#lightboxCap", cap || "");
      lb.hidden = false;
      requestAnimationFrame(function () { safe(function () { lb.classList.add("is-open"); }); });
    });
  }
  function closeLightbox() {
    safe(function () {
      var lb = $("#lightbox");
      if (!lb) { return; }
      lb.classList.remove("is-open");
      setTimeout(function () { safe(function () { lb.hidden = true; }); }, 300);
    });
  }
  safe(function () {
    $$(".memory-card").forEach(function (card) {
      card.addEventListener("click", function () {
        openLightbox(card.getAttribute("data-file"), card.getAttribute("data-cap"));
      });
    });
    var c = $("#lightboxClose");
    if (c) { c.addEventListener("click", closeLightbox); }
    var lb = $("#lightbox");
    if (lb) { lb.addEventListener("click", function (e) { if (e.target && e.target.id === "lightbox") { closeLightbox(); } }); }
  });

  /* ---------- الأغنية ---------- */
  safe(function () {
    var card = $("#songCard"), vinyl = $("#vinyl"), ytWrap = $("#ytWrap"), ytFrame = $("#ytFrame"),
        audio = $("#audio"), fill = $("#progressFill"), tNow = $("#timeNow"), tAll = $("#timeAll"),
        btn = $("#playBtn"), hint = $("#songHint");
    var song = C.song || {};
    var tracks = (song.tracks && song.tracks.length) ? song.tracks
      : (song.youtube ? [{ id: song.youtube, title: song.title || "أغنية", artist: "" }] : []);
    var rows = $$(".yt-item");
    txt("#songTitle", song.title || "أغنية بتاعتنا");

    function playTrack(i) {
      if (!tracks.length || i < 0 || i >= tracks.length) { return; }
      if (ytFrame) { ytFrame.src = "https://www.youtube.com/embed/" + tracks[i].id + "?rel=0&playsinline=1&modestbranding=1&color=white"; }
      for (var k = 0; k < rows.length; k++) { rows[k].classList.toggle("is-active", k === i); }
    }
    function useYoutube() {
      if (!tracks.length) { return; }
      if (card) { card.classList.add("is-yt"); }
      if (ytWrap) { ytWrap.hidden = false; }
      playTrack(0);
      if (hint) { hint.textContent = "الأغاني شغالة من يوتيوب. لما يوصل ملف الصوت هتشتغل أوفلاين."; }
    }
    for (var i = 0; i < rows.length; i++) {
      (function (idx) {
        rows[idx].addEventListener("click", function (e) {
          if (e && e.preventDefault) { e.preventDefault(); }
          playTrack(idx);
        });
      })(i);
    }

    if (song.file && audio) {
      audio.src = song.file;
      audio.addEventListener("error", function () { audio.removeAttribute("src"); useYoutube(); });
      audio.addEventListener("loadedmetadata", function () {
        if (tAll) { tAll.textContent = mmss(audio.duration); }
        if (card) { card.classList.remove("is-off"); }
        if (btn) { btn.disabled = false; }
      });
      if (btn) {
        btn.addEventListener("click", function () {
          safe(function () {
            if (audio.paused) { var pr = audio.play(); if (pr && pr.catch) { pr.catch(function () {}); } }
            else { audio.pause(); }
          });
        });
      }
      audio.addEventListener("play", function () {
        safe(function () {
          if (card) { card.classList.add("is-playing"); }
          if (vinyl) { vinyl.classList.add("is-spinning"); }
          if (btn) { btn.setAttribute("aria-label", "إيقاف"); }
        });
      });
      audio.addEventListener("pause", function () {
        safe(function () {
          if (card) { card.classList.remove("is-playing"); }
          if (vinyl) { vinyl.classList.remove("is-spinning"); }
          if (btn) { btn.setAttribute("aria-label", "تشغيل"); }
        });
      });
      audio.addEventListener("timeupdate", function () {
        safe(function () {
          if (!audio.duration) { return; }
          if (fill) { fill.style.width = ((audio.currentTime / audio.duration) * 100).toFixed(2) + "%"; }
          if (tNow) { tNow.textContent = mmss(audio.currentTime); }
        });
      });
      setTimeout(function () { safe(function () { if (audio.readyState === 0 && audio.error) { useYoutube(); } }); }, 2200);
    } else if (tracks.length) {
      useYoutube();
    }
  });

  /* ---------- كلامي ليكي ---------- */
  safe(function () {
    var parts = C.letter || [], box = $("#readerBody"), reader = $("#reader"),
        count = $("#readerCount"), built = false;
    if (!parts.length || !box || !reader) { return; }
    function esc(t) {
      return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    function build() {
      if (built) { return; }
      built = true;
      var html = "";
      for (var i = 0; i < parts.length; i++) {
        var pt = parts[i];
        html += '<article class="part">' +
                '<span class="part-n">' + pad(pt.n || (i + 1)) + '</span>' +
                '<h3 class="part-t">' + esc(pt.label || "") + '</h3>' +
                '<p class="part-x">' + esc(pt.text || "") + '</p>' +
                '</article>';
      }
      html += '<p class="part-sign">— حمودة</p>';
      box.innerHTML = html;
      if (count) { count.textContent = parts.length + " أجزاء"; }
    }
    function open() {
      safe(function () {
        build();
        reader.hidden = false;
        requestAnimationFrame(function () { safe(function () { reader.classList.add("is-open"); }); });
        box.scrollTop = 0;
      });
    }
    function close() {
      safe(function () {
        reader.classList.remove("is-open");
        setTimeout(function () { safe(function () { reader.hidden = true; }); }, 320);
      });
    }
    var b = $("#openLetter");
    if (b) { b.addEventListener("click", open); }
    var c = $("#readerClose");
    if (c) { c.addEventListener("click", close); }
    window.__openReader = open;
    window.__closeReader = close;
  });

  /* ---------- رأس السنة ---------- */
  var ny = C.newYear || {};
  var target = ny.target ? new Date(ny.target) : null;
  var cdTimer = null, celebrating = false;
  safe(function () {
    if (target && !isNaN(target.getTime())) { txt("#yearNum", String(target.getFullYear())); }
    if (ny.warm) { txt("#nyWarm", ny.warm); }
  });
  function startCountdown() {
    safe(function () {
      if (!target || isNaN(target.getTime()) || cdTimer) { return; }
      tickCountdown();
      cdTimer = setInterval(tickCountdown, 1000);
    });
  }
  function tickCountdown() {
    safe(function () {
      var diff = target - new Date();
      if (diff <= 0) { celebrate(); return; }
      var s = Math.floor(diff / 1000);
      txt("#cdDays", String(Math.floor(s / 86400)));
      txt("#cdHours", two(Math.floor((s % 86400) / 3600)));
      txt("#cdMins", two(Math.floor((s % 3600) / 60)));
      txt("#cdSecs", two(s % 60));
      txt("#nyLabel", ny.sub || "باقي على السنة الجديدة");
    });
  }
  function celebrate() {
    safe(function () {
      if (celebrating) { return; }
      celebrating = true;
      if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
      var cd = $("#countdown"); if (cd) { cd.hidden = true; }
      txt("#nyLabel", "");
      var af = $("#nyAfter"); if (af) { af.hidden = false; }
      txt("#nyAfterTitle", ny.after || "كل سنة وإنتي معايا");
      txt("#nyAfterSub", ny.afterSub || "");
      var c = $(".ny-card"); if (c) { c.classList.add("is-celebrating"); }
      fireworks();
    });
  }
  function fireworks() {
    safe(function () {
      var cv = $("#fireworks");
      if (!cv || !cv.getContext) { return; }
      var ctx = cv.getContext("2d"), w, h, parts = [];
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth || 300; h = cv.clientHeight || 200;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      function burst() {
        var cx = w * (0.2 + Math.random() * 0.6), cy = h * (0.15 + Math.random() * 0.4);
        var n = 26 + Math.floor(Math.random() * 18);
        for (var i = 0; i < n; i++) {
          var a = (Math.PI * 2 * i) / n + Math.random() * 0.3, sp = 1 + Math.random() * 2.6;
          parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 60 + Math.random() * 40, max: 100 });
        }
      }
      burst();
      setInterval(function () { if (parts.length < 400) { burst(); } }, 1100);
      function loop() {
        requestAnimationFrame(loop);
        if (document.hidden) { return; }
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "rgba(8,5,9,0.16)";
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "lighter";
        for (var i = parts.length - 1; i >= 0; i--) {
          var p = parts[i];
          p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.vx *= 0.99; p.life--;
          if (p.life <= 0) { parts.splice(i, 1); continue; }
          ctx.beginPath();
          ctx.fillStyle = "rgba(246,223,161," + Math.max(0, p.life / p.max).toFixed(3) + ")";
          ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      loop();
    });
  }

  /* ---------- افتحي حاجة حلوة ---------- */
  var lines = (C.sweetLines && C.sweetLines.length) ? C.sweetLines : null;
  var lastIdx = -1;
  function pickLine() {
    if (!lines) { return ""; }
    if (lines.length === 1) { return lines[0]; }
    var i = Math.floor(Math.random() * lines.length);
    if (i === lastIdx) { i = (i + 1) % lines.length; }
    lastIdx = i;
    return lines[i];
  }
  function openModal(e) {
    safe(function () {
      var modal = $("#modal");
      if (!modal) { return; }
      txt("#modalText", pickLine());
      modal.hidden = false;
      requestAnimationFrame(function () { safe(function () { modal.classList.add("is-open"); }); });
      burstHearts(e);
    });
  }
  function closeModal() {
    safe(function () {
      var modal = $("#modal");
      if (!modal) { return; }
      modal.classList.remove("is-open");
      setTimeout(function () { safe(function () { modal.hidden = true; }); }, 300);
    });
  }
  safe(function () {
    var f = $("#fab"); if (f) { f.addEventListener("click", openModal); }
    var w = $("#sweetWide"); if (w) { w.addEventListener("click", openModal); }
    var ag = $("#againBtn"); if (ag) { ag.addEventListener("click", function (e) { openModal(e); }); }
    var cl = $("#closeBtn"); if (cl) { cl.addEventListener("click", closeModal); }
    var modal = $("#modal");
    if (modal) { modal.addEventListener("click", function (e) { if (e.target === modal) { closeModal(); } }); }
  });
  function burstHearts(e) {
    safe(function () {
      var cx = (e && e.clientX) || window.innerWidth / 2;
      var cy = (e && e.clientY) || window.innerHeight * 0.7;
      for (var i = 0; i < 10; i++) {
        var h = document.createElement("span");
        h.className = "heart-fly";
        h.textContent = "♥";
        h.style.left = cx + "px"; h.style.top = cy + "px";
        h.style.setProperty("--dx", ((Math.random() - 0.5) * 220).toFixed(0) + "px");
        h.style.setProperty("--dy", (-80 - Math.random() * 160).toFixed(0) + "px");
        h.style.animationDelay = (Math.random() * 0.18).toFixed(2) + "s";
        h.style.fontSize = (13 + Math.random() * 14).toFixed(0) + "px";
        document.body.appendChild(h);
        (function (el) { setTimeout(function () { safe(function () { el.remove(); }); }, 1900); })(h);
      }
    });
  }

  /* ---------- التحديث الدوري ---------- */
  document.addEventListener("visibilitychange", function () {
    safe(function () {
      if (!document.hidden) { paintCounter(); paintDaily(); if (target) { tickCountdown(); } }
    });
  });
  setInterval(function () { paintCounter(); paintDaily(); }, 60000);

  /* ---------- الإقلاع ---------- */
  safe(function () { if (C.herName) { document.title = C.herName; txt(".intro-name", C.herName); } });
  safe(function () {
    var img = $("#introImg"), box = $("#introPhotoBox");
    if (!img) { return; }
    if (C.introPhoto) { img.src = C.introPhoto; img.alt = C.herName || ""; }
    else if (box) { box.style.display = "none"; }
  });
  /* الشاشة الافتتاحية: تتشال لوحدها كمان (نفس اللي بيحصل بالـCSS) */
  safe(function () {
    var i = document.getElementById("intro");
    if (i) {
      setTimeout(function () { safe(function () { i.classList.add("is-out"); }); }, 2200);
    }
  });

  paintCounter();
  paintDaily();
  route();
  safe(function () {
    var h = String(location.hash || "").replace("#", "");
    if (h === "sweet") { openModal(null); }
  });
})();
