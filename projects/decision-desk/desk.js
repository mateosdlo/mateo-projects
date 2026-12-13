// Decision desk demo. Everything about Corner Loaf is invented.
// Answers live only in this browser (localStorage); nothing is sent anywhere.
(function () {
  "use strict";

  var DECISIONS = [
    {
      id: "sunday", short: "Sundays", where: "Second location, Elm Street",
      title: "Open on Sundays for a six-week trial?",
      facts: [
        "Elm Street is closed on Sundays. Regulars ask for it every week.",
        "A Sunday costs about $520 in staff and power.",
        "Nobody knows yet whether Sunday sales would cover that."
      ],
      options: [
        { key: "trial", title: "Run the trial", note: "Open six Sundays, stop early if needed" },
        { key: "no", title: "Not now", note: "Stay closed and revisit in spring" }
      ],
      pick: "trial",
      why: "Six Sundays cost at most $3,120 and answer the question for good. Add a stop rule: if Sunday sales stay under $520 for the first four weeks, end it early."
    },
    {
      id: "oven", short: "Oven", where: "Main kitchen, all three locations",
      title: "The main oven breaks down twice a month. Repair, replace or lease?",
      facts: [
        "Each breakdown stops baking for half a day.",
        "The technician says a repair may not last."
      ],
      numbers: [
        ["$500", "sales lost per breakdown"],
        ["$1,800", "to repair it now"],
        ["$14,000", "for a new oven"],
        ["$600", "a month to lease one, service included"]
      ],
      options: [
        { key: "repair", title: "Repair it", note: "$1,800 now, breakdowns may continue" },
        { key: "replace", title: "Buy a new oven", note: "$14,000 up front" },
        { key: "lease", title: "Lease a new oven", note: "$600 a month, repairs covered" }
      ],
      pick: "lease",
      why: "Breakdowns already cost about $1,000 a month in lost sales. Leasing stops them for $600 a month without spending $14,000 at once."
    },
    {
      id: "bread", short: "Unsold bread", where: "All three locations",
      title: "What should happen to bread that is unsold at closing?",
      facts: [
        "About 40 loaves a day go in the bin across the three shops.",
        "A food bank nearby takes donations if they are dropped off by 7 PM."
      ],
      scorecard: {
        criteria: [["Less waste", 3], ["Money kept", 2], ["Goodwill", 2], ["Easy to run", 1]],
        rows: [
          ["Donate it", [2, 1, 5, 3]],
          ["Half price in the last hour", [3, 4, 2, 4]],
          ["Bake 10% less, donate the rest", [5, 4, 4, 3]]
        ],
        note: "Each point is scored out of 5 and weighted by how much it matters."
      },
      options: [
        { key: "donate", title: "Donate it", note: "Every evening, to the food bank" },
        { key: "discount", title: "Half price in the last hour", note: "Sell more, but regulars may wait for it" },
        { key: "less", title: "Bake 10% less, donate the rest", note: "Fixes the cause, keeps the goodwill" }
      ],
      pick: "less",
      why: "It is the only option that cuts the waste at the source, and it still scores well on money and goodwill."
    },
    {
      id: "weekend", short: "Weekend rush", where: "Main location, Saturdays and Sundays",
      title: "Weekend rush: hire a part-time baker or keep paying overtime?",
      facts: [
        "Every weekend needs 12 more baking hours than the team has.",
        "Right now two bakers cover it in overtime and are tired by Monday."
      ],
      table: {
        head: ["", "Overtime (now)", "Hire part-time"],
        rows: [
          ["Cost per weekend", "$396", "$264"],
          ["One-time cost", "None", "$400 to train"],
          ["Hours per full-time baker", "52 a week", "40 a week"],
          ["If someone is sick", "Nobody left to call", "One more person to call"]
        ]
      },
      options: [
        { key: "hire", title: "Hire a part-time baker", note: "Pays back after about three weekends" },
        { key: "overtime", title: "Keep paying overtime", note: "No hiring, no training" }
      ],
      pick: "hire",
      why: "Hiring saves $132 a weekend, so the $400 of training is paid back after about three weekends. After that it is cheaper and the team is rested."
    },
    {
      id: "loyalty", short: "Loyalty", where: "All three locations",
      title: "Reward regulars with a paper punch card, an app, or nothing?",
      facts: [
        "About half the morning customers come in three or more times a week.",
        "A competitor down the street just launched an app."
      ],
      table: {
        head: ["", "Punch card", "App", "Nothing"],
        rows: [
          ["To set up", "$150 printing", "$3,000", "$0"],
          ["Each month", "About $0", "$80", "$0"],
          ["Learn who your regulars are", "No", "Yes", "No"],
          ["Ready in", "One week", "Two months", "Now"]
        ]
      },
      options: [
        { key: "card", title: "Paper punch card", note: "Tenth coffee free" },
        { key: "app", title: "Build an app", note: "Points, offers and customer data" },
        { key: "none", title: "No loyalty scheme", note: "Keep the money" }
      ],
      pick: "card",
      why: "It costs almost nothing and is ready in a week. If regulars ask for more, the app can come later with real demand behind it."
    }
  ];

  var TINTS = [["#DFE9F4", "#1F5FA0"], ["#F8EBD0", "#8B5A0E"], ["#E5F1EA", "#1F6A4A"], ["#EFE4F5", "#6B3F8A"], ["#FAECE7", "#A3452B"]];
  var KEY = "cornerloaf.desk.v1";
  var state = load();

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { answers: {}, started: null, finished: null }; }
    catch (e) { return { answers: {}, started: null, finished: null }; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep in memory */ }
  }
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function optTitle(d, key) { for (var i = 0; i < d.options.length; i++) if (d.options[i].key === key) return d.options[i].title; return ""; }

  function scoreTotals(sc) {
    var max = 0; sc.criteria.forEach(function (c) { max += 5 * c[1]; });
    return sc.rows.map(function (r) {
      var s = 0; r[1].forEach(function (v, i) { s += v * sc.criteria[i][1]; });
      return Math.round(s / max * 100);
    });
  }

  function renderTable(head, rows, topIndex) {
    var h = '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      head.map(function (x) { return "<th scope=\"col\">" + esc(x) + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (r, i) {
      h += "<tr" + (i === topIndex ? ' class="top-row"' : "") + ">" + r.map(function (x) { return "<td>" + esc(x) + "</td>"; }).join("") + "</tr>";
    });
    return h + "</tbody></table></div>";
  }

  function renderCard(d, i) {
    var card = el("article", { class: "card", id: d.id, "aria-labelledby": d.id + "-h" });
    var t = TINTS[i % TINTS.length];
    var h = '<div class="card-in"><div class="situ"><div class="card-head"><div class="icon" aria-hidden="true" style="background:' + t[0] + ";color:" + t[1] + '">' + (i + 1) + "</div><div>" +
      '<h2 id="' + d.id + '-h">' + esc(d.title) + '</h2><p class="where">' + esc(d.where) + "</p></div></div>";
    h += '<ul class="facts">' + d.facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>";
    if (d.numbers) {
      h += '<p class="label">Key numbers</p><div class="nums">' + d.numbers.map(function (n) {
        return '<div class="num"><b>' + esc(n[0]) + "</b><span>" + esc(n[1]) + "</span></div>";
      }).join("") + "</div>";
    }
    if (d.scorecard) {
      var sc = d.scorecard, totals = scoreTotals(sc), best = totals.indexOf(Math.max.apply(null, totals));
      h += '<p class="label">How the options compare</p><div class="score">';
      sc.rows.forEach(function (r, k) {
        h += '<div class="score-row' + (k === best ? " best" : "") + '"><div class="score-top"><b>' + esc(r[0]) + "</b><span>" + totals[k] + " / 100</span></div>" +
          '<div class="score-bar" aria-hidden="true"><span style="width:' + totals[k] + '%"></span></div><small>' +
          r[1].map(function (v, i) { return esc(sc.criteria[i][0]) + " " + v; }).join(" &middot; ") + "</small></div>";
      });
      h += '</div><p class="weights">' + esc(sc.note) + " Weights: " +
        sc.criteria.map(function (c) { return esc(c[0]) + " x" + c[1]; }).join(", ") + ".</p>";
    }
    if (d.table) h += '<p class="label">Side by side</p>' + renderTable(d.table.head, d.table.rows, -1);
    h += '</div><div class="decide"><p class="label" id="' + d.id + '-o">Your decision</p><div class="options" role="group" aria-labelledby="' + d.id + '-o">';
    d.options.forEach(function (o) {
      h += '<button type="button" class="opt" data-card="' + d.id + '" data-key="' + o.key + '" aria-pressed="false"><b>' + esc(o.title) +
        (o.key === d.pick ? '<span class="tag">Recommended</span>' : "") + "</b><small>" + esc(o.note) + "</small></button>";
    });
    h += "</div>";
    h += '<p class="rec"><b>Recommended: ' + esc(optTitle(d, d.pick)) + "</b>" + esc(d.why) + "</p>";
    h += '<p class="chosen" id="' + d.id + '-c"></p></div></div>';
    card.innerHTML = h;
    return card;
  }

  function renderStrip() {
    function dot(d, i) {
      var t = TINTS[i % TINTS.length], done = !!state.answers[d.id];
      return '<span class="dot"' + (done ? "" : ' style="background:' + t[0] + ";color:" + t[1] + '"') + ">" + (done ? "&#10003;" : i + 1) + "</span>";
    }
    document.getElementById("strip").innerHTML = DECISIONS.map(function (d, i) {
      return '<a href="#' + d.id + '" class="' + (state.answers[d.id] ? "done" : "") + '">' + dot(d, i) + esc(d.short) + "</a>";
    }).join("");
    document.getElementById("side-list").innerHTML = DECISIONS.map(function (d, i) {
      var a = state.answers[d.id];
      return '<li><a href="#' + d.id + '" class="' + (a ? "done" : "") + '">' + dot(d, i) + "<span>" + esc(d.short) +
        "<small>" + (a ? esc(optTitle(d, a)) : "Not decided") + "</small></span></a></li>";
    }).join("");
  }

  function refresh() {
    var n = 0;
    DECISIONS.forEach(function (d) {
      var a = state.answers[d.id], card = document.getElementById(d.id);
      if (a) n++;
      card.classList.toggle("done", !!a);
      card.querySelectorAll(".opt").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.key === a)); });
      document.getElementById(d.id + "-c").textContent = a ? "Decided: " + optTitle(d, a) : "";
    });
    document.getElementById("bar-fill").style.width = (n / DECISIONS.length * 100) + "%";
    document.getElementById("progress-text").textContent = n + " of " + DECISIONS.length + " decided";
    renderStrip();
    renderSummary(n);
  }

  function renderSummary(n) {
    var box = document.getElementById("summary");
    if (n < DECISIONS.length) { box.hidden = true; return; }
    if (!state.finished) { state.finished = Date.now(); save(); }
    var agree = 0;
    var items = DECISIONS.map(function (d) {
      var a = state.answers[d.id], same = a === d.pick; if (same) agree++;
      return "<li><b>" + esc(d.short) + ":</b> " + esc(optTitle(d, a)) +
        (same ? ' <span class="agree">(same as recommended)</span>' : ' <span class="differ">(recommended: ' + esc(optTitle(d, d.pick)) + ")</span>") + "</li>";
    }).join("");
    var secs = state.started ? Math.max(1, Math.round((state.finished - state.started) / 1000)) : null;
    var time = secs ? (secs >= 60 ? Math.floor(secs / 60) + " min " + (secs % 60) + " s" : secs + " s") : "";
    box.innerHTML = '<article class="card"><h2>All five decided' + (time ? " in " + time : "") + "</h2>" +
      "<p>You agreed with the recommendation on " + agree + " of 5.</p><ol>" + items + "</ol>" +
      '<button type="button" class="reset" id="reset">Start over</button></article>';
    box.hidden = false;
    document.getElementById("reset").addEventListener("click", function () {
      state = { answers: {}, started: null, finished: null }; save(); refresh();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function choose(cardId, key) {
    if (!state.started) state.started = Date.now();
    var was = state.answers[cardId];
    state.answers[cardId] = key;
    state.finished = null;
    save(); refresh();
    if (was) return;
    for (var i = 0; i < DECISIONS.length; i++) {
      if (!state.answers[DECISIONS[i].id]) {
        var next = document.getElementById(DECISIONS[i].id);
        setTimeout(function () { next.scrollIntoView({ behavior: "smooth", block: "start" }); }, 250);
        return;
      }
    }
    setTimeout(function () { document.getElementById("summary").scrollIntoView({ behavior: "smooth", block: "start" }); }, 250);
  }

  var main = document.getElementById("cards");
  DECISIONS.forEach(function (d, i) { main.appendChild(renderCard(d, i)); });
  main.addEventListener("click", function (e) {
    var b = e.target.closest(".opt"); if (b) choose(b.dataset.card, b.dataset.key);
  });
  refresh();
})();
