(function () {
  "use strict";
  var TITLES = globalThis.SAHINAHI_TITLES || [];
  var L = globalThis.SahiLogic;
  var app = document.getElementById("app");
  var accountArea = document.getElementById("accountArea");
  var authModal = document.getElementById("authModal");
  var toastEl = document.getElementById("toast");

  var LS_USERS = "sahinahi.users.v1";
  var LS_SESSION = "sahinahi.session.v1";
  var LS_RATINGS = "sahinahi.ratings.v1";

  function readJSON(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function getUsers() { return readJSON(LS_USERS, []); }
  function getRatings() { return readJSON(LS_RATINGS, []); }
  function currentUser() { return readJSON(LS_SESSION, null); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtDate(iso) {
    var d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
  function yearOf(t) { return String(t.releaseDate).slice(0, 4); }

  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3600);
  }

  // ---------- Poster art (original SVG, generated per title) ----------
  function motifShapes(motif, accent) {
    if (motif === "sun") return '<circle cx="150" cy="150" r="62" fill="' + accent + '" opacity="0.9"/><circle cx="150" cy="150" r="92" fill="none" stroke="' + accent + '" stroke-width="3" opacity="0.45"/><path d="M0 330 Q75 290 150 330 T300 330 V450 H0 Z" fill="rgba(0,0,0,0.28)"/>';
    if (motif === "waves") return '<path d="M0 250 Q50 220 100 250 T200 250 T300 250 V450 H0 Z" fill="rgba(0,0,0,0.25)"/><path d="M0 300 Q50 270 100 300 T200 300 T300 300 V450 H0 Z" fill="rgba(0,0,0,0.35)"/><circle cx="225" cy="105" r="34" fill="' + accent + '"/>';
    if (motif === "city") return '<g fill="rgba(0,0,0,0.35)"><rect x="18" y="210" width="44" height="240"/><rect x="72" y="160" width="38" height="290"/><rect x="120" y="240" width="52" height="210"/><rect x="182" y="130" width="36" height="320"/><rect x="228" y="200" width="54" height="250"/></g><g fill="' + accent + '"><circle cx="90" cy="190" r="4"/><circle cx="200" cy="170" r="4"/><circle cx="145" cy="280" r="4"/><circle cx="250" cy="240" r="4"/></g><circle cx="60" cy="80" r="24" fill="' + accent + '" opacity="0.9"/>';
    if (motif === "peaks") return '<polygon points="0,450 90,210 180,450" fill="rgba(0,0,0,0.30)"/><polygon points="110,450 215,160 300,450" fill="rgba(0,0,0,0.42)"/><circle cx="232" cy="88" r="28" fill="' + accent + '"/>';
    if (motif === "train") return '<rect x="30" y="250" width="240" height="70" rx="14" fill="rgba(0,0,0,0.4)"/><rect x="48" y="268" width="34" height="26" rx="5" fill="' + accent + '"/><rect x="94" y="268" width="34" height="26" rx="5" fill="' + accent + '"/><rect x="140" y="268" width="34" height="26" rx="5" fill="' + accent + '"/><rect x="186" y="268" width="34" height="26" rx="5" fill="' + accent + '"/><path d="M0 360 H300" stroke="rgba(0,0,0,0.5)" stroke-width="8"/><circle cx="70" cy="345" r="13" fill="#111"/><circle cx="230" cy="345" r="13" fill="#111"/><circle cx="150" cy="120" r="40" fill="' + accent + '" opacity="0.85"/>';
    return '<circle cx="150" cy="170" r="70" fill="' + accent + '" opacity="0.85"/><path d="M0 350 Q150 300 300 350 V450 H0 Z" fill="rgba(0,0,0,0.3)"/>';
  }
  function posterHTML(t, large) {
    var gid = "g-" + t.id + (large ? "-lg" : "");
    return '<div class="poster" role="img" aria-label="Poster art for ' + esc(t.title) + '">' +
      '<svg viewBox="0 0 300 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + t.palette[0] + '"/><stop offset="1" stop-color="' + t.palette[1] + '"/>' +
      '</linearGradient></defs>' +
      '<rect width="300" height="450" fill="url(#' + gid + ')"/>' + motifShapes(t.motif, t.palette[1]) +
      '</svg>' +
      '<div class="poster-sub">' + esc(t.language) + " · " + esc(t.type) + '</div>' +
      '<div class="poster-title">' + esc(t.title) + '</div></div>';
  }

  // ---------- Cards ----------
  function scoreBox(label, pct, sahi, total, cls) {
    return '<div class="score-box ' + cls + '"><div class="score-label">' + label + '</div>' +
      '<div class="score-num">' + pct + '%</div>' +
      '<div class="score-count">' + sahi + " of " + total + " Sahi</div></div>";
  }
  function cardHTML(t, ratings) {
    var s = L.scoresFor(t, ratings);
    var badge = L.isCertified(t, ratings) ? '<span class="badge">Certified Sahi</span>' : "";
    return '<a class="card" href="#/title/' + t.id + '">' + posterHTML(t, false) +
      '<div class="card-body"><h3>' + esc(t.title) + '</h3>' +
      '<div class="meta">' + yearOf(t) + " · " + esc(t.language) + " · " + esc(t.type) + '</div>' +
      '<div class="genre-tags">' + t.genres.map(function (g) { return '<span class="tag">' + esc(g) + "</span>"; }).join("") + "</div>" +
      badge +
      '<div class="score-row">' +
      scoreBox("Critics", s.criticPct, s.criticSahi, s.criticTotal, "") +
      scoreBox("Audience", s.audiencePct, s.audienceSahi, s.audienceTotal, "audience") +
      "</div></div></a>";
  }
  function gridHTML(list, ratings) {
    if (!list.length) return '<div class="empty-state"><h3>No titles match</h3><p>Try a different search or clear the filters.</p></div>';
    return '<div class="grid">' + list.map(function (t) { return cardHTML(t, ratings); }).join("") + "</div>";
  }

  // ---------- Home ----------
  function uniqueValues(key) {
    var seen = {};
    TITLES.forEach(function (t) {
      var vals = Array.isArray(t[key]) ? t[key] : [t[key]];
      vals.forEach(function (v) { seen[v] = true; });
    });
    return Object.keys(seen).sort();
  }
  var filterState = { q: "", language: "All", genre: "All", type: "All", sort: "trending", certifiedOnly: false };

  function applyFilters(ratings) {
    var q = filterState.q.trim().toLowerCase();
    var list = TITLES.filter(function (t) {
      if (filterState.language !== "All" && t.language !== filterState.language) return false;
      if (filterState.genre !== "All" && t.genres.indexOf(filterState.genre) === -1) return false;
      if (filterState.type !== "All" && t.type !== filterState.type) return false;
      if (filterState.certifiedOnly && !L.isCertified(t, ratings)) return false;
      if (q) {
        var hay = (t.title + " " + t.language + " " + t.type + " " + t.genres.join(" ") + " " + t.cast.join(" ")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    var sorters = {
      trending: function (a, b) { return L.trendScore(b, ratings) - L.trendScore(a, ratings); },
      newest: function (a, b) { return b.releaseDate < a.releaseDate ? -1 : 1; },
      critic: function (a, b) { return L.scoresFor(b, ratings).criticPct - L.scoresFor(a, ratings).criticPct; },
      audience: function (a, b) { return L.scoresFor(b, ratings).audiencePct - L.scoresFor(a, ratings).audiencePct; },
      az: function (a, b) { return a.title.localeCompare(b.title); }
    };
    return list.sort(sorters[filterState.sort] || sorters.trending);
  }

  function optionsHTML(values, current) {
    return values.map(function (v) {
      return '<option value="' + esc(v) + '"' + (v === current ? " selected" : "") + ">" + esc(v) + "</option>";
    }).join("");
  }

  function renderHome(scrollTo) {
    var ratings = getRatings();
    var totalReviews = TITLES.reduce(function (n, t) { var s = L.scoresFor(t, ratings); return n + s.criticTotal + s.audienceTotal; }, 0);
    var languages = uniqueValues("language");
    var trending = TITLES.slice().sort(function (a, b) { return L.trendScore(b, ratings) - L.trendScore(a, ratings); }).slice(0, 6);
    var newest = TITLES.slice().sort(function (a, b) { return b.releaseDate < a.releaseDate ? -1 : 1; }).slice(0, 6);
    var certified = TITLES.filter(function (t) { return L.isCertified(t, ratings); });

    app.innerHTML =
      '<section class="hero"><h1>Sahi or Nahi? India decides.</h1>' +
      "<p>SahiNahi aggregates reviews of Indian movies and OTT shows across Bollywood and regional cinema. Every review is marked <strong>Sahi</strong> (fresh) or <strong>Nahi</strong> (rotten), and every score is the percentage of Sahi reviews.</p>" +
      '<div class="hero-stats">' +
      '<div class="hero-stat"><strong>' + TITLES.length + "</strong><span>titles seeded</span></div>" +
      '<div class="hero-stat"><strong>' + totalReviews.toLocaleString("en-IN") + "</strong><span>reviews counted</span></div>" +
      '<div class="hero-stat"><strong>' + languages.length + "</strong><span>languages</span></div>" +
      '<div class="hero-stat"><strong>' + certified.length + "</strong><span>Certified Sahi</span></div>" +
      "</div></section>" +

      '<section class="section" id="trending"><div class="section-head"><h2>Trending now</h2><p>Most-reviewed titles, weighted to recent releases.</p></div>' +
      '<div class="shelf">' + trending.map(function (t) { return cardHTML(t, ratings); }).join("") + "</div></section>" +

      '<section class="section" id="new"><div class="section-head"><h2>New releases</h2><p>Latest arrivals in the catalog.</p></div>' +
      '<div class="shelf">' + newest.map(function (t) { return cardHTML(t, ratings); }).join("") + "</div></section>" +

      '<section class="section" id="certified"><div class="section-head"><h2>Certified Sahi</h2><p>Critic ≥ 75% and audience ≥ 75%, with at least 10 critic and 50 audience reviews.</p></div>' +
      gridHTML(certified, ratings) + "</section>" +

      '<section class="section" id="catalog"><div class="section-head"><h2>Full catalog</h2><p>Search by title or cast, then filter by language, genre and type.</p></div>' +
      '<div class="filters" role="search">' +
      '<label>Search<input id="fSearch" type="search" placeholder="Try “Fahadh” or “thriller”" value="' + esc(filterState.q) + '" /></label>' +
      '<label>Language<select id="fLanguage">' + optionsHTML(["All"].concat(languages), filterState.language) + "</select></label>" +
      '<label>Genre<select id="fGenre">' + optionsHTML(["All"].concat(uniqueValues("genres")), filterState.genre) + "</select></label>" +
      '<label>Type<select id="fType">' + optionsHTML(["All", "Movie", "OTT Show"], filterState.type) + "</select></label>" +
      '<label>Sort<select id="fSort">' +
      [["trending", "Trending"], ["newest", "Newest"], ["critic", "Critic score"], ["audience", "Audience score"], ["az", "A–Z"]].map(function (o) {
        return '<option value="' + o[0] + '"' + (filterState.sort === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("") + "</select></label>" +
      '<div class="filter-extra"><label class="checkbox-label"><input id="fCertified" type="checkbox"' + (filterState.certifiedOnly ? " checked" : "") + " /> Certified Sahi only</label>" +
      '<button class="btn btn-ghost" id="fClear" type="button">Clear filters</button>' +
      '<span class="results-count" id="resultsCount"></span></div></div>' +
      '<div id="catalogResults"></div></section>';

    function refreshCatalog() {
      var r = getRatings();
      var list = applyFilters(r);
      document.getElementById("catalogResults").innerHTML = gridHTML(list, r);
      document.getElementById("resultsCount").textContent = list.length + " of " + TITLES.length + " titles";
    }
    refreshCatalog();

    document.getElementById("fSearch").addEventListener("input", function (e) { filterState.q = e.target.value; refreshCatalog(); });
    document.getElementById("fLanguage").addEventListener("change", function (e) { filterState.language = e.target.value; refreshCatalog(); });
    document.getElementById("fGenre").addEventListener("change", function (e) { filterState.genre = e.target.value; refreshCatalog(); });
    document.getElementById("fType").addEventListener("change", function (e) { filterState.type = e.target.value; refreshCatalog(); });
    document.getElementById("fSort").addEventListener("change", function (e) { filterState.sort = e.target.value; refreshCatalog(); });
    document.getElementById("fCertified").addEventListener("change", function (e) { filterState.certifiedOnly = e.target.checked; refreshCatalog(); });
    document.getElementById("fClear").addEventListener("click", function () {
      filterState = { q: "", language: "All", genre: "All", type: "All", sort: "trending", certifiedOnly: false };
      renderHome("catalog");
    });

    if (scrollTo) {
      var el = document.getElementById(scrollTo);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo(0, 0);
    }
  }

  // ---------- Detail ----------
  function userRatingFor(titleId) {
    var user = currentUser();
    if (!user) return null;
    var found = null;
    getRatings().forEach(function (r) { if (r.titleId === titleId && r.username === user) found = r; });
    return found;
  }
  function scorePanel(title, s) {
    var isCritic = title === "Critics";
    var pct = isCritic ? s.criticPct : s.audiencePct;
    var sahi = isCritic ? s.criticSahi : s.audienceSahi;
    var total = isCritic ? s.criticTotal : s.audienceTotal;
    return '<div class="score-panel"><h3>' + title + " Sahi score</h3>" +
      '<div class="big">' + pct + "%</div>" +
      '<div class="bar" role="img" aria-label="' + pct + '% Sahi"><div style="width:' + pct + '%"></div></div>' +
      '<div class="muted">' + sahi + " Sahi · " + (total - sahi) + " Nahi · " + total + " reviews</div></div>";
  }
  function renderDetail(id) {
    var t = null;
    TITLES.forEach(function (x) { if (x.id === id) t = x; });
    if (!t) { app.innerHTML = '<div class="empty-state"><h2>Title not found</h2><p><a href="#/">Back to home</a></p></div>'; return; }
    var ratings = getRatings();
    var s = L.scoresFor(t, ratings);
    var certified = L.isCertified(t, ratings);
    var reasons = L.badgeReasons(t, ratings);
    var user = currentUser();
    var mine = userRatingFor(t.id);
    var titleRatings = ratings.filter(function (r) { return r.titleId === t.id; })
      .sort(function (a, b) { return b.updatedAt - a.updatedAt; });

    var badgeBox = certified
      ? '<div class="badge-box"><span class="badge">Certified Sahi</span><h3 style="margin-top:10px">This title qualifies</h3><p class="muted">Critic ' + s.criticPct + '% and audience ' + s.audiencePct + '% both clear 75%, backed by ' + s.criticTotal + " critic and " + s.audienceTotal + " audience reviews.</p></div>"
      : '<div class="badge-box not"><h3>Not Certified Sahi yet</h3><p class="muted">The badge needs critic ≥ 75%, audience ≥ 75%, at least 10 critic reviews and 50 audience reviews. Right now:</p><ul>' +
        reasons.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul></div>";

    var ratePanel;
    if (!user) {
      ratePanel = '<div class="panel"><h2>Rate this title</h2><p class="muted">Sign in to mark it Sahi or Nahi with a short review. Your rating updates the audience score instantly.</p>' +
        '<button class="btn btn-primary" id="openAuthBtn" type="button">Sign in to rate</button></div>';
    } else {
      ratePanel = '<div class="panel"><h2>' + (mine ? "Your rating" : "Rate this title") + '</h2>' +
        (mine ? '<p class="muted">You marked this <strong>' + (mine.verdict === "sahi" ? "Sahi" : "Nahi") + "</strong>. You can change it below; it still counts once.</p>" : "") +
        '<form class="review-form" id="reviewForm">' +
        '<div class="verdict-row" role="group" aria-label="Your verdict">' +
        '<button type="button" class="btn btn-sahi" id="verdictSahi" aria-pressed="' + (mine && mine.verdict === "sahi" ? "true" : "false") + '">Sahi — fresh</button>' +
        '<button type="button" class="btn btn-nahi" id="verdictNahi" aria-pressed="' + (mine && mine.verdict === "nahi" ? "true" : "false") + '">Nahi — rotten</button></div>' +
        '<label>Short review<textarea id="reviewText" rows="3" maxlength="280" placeholder="What did you think? (max 280 characters)">' + (mine ? esc(mine.review) : "") + "</textarea></label>" +
        '<p class="form-error" id="reviewError" role="alert"></p>' +
        '<button class="btn btn-primary" type="submit">' + (mine ? "Update my rating" : "Submit rating") + "</button></form></div>";
    }

    var reviewsHTML = '<div class="review"><div class="review-head"><span class="pill seed">Critics</span><strong>Critic consensus</strong></div><p>' + esc(t.criticSummary) + "</p></div>" +
      '<div class="review"><div class="review-head"><span class="pill seed">Audience</span><strong>Audience snapshot</strong></div><p>' + esc(t.audienceSummary) + "</p></div>" +
      titleRatings.map(function (r) {
        return '<div class="review"><div class="review-head"><span class="pill ' + r.verdict + '">' + (r.verdict === "sahi" ? "Sahi" : "Nahi") + "</span><strong>" + esc(r.username) + "</strong>" +
          '<span class="muted">' + new Date(r.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) + "</span></div>" +
          (r.review ? "<p>" + esc(r.review) + "</p>" : "") + "</div>";
      }).join("");

    app.innerHTML =
      '<section class="detail"><a class="back-link" href="#/catalog">← Back to catalog</a>' +
      '<div class="detail-grid"><div class="detail-poster">' + posterHTML(t, true) + "</div><div>" +
      "<h1>" + esc(t.title) + "</h1>" +
      (certified ? '<span class="badge">Certified Sahi</span>' : "") +
      '<div class="detail-meta"><span><strong>Language:</strong> ' + esc(t.language) + '</span><span><strong>Type:</strong> ' + esc(t.type) + '</span><span><strong>Released:</strong> ' + fmtDate(t.releaseDate) + '</span><span><strong>Runtime:</strong> ' + esc(t.runtime) + "</span></div>" +
      '<div class="genre-tags">' + t.genres.map(function (g) { return '<span class="tag">' + esc(g) + "</span>"; }).join("") + "</div>" +
      '<p class="synopsis">' + esc(t.synopsis) + "</p>" +
      '<p><strong>Cast:</strong> ' + esc(t.cast.join(", ")) + "</p>" +
      '<div class="score-panels">' + scorePanel("Critics", s) + scorePanel("Audience", s) + "</div>" +
      badgeBox +
      "</div></div>" +
      ratePanel +
      '<div class="panel"><h2>Reviews</h2><div class="review-list">' + reviewsHTML + "</div></div>" +
      "</section>";
    window.scrollTo(0, 0);

    var openAuthBtn = document.getElementById("openAuthBtn");
    if (openAuthBtn) openAuthBtn.addEventListener("click", openAuth);

    if (user) {
      var verdict = mine ? mine.verdict : null;
      var sahiBtn = document.getElementById("verdictSahi");
      var nahiBtn = document.getElementById("verdictNahi");
      function setVerdict(v) {
        verdict = v;
        sahiBtn.setAttribute("aria-pressed", v === "sahi" ? "true" : "false");
        nahiBtn.setAttribute("aria-pressed", v === "nahi" ? "true" : "false");
      }
      sahiBtn.addEventListener("click", function () { setVerdict("sahi"); });
      nahiBtn.addEventListener("click", function () { setVerdict("nahi"); });
      document.getElementById("reviewForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var err = document.getElementById("reviewError");
        var review = document.getElementById("reviewText").value.trim();
        if (!verdict) { err.textContent = "Pick Sahi or Nahi first."; return; }
        if (review.length < 3) { err.textContent = "Add a short review (at least 3 characters)."; return; }
        var before = L.scoresFor(t, getRatings());
        var all = getRatings().filter(function (r) { return !(r.titleId === t.id && r.username === user); });
        all.push({ titleId: t.id, username: user, verdict: verdict, review: review, updatedAt: Date.now() });
        writeJSON(LS_RATINGS, all);
        var after = L.scoresFor(t, all);
        renderDetail(t.id);
        toast("Rating saved. Audience score: " + before.audiencePct + "% → " + after.audiencePct + "% (" + after.audienceTotal + " reviews).");
      });
    }
  }

  // ---------- Auth ----------
  function hashPassword(pw) {
    // Demo-grade local hashing: SHA-256 when available, FNV fallback.
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode("sahinahi:" + pw)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      }).catch(function () { return fnv(pw); });
    }
    return Promise.resolve(fnv(pw));
  }
  function fnv(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return "fnv" + h.toString(16);
  }
  function renderAccount() {
    var user = currentUser();
    if (user) {
      accountArea.innerHTML = '<span class="user-chip">@' + esc(user) + '</span><button class="btn btn-ghost" id="logoutBtn" type="button">Sign out</button>';
      document.getElementById("logoutBtn").addEventListener("click", function () {
        writeJSON(LS_SESSION, null);
        renderAccount();
        route();
        toast("Signed out.");
      });
    } else {
      accountArea.innerHTML = '<button class="btn btn-primary" id="loginBtn" type="button">Sign in</button>';
      document.getElementById("loginBtn").addEventListener("click", openAuth);
    }
  }
  function openAuth() {
    authModal.hidden = false;
    document.getElementById("authError").textContent = "";
    document.getElementById("authUsername").focus();
  }
  function closeAuth() { authModal.hidden = true; }
  document.getElementById("authClose").addEventListener("click", closeAuth);
  authModal.addEventListener("click", function (e) { if (e.target === authModal) closeAuth(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAuth(); });

  function loginAs(username) {
    writeJSON(LS_SESSION, username);
    closeAuth();
    renderAccount();
    route();
    toast("Welcome, @" + username + ". You can rate titles now.");
  }
  document.getElementById("demoLoginBtn").addEventListener("click", function () {
    var users = getUsers();
    var exists = users.some(function (u) { return u.username === "demo"; });
    if (exists) { loginAs("demo"); return; }
    hashPassword("sahi123").then(function (h) {
      users.push({ username: "demo", passHash: h, createdAt: Date.now() });
      writeJSON(LS_USERS, users);
      loginAs("demo");
    });
  });
  document.getElementById("authForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var mode = (e.submitter && e.submitter.dataset.mode) || "login";
    var username = document.getElementById("authUsername").value.trim();
    var password = document.getElementById("authPassword").value;
    var err = document.getElementById("authError");
    if (username.length < 3) { err.textContent = "Username needs at least 3 characters."; return; }
    hashPassword(password).then(function (h) {
      var users = getUsers();
      var found = null;
      users.forEach(function (u) { if (u.username.toLowerCase() === username.toLowerCase()) found = u; });
      if (mode === "signup") {
        if (found) { err.textContent = "That username is taken. Sign in instead."; return; }
        users.push({ username: username, passHash: h, createdAt: Date.now() });
        writeJSON(LS_USERS, users);
        loginAs(username);
      } else {
        if (!found) { err.textContent = "No account with that username. Create one instead."; return; }
        if (found.passHash !== h) { err.textContent = "Wrong password for that username."; return; }
        loginAs(found.username);
      }
    });
  });

  // ---------- Router ----------
  function route() {
    var hash = location.hash || "#/";
    var titleMatch = hash.match(/^#\/title\/(.+)$/);
    if (titleMatch) { renderDetail(decodeURIComponent(titleMatch[1])); return; }
    if (hash === "#/catalog") { renderHome("catalog"); return; }
    if (hash === "#/certified") { renderHome("certified"); return; }
    renderHome(null);
  }
  window.addEventListener("hashchange", route);
  renderAccount();
  route();
})();
