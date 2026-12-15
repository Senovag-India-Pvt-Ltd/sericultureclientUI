// SV-017: shared helpers for the scheme rule / parameter audit trail (master-data /v1/config-audit).

export const AUDIT_BASE = process.env.REACT_APP_API_BASE_URL_MASTER_DATA + "config-audit/";

export const ACTIONS = {
  ADD: { label: "Added", tone: "add", icon: "plus" },
  EDIT: { label: "Changed", tone: "edit", icon: "edit-alt" },
  DELETE: { label: "Deleted", tone: "del", icon: "trash-alt" },
  DENIED: { label: "Refused (no permission)", tone: "deny", icon: "shield-alert" },
};

// "centralShare" -> "Central Share", "scSubSchemeDetailsId" -> "Sc Sub Scheme Details Id"
export const fieldLabel = (f) => {
  if (!f) return "";
  const s = f.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const fmtDate = (d) => {
  if (!d) return "-";
  const x = new Date(d);
  return isNaN(x) ? String(d) : x.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
};

export const fmtTime = (d) => {
  if (!d) return "";
  const x = new Date(d);
  return isNaN(x) ? "" : x.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

// "just now", "5 min ago", "3 h ago", "2 days ago", else the date.
export const relTime = (d) => {
  if (!d) return "-";
  const x = new Date(d);
  if (isNaN(x)) return String(d);
  const s = Math.round((Date.now() - x.getTime()) / 1000);
  if (s < 0) return x.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) { const n = Math.floor(s / 86400); return `${n} day${n > 1 ? "s" : ""} ago`; }
  return x.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

// Day heading for a timeline group: Today / Yesterday / Monday, 01 Dec 2026.
export const dayLabel = (d) => {
  const x = new Date(d);
  if (isNaN(x)) return "-";
  const day = new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((today - day) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return x.toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "short", year: "numeric" });
};

// Groups events (already newest first) into [{ key, label, events }] by calendar day.
export const groupByDay = (events) => {
  const out = [];
  (events || []).forEach((e) => {
    const x = new Date(e.changedDate);
    const k = isNaN(x) ? "unknown" : `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
    let g = out[out.length - 1];
    if (!g || g.key !== k) { g = { key: k, label: dayLabel(e.changedDate), events: [] }; out.push(g); }
    g.events.push(e);
  });
  return out;
};

export const show = (v) => (v === null || v === undefined || v === "" ? "—" : v);

// Rows of one save share entity, record, user, action and timestamp: group them into one change event.
export const groupEvents = (items) => {
  const out = [];
  const index = {};
  (items || []).forEach((r) => {
    const k = [r.entityName, r.recordId, r.changedBy, r.action, r.changedDate].join("|");
    if (!index[k]) {
      index[k] = { key: k, ...r, fields: [] };
      out.push(index[k]);
    }
    if (r.fieldName) index[k].fields.push(r);
  });
  return out;
};

export const auditStyles = `
.cah-badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;white-space:nowrap;letter-spacing:.2px}
.cah-badge.add{background:#e6f6ee;color:#17784a}
.cah-badge.edit{background:#e8f0fe;color:#1d4fb8}
.cah-badge.del{background:#fdecec;color:#b3261e}
.cah-badge.deny{background:#fff4e0;color:#9a5b00}
.cah-card{position:relative;background:#fff;border:1px solid #e6eaf2;border-left:4px solid #1d4fb8;border-radius:12px;padding:14px 16px;margin-bottom:12px;box-shadow:0 1px 2px rgba(16,24,40,.04);transition:box-shadow .15s,transform .15s}
.cah-card:hover{box-shadow:0 6px 18px rgba(16,24,40,.08)}
.cah-card.tone-add{border-left-color:#17784a}.cah-card.tone-del{border-left-color:#b3261e}.cah-card.tone-deny{border-left-color:#e08a00;background:#fffdf8}
.cah-card-hd{display:flex;align-items:flex-start;gap:12px}
.cah-dot{flex:0 0 36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:17px}
.cah-dot.add{background:#e6f6ee;color:#17784a}.cah-dot.edit{background:#e8f0fe;color:#1d4fb8}.cah-dot.del{background:#fdecec;color:#b3261e}.cah-dot.deny{background:#fff1d6;color:#b86e00}
.cah-card-title{flex:1;min-width:0}
.cah-card-line1{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.cah-screen{font-weight:700;color:#1c2b46;font-size:14.5px}
.cah-rec{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#526484;background:#f1f3f9;border-radius:6px;padding:1px 7px}
.cah-card-line2{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:4px;font-size:12.5px;color:#526484}
.cah-card-line2 b{color:#364a63;font-weight:600}
.cah-avatar{width:20px;height:20px;border-radius:50%;background:linear-gradient(135deg,#1d4fb8,#3b8be8);color:#fff;font-size:10.5px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
.cah-role{background:#f1f3f9;color:#526484;border-radius:999px;padding:1px 8px;font-size:11.5px}
.cah-when{text-align:right;white-space:nowrap;line-height:1.25}
.cah-when .rel{display:block;font-size:12.5px;font-weight:600;color:#364a63}
.cah-when .abs{display:block;font-size:11.5px;color:#8094ae}
.cah-diff{margin-top:12px;border:1px solid #eef1f6;border-radius:10px;overflow:hidden}
.cah-diff-head,.cah-diff-row{display:grid;grid-template-columns:minmax(120px,1.1fr) 1fr 28px 1fr;align-items:center;gap:8px;padding:8px 12px}
.cah-diff-head{background:#f7f8fc;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#8094ae}
.cah-diff-row{font-size:13px;border-top:1px solid #f0f2f7}
.cah-diff-row .fld{color:#364a63;font-weight:500}
.cah-diff-row .val{word-break:break-word}
.cah-diff-row .arr{color:#b7c2d0;text-align:center}
.cah-old{color:#b3261e;background:#fdf1f0;border-radius:6px;padding:2px 8px;text-decoration:line-through;text-decoration-color:rgba(179,38,30,.45);justify-self:start}
.cah-new{color:#17784a;background:#ecf8f1;border-radius:6px;padding:2px 8px;font-weight:600;justify-self:start}
.cah-none{color:#b7c2d0}
.cah-denied{display:flex;gap:10px;align-items:flex-start;margin-top:12px;padding:10px 12px;border-radius:10px;background:#fff6e5;color:#7a4a00;font-size:13px}
.cah-denied .icon{font-size:18px;margin-top:1px}
.cah-denied code,.cah-path code{display:inline-block;margin-top:4px;font-size:12px;color:#526484;background:rgba(255,255,255,.7);border-radius:6px;padding:1px 6px}
.cah-path{margin-top:8px}
.cah-empty{text-align:center;color:#8094ae;padding:36px 8px}
.cah-empty .icon{font-size:36px;color:#c5cfdc;display:block;margin-bottom:8px}
@media (max-width:576px){
  .cah-card-hd{flex-wrap:wrap}.cah-when{text-align:left;width:100%;padding-left:48px}.cah-when .rel,.cah-when .abs{display:inline;margin-right:6px}
  .cah-diff-head{display:none}
  .cah-diff-row{grid-template-columns:1fr auto 1fr;grid-template-areas:"f f f" "o a n"}
  .cah-diff-row .fld{grid-area:f;font-size:12px;color:#8094ae}.cah-diff-row .val.cah-old,.cah-diff-row .val:nth-child(2){grid-area:o}.cah-diff-row .arr{grid-area:a}.cah-diff-row .val:nth-child(4){grid-area:n}
}
`;
