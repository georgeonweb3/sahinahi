// SahiNahi score logic. Loaded by the browser app and by test.mjs.
(function (root) {
  function pct(sahi, total) {
    if (!total) return 0;
    return Math.round((sahi / total) * 100);
  }
  // Certified Sahi rule: both scores at least 75% Sahi, with enough reviews
  // behind each number for the percentage to mean something.
  var BADGE = { minCriticPct: 75, minAudiencePct: 75, minCriticReviews: 10, minAudienceReviews: 50 };
  function scoresFor(title, ratings) {
    var audienceSahi = title.audience.sahi;
    var audienceTotal = title.audience.total;
    (ratings || []).forEach(function (r) {
      if (r.titleId === title.id) {
        audienceTotal += 1;
        if (r.verdict === "sahi") audienceSahi += 1;
      }
    });
    return {
      criticPct: pct(title.critic.sahi, title.critic.total),
      criticSahi: title.critic.sahi,
      criticTotal: title.critic.total,
      audiencePct: pct(audienceSahi, audienceTotal),
      audienceSahi: audienceSahi,
      audienceTotal: audienceTotal
    };
  }
  function isCertified(title, ratings) {
    var s = scoresFor(title, ratings);
    return s.criticPct >= BADGE.minCriticPct &&
      s.audiencePct >= BADGE.minAudiencePct &&
      s.criticTotal >= BADGE.minCriticReviews &&
      s.audienceTotal >= BADGE.minAudienceReviews;
  }
  function badgeReasons(title, ratings) {
    var s = scoresFor(title, ratings);
    var reasons = [];
    if (s.criticPct < BADGE.minCriticPct) reasons.push("Critic score " + s.criticPct + "% is below 75%");
    if (s.audiencePct < BADGE.minAudiencePct) reasons.push("Audience score " + s.audiencePct + "% is below 75%");
    if (s.criticTotal < BADGE.minCriticReviews) reasons.push("Needs at least 10 critic reviews");
    if (s.audienceTotal < BADGE.minAudienceReviews) reasons.push("Needs at least 50 audience reviews");
    return reasons;
  }
  function trendScore(title, ratings) {
    var s = scoresFor(title, ratings);
    var year = Number(String(title.releaseDate).slice(0, 4)) || 2000;
    return s.audienceTotal + Math.max(0, year - 2010) * 25 + s.audiencePct;
  }
  var api = { pct: pct, BADGE: BADGE, scoresFor: scoresFor, isCertified: isCertified, badgeReasons: badgeReasons, trendScore: trendScore };
  root.SahiLogic = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
