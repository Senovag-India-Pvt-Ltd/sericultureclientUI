// SV-017: shared helpers for the scheme rule / parameter audit trail (master-data /v1/config-audit).

export const AUDIT_BASE = process.env.REACT_APP_API_BASE_URL_MASTER_DATA + "config-audit/";

export const ACTIONS = {
  ADD: { label: "Added", tone: "add" },
  EDIT: { label: "Changed", tone: "edit" },
  DELETE: { label: "Deleted", tone: "del" },
  DENIED: { label: "Refused (no permission)", tone: "deny" },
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
.cah-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}
.cah-badge.add{background:#e6f6ee;color:#17784a}
.cah-badge.edit{background:#e8f0fe;color:#1d4fb8}
.cah-badge.del{background:#fdecec;color:#b3261e}
.cah-badge.deny{background:#fff4e0;color:#9a5b00}
.cah-event{border:1px solid #e5e9f2;border-radius:10px;padding:12px 14px;margin-bottom:12px;background:#fff}
.cah-event .hd{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;color:#526484}
.cah-event .hd b{color:#364a63}
.cah-table{width:100%;font-size:13px;border-collapse:collapse}
.cah-table th{background:#f5f6fa;color:#526484;font-weight:600;padding:6px 8px;text-align:left;border-bottom:1px solid #e5e9f2}
.cah-table td{padding:6px 8px;border-bottom:1px solid #f0f2f7;vertical-align:top;word-break:break-word}
.cah-old{color:#b3261e;text-decoration:line-through;text-decoration-color:rgba(179,38,30,.45)}
.cah-new{color:#17784a;font-weight:600}
.cah-empty{text-align:center;color:#8094ae;padding:28px 8px}
`;
