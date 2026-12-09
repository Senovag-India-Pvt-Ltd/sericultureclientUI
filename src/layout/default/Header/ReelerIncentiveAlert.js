import { useCallback, useEffect, useState } from "react";
import { Dropdown, Spinner } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";
import { APP_ROUTES } from "../../../config/appRoutes";
import { crcStyles, swalClasses } from "../../../components/crc-exception/crcExceptionUi";

// SV-025: intimation to the reeler about their incentive application. When a reeler logs in, the header shows a pill
// with their incentive applications and what has changed (submitted / under process / on hold / sanctioned / paid /
// rejected, plus any action they must take), and a one-time popup after login while there are unseen updates.
// The backend decides who is a reeler from the login token: for any other user it answers { reeler: false } and
// nothing is shown.
//
// Backend (dbt, ReelerIncentiveAlertController / ReelerIncentiveAlertService):
//   GET  reeler-incentive-alert/my    -> content: { reeler, total, newCount, items: [ReelerIncentiveAlertItem] }
//   POST reeler-incentive-alert/seen  body: [applicationId, ...] ([] = all) -> same content as /my
// ReelerIncentiveAlertItem: { applicationId (opaque key, e.g. "S123"), arn, schemeName, subSchemeName, periodFrom,
//   periodTo, amount, statusCategory (as on the public track page), statusLabel, approvalStage, remarks,
//   actionRequired, updatedDate, seen }. An item is new again whenever its status or approval stage changes.

const BASE = `${process.env.REACT_APP_API_BASE_URL_DBT || ""}reeler-incentive-alert/`;
const CACHE_KEY = "sv025ReelerIncentiveAlert";
const POPUP_KEY = "sv025ReelerIncentiveAlertPopup"; // localStorage: cleared on logout, so the popup shows once per login
const CACHE_MS = 2 * 60 * 1000;
const REFRESH_EVENT = "sv025-reeler-incentive-alert-refresh";
const EMPTY = { reeler: false, total: 0, newCount: 0, items: [] };

// Same status categories as the public Track Application Status page.
const STATUS = {
  SUBMITTED: { tone: "info", icon: "file-docs", label: "Submitted", text: "Your application has been received and is waiting to be processed." },
  IN_PROGRESS: { tone: "info", icon: "clock", label: "Under process", text: "Your application is being processed by the department." },
  ON_HOLD: { tone: "warn", icon: "pause-circle", label: "On hold", text: "Your application is on hold. Please see the remarks or contact your Sericulture office." },
  APPROVED: { tone: "ok", icon: "check-circle", label: "Sanctioned", text: "Your incentive has been sanctioned. The payment will be processed through DBT." },
  PAYMENT_PROCESSING: { tone: "info", icon: "money", label: "Payment in process", text: "The sanctioned amount is being processed for payment through DBT." },
  PAYMENT_FAILED: { tone: "bad", icon: "alert-circle", label: "Payment failed", text: "The payment could not be completed. Please contact your Sericulture office or the helpline 080 2441 3900." },
  COMPLETED: { tone: "ok", icon: "check-circle-fill", label: "Paid", text: "The incentive amount has been credited to your bank account." },
  REJECTED: { tone: "bad", icon: "cross-circle", label: "Not approved", text: "Your application was not approved." },
};
const statusOf = (x) => STATUS[x.statusCategory] || { tone: "info", icon: "info", label: x.statusLabel || x.statusCategory || "-", text: "" };

const styles = `
  .ria-pill { display:inline-flex; align-items:center; gap:8px; cursor:pointer; border:1px solid #cfe0f3;
              background:linear-gradient(135deg,#f3f8fe 0%,#e2eefb 100%); color:#1e67a8; border-radius:999px;
              padding:4px 12px 4px 4px; font-weight:700; font-size:.82rem; white-space:nowrap;
              box-shadow:0 2px 8px rgba(30,103,168,.15); transition:transform .15s, box-shadow .15s; }
  .ria-pill:hover { transform:translateY(-1px); box-shadow:0 6px 14px rgba(30,103,168,.25); }
  .ria-pill.has-new { border-color:#b9dcc8; background:linear-gradient(135deg,#f0fbf4 0%,#d8f3e3 100%); color:#18794e; }
  .ria-dot { width:26px; height:26px; border-radius:50%; background:#1e67a8; color:#fff; display:inline-flex;
             align-items:center; justify-content:center; font-size:.76rem; font-weight:800; }
  .ria-pill.has-new .ria-dot { background:#18794e; }
  .ria-menu { width:440px; max-width:92vw; padding:0 !important; border:none !important; border-radius:14px !important; overflow:hidden;
              box-shadow:0 12px 32px rgba(16,42,77,.22) !important; }
  .ria-head { background:linear-gradient(90deg,#0f4c81,#1e67a8); color:#fff; padding:12px 14px; display:flex; align-items:center; gap:8px; }
  .ria-head b { font-size:.92rem; } .ria-head small { color:#dceafa; display:block; font-size:.74rem; }
  .ria-head .ria-all { margin-left:auto; border:1px solid rgba(255,255,255,.5); background:rgba(255,255,255,.14); color:#fff;
                       border-radius:8px; font-size:.74rem; font-weight:700; padding:4px 10px; white-space:nowrap; }
  .ria-head .ria-all:disabled { opacity:.6; }
  .ria-list { max-height:60vh; overflow-y:auto; background:#fff; }
  .ria-item { padding:10px 14px; border-bottom:1px solid #eef2f7; display:flex; flex-direction:column; gap:3px; }
  .ria-item.new { background:#f7fcf9; border-left:3px solid #18794e; }
  .ria-item .top { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  .ria-item .arn { font-size:.82rem; font-weight:800; color:#1f2d3d; }
  .ria-item .ln { font-size:.76rem; color:#4a5568; white-space:normal; }
  .ria-item .act { font-size:.76rem; color:#8a5a00; background:#fff5de; border-radius:8px; padding:4px 8px; white-space:normal; }
  .ria-item .acts { display:flex; gap:6px; margin-top:4px; }
  .ria-item .acts button { border-radius:8px; font-size:.74rem; font-weight:700; padding:3px 10px; border:1px solid #d5dfeb; background:#fff; color:#1e67a8; }
  .ria-item .acts button.primary { background:linear-gradient(90deg,#1e67a8,#3b8dd6); border:none; color:#fff; }
  .ria-badge { border-radius:999px; padding:2px 9px; font-size:.7rem; font-weight:800; display:inline-flex; align-items:center; gap:4px; }
  .ria-badge.ok { background:#e9f8ef; color:#18794e; } .ria-badge.bad { background:#fdecef; color:#c43257; }
  .ria-badge.warn { background:#fff5de; color:#8a5a00; } .ria-badge.info { background:#eaf2fb; color:#1e67a8; }
  .ria-badge.new { background:#18794e; color:#fff; }
  .ria-foot { padding:8px 14px; background:#f6f8fb; text-align:center; }
  .ria-foot a { color:#1e67a8; font-weight:700; font-size:.78rem; text-decoration:none; }
  .ria-empty { padding:20px; text-align:center; color:#6b7a8c; font-size:.82rem; }
  .ria-swal-list { list-style:none; padding:0; margin:0; text-align:left; font-size:.84rem; }
  .ria-swal-list li { border:1px solid #e3eaf3; border-radius:10px; padding:8px 10px; margin-bottom:8px; }
  .ria-swal-list li span { color:#6b7a8c; font-size:.78rem; }
  .ria-swal-dl { display:grid; grid-template-columns:auto 1fr; gap:6px 14px; text-align:left; font-size:.84rem; }
  .ria-swal-dl dt { color:#6b7a8c; font-weight:600; } .ria-swal-dl dd { margin:0; color:#1f2d3d; }
  @media (max-width:768px) { .ria-text { display:none; } .ria-pill { padding:4px; } }
`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const dmy = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
};
const rs = (v) => (v === null || v === undefined || v === "" ? "-" : `Rs ${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`);
const period = (x) => (x.periodFrom || x.periodTo ? `${dmy(x.periodFrom)} to ${dmy(x.periodTo)}` : "");
const scheme = (x) => [x.schemeName, x.subSchemeName].filter(Boolean).join(" / ") || "-";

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

function ReelerIncentiveAlert() {
  const { t } = useTranslation();
  const [data, setData] = useState(() => readCache() || EMPTY);
  const [busy, setBusy] = useState(false);

  const apply = useCallback((d) => {
    const v = { ...EMPTY, ...(d || {}), items: Array.isArray(d?.items) ? d.items : [] };
    writeCache(v);
    setData(v);
    return v;
  }, []);

  const markSeen = useCallback((ids) => {
    setBusy(true);
    return api.post(`${BASE}seen`, ids)
      .then((r) => { if (!r.data?.content?.error) apply(r.data?.content); })
      .catch(() => {})
      .finally(() => setBusy(false));
  }, [apply]);

  const showDetail = useCallback((x) => {
    const s = statusOf(x);
    const row = (k, v) => (v ? `<dt>${esc(t(k))}</dt><dd>${esc(v)}</dd>` : "");
    Swal.fire({
      title: `${esc(t("Application"))} ${esc(x.arn || "-")}`,
      html: `<style>${crcStyles + styles}</style>`
        + `<div style="margin-bottom:10px"><span class="ria-badge ${s.tone}">${esc(t(s.label))}</span></div>`
        + `<div style="font-size:.86rem;margin-bottom:12px">${esc(t(s.text))}</div>`
        + (x.actionRequired ? `<div class="ria-item"><div class="act"><b>${esc(t("Action needed"))}:</b> ${esc(x.actionRequired)}</div></div>` : "")
        + `<dl class="ria-swal-dl">${row("Scheme", scheme(x))}${row("Period", period(x))}${row("Amount", x.amount != null ? rs(x.amount) : "")}`
        + `${row("Current stage", x.approvalStage)}${row("Remarks", x.remarks)}${row("Last updated", dmy(x.updatedDate))}</dl>`,
      confirmButtonText: t("OK"),
      buttonsStyling: false,
      customClass: swalClasses,
    });
    if (!x.seen) markSeen([x.applicationId]);
  }, [markSeen, t]);

  const showLoginPopup = useCallback((v) => {
    const user = localStorage.getItem("userMasterId");
    let shown = null;
    try { shown = localStorage.getItem(POPUP_KEY); } catch { /* storage unavailable */ }
    if (!v.reeler || !v.newCount || shown === user) return;
    try { localStorage.setItem(POPUP_KEY, user); } catch { /* storage unavailable */ }
    const fresh = v.items.filter((x) => !x.seen);
    const rows = fresh.slice(0, 5).map((x) => {
      const s = statusOf(x);
      return `<li><b>${esc(x.arn || "-")}</b> · <span class="ria-badge ${s.tone}">${esc(t(s.label))}</span><br/>`
        + `<span>${esc(scheme(x))}${x.amount != null ? ` · ${esc(rs(x.amount))}` : ""}</span>`
        + (x.actionRequired ? `<div class="ria-item" style="padding:4px 0 0"><div class="act"><b>${esc(t("Action needed"))}:</b> ${esc(x.actionRequired)}</div></div>` : "")
        + (x.remarks && !x.actionRequired ? `<br/><span>${esc(x.remarks)}</span>` : "")
        + "</li>";
    }).join("");
    const more = fresh.length > 5 ? `<div style="font-size:.8rem;color:#6b7a8c">+ ${fresh.length - 5} ${esc(t("more in the header list"))}</div>` : "";
    Swal.fire({
      icon: "info",
      title: `${v.newCount} ${t("update(s) on your incentive application(s)")}`,
      html: `<style>${crcStyles + styles}</style><ul class="ria-swal-list">${rows}</ul>${more}`,
      showCancelButton: true,
      confirmButtonText: t("Mark as seen"),
      cancelButtonText: t("Later"),
      buttonsStyling: false,
      customClass: swalClasses,
    }).then((res) => { if (res.isConfirmed) markSeen(fresh.map((x) => x.applicationId)); });
  }, [markSeen, t]);

  useEffect(() => {
    if (!process.env.REACT_APP_API_BASE_URL_DBT || !localStorage.getItem("userMasterId")) return undefined;
    let alive = true;
    const load = (force) => {
      const c = force ? null : readCache();
      if (c) { setData(c); showLoginPopup(c); return; }
      api.get(`${BASE}my`)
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

  if (!data.reeler || !data.total) return null;

  const count = data.newCount || data.total;
  return (
    <Dropdown as="li" className="d-inline-flex me-3" align="end" autoClose="outside">
      <style>{styles}</style>
      <Dropdown.Toggle as="span" bsPrefix="ria" className={`ria-pill ${data.newCount ? "has-new" : ""}`} role="button" tabIndex={0}
        title={t("Status of your incentive applications")}>
        <span className="ria-dot">{count > 99 ? "99+" : count}</span>
        <Icon name="bell" />
        <span className="ria-text">{data.newCount ? t("Incentive updates") : t("My incentive status")}</span>
      </Dropdown.Toggle>
      <Dropdown.Menu className="ria-menu">
        <div className="ria-head">
          <div>
            <b>{t("My incentive applications")}</b>
            <small>{t("Applications")} {data.total} · {t("New updates")} {data.newCount}</small>
          </div>
          {data.newCount > 0 && (
            <button type="button" className="ria-all" disabled={busy} onClick={() => markSeen([])}>
              {busy ? <Spinner size="sm" /> : t("Mark all seen")}
            </button>
          )}
        </div>
        <div className="ria-list">
          {data.items.length === 0 ? <div className="ria-empty">{t("No incentive applications.")}</div> : data.items.map((x) => {
            const s = statusOf(x);
            return (
              <div key={x.applicationId} className={`ria-item ${x.seen ? "" : "new"}`}>
                <div className="top">
                  <span className="arn">{x.arn || "-"}</span>
                  <span className={`ria-badge ${s.tone}`}><Icon name={s.icon} /> {t(s.label)}</span>
                  {!x.seen && <span className="ria-badge new">{t("New")}</span>}
                </div>
                <div className="ln">{scheme(x)}{period(x) ? ` · ${period(x)}` : ""}{x.amount != null ? ` · ${rs(x.amount)}` : ""}</div>
                {x.approvalStage && <div className="ln">{t("Current stage")}: <b>{x.approvalStage}</b></div>}
                {x.actionRequired && <div className="act"><b>{t("Action needed")}:</b> {x.actionRequired}</div>}
                {x.remarks && !x.actionRequired && <div className="ln">{x.remarks}</div>}
                <div className="ln">{t("Last updated")} {dmy(x.updatedDate)}</div>
                <div className="acts">
                  {!x.seen && (
                    <button type="button" disabled={busy} onClick={() => markSeen([x.applicationId])}>
                      <Icon name="check" /> {t("Mark seen")}
                    </button>
                  )}
                  <button type="button" className="primary" onClick={() => showDetail(x)}><Icon name="eye" /> {t("View")}</button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="ria-foot">
          <a href={APP_ROUTES.trackApplicationStatus} target="_blank" rel="noopener noreferrer">{t("Open the full Track Application Status page")}</a>
        </div>
      </Dropdown.Menu>
    </Dropdown>
  );
}

/** Makes the header re-read the reeler's incentive status now. */
export function refreshReelerIncentiveAlert() {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(REFRESH_EVENT));
}

export default ReelerIncentiveAlert;
