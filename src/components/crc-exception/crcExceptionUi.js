// SV-019: shared bits for CRC (Chawki Rearing Centre) sale exceptions - API base, labels, formatting and styles.

export const CRC_EXCEPTION_BASE = `${process.env.REACT_APP_API_BASE_URL_CHAWKI_MANAGEMENT || ""}crc-sale-exception/`;

export const RULES = {
  DISPATCH_BEFORE_HATCHING: "Dispatch before hatching",
  CHAWKI_AGE_EXCEEDED: "Chawki too old at dispatch",
  LOT_NOT_RECEIVED: "RSP lot never supplied to a CRC",
  DFLS_EXCEED_RECEIPT: "DFLs sold exceed DFLs received",
  RATE_OUT_OF_RANGE: "Rate per 100 DFLs out of range",
  PRICE_MISMATCH: "Price does not match rate x DFLs",
  DUPLICATE_SALE: "Duplicate sale to the same farmer",
};

export const STATUSES = {
  OPEN: { label: "Open", tone: "open" },
  REVIEWED: { label: "Under review", tone: "reviewed" },
  CLOSED: { label: "Closed", tone: "closed" },
  RESOLVED: { label: "Auto-resolved", tone: "resolved" },
};

export const ACTIONS = {
  DETECTED: { label: "Detected", icon: "alert-circle", tone: "open" },
  NOTIFIED: { label: "Officials alerted", icon: "bell", tone: "info" },
  ACKNOWLEDGED: { label: "Acknowledged", icon: "check", tone: "info" },
  RECHECKED: { label: "Re-checked after edit", icon: "reload", tone: "info" },
  REVIEWED: { label: "Marked under review", icon: "eye", tone: "reviewed" },
  CLOSED: { label: "Closed", icon: "lock", tone: "closed" },
  REOPENED: { label: "Reopened", icon: "unlock", tone: "open" },
  AUTO_RESOLVED: { label: "Auto-resolved (sale corrected)", icon: "check-circle", tone: "resolved" },
};

export const LEVELS = { TSC: "TSC officer", ADS: "ADS (taluk)", DD: "DD (district)", JD: "JD (division)" };

export const SMS = {
  SENT: { label: "SMS sent", tone: "ok" },
  QUEUED: { label: "SMS queued", tone: "info" },
  FAILED: { label: "SMS failed", tone: "bad" },
  NO_MOBILE: { label: "No mobile", tone: "muted" },
  NO_TEMPLATE: { label: "SMS template not set", tone: "muted" },
  DISABLED: { label: "SMS off", tone: "muted" },
};

export const ruleLabel = (code, fallback) => RULES[code] || fallback || code || "-";

export const dmy = (s) => {
  if (!s) return "-";
  const [y, m, d] = String(s).substring(0, 10).split("-");
  return d && m && y ? `${d}-${m}-${y}` : String(s);
};

/** Timestamps arrive as ISO with a UTC offset ("2026-12-04T05:49:21.397+00:00"); shown in the browser's local time. */
export const dmyTime = (s) => {
  if (!s) return "-";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return dmy(s);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const money = (v) => (v === null || v === undefined || v === "" ? "-" : `Rs ${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`);

export const crcStyles = `
  .crx-badge { display:inline-flex; align-items:center; gap:4px; border-radius:999px; padding:2px 9px; font-size:.7rem; font-weight:800; white-space:nowrap; }
  .crx-badge.open { background:#fde3e8; color:#b4234a; }
  .crx-badge.reviewed { background:#fff4d6; color:#946200; }
  .crx-badge.closed { background:#e9edf2; color:#4a5568; }
  .crx-badge.resolved { background:#e3f6ec; color:#18794e; }
  .crx-badge.info { background:#eaf3fd; color:#1e67a8; }
  .crx-badge.high { background:#b4234a; color:#fff; }
  .crx-badge.medium { background:#f6c344; color:#4a3500; }
  .crx-badge.ok { background:#e3f6ec; color:#18794e; }
  .crx-badge.bad { background:#fde3e8; color:#b4234a; }
  .crx-badge.muted { background:#f0f2f5; color:#6b7a8c; }
  .crx-flag { display:inline-flex; align-items:center; gap:4px; border-radius:8px; padding:3px 9px; font-size:.72rem; font-weight:800;
              border:1px solid #f3c3cf; background:#fff5f7; color:#b4234a; text-decoration:none; white-space:nowrap; cursor:pointer; }
  .crx-flag:hover { background:#fde3e8; color:#8f1b3b; }
  .crx-flag.medium { border-color:#f3dc9a; background:#fffaeb; color:#946200; }
  .crx-banner { display:flex; align-items:flex-start; gap:10px; border:1px solid #f3c3cf; background:linear-gradient(135deg,#fff5f7,#fdecef);
                border-radius:12px; padding:12px 14px; margin-bottom:14px; color:#8f1b3b; }
  .crx-banner .ic { font-size:1.3rem; line-height:1; }
  .crx-banner b { color:#b4234a; }
  .crx-banner ul { margin:4px 0 0; padding-left:18px; font-size:.84rem; }
  .crx-modal .modal-content { border:none; border-radius:16px; overflow:hidden; box-shadow:0 18px 48px rgba(16,42,77,.25); }
  .crx-modal .modal-header { background:linear-gradient(90deg,#174f86,#3b8dd6); color:#fff; border:none; padding:14px 18px; }
  .crx-modal .modal-title { font-size:1rem; font-weight:800; color:#fff; display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
  .crx-modal .btn-close { filter:invert(1) grayscale(1) brightness(2); opacity:.9; }
  .crx-modal .modal-body { background:#f6f8fb; padding:16px 18px; }
  .crx-card { background:#fff; border:1px solid #e3eaf3; border-radius:12px; padding:12px 14px; margin-bottom:12px; }
  .crx-card h6 { font-size:.8rem; font-weight:800; color:#1e67a8; text-transform:uppercase; letter-spacing:.3px; margin:0 0 8px; }
  .crx-reason { font-size:.92rem; color:#1f2d3d; font-weight:600; }
  .crx-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); gap:8px 14px; }
  .crx-grid div { font-size:.82rem; color:#1f2d3d; } .crx-grid span { display:block; font-size:.7rem; color:#6b7a8c; font-weight:700; }
  .crx-grid .changed { color:#b4234a; font-weight:800; }
  .crx-table { width:100%; font-size:.8rem; border-collapse:collapse; }
  .crx-table th { background:#eef3f9; color:#526484; font-weight:700; padding:6px 8px; text-align:left; }
  .crx-table td { border-top:1px solid #eef2f7; padding:6px 8px; vertical-align:top; }
  .crx-trail { list-style:none; margin:0; padding:0 0 0 6px; }
  .crx-trail li { position:relative; padding:0 0 12px 22px; border-left:2px solid #dbe5f0; font-size:.82rem; }
  .crx-trail li:last-child { border-left-color:transparent; padding-bottom:0; }
  .crx-trail li::before { content:""; position:absolute; left:-7px; top:2px; width:12px; height:12px; border-radius:50%; background:#3b8dd6; border:2px solid #fff; box-shadow:0 0 0 1px #3b8dd6; }
  .crx-trail li.open::before { background:#b4234a; box-shadow:0 0 0 1px #b4234a; }
  .crx-trail li.closed::before { background:#4a5568; box-shadow:0 0 0 1px #4a5568; }
  .crx-trail li.resolved::before { background:#18794e; box-shadow:0 0 0 1px #18794e; }
  .crx-trail li.reviewed::before { background:#d99a00; box-shadow:0 0 0 1px #d99a00; }
  .crx-trail .t { font-weight:800; color:#1f2d3d; } .crx-trail .m { color:#6b7a8c; font-size:.74rem; }
  .crx-trail .r { color:#364a63; margin-top:2px; white-space:pre-wrap; }
  .crx-act { display:flex; flex-wrap:wrap; gap:8px; align-items:flex-end; }
  .crx-act textarea { flex:1 1 280px; min-height:60px; font-size:.84rem; border-radius:10px; }
  .crx-empty { padding:28px; text-align:center; color:#6b7a8c; font-size:.86rem; }
  .crx-swal-popup { border-radius:16px !important; }
  .crx-swal-title { font-size:1.08rem !important; font-weight:800 !important; color:#1f2d3d !important; }
  .crx-swal-confirm { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .crx-swal-cancel { background:#fff; color:#4a5568; border:1px solid #d5dfeb; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .crx-swal-list { text-align:left; font-size:.84rem; margin:0; padding:0; list-style:none; max-height:280px; overflow-y:auto; }
  .crx-swal-list li { border:1px solid #f3c3cf; background:#fffafb; border-radius:10px; padding:8px 10px; margin-bottom:6px; }
  .crx-swal-list b { color:#b4234a; } .crx-swal-list span { color:#6b7a8c; font-size:.78rem; }
`;

export const swalClasses = {
  popup: "crx-swal-popup", title: "crx-swal-title", confirmButton: "crx-swal-confirm", cancelButton: "crx-swal-cancel",
};
