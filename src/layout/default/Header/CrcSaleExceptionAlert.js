import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dropdown, Spinner } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";
import {
  CRC_EXCEPTION_BASE, crcStyles, dmy, dmyTime, ruleLabel, swalClasses,
} from "../../../components/crc-exception/crcExceptionUi";

// SV-019: alert for the TSC officers, ADS, DD and JD concerned when a CRC sale record fails a consistency check
// (chawki-management /crc-sale-exception/my). Header pill with the count + list (Acknowledge / Open in the CRC Sale
// Exceptions report) and a one-time popup after login while there are unacknowledged exceptions. Re-checked every
// 2 minutes and right after an acknowledgement or review.

const CACHE_KEY = "sv019CrcExceptionAlert";
const POPUP_KEY = "sv019CrcExceptionAlertPopup"; // localStorage: cleared on logout, so the popup shows once per login
const CACHE_MS = 2 * 60 * 1000;
const REFRESH_EVENT = "sv019-crc-exception-alert-refresh";
const EMPTY = { total: 0, newCount: 0, high: 0, items: [] };

const styles = `
  .cxa-pill { display:inline-flex; align-items:center; gap:8px; cursor:pointer; border:1px solid #f3dc9a;
              background:linear-gradient(135deg,#fffaeb 0%,#fff1c7 100%); color:#946200; border-radius:999px;
              padding:4px 12px 4px 4px; font-weight:700; font-size:.82rem; white-space:nowrap;
              box-shadow:0 2px 8px rgba(148,98,0,.15); transition:transform .15s, box-shadow .15s; }
  .cxa-pill:hover { transform:translateY(-1px); box-shadow:0 6px 14px rgba(148,98,0,.25); }
  .cxa-pill.has-new { border-color:#f3c3cf; background:linear-gradient(135deg,#fff5f7 0%,#fde3e8 100%); color:#b4234a; box-shadow:0 2px 8px rgba(180,35,74,.18); }
  .cxa-dot { width:26px; height:26px; border-radius:50%; background:#d99a00; color:#fff; display:inline-flex;
             align-items:center; justify-content:center; font-size:.76rem; font-weight:800; }
  .cxa-pill.has-new .cxa-dot { background:#b4234a; }
  .cxa-menu { width:420px; max-width:92vw; padding:0 !important; border:none !important; border-radius:14px !important; overflow:hidden;
              box-shadow:0 12px 32px rgba(16,42,77,.22) !important; }
  .cxa-head { background:linear-gradient(90deg,#8f1b3b,#c43257); color:#fff; padding:12px 14px; display:flex; align-items:center; gap:8px; }
  .cxa-head b { font-size:.92rem; } .cxa-head small { color:#fde3e8; display:block; font-size:.74rem; }
  .cxa-head .cxa-all { margin-left:auto; border:1px solid rgba(255,255,255,.5); background:rgba(255,255,255,.14); color:#fff;
                       border-radius:8px; font-size:.74rem; font-weight:700; padding:4px 10px; white-space:nowrap; }
  .cxa-head .cxa-all:disabled { opacity:.6; }
  .cxa-list { max-height:60vh; overflow-y:auto; background:#fff; }
  .cxa-item { padding:10px 14px; border-bottom:1px solid #eef2f7; display:flex; flex-direction:column; gap:3px; }
  .cxa-item.new { background:#fffafb; border-left:3px solid #b4234a; }
  .cxa-item .top { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  .cxa-item .rule { font-size:.8rem; font-weight:800; color:#1f2d3d; }
  .cxa-item .ln { font-size:.76rem; color:#4a5568; white-space:normal; }
  .cxa-item .acts { display:flex; gap:6px; margin-top:4px; }
  .cxa-item .acts button { border-radius:8px; font-size:.74rem; font-weight:700; padding:3px 10px; border:1px solid #d5dfeb; background:#fff; color:#1e67a8; }
  .cxa-item .acts button.primary { background:linear-gradient(90deg,#1e67a8,#3b8dd6); border:none; color:#fff; }
  .cxa-foot { padding:8px 14px; background:#f6f8fb; text-align:center; }
  .cxa-foot button { border:none; background:none; color:#1e67a8; font-weight:700; font-size:.78rem; }
  .cxa-empty { padding:20px; text-align:center; color:#6b7a8c; font-size:.82rem; }
  @media (max-width:768px) { .cxa-text { display:none; } .cxa-pill { padding:4px; } }
`;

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

function CrcSaleExceptionAlert() {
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

  const acknowledge = useCallback((ids) => {
    setBusy(true);
    return api.post(`${CRC_EXCEPTION_BASE}acknowledge`, ids)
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
    const fresh = v.items.filter((x) => !x.acknowledgedDate);
    const rows = fresh.slice(0, 5).map((x) => `<li><b>${esc(t(ruleLabel(x.ruleCode, x.ruleLabel)))}</b> · ${esc(x.receiptNo || `#${x.chowkiId}`)}<br/>`
      + `${esc(x.detail)}<br/><span>${esc(x.tscName || "")}${x.districtName ? `, ${esc(x.districtName)}` : ""} · ${esc(dmyTime(x.detectedDate))}</span></li>`).join("");
    const more = fresh.length > 5 ? `<div style="font-size:.8rem;color:#6b7a8c">+ ${fresh.length - 5} ${esc(t("more in the header list"))}</div>` : "";
    Swal.fire({
      icon: "warning",
      title: `${v.newCount} ${t("inconsistent CRC sale record(s) need your review")}`,
      html: `<style>${crcStyles}</style><ul class="crx-swal-list">${rows}</ul>${more}`,
      showCancelButton: true,
      confirmButtonText: t("Review now"),
      cancelButtonText: t("Later"),
      buttonsStyling: false,
      customClass: swalClasses,
    }).then((res) => { if (res.isConfirmed) navigate("/seriui/crc-sale-exceptions"); });
  }, [navigate, t]);

  useEffect(() => {
    if (!process.env.REACT_APP_API_BASE_URL_CHAWKI_MANAGEMENT || !localStorage.getItem("userMasterId")) return undefined;
    let alive = true;
    const load = (force) => {
      const c = force ? null : readCache();
      if (c) { setData(c); showLoginPopup(c); return; }
      api.get(`${CRC_EXCEPTION_BASE}my`)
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
    if (!x.acknowledgedDate) acknowledge([x.id]);
    navigate(`/seriui/crc-sale-exceptions?id=${x.id}`);
  };

  return (
    <Dropdown as="li" className="d-inline-flex me-3" align="end" autoClose="outside">
      <style>{crcStyles + styles}</style>
      <Dropdown.Toggle as="span" bsPrefix="cxa" className={`cxa-pill ${data.newCount ? "has-new" : ""}`} role="button" tabIndex={0}
        title={t("Inconsistent CRC sale records in your area")}>
        <span className="cxa-dot">{(data.newCount || data.total) > 99 ? "99+" : (data.newCount || data.total)}</span>
        <Icon name="shield-alert" />
        <span className="cxa-text">{data.newCount ? t("New CRC exceptions") : t("CRC exceptions")}</span>
      </Dropdown.Toggle>
      <Dropdown.Menu className="cxa-menu">
        <div className="cxa-head">
          <div>
            <b>{t("CRC sale exceptions")}</b>
            <small>{t("Open")} {data.total} · {t("High")} {data.high} · {t("New")} {data.newCount}</small>
          </div>
          {data.newCount > 0 && (
            <button type="button" className="cxa-all" disabled={busy} onClick={() => acknowledge([])}>
              {busy ? <Spinner size="sm" /> : t("Acknowledge all")}
            </button>
          )}
        </div>
        <div className="cxa-list">
          {data.items.length === 0 ? <div className="cxa-empty">{t("Nothing pending.")}</div> : data.items.map((x) => (
            <div key={x.id} className={`cxa-item ${x.acknowledgedDate ? "" : "new"}`}>
              <div className="top">
                <span className={`crx-badge ${x.severity === "HIGH" ? "high" : "medium"}`}>{x.severity}</span>
                {!x.acknowledgedDate && <span className="crx-badge open">{t("New")}</span>}
                <span className="rule">{t(ruleLabel(x.ruleCode, x.ruleLabel))}</span>
              </div>
              <div className="ln"><b>{x.receiptNo || `#${x.chowkiId}`}</b> · {x.farmerName || "-"}{x.fruitsId ? ` · ${x.fruitsId}` : ""}</div>
              <div className="ln">{x.detail}</div>
              <div className="ln">{x.tscName || "-"}{x.districtName ? `, ${x.districtName}` : ""} · {t("Dispatch")} {dmy(x.dispatchDate)} · {dmyTime(x.detectedDate)}</div>
              <div className="acts">
                {!x.acknowledgedDate && (
                  <button type="button" disabled={busy} onClick={() => acknowledge([x.id])}>
                    <Icon name="check" /> {t("Acknowledge")}
                  </button>
                )}
                <button type="button" className="primary" onClick={() => open(x)}><Icon name="arrow-right" /> {t("Open")}</button>
              </div>
            </div>
          ))}
        </div>
        <div className="cxa-foot">
          <button type="button" onClick={() => navigate("/seriui/crc-sale-exceptions")}>{t("View all in CRC Sale Exceptions")}</button>
        </div>
      </Dropdown.Menu>
    </Dropdown>
  );
}

/** Makes the header re-read the alerts now (e.g. after an exception was reviewed or closed). */
export function refreshCrcSaleExceptionAlert() {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(REFRESH_EVENT));
}

export default CrcSaleExceptionAlert;
