// Shared tier support for the P3 grainage report pages.
//
// The 7 "P3 Grainage Report" pages also serve P2 grainages: the backend queries
// only filter by grainageId, so the data is right for any grainage. A page
// rendered with tier="P2" relabels itself one tier down — a P2 grainage gets its
// cocoons from P3 farms and sends DFLs on to P2 farms — so P3→P2 and P4→P3
// (ಪಿ3→ಪಿ2, ಪಿ4→ಪಿ3), lists only P2 grainages, and asks the backend for P2
// PDF/Excel headings (tier param). tier="P3" (the default) changes nothing.

export const isP2Tier = (tier) => String(tier || "").trim().toUpperCase() === "P2";

// Shift every tier label in a P3 text down one tier when tier is P2.
export const tierText = (text, tier) => {
  if (text === null || text === undefined || !isP2Tier(tier)) return text;
  return String(text)
    .replace(/ಪಿ3/g, "ಪಿ2")
    .replace(/ಪಿ4/g, "ಪಿ3")
    .replace(/\bP3\b/g, "P2")
    .replace(/\bP4\b/g, "P3");
};

// Labels used in the page JSX: T3/T4 = "P3"/"P4" (P2 page: "P2"/"P3"),
// K3/K4 = the Kannada ಪಿ3/ಪಿ4 equivalents, tt = tierText bound to the tier,
// key = "p3"/"p2" for download file names.
export const tierLabels = (tier) => {
  const p2 = isP2Tier(tier);
  return {
    tier: p2 ? "P2" : "P3",
    key: p2 ? "p2" : "p3",
    T3: p2 ? "P2" : "P3",
    T4: p2 ? "P3" : "P4",
    K3: p2 ? "ಪಿ2" : "ಪಿ3",
    K4: p2 ? "ಪಿ3" : "ಪಿ4",
    tt: (text) => tierText(text, tier),
  };
};

// P2 pages list only grainages whose grainage_master.grainage_type is P2.
// P3 pages keep the full list, as before.
export const filterGrainagesByTier = (list, tier) => {
  const rows = Array.isArray(list) ? list : [];
  if (!isP2Tier(tier)) return rows;
  return rows.filter((g) => String(g?.grainageType || "").trim().toUpperCase() === "P2");
};
