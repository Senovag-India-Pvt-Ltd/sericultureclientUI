import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dropdown, Spinner } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";

// SV-005: alert for the field officer when the application workflow assigns them an application at a PRE / POST
// INSPECTION stage (no separate task logic - read from the workflow by dbt /v1/inspection-alert). Header pill with the
// count + list (Acknowledge / Open the stage in the Services dashboard) and a one-time popup after login when there
// are new (unacknowledged) inspections. Re-checked every 2 minutes and right after an acknowledgement.

const baseURLDBT = process.env.REACT_APP_API_BASE_URL_DBT;
const CACHE_KEY = "sv005InspectionAlert";
const POPUP_KEY = "sv005InspectionAlertPopup"; // localStorage: cleared on logout, so the popup shows once per login
const CACHE_MS = 2 * 60 * 1000;
const REFRESH_EVENT = "sv005-inspection-alert-refresh";
const EMPTY = { total: 0, newCount: 0, pre: 0, post: 0, items: [] };

const KIND = { PRE: { label: "Pre-inspection", tone: "pre" }, POST: { label: "Post-inspection", tone: "post" }, INSPECTION: { label: "Inspection", tone: "ins" } };

const styles = `
  .ina-pill { display:inline-flex; align-items:center; gap:8px; cursor:pointer; border:1px solid #c7ddf3;
              background:linear-gradient(135deg,#f3f8fe 0%,#e2eefb 100%); color:#1e67a8; border-radius:999px;
              padding:4px 12px 4px 4px; font-weight:700; font-size:.82rem; white-space:nowrap;
              box-shadow:0 2px 8px rgba(30,103,168,.15); transition:transform .15s, box-shadow .15s; }
  .ina-pill:hover { transform:translateY(-1px); box-shadow:0 6px 14px rgba(30,103,168,.25); }
  .ina-pill.has-new { border-color:#f3c3cf; background:linear-gradient(135deg,#fff5f7 0%,#fde3e8 100%); color:#c43257; box-shadow:0 2px 8px rgba(196,50,87,.18); }
  .ina-dot { width:26px; height:26px; border-radius:50%; background:#1e67a8; color:#fff; display:inline-flex;
             align-items:center; justify-content:center; font-size:.76rem; font-weight:800; }
  .ina-pill.has-new .ina-dot { background:#c43257; }
  .ina-menu { width:400px; max-width:92vw; padding:0 !important; border:none !important; border-radius:14px !important; overflow:hidden;
              box-shadow:0 12px 32px rgba(16,42,77,.22) !important; }
  .ina-head { background:linear-gradient(90deg,#174f86,#3b8dd6); color:#fff; padding:12px 14px; display:flex; align-items:center; gap:8px; }
  .ina-head b { font-size:.92rem; } .ina-head small { color:#dceafa; display:block; font-size:.74rem; }
  .ina-head .ina-all { margin-left:auto; border:1px solid rgba(255,255,255,.5); background:rgba(255,255,255,.14); color:#fff;
                       border-radius:8px; font-size:.74rem; font-weight:700; padding:4px 10px; white-space:nowrap; }
  .ina-head .ina-all:disabled { opacity:.6; }
  .ina-list { max-height:60vh; overflow-y:auto; background:#fff; }
  .ina-item { padding:10px 14px; border-bottom:1px solid #eef2f7; display:flex; flex-direction:column; gap:3px; }
  .ina-item.new { background:#fffafb; border-left:3px solid #c43257; }
  .ina-item .top { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  .ina-item .stage { font-size:.8rem; font-weight:800; color:#1f2d3d; }
  .ina-item .ln { font-size:.76rem; color:#4a5568; white-space:normal; }
  .ina-item .acts { display:flex; gap:6px; margin-top:4px; }
  .ina-item .acts button { border-radius:8px; font-size:.74rem; font-weight:700; padding:3px 10px; border:1px solid #d5dfeb; background:#fff; color:#1e67a8; }
  .ina-item .acts button.primary { background:linear-gradient(90deg,#1e67a8,#3b8dd6); border:none; color:#fff; }
  .ina-badge { border-radius:999px; padding:1px 8px; font-size:.66rem; font-weight:800; white-space:nowrap; }
  .ina-badge.pre { background:#eef6ff; color:#1e67a8; } .ina-badge.post { background:#e7f7ee; color:#18794e; }
  .ina-badge.ins { background:#f0f2f5; color:#4a5568; } .ina-badge.new { background:#c43257; color:#fff; }
  .ina-empty { padding:20px; text-align:center; color:#6b7a8c; font-size:.82rem; }
  .ina-swal-popup { border-radius:16px !important; padding-bottom:18px !important; }
  .ina-swal-title { font-size:1.1rem !important; font-weight:800 !important; color:#1f2d3d !important; }
  .ina-swal-confirm { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .ina-swal-cancel { background:#fff; color:#4a5568; border:1px solid #d5dfeb; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .ina-swal-list { text-align:left; font-size:.84rem; margin:0; padding:0; list-style:none; max-height:280px; overflow-y:auto; }
  .ina-swal-list li { border:1px solid #e3eaf3; border-radius:10px; padding:8px 10px; margin-bottom:6px; }
  .ina-swal-list b { color:#1f2d3d; } .ina-swal-list span { color:#6b7a8c; font-size:.78rem; }
  @media (max-width:768px) { .ina-text { display:none; } .ina-pill { padding:4px; } }
`;

const dmy = (s) => {
  if (!s) return "-";
  const [y, m, d] = String(s).substring(0, 10).split("-");
  return d && m && y ? `${d}-${m}-${y}` : s;
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function readCache() {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (c && c.user === localStorage.getItem("userMasterId") && Date.now() - c.at < CACHE_MS) return c.data;
  } catch {
    /* storage unavailable */
  }
  return null;
}

function writeCache(data) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ data, user: localStorage.getItem("userMasterId"), at: Date.now() }));
  } catch {
    /* storage unavailable */
  }
}

function InspectionAlert() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [data, setData] = useState(() => readCache() || EMPTY);
  const [busy, setBusy] = useState(false);

  const apply = useCallback((d) => {
    const v = { ...EMPTY, ...(d || {}), items: Array.isArray(d?.items) ? d.items : [] };
    writeCache(v);
    setData(v);
    return v;
  }, []);

  const acknowledge = useCallback((keys) => {
    setBusy(true);
    return api.post(baseURLDBT + "inspection-alert/acknowledge", keys)
      .then((r) => { if (!r.data?.content?.error) apply(r.data?.content); })
      .catch(() => {})
      .finally(() => setBusy(false));
  }, [apply]);

  const showLoginPopup = useCallback((v) => {
    const user = localStorage.getItem("userMasterId");
    let shown = null;
    try { shown = localStorage.getItem(POPUP_KEY); } catch { /* storage unavailable */ }
    if (!v.newCount || shown === user) return;
    try { localStorage.setItem(POPUP_KEY, user); } catch { /* storage unavailable */ }
    const fresh = v.items.filter((x) => !x.acknowledged);
    const rows = fresh.slice(0, 5).map((x) => `<li><b>${esc(t((KIND[x.kind] || KIND.INSPECTION).label))}</b> · ${esc(x.stageName)}<br/>`
      + `${esc(x.beneficiaryName || "-")}${x.fruitsId ? ` · ${esc(x.fruitsId)}` : ""}<br/>`
      + `<span>${esc(x.componentName || x.schemeName || "")}${x.assignedBy ? ` · ${esc(t("Assigned by"))} ${esc(x.assignedBy)}` : ""} · ${esc(dmy(x.assignedOn))}</span></li>`).join("");
    const more = fresh.length > 5 ? `<div style="font-size:.8rem;color:#6b7a8c">+ ${fresh.length - 5} ${esc(t("more in the header list"))}</div>` : "";
    Swal.fire({
      icon: "info",
      title: `${v.newCount} ${t("new inspection(s) assigned to you")}`,
      html: `<ul class="ina-swal-list">${rows}</ul>${more}`,
      showCancelButton: true,
      confirmButtonText: t("Acknowledge all"),
      cancelButtonText: t("Later"),
      buttonsStyling: false,
      customClass: { popup: "ina-swal-popup", title: "ina-swal-title", confirmButton: "ina-swal-confirm", cancelButton: "ina-swal-cancel" },
    }).then((res) => { if (res.isConfirmed) acknowledge([]); });
  }, [acknowledge, t]);

  useEffect(() => {
    if (!baseURLDBT || !localStorage.getItem("userMasterId")) return undefined;
    let alive = true;
    const load = (force) => {
      const c = force ? null : readCache();
      if (c) { setData(c); showLoginPopup(c); return; }
      api.get(baseURLDBT + "inspection-alert/my")
        .then((r) => {
          if (!alive || r.data?.content?.error) return;
          showLoginPopup(apply(r.data?.content));
        })
        .catch(() => {});
    };
    load(false);
    const timer = setInterval(() => load(false), CACHE_MS);
    const onRefresh = () => load(true);
    window.addEventListener(REFRESH_EVENT, onRefresh);
    return () => { alive = false; clearInterval(timer); window.removeEventListener(REFRESH_EVENT, onRefresh); };
  }, [apply, showLoginPopup]);

  if (!data.total) return null;

  const open = (x) => {
    if (!x.acknowledged) acknowledge([{ applicationId: x.applicationId, stageId: x.stageId }]);
    navigate(`/seriui/dashboard-report-list/${x.stageId}`);
  };

  return (
    <Dropdown as="li" className="d-inline-flex me-3" align="end" autoClose="outside">
      <style>{styles}</style>
      <Dropdown.Toggle as="span" bsPrefix="ina" className={`ina-pill ${data.newCount ? "has-new" : ""}`} role="button" tabIndex={0}
        title={t("Applications assigned to you for pre / post inspection")}>
        <span className="ina-dot">{(data.newCount || data.total) > 99 ? "99+" : (data.newCount || data.total)}</span>
        <Icon name="clipboard" />
        <span className="ina-text">{data.newCount ? t("New inspections") : t("Inspections pending")}</span>
      </Dropdown.Toggle>
      <Dropdown.Menu className="ina-menu">
        <div className="ina-head">
          <div>
            <b>{t("Inspections assigned to you")}</b>
            <small>{t("Pre")} {data.pre} · {t("Post")} {data.post} · {t("New")} {data.newCount}</small>
          </div>
          {data.newCount > 0 && (
            <button type="button" className="ina-all" disabled={busy} onClick={() => acknowledge([])}>
              {busy ? <Spinner size="sm" /> : t("Acknowledge all")}
            </button>
          )}
        </div>
        <div className="ina-list">
          {data.items.length === 0 ? <div className="ina-empty">{t("Nothing pending.")}</div> : data.items.map((x) => {
            const k = KIND[x.kind] || KIND.INSPECTION;
            return (
              <div key={`${x.applicationId}-${x.stageId}`} className={`ina-item ${x.acknowledged ? "" : "new"}`}>
                <div className="top">
                  <span className={`ina-badge ${k.tone}`}>{t(k.label)}</span>
                  {!x.acknowledged && <span className="ina-badge new">{t("New")}</span>}
                  <span className="stage">{x.stageName}</span>
                </div>
                <div className="ln">{x.beneficiaryName || "-"}{x.fruitsId ? ` · ${x.fruitsId}` : ""}{x.arn ? ` · ${x.arn}` : ""}</div>
                {(x.componentName || x.schemeName) && <div className="ln">{x.componentName || x.schemeName}</div>}
                <div className="ln">{x.assignedBy ? `${t("Assigned by")} ${x.assignedBy} · ` : ""}{dmy(x.assignedOn)}</div>
                <div className="acts">
                  {!x.acknowledged && (
                    <button type="button" disabled={busy} onClick={() => acknowledge([{ applicationId: x.applicationId, stageId: x.stageId }])}>
                      <Icon name="check" /> {t("Acknowledge")}
                    </button>
                  )}
                  <button type="button" className="primary" onClick={() => open(x)}><Icon name="arrow-right" /> {t("Open")}</button>
                </div>
              </div>
            );
          })}
        </div>
      </Dropdown.Menu>
    </Dropdown>
  );
}

/** Makes the header re-read the alerts now (e.g. after an inspection was submitted). */
export function refreshInspectionAlert() {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(REFRESH_EVENT));
}

export default InspectionAlert;
