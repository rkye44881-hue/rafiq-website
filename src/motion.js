/* Light motion on the home page (trial): smooth scroll (Lenis), route card drawn as you scroll,
   clients counter counts up, fleet photos zoom gently, section headings appear word by word, and a soft
   shine on the WhatsApp buttons. Nothing changes text or layout: only opacity, blur and transforms.
   GSAP + ScrollTrigger + Lenis are self-hosted and load after the page has finished loading, so they never
   delay the first paint. Visitors who turn motion off on their phone/computer, Save-Data, and crawlers get
   the page exactly as before. */
(function () {
  if (window.__cvMotion) return; window.__cvMotion = 1;
  var mq = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");
  if ((mq && mq.matches) || (navigator.connection && navigator.connection.saveData) || /bot|crawl|spider|lighthouse|slurp|headless/i.test(navigator.userAgent)) return;
  var V = (document.currentScript && document.currentScript.src.split("?")[1]) || "";
  var css = document.createElement("style");
  css.textContent =
    /* Lenis */
    "html.lenis,html.lenis body{height:auto}.lenis-smooth{scroll-behavior:auto!important}.lenis-stopped{overflow:clip}"
    /* WhatsApp shine: a light band sweeps across the button every few seconds */
    + ".fab,.m-bar .m-wa{overflow:hidden}.m-bar .m-wa{position:relative}"
    + ".fab::after,.m-bar .m-wa::after{content:'';position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:linear-gradient(105deg,transparent 30%,rgba(255,255,255,.5) 50%,transparent 70%);transform:translateX(-130%);animation:cvShine 7s ease-in-out 2.5s infinite}"
    + "@keyframes cvShine{0%,82%{transform:translateX(-130%)}100%{transform:translateX(130%)}}"
    /* route card: gold line drawn behind the car, places light up when the car reaches them */
    + ".v2-route path.v2-r-done{fill:none;stroke:#C9A04A;stroke-width:2.2;stroke-linecap:round}"
    + ".v2-route .v2-r-ic path{transition:fill .5s}.v2-route .v2-r-ic.on path{fill:#F3DFA8}"
    + ".mw{display:inline}.mo-dot{display:inline-block}"
    + ".mo-line{position:absolute;pointer-events:none;background:#C9A04A;opacity:.7;inset-inline-start:0;top:0;height:2px;width:100%;transform:scaleX(var(--p,0));transform-origin:var(--o,right)}"
    + "html:not([dir=rtl]) .mo-line{--o:left}"
    + "@media (max-width:760px){.mo-line{display:none}}";
  document.head.appendChild(css);

  var load = function (src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src + (V ? "?" + V : ""); s.onload = ok; s.onerror = no; document.head.appendChild(s); }); };
  var start = function () {
    load("/vendor/gsap/gsap.min.js").then(function () { return Promise.all([load("/vendor/gsap/ScrollTrigger.min.js"), load("/vendor/lenis/lenis.min.js")]); }).then(init, function () {});
  };
  var later = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(start, { timeout: 1500 }); };
  if (document.readyState === "complete") later(); else window.addEventListener("load", later);

  function init() {
    var gsap = window.gsap, ST = window.ScrollTrigger; if (!gsap || !ST) return;
    gsap.registerPlugin(ST);

    /* ---- 1. smooth scroll (mouse wheel / trackpad; touch keeps the phone's own scrolling) ---- */
    if (window.Lenis) {
      var lenis = new Lenis({ lerp: 0.1, anchors: true, allowNestedScroll: true, autoRaf: false });
      lenis.on("scroll", ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      /* the chat window locks the page: pause smooth scroll while it is open */
      new MutationObserver(function () { document.documentElement.classList.contains("wac-open") ? lenis.stop() : lenis.start(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    }

    /* ---- 2. route card: the plane lands once, then the car drives as you scroll ---- */
    var svg = document.querySelector(".v2-route");
    if (svg) {
      var NS = "http://www.w3.org/2000/svg", air = svg.querySelector(".v2-r-air"), road = svg.querySelector(".v2-r-road"),
        plane = svg.querySelector(".v2-r-plane"), car = svg.querySelector(".v2-r-car");
      if (air && road && plane && car) {
        [].forEach.call(svg.querySelectorAll("animate,animateMotion"), function (a) { a.remove(); });
        var L = road.getTotalLength(), LA = air.getTotalLength();
        var done = document.createElementNS(NS, "path"); done.setAttribute("d", road.getAttribute("d")); done.setAttribute("class", "v2-r-done");
        done.style.strokeDasharray = L; done.style.strokeDashoffset = L; road.after(done);
        var place = function (el, path, len) {
          var p = path.getPointAtLength(len), q = path.getPointAtLength(Math.min(len + 1, path.getTotalLength())), r = path.getPointAtLength(Math.max(len - 1, 0));
          el.setAttribute("transform", "translate(" + p.x.toFixed(2) + " " + p.y.toFixed(2) + ") rotate(" + (Math.atan2(q.y - r.y, q.x - r.x) * 180 / Math.PI).toFixed(1) + ")");
        };
        /* where each place sits along the road */
        var icons = [].map.call(svg.querySelectorAll(".v2-r-ic"), function (g) {
          var m = /translate\(([\d.]+)[ ,]+([\d.]+)\)/.exec(g.getAttribute("transform")) || [0, 0, 0], best = 0, bd = 1e9;
          for (var s = 0; s <= L; s += 2) { var p = road.getPointAtLength(s), d = (p.x - m[1]) * (p.x - m[1]) + (p.y - m[2]) * (p.y - m[2]); if (d < bd) { bd = d; best = s; } }
          return { g: g, at: best };
        });
        var prog = { v: 0 };
        var draw = function () {
          var len = prog.v * L; done.style.strokeDashoffset = L - len; place(car, road, len);
          icons.forEach(function (o) { o.g.classList.toggle("on", len >= o.at - 3); });
        };
        car.style.transformBox = "view-box"; car.style.transformOrigin = "0 0"; car.setAttribute("opacity", "0"); plane.setAttribute("opacity", "0"); draw();
        var fly = { v: 0 };
        gsap.timeline({ delay: 0.3 })
          .to(plane, { attr: { opacity: 1 }, duration: 0.3 })
          .to(fly, { v: 1, duration: 2.2, ease: "power1.inOut", onUpdate: function () { place(plane, air, fly.v * LA); } }, 0)
          .to(plane, { attr: { opacity: 0 }, duration: 0.4 })
          .to(car, { attr: { opacity: 1 }, duration: 0.4 }, "<");
        gsap.to(prog, { v: 1, ease: "none", onUpdate: draw,
          scrollTrigger: { trigger: svg, start: "clamp(top bottom)", end: "clamp(bottom 15%)", scrub: 0.8 } });
      }
    }

    /* ---- 3. clients counter counts up when it comes into view ---- */
    var AR = "٠١٢٣٤٥٦٧٨٩";
    [].forEach.call(document.querySelectorAll("[data-clients]"), function (el) {
      var txt = el.textContent, arab = /[٠-٩]/.test(txt), plus = /\+/.test(txt);
      var n = parseInt(txt.replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); }).replace(/\D/g, ""), 10); if (!n) return;
      var show = function (v) { var s = String(Math.round(v)); if (arab) s = s.replace(/\d/g, function (d) { return AR[d]; }); el.textContent = s + (plus ? "+" : ""); };
      /* Arabic digits have different widths: hold the box at the final number's width so nothing next to it moves */
      var w = el.getBoundingClientRect().width;
      if (getComputedStyle(el).display === "inline") el.style.display = "inline-block";
      el.style.width = w + "px"; el.style.whiteSpace = "nowrap"; el.style.fontVariantNumeric = "tabular-nums";
      var o = { v: 0 }; show(0);
      gsap.to(o, { v: n, duration: 3.2, ease: "power1.out", onUpdate: function () { show(o.v); }, onComplete: function () { el.textContent = txt; },
        scrollTrigger: { trigger: el, start: "top 92%", once: true } });
    });

    /* ---- 4. fleet photos: grow a little and drift gently while you scroll past ---- */
    var stage = document.querySelector(".v2-fstage");
    if (stage) gsap.fromTo(stage.querySelectorAll(".v2-fpic .v2-fframe"), { scale: 0.93, yPercent: 4 }, { scale: 1.03, yPercent: -3, ease: "none",
      scrollTrigger: { trigger: stage, start: "top bottom", end: "bottom top", scrub: 1 } });

    /* ---- 5. section headings: words appear one after another (inline spans, so line breaks and
       Arabic/Latin order stay exactly the same) ---- */
    [].forEach.call(document.querySelectorAll("#site section h2"), function (h) {
      if (h.closest(".v2-hero,.wac,[hidden]")) return;
      var words = [];
      (function walk(node) {
        [].slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            if (!c.nodeValue.trim()) return;
            var frag = document.createDocumentFragment();
            c.nodeValue.split(/(\s+)/).forEach(function (w) {
              if (!w) return;
              if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
              var s = document.createElement("span"); s.className = "mw"; s.textContent = w; frag.appendChild(s); words.push(s);
            });
            c.replaceWith(frag);
          } else if (c.nodeType === 1 && !/^(SVG|IMG|BR)$/i.test(c.nodeName)) walk(c);
        });
      })(h);
      if (!words.length) return;
      gsap.from(words, { opacity: 0, filter: "blur(6px)", duration: 0.7, stagger: 0.09, ease: "power2.out", clearProps: "filter,opacity",
        scrollTrigger: { trigger: h, start: "top 88%", once: true } });
    });

    /* ---- 6. place cards (Cairo, Alexandria, ...): rise in softly as they come into view ---- */
    var pcs = document.querySelectorAll(".v2-mosaic .v2-pc");
    if (pcs.length) gsap.from(pcs, { opacity: 0, y: 40, duration: 0.8, stagger: 0.12, ease: "power2.out", clearProps: "opacity,transform",
      scrollTrigger: { trigger: ".v2-mosaic", start: "top 85%", once: true } });

    /* ---- 7. booking steps: appear one after another, joined by a gold line (desktop: across, phone: down) ---- */
    var steps = document.querySelector("#s-steps .steps");
    if (steps) {
      var st = steps.querySelectorAll(".step"), line = document.createElement("span");
      line.className = "mo-line"; line.setAttribute("aria-hidden", "true"); steps.style.position = "relative"; steps.appendChild(line);
      gsap.timeline({ scrollTrigger: { trigger: steps, start: "top 80%", once: true } })
        .fromTo(line, { "--p": 0 }, { "--p": 1, duration: 1.4, ease: "power1.inOut" }, 0)
        .from(st, { opacity: 0, y: 26, duration: 0.6, stagger: 0.4, ease: "power2.out", clearProps: "opacity,transform" }, 0)
        .from(steps.querySelectorAll(".step .n"), { scale: 0.4, duration: 0.6, stagger: 0.4, ease: "back.out(2.2)", clearProps: "transform" }, 0);
    }

    /* ---- 8. price calculator: the new price rolls in and the result box glows gold for a moment ---- */
    var price = document.querySelector(".cc-price"), res = document.querySelector(".cc-res");
    if (price && res) new MutationObserver(function () {
      if (!price.classList.contains("pop")) return;
      gsap.fromTo(price, { yPercent: -18 }, { yPercent: 0, duration: 0.5, ease: "back.out(2)", overwrite: true });
      gsap.fromTo(res, { boxShadow: "0 0 0 0 rgba(201,160,74,.55)" }, { boxShadow: "0 0 0 14px rgba(201,160,74,0)", duration: 0.9, ease: "power2.out", clearProps: "boxShadow", overwrite: true });
    }).observe(price, { attributes: true, attributeFilter: ["class"] });

    /* ---- 9. book buttons lean a little toward the mouse (computer only) ---- */
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      [].forEach.call(document.querySelectorAll(".v2-btn, .v2-send, .v2-fbook, .cc-book"), function (b) {
        var mx = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" }), my = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
        b.addEventListener("mousemove", function (e) { var r = b.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.25); my((e.clientY - r.top - r.height / 2) * 0.35); });
        b.addEventListener("mouseleave", function () { mx(0); my(0); });
      });
    }

    /* ---- 10. the big pyramids photo in the hero moves slower than the page (depth). Uses the separate
       translate/scale properties so the existing hover zoom still works ---- */
    var big = document.querySelector(".v2-big img");
    if (big) {
      big.style.scale = "1.1";
      var pr = { v: 0 };
      gsap.to(pr, { v: 1, ease: "none", onUpdate: function () { big.style.translate = "0 " + (pr.v * 9 - 3).toFixed(2) + "%"; },
        scrollTrigger: { trigger: ".v2-big", start: "clamp(top bottom)", end: "bottom top", scrub: true } });
    }

    /* ---- 11. TripAdvisor rating: the five dots fill one by one ---- */
    [].forEach.call(document.querySelectorAll(".v2-ta-score .v2-ta-dots, .v2-ta-chip .v2-ta-dots"), function (d) {
      var t = d.textContent; d.textContent = "";
      var dots = t.split("").map(function (ch) { var s = document.createElement("span"); s.className = "mo-dot"; s.textContent = ch; d.appendChild(s); return s; });
      gsap.from(dots, { opacity: 0.15, scale: 0.3, duration: 0.45, stagger: 0.14, ease: "back.out(3)", clearProps: "opacity,transform",
        scrollTrigger: { trigger: d, start: "top 92%", once: true } });
    });

    /* the fleet tabs and other sections change height: keep trigger positions right */
    window.addEventListener("load", function () { ST.refresh(); });
    setTimeout(function () { ST.refresh(); }, 1500);
  }
})();
