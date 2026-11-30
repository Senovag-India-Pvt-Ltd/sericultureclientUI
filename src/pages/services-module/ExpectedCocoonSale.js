import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { Button, Col, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import api from "../../services/auth/api";
import { refreshOverdueCocoonAlert } from "../../layout/default/Header/OverdueCocoonAlert";

// SV-002: expected cocoon sale window of a farmer's recent DFL / chawki issue.
// window = recorded hatching date + configured days (cocoon_sale_window_config, default 28-33 days); when the hatching
// date is missing it is estimated from the procurement date and marked "estimated". Status: Upcoming / Due now /
// Overdue, or Sold (farmer's e-Inward found in the crop period) / Discarded.
// SV-003: officer alert for crops past the window with no sale; officers record a no-sale reason (crop failed, sold
// outside, delayed with a new date, used for seed, other). A recorded sale (e-Inward) always wins over a reason.
// Backend: seedanddlf /expected-cocoon-sale/search, /alerts, /no-sale-reason

const baseURL = process.env.REACT_APP_API_BASE_URL_SEED_DFL;
const swalClass = { popup: "ecs-swal-popup", title: "ecs-swal-title", confirmButton: "ecs-swal-confirm" };
const swal = (o) => Swal.fire({ buttonsStyling: false, customClass: { ...swalClass, cancelButton: "ecs-swal-cancel" }, ...o });
export const REASONS = [
  { value: "CROP_FAILED", label: "Crop failed / lost" },
  { value: "SOLD_OUTSIDE", label: "Sold outside the market (private / other state)" },
  { value: "DELAYED", label: "Spinning delayed - sale expected later" },
  { value: "USED_FOR_SEED", label: "Used for seed / own reeling" },
  { value: "OTHER", label: "Other" },
];
const reasonLabel = (v) => REASONS.find((x) => x.value === v)?.label || v;
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const plusDaysIso = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const dmy = (iso) => {
  if (!iso) return "-";
  const [y, m, d] = String(iso).substring(0, 10).split("-");
  return d && m && y ? `${d}-${m}-${y}` : iso;
};
const STATUS = {
  DUE: { label: "Due now", tone: "due", icon: "clock" },
  UPCOMING: { label: "Upcoming", tone: "up", icon: "calendar" },
  OVERDUE: { label: "Overdue", tone: "over", icon: "alert-circle" },
  SOLD: { label: "Sold", tone: "sold", icon: "check-circle" },
  DISCARDED: { label: "Crop discarded", tone: "disc", icon: "cross-circle" },
  DELAYED: { label: "Delayed", tone: "up", icon: "clock" },
  NO_SALE: { label: "No sale - reason recorded", tone: "disc", icon: "file-text" },
  UNKNOWN: { label: "No dates", tone: "unk", icon: "help" },
};

const styles = `
  .ecs { --ecs-primary:#1e67a8; --ecs-ink:#1f2d3d; --ecs-muted:#6b7a8c; --ecs-line:#e3eaf3; --ecs-soft:#f4f8fd; }
  .ecs-hero { position:relative; overflow:hidden; display:flex; flex-wrap:wrap; align-items:center; gap:18px; padding:20px 24px; border-radius:16px; margin-bottom:14px;
              background:linear-gradient(120deg,#174f86 0%,#1e67a8 45%,#3b8dd6 100%); box-shadow:0 8px 24px rgba(23,79,134,.28); }
  .ecs-hero:after { content:""; position:absolute; right:-60px; top:-80px; width:260px; height:260px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.18),rgba(255,255,255,0) 70%); }
  .ecs-hero-icon { width:56px; height:56px; border-radius:14px; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.16); border:1px solid rgba(255,255,255,.28); color:#fff; font-size:1.7rem; flex-shrink:0; }
  .ecs-hero h2 { color:#fff !important; margin:0; font-size:1.4rem; font-weight:800; }
  .ecs-hero p { color:#dceafa; margin:4px 0 0; font-size:.88rem; }
  .ecs-card { background:#fff; border-radius:16px; box-shadow:0 4px 20px rgba(16,42,77,.10); padding:20px 22px 24px; }
  .ecs .form-label { font-size:.78rem; font-weight:700; color:#4a5568; text-transform:uppercase; letter-spacing:.03em; }
  .ecs .form-control { border-radius:10px; border-color:#d5dfeb; min-height:42px; }
  .ecs-panel { background:var(--ecs-soft); border:1px solid var(--ecs-line); border-radius:14px; padding:16px; }
  .ecs-hint { font-size:.78rem; color:var(--ecs-muted); margin-top:10px; display:flex; gap:6px; align-items:center; }
  .ecs-btn { border-radius:10px !important; font-weight:700 !important; min-height:42px; display:inline-flex !important; align-items:center; justify-content:center; gap:6px; }
  .ecs-btn-primary { background:linear-gradient(90deg,#1e67a8,#3b8dd6) !important; border:none !important; color:#fff !important; }
  .ecs-btn-light { background:#fff !important; border:1px solid #d5dfeb !important; color:#4a5568 !important; }
  .ecs-tiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:10px; margin:18px 0 14px; }
  .ecs-tile { border:1px solid var(--ecs-line); border-radius:12px; padding:10px 12px; background:#fff; cursor:pointer; text-align:left; display:flex; gap:10px; align-items:center; transition:box-shadow .15s,border-color .15s; }
  .ecs-tile:hover { box-shadow:0 4px 12px rgba(16,42,77,.08); }
  .ecs-tile.on { border-color:#3b8dd6; box-shadow:0 0 0 3px rgba(59,141,214,.15); }
  .ecs-tile .ic { width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:1.1rem; }
  .ecs-tile b { display:block; font-size:1.15rem; color:var(--ecs-ink); }
  .ecs-tile span { font-size:.7rem; color:var(--ecs-muted); text-transform:uppercase; letter-spacing:.04em; font-weight:700; }
  .t-due .ic, .ecs-badge.due { background:#fff4e5; color:#b26a00; }
  .t-up .ic, .ecs-badge.up { background:#eef6ff; color:#1e67a8; }
  .t-over .ic, .ecs-badge.over { background:#fdecf0; color:#c43257; }
  .t-sold .ic, .ecs-badge.sold { background:#e7f7ee; color:#18794e; }
  .t-disc .ic, .ecs-badge.disc, .t-unk .ic, .ecs-badge.unk { background:#f0f2f5; color:#6b7a8c; }
  .t-all .ic { background:#eaf2fb; color:var(--ecs-primary); }
  .ecs-badge { display:inline-flex; align-items:center; gap:5px; border-radius:999px; padding:2px 10px; font-size:.72rem; font-weight:800; white-space:nowrap; }
  .ecs-wrap { border:1px solid var(--ecs-line); border-radius:12px; overflow:auto; max-height:560px; }
  .ecs-table { margin:0 !important; }
  .ecs-table thead th { position:sticky; top:0; z-index:1; background:#f4f8fd !important; font-size:.72rem; text-transform:uppercase; letter-spacing:.04em; color:#5a6b80; white-space:nowrap; padding:10px 12px !important; }
  .ecs-table td { font-size:.84rem; vertical-align:middle; padding:10px 12px !important; border-color:#eef2f7 !important; }
  .ecs-table tbody tr:nth-child(even) td { background:#fbfcfe; }
  .ecs-sub { display:block; font-size:.72rem; color:var(--ecs-muted); }
  .ecs-est { font-size:.68rem; font-weight:800; color:#b26a00; background:#fff4e5; border-radius:99px; padding:0 6px; margin-left:4px; }
  .ecs-win b { color:var(--ecs-ink); white-space:nowrap; }
  .ecs-bar { position:relative; height:6px; background:#eef2f7; border-radius:99px; margin-top:6px; min-width:140px; }
  .ecs-bar i { position:absolute; top:0; bottom:0; border-radius:99px; background:#f0b35a; }
  .ecs-bar em { position:absolute; top:-3px; width:2px; height:12px; background:#1f2d3d; border-radius:2px; }
  .ecs-empty { text-align:center; padding:32px 16px; color:var(--ecs-muted); }
  .ecs-empty .icon { font-size:1.8rem; color:var(--ecs-primary); }
  .ecs-swal-popup { border-radius:16px !important; }
  .ecs-swal-title { font-size:1.1rem !important; font-weight:800 !important; }
  .ecs-swal-confirm { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; border-radius:10px; padding:9px 24px; font-weight:700; margin:0 6px; }
  .ecs-swal-cancel { background:#fff; color:#4a5568; border:1px solid #d5dfeb; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .ecs-alert { display:flex; gap:12px; align-items:center; flex-wrap:wrap; border:1px solid #f3c3cf; background:#fdf0f3; color:#c43257; border-radius:14px; padding:12px 16px; margin-top:16px; }
  .ecs-alert b { font-size:1rem; }
  .ecs-alert .ms-auto { margin-left:auto; }
  .ecs-reason { display:block; margin-top:4px; font-size:.74rem; color:#4a5568; background:#f6f8fb; border-left:3px solid #9aa9bb; border-radius:6px; padding:3px 8px; }
  .ecs-act { display:flex; gap:6px; margin-top:6px; flex-wrap:wrap; }
  .ecs-act button { border-radius:8px; font-size:.74rem; font-weight:700; padding:3px 10px; border:1px solid #d5dfeb; background:#fff; color:#1e67a8; }
  .ecs-act button.rec { border-color:#f3c3cf; color:#c43257; background:#fff5f7; }
  .ecs-act button.undo { color:#6b7a8c; }
  .ecs-modal .modal-content { border:none; border-radius:16px; overflow:hidden; }
  .ecs-modal .modal-header { background:linear-gradient(90deg,#174f86,#3b8dd6); border:none; }
  .ecs-modal .modal-title { color:#fff; font-weight:800; font-size:1rem; }
  .ecs-modal .btn-close { filter:invert(1) grayscale(1) brightness(2); }
  .ecs-modal .form-label { font-size:.78rem; font-weight:700; color:#4a5568; text-transform:uppercase; letter-spacing:.03em; }
  .ecs-crop { background:#f4f8fd; border:1px solid #e3eaf3; border-radius:12px; padding:10px 12px; font-size:.82rem; margin-bottom:14px; }
  @media (max-width:576px) { .ecs-card { padding:16px 14px; } }
`;

/** Position of today against hatching .. window end, as a small bar with the window shaded. */
function WindowBar({ r, today }) {
  if (!r.hatchingDate || !r.windowTo) return null;
  const t0 = new Date(r.hatchingDate).getTime();
  const t1 = new Date(r.windowTo).getTime() + 5 * 86400000;
  const span = Math.max(1, t1 - t0);
  const pct = (d) => Math.min(100, Math.max(0, ((new Date(d).getTime() - t0) / span) * 100));
  return (
    <div className="ecs-bar" title={`${dmy(r.hatchingDate)} → ${dmy(r.windowTo)}`}>
      <i style={{ left: `${pct(r.windowFrom)}%`, width: `${pct(r.windowTo) - pct(r.windowFrom)}%`, background: r.status === "SOLD" ? "#5cc28b" : undefined }} />
      <em style={{ left: `${pct(today)}%` }} />
    </div>
  );
}

function ExpectedCocoonSale() {
  const { t } = useTranslation();
  const [q, setQ] = useState({ fruitsId: "", fromDate: "", toDate: "" });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const location = useLocation();
  const [filter, setFilter] = useState(() => new URLSearchParams(location.search).get("status") || "ALL");
  const [reasonFor, setReasonFor] = useState(null); // row being explained
  const [reasonForm, setReasonForm] = useState({ reason: "", remarks: "", newExpectedDate: "" });
  const [reasonErr, setReasonErr] = useState({});
  const [savingReason, setSavingReason] = useState(false);

  const run = (e, query = q) => {
    if (e) e.preventDefault();
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      swal({ icon: "warning", title: t("Check the dates"), text: t("From date is after To date.") });
      return;
    }
    const params = {};
    if (query.fruitsId.trim()) params.fruitsId = query.fruitsId.trim();
    if (query.fromDate) params.fromDate = query.fromDate;
    if (query.toDate) params.toDate = query.toDate;
    setLoading(true);
    api.get(baseURL + "expected-cocoon-sale/search", { params })
      .then((res) => {
        const c = res.data;
        if (c?.error) { swal({ icon: "warning", title: t("Cannot search"), text: c.error_description }); return; }
        setData(c);
      })
      .catch(() => swal({ icon: "error", title: t("Search failed"), text: t("Something went wrong!") }))
      .finally(() => setLoading(false));
  };
  // recent farmer issues on open
  useEffect(() => { run(null); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (e) => setQ((v) => ({ ...v, [e.target.name]: e.target.value }));
  const clear = () => { const empty = { fruitsId: "", fromDate: "", toDate: "" }; setQ(empty); run(null, empty); };

  const rows = useMemo(() => {
    const list = data?.rows || [];
    return filter === "ALL" ? list : list.filter((r) => r.status === filter);
  }, [data, filter]);

  const statusText = (r) => {
    if (r.status === "SOLD") return `${t("Sold")} ${dmy(r.soldOn)}${r.soldMarket ? ` · ${r.soldMarket}` : ""}`;
    if (r.status === "UPCOMING") return `${t("Opens in")} ${r.daysToWindow} ${t("days")}`;
    if (r.status === "DUE") return r.daysLeftInWindow === 0 ? t("Last day of window") : `${r.daysLeftInWindow} ${t("days left")}`;
    if (r.status === "OVERDUE") return `${Math.abs(r.daysLeftInWindow)} ${t("days past window")}`;
    if (r.status === "DISCARDED") return r.cropDiscardedDate ? `${t("on")} ${dmy(r.cropDiscardedDate)}` : "";
    if (r.status === "DELAYED") return `${t("Sale now expected by")} ${dmy(r.newExpectedDate)}`;
    if (r.status === "NO_SALE") return "";
    return t("Hatching / procurement date not recorded");
  };

  const openReason = (r) => {
    setReasonFor(r);
    setReasonForm({ reason: r.reason || "", remarks: r.reasonRemarks || "", newExpectedDate: r.newExpectedDate || "" });
    setReasonErr({});
  };

  const saveReason = async (e) => {
    e.preventDefault();
    const er = {};
    if (!reasonForm.reason) er.reason = t("Select a reason");
    if (reasonForm.reason === "OTHER" && !reasonForm.remarks.trim()) er.remarks = t("Enter remarks for 'Other'");
    if (reasonForm.reason === "DELAYED") {
      if (!reasonForm.newExpectedDate) er.newExpectedDate = t("Enter the new expected sale date");
      else if (reasonForm.newExpectedDate < todayIso() || reasonForm.newExpectedDate > plusDaysIso(30)) er.newExpectedDate = t("Must be within the next 30 days");
    }
    setReasonErr(er);
    if (Object.keys(er).length) return;
    setSavingReason(true);
    try {
      const res = await api.post(baseURL + "expected-cocoon-sale/no-sale-reason", {
        source: reasonFor.source,
        issueId: reasonFor.issueId,
        reason: reasonForm.reason,
        remarks: reasonForm.remarks.trim() || null,
        newExpectedDate: reasonForm.reason === "DELAYED" ? reasonForm.newExpectedDate : null,
      });
      if (res.data?.error) {
        swal({ icon: "warning", title: t("Not saved"), text: res.data.error_description });
        return;
      }
      setReasonFor(null);
      refreshOverdueCocoonAlert();
      run(null);
      swal({ icon: "success", title: t("Reason recorded"), timer: 1400, showConfirmButton: false });
    } catch {
      swal({ icon: "error", title: t("Not saved"), text: t("Something went wrong!") });
    } finally {
      setSavingReason(false);
    }
  };

  const removeReason = (r) => {
    swal({
      icon: "warning", title: t("Remove the recorded reason?"),
      text: t("The crop will show as Due / Overdue again."),
      showCancelButton: true, confirmButtonText: t("Remove"), cancelButtonText: t("Cancel"),
    }).then(async (ans) => {
      if (!ans.isConfirmed) return;
      try {
        const res = await api.delete(baseURL + `expected-cocoon-sale/no-sale-reason/${r.source}/${r.issueId}`);
        if (res.data?.error) { swal({ icon: "warning", title: t("Not removed"), text: res.data.error_description }); return; }
        refreshOverdueCocoonAlert();
        run(null);
      } catch {
        swal({ icon: "error", title: t("Not removed"), text: t("Something went wrong!") });
      }
    });
  };

  return (
    <Layout title={t("Expected Cocoon Sale")}>
      <style>{styles}</style>
      <div className="ecs">
        <Block.Head>
          <div className="ecs-hero">
            <div className="ecs-hero-icon"><Icon name="calendar-check" /></div>
            <div style={{ flex: "1 1 320px", position: "relative", zIndex: 1 }}>
              <h2>{t("Expected Cocoon Sale Window")}</h2>
              <p>{t("For each recent DFL / chawki issue to a farmer: when the cocoons are expected to reach the market, calculated from the hatching date.")}</p>
            </div>
          </div>
        </Block.Head>

        <Block>
          <div className="ecs-card">
            <Form onSubmit={run} className="ecs-panel">
              <Row className="g-3 align-items-end">
                <Col lg={4} md={6}>
                  <Form.Label>{t("Farmer FRUITS ID")}</Form.Label>
                  <Form.Control name="fruitsId" value={q.fruitsId} onChange={set} placeholder={t("Blank = all recent farmer issues")} maxLength={30} />
                </Col>
                <Col lg={2} md={3}>
                  <Form.Label>{t("Hatching from")}</Form.Label>
                  <Form.Control type="date" name="fromDate" value={q.fromDate} onChange={set} />
                </Col>
                <Col lg={2} md={3}>
                  <Form.Label>{t("Hatching to")}</Form.Label>
                  <Form.Control type="date" name="toDate" value={q.toDate} onChange={set} />
                </Col>
                <Col lg={4} md={12} className="d-flex gap-2">
                  <Button type="submit" disabled={loading} className="ecs-btn ecs-btn-primary flex-fill">
                    {loading ? <Spinner size="sm" /> : <Icon name="search" />} <span>{t("Search")}</span>
                  </Button>
                  <Button type="button" className="ecs-btn ecs-btn-light" onClick={clear}><Icon name="reload" /> <span>{t("Clear")}</span></Button>
                </Col>
              </Row>
              <div className="ecs-hint">
                <Icon name="info" />
                {t("Window = hatching date +")} {data?.defaultWindowDays || "28-33"} {t("days (per race where configured). Without a FRUITS ID: farmer issues hatched in the last 4 months (123 days).")}
              </div>
            </Form>

            {loading && <div className="ecs-empty"><Spinner /></div>}

            {!loading && data && (
              <>
                {(data.counts?.OVERDUE || 0) > 0 && (
                  <div className="ecs-alert">
                    <Icon name="alert-circle" style={{ fontSize: "1.4rem" }} />
                    <div>
                      <b>{data.counts.OVERDUE} {t("crop(s) past the expected sale window with no sale")}</b>
                      <div style={{ fontSize: ".8rem", color: "#7a2a40" }}>{t("Check with the farmer and record the reason, or the alert stays open. A market sale (e-Inward) clears it automatically.")}</div>
                    </div>
                    {filter !== "OVERDUE" && <Button size="sm" variant="danger" className="ms-auto" onClick={() => setFilter("OVERDUE")}>{t("Show overdue")}</Button>}
                  </div>
                )}
                <div className="ecs-tiles">
                  <button type="button" className={`ecs-tile t-all ${filter === "ALL" ? "on" : ""}`} onClick={() => setFilter("ALL")}>
                    <span className="ic"><Icon name="list" /></span><div><b>{data.total}</b><span>{t("All issues")}</span></div>
                  </button>
                  {["OVERDUE", "DUE", "UPCOMING", "DELAYED", "NO_SALE", "SOLD", "DISCARDED"].map((s) => (
                    <button type="button" key={s} className={`ecs-tile t-${STATUS[s].tone} ${filter === s ? "on" : ""}`} onClick={() => setFilter(s)}>
                      <span className="ic"><Icon name={STATUS[s].icon} /></span><div><b>{data.counts?.[s] || 0}</b><span>{t(STATUS[s].label)}</span></div>
                    </button>
                  ))}
                </div>

                {rows.length === 0 ? (
                  <div className="ecs-empty"><Icon name="info" /><p className="mt-2 mb-0">{t("No DFL / chawki issues found for this search.")}</p></div>
                ) : (
                  <div className="ecs-wrap">
                    <Table hover size="sm" className="ecs-table">
                      <thead>
                        <tr>
                          <th>{t("Farmer")}</th><th>{t("Issue")}</th><th>{t("Race / DFLs")}</th><th>{t("Procured")}</th>
                          <th>{t("Hatching")}</th><th>{t("Expected sale window")}</th><th>{t("Status")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => {
                          const st = STATUS[r.status] || STATUS.UNKNOWN;
                          return (
                            <tr key={`${r.source}-${r.issueId}`}>
                              <td><b>{r.farmerName || "-"}</b><span className="ecs-sub">{r.fruitsId}</span></td>
                              <td>{r.source === "CHAWKI" ? t("Chawki worms") : t("DFLs")}<span className="ecs-sub">{[r.issuedBy, r.reference].filter(Boolean).join(" · ")}</span></td>
                              <td>{r.race || "-"}<span className="ecs-sub">{r.dfls ?? "-"} {t("DFLs")}</span></td>
                              <td style={{ whiteSpace: "nowrap" }}>{dmy(r.procurementDate)}</td>
                              <td style={{ whiteSpace: "nowrap" }}>{dmy(r.hatchingDate)}{r.hatchingEstimated && <span className="ecs-est" title={t("Hatching date not recorded - estimated from the procurement date")}>{t("est.")}</span>}</td>
                              <td className="ecs-win">
                                {r.windowFrom ? <><b>{dmy(r.windowFrom)}</b> {t("to")} <b>{dmy(r.windowTo)}</b><span className="ecs-sub">{t("Hatching +")} {r.windowDays} {t("days")}</span><WindowBar r={r} today={data.today} /></> : "-"}
                              </td>
                              <td>
                                <span className={`ecs-badge ${st.tone}`}><Icon name={st.icon} /> {t(st.label)}</span>
                                <span className="ecs-sub">{statusText(r)}</span>
                                {r.reason && r.status !== "SOLD" && (
                                  <span className="ecs-reason">
                                    {t(reasonLabel(r.reason))}{r.reasonRemarks ? ` - ${r.reasonRemarks}` : ""}
                                    <span className="ecs-sub">{t("by")} {r.reasonRecordedBy || "-"} · {dmy(r.reasonRecordedOn)}</span>
                                  </span>
                                )}
                                {r.canRecordReason && (
                                  <div className="ecs-act">
                                    <button type="button" className={r.reason ? "" : "rec"} onClick={() => openReason(r)}>
                                      <Icon name="edit" /> {r.reason ? t("Change reason") : t("Record reason")}
                                    </button>
                                    {r.reason && <button type="button" className="undo" onClick={() => removeReason(r)}>{t("Remove")}</button>}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </Table>
                  </div>
                )}
              </>
            )}
          </div>
        </Block>
      </div>
      <Modal show={!!reasonFor} onHide={() => !savingReason && setReasonFor(null)} centered className="ecs-modal">
        <Form noValidate onSubmit={saveReason}>
          <Modal.Header closeButton><Modal.Title>{t("Record no-sale reason")}</Modal.Title></Modal.Header>
          <Modal.Body>
            {reasonFor && (
              <div className="ecs-crop">
                <b>{reasonFor.farmerName}</b> · {reasonFor.fruitsId}<br />
                {reasonFor.source === "CHAWKI" ? t("Chawki worms") : t("DFLs")} · {reasonFor.dfls ?? "-"} · {t("hatching")} {dmy(reasonFor.hatchingDate)}<br />
                {t("Expected sale window")}: <b>{dmy(reasonFor.windowFrom)}</b> {t("to")} <b>{dmy(reasonFor.windowTo)}</b>
              </div>
            )}
            <Form.Group className="mb-3">
              <Form.Label>{t("Reason")} <span className="text-danger">*</span></Form.Label>
              <Form.Select value={reasonForm.reason} isInvalid={!!reasonErr.reason}
                onChange={(e) => { setReasonForm((f) => ({ ...f, reason: e.target.value })); setReasonErr({}); }}>
                <option value="">{t("Select")}</option>
                {REASONS.map((x) => <option key={x.value} value={x.value}>{t(x.label)}</option>)}
              </Form.Select>
              <Form.Control.Feedback type="invalid">{reasonErr.reason}</Form.Control.Feedback>
            </Form.Group>
            {reasonForm.reason === "DELAYED" && (
              <Form.Group className="mb-3">
                <Form.Label>{t("New expected sale date")} <span className="text-danger">*</span></Form.Label>
                <Form.Control type="date" min={todayIso()} max={plusDaysIso(30)} value={reasonForm.newExpectedDate} isInvalid={!!reasonErr.newExpectedDate}
                  onChange={(e) => setReasonForm((f) => ({ ...f, newExpectedDate: e.target.value }))} />
                <Form.Control.Feedback type="invalid">{reasonErr.newExpectedDate}</Form.Control.Feedback>
                <Form.Text muted>{t("If no sale is recorded by this date, the alert comes back.")}</Form.Text>
              </Form.Group>
            )}
            <Form.Group>
              <Form.Label>{t("Remarks")}{reasonForm.reason === "OTHER" && <span className="text-danger"> *</span>}</Form.Label>
              <Form.Control as="textarea" rows={3} maxLength={500} value={reasonForm.remarks} isInvalid={!!reasonErr.remarks}
                onChange={(e) => setReasonForm((f) => ({ ...f, remarks: e.target.value }))} placeholder={t("What the farmer / field officer reported")} />
              <Form.Control.Feedback type="invalid">{reasonErr.remarks}</Form.Control.Feedback>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setReasonFor(null)} disabled={savingReason}>{t("Cancel")}</Button>
            <Button type="submit" variant="primary" disabled={savingReason}>{savingReason ? <Spinner size="sm" /> : <><Icon name="save" /> <span>{t("Save")}</span></>}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Layout>
  );
}

export default ExpectedCocoonSale;
