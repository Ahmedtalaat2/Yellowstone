/* Jisrix website script.
 * Replaces the server parts: menus, dropdowns, filters on list pages, and contact forms (sent to WhatsApp). */
(function () {
  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function (s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };
  var en = document.documentElement.lang === "en";
  var pre = en ? "en-" : "";
  var off = function (el, c) {
    el.classList.toggle(c, false);
  };

  // header glass on scroll + mobile menu
  var h = $(".header");
  if (h) {
    var onScroll = function () {
      h.classList.toggle("scrolled", window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  $$(".menu-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var n = $(".mobile-nav");
      if (!n) return;
      n.classList.toggle("open");
      b.setAttribute("aria-expanded", n.classList.contains("open"));
      if (h) h.classList.toggle("scrolled", n.classList.contains("open") || window.scrollY > 40);
    });
  });

  // custom dropdowns (search bar, form selects)
  $$(".dd").forEach(function (d) {
    var b = $(".dd-btn", d),
      input = $("input[type=hidden]", d),
      val = $(".dd-val", d);
    if (!b) return;
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      $$(".dd.open").forEach(function (x) {
        if (x !== d) off(x, "open");
      });
      d.classList.toggle("open");
    });
    $$("li", d).forEach(function (li) {
      li.addEventListener("click", function (e) {
        e.stopPropagation();
        $$("li", d).forEach(function (x) {
          x.setAttribute("aria-selected", "false");
        });
        li.setAttribute("aria-selected", "true");
        if (input) input.value = li.dataset.v || "";
        var lab = $(".s-label", d);
        if (val) {
          val.textContent = li.dataset.v === "" && lab ? lab.textContent : li.textContent;
          val.classList.toggle("ph", li.dataset.v === "");
        }
        off(d, "open");
      });
    });
  });
  document.addEventListener("click", function () {
    $$(".dd.open").forEach(function (x) {
      off(x, "open");
    });
  });

  // search tabs
  $$(".search-tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".search-tabs button").forEach(function (x) {
        off(x, "on");
        x.setAttribute("aria-selected", "false");
      });
      b.classList.toggle("on", true);
      b.setAttribute("aria-selected", "true");
    });
  });

  // favourites (kept in this browser)
  $$(".fav").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var on = b.classList.toggle("on");
      b.setAttribute("aria-pressed", on);
      var n = $(".fav-n", b);
      if (n) n.textContent = Math.max(0, (parseInt(n.textContent) || 0) + (on ? 1 : -1));
    });
  });

  // ---- project list filters (projects.html?status=..&type=..&q=..&beds=..&max=..) ----
  var params = new URLSearchParams(location.search);
  var cards = $$("[data-status]");
  if (cards.length && /projects\.html$/.test(location.pathname) && params.toString()) {
    var st = params.get("status"),
      ty = params.get("type"),
      q = (params.get("q") || "").trim().toLowerCase(),
      beds = params.get("beds");
    var max = Number(params.get("max") || 0),
      min = Number(params.get("min") || 0),
      area = params.get("area"),
      dev = params.get("developer"),
      feat = params.get("feature");
    var shown = 0;
    cards.forEach(function (c) {
      var ok = true,
        price = Number(c.dataset.price || 0),
        text = (c.dataset.q || "").toLowerCase();
      var bmin = c.dataset.bmin === "" ? null : Number(c.dataset.bmin),
        bmax = c.dataset.bmax === "" ? null : Number(c.dataset.bmax);
      if (st && c.dataset.status !== st) ok = false;
      if (ty && (" " + c.dataset.types + " ").indexOf(" " + ty + " ") < 0) ok = false;
      if (q && text.indexOf(q) < 0) ok = false;
      if (area && text.indexOf(area) < 0) ok = false;
      if (dev && text.indexOf(dev) < 0) ok = false;
      if (feat && (" " + (c.dataset.features || "") + " ").indexOf(" " + feat + " ") < 0 && c.dataset.features !== undefined) ok = false;
      if (max && price && price > max) ok = false;
      if (min && price && price < min) ok = false;
      if (beds !== null && beds !== "" && bmin !== null && bmax !== null) {
        var b = Number(beds);
        if (b >= 5 ? bmax < 5 : b < bmin || b > bmax) ok = false;
      }
      c.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    var pager = $(".pager");
    if (pager) pager.style.display = "none";
    var grid = $(".listing .grid") || $(".grid");
    if (grid && !shown)
      grid.insertAdjacentHTML(
        "afterend",
        '<div class="empty">' +
          (en ? "No matching projects. Try other filters or talk to us." : "لا توجد نتائج مطابقة. جرّب فلاتر أخرى أو تواصل معنا.") +
          "</div>",
      );
    var top = $(".list-top .muted");
    if (top) top.textContent = en ? shown + " projects" : shown + " مشروع";
    $$(".filters [name]").forEach(function (i) {
      var v = params.get(i.name);
      if (v === null) return;
      if (i.type === "radio") i.checked = i.value === v;
      else i.value = v;
    });
  }

  // units page chips (all / sale / rent)
  $$(".pf-chips a[data-f]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var f = a.dataset.f;
      $$(".pf-chips a").forEach(function (x) {
        x.classList.toggle("on", x === a);
      });
      $$("[data-purpose]").forEach(function (c) {
        c.style.display = !f || c.dataset.purpose === f ? "" : "none";
      });
    });
  });
  var pp = params.get("purpose");
  if (pp) {
    var chip = $('.pf-chips a[data-f="' + pp + '"]');
    if (chip) chip.click();
  }

  // search forms → filtered projects page
  document.addEventListener(
    "submit",
    function (e) {
      var f = e.target;
      if (f.getAttribute("role") !== "search" && !f.classList.contains("filters")) return;
      e.preventDefault();
      var p = new URLSearchParams();
      new FormData(f).forEach(function (v, k) {
        if (String(v).trim()) p.set(k, String(v).trim());
      });
      var tab = $(".search-tabs button.on");
      if (f.getAttribute("role") === "search" && tab && tab.dataset.v) p.set("status", tab.dataset.v);
      location.href = (/\/pages\//.test(location.pathname) ? "" : "pages/") + pre + "projects.html" + (p.toString() ? "?" + p : "");
    },
    true,
  );

  // contact / viewing / brochure forms → WhatsApp message to the office
  var waNum = (function () {
    var a = $('a[href*="wa.me/"]');
    var m = a && a.getAttribute("href").match(/wa\.me\/(\d+)/);
    return m ? m[1] : "";
  })();
  var labels = en
    ? { name: "Name", phone: "Phone", email: "Email", budget: "Budget", preferredArea: "Area", preferredTime: "Best time", message: "Message" }
    : { name: "الاسم", phone: "الجوال", email: "الإيميل", budget: "الميزانية", preferredArea: "المنطقة", preferredTime: "أفضل وقت", message: "الرسالة" };
  $$("form").forEach(function (f) {
    if (f.getAttribute("role") === "search" || f.classList.contains("filters") || !f.querySelector("[name=phone]")) return;
    f.addEventListener(
      "submit",
      function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        var trap = f.querySelector("[name=website]");
        if (trap && trap.value) return;
        var lines = [en ? "New request from the website" : "طلب جديد من الموقع", document.title.split("|")[0].trim()];
        new FormData(f).forEach(function (v, k) {
          if (labels[k] && String(v).trim()) lines.push(labels[k] + ": " + String(v).trim());
        });
        lines.push(location.href);
        window.open("https://wa.me/" + waNum + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");
        var ok = document.createElement("div");
        ok.className = "form-ok";
        ok.textContent = en
          ? "WhatsApp is open with your details. Press send and our team will reply soon."
          : "اتفتح واتساب ببياناتك، اضغط إرسال وفريقنا هيرد عليك في أقرب وقت.";
        f.parentNode.replaceChild(ok, f);
      },
      true,
    );
  });

  // payment plan calculator (project pages)
  var nf = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
  $$("[data-plancalc]").forEach(function (box) {
    var en = box.dataset.cur === "en",
      inp = $("[data-pc-price]", box);
    var money = function (v) {
      return en ? "AED " + nf.format(v) : nf.format(v) + " درهم";
    };
    var paint = function () {
      var p = Number(inp.value) || 0;
      $$("[data-pc-pct]", box).forEach(function (b) {
        b.textContent = p > 0 ? money((p * Number(b.dataset.pcPct)) / 100) : "—";
      });
    };
    inp.addEventListener("input", paint);
    paint();
  });
  // mortgage calculator
  $$(".calc").forEach(function (box) {
    var ins = $$("input", box),
      out = $(".res b", box),
      spans = $$("label span", box);
    if (ins.length < 4 || !out) return;
    var en = document.documentElement.lang === "en";
    var paint = function () {
      var p = Number(ins[0].value) || 0,
        down = Number(ins[1].value),
        years = Number(ins[2].value),
        rate = Number(ins[3].value);
      if (spans[0]) spans[0].textContent = down + "%";
      if (spans[1]) spans[1].textContent = en ? years + " years" : years + " سنة";
      if (spans[2]) spans[2].textContent = rate + "%";
      var loan = p * (1 - down / 100),
        r = rate / 100 / 12,
        n = years * 12;
      var m = r ? (loan * r) / (1 - Math.pow(1 + r, -n)) : loan / n;
      out.textContent = p > 0 ? (en ? "AED " + nf.format(m) : nf.format(m) + " درهم") : "—";
    };
    ins.forEach(function (i) {
      i.addEventListener("input", paint);
    });
    paint();
  });
})();
