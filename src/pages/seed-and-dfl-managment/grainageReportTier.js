// Shared tier support for the P3 grainage report pages.
//
// The 7 "P3 Grainage Report" pages also serve P2 and P1 grainages: the backend
// queries only filter by grainageId, so the data is right for any grainage.
// A page rendered with tier="P2" relabels itself one tier down — a P2 grainage
// gets its cocoons from P3 farms and sends DFLs on to P2 farms — so P3→P2 and
// P4→P3 (ಪಿ3→ಪಿ2, ಪಿ4→ಪಿ3). tier="P1" goes two tiers down (P2 farms → P1
// farms): P3→P1 and P4→P2 (ಪಿ3→ಪಿ1, ಪಿ4→ಪಿ2). Either way the page lists only
// grainages of its own tier and asks the backend for matching PDF/Excel
// headings (tier param). tier="P3" (the default) changes nothing.

const normTier = (tier) => String(tier || "").trim().toUpperCase();

// How many tiers below P3 the page is: P2 = 1, P1 = 2, anything else = 0 (P3).
const tierShift = (tier) => {
  const t = normTier(tier);
  return t === "P2" ? 1 : t === "P1" ? 2 : 0;
};

export const isP2Tier = (tier) => normTier(tier) === "P2";
export const isP1Tier = (tier) => normTier(tier) === "P1";

// Shift every tier label in a P3 text down to the page's tier.
export const tierText = (text, tier) => {
  const s = tierShift(tier);
  if (text === null || text === undefined || s === 0) return text;
  return String(text)
    .replace(/ಪಿ3/g, `ಪಿ${3 - s}`)
    .replace(/ಪಿ4/g, `ಪಿ${4 - s}`)
    .replace(/\bP3\b/g, `P${3 - s}`)
    .replace(/\bP4\b/g, `P${4 - s}`);
};

// Labels used in the page JSX: T3/T4 = "P3"/"P4" (P2 page: "P2"/"P3",
// P1 page: "P1"/"P2"), K3/K4 = the Kannada equivalents, tt = tierText bound to
// the tier, key = "p3"/"p2"/"p1" for download file names.
export const tierLabels = (tier) => {
  const s = tierShift(tier);
  const n3 = 3 - s;
  const n4 = 4 - s;
  return {
    tier: `P${n3}`,
    key: `p${n3}`,
    T3: `P${n3}`,
    T4: `P${n4}`,
    K3: `ಪಿ${n3}`,
    K4: `ಪಿ${n4}`,
    tt: (text) => tierText(text, tier),
  };
};

// P2 / P1 pages list only grainages whose grainage_master.grainage_type is that
// tier. P3 pages keep the full list, as before.
export const filterGrainagesByTier = (list, tier) => {
  const rows = Array.isArray(list) ? list : [];
  const s = tierShift(tier);
  if (s === 0) return rows;
  const want = `P${3 - s}`;
  return rows.filter((g) => normTier(g?.grainageType) === want);
};
