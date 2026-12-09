import { useCallback, useEffect, useState } from "react";
import { Button, Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import api from "../../services/auth/api";

// IN-013: Inspection Location Audit - post-inspection points that fell outside the survey boundary captured at
// pre-inspection. The case is held at its post-inspection stage until a senior officer (menu permission
// Inspection_Geo_Mismatch_Review, never the inspector who took the point) either overrides the flag with a reason or
// sends the parcel back for re-inspection. Every decision and repeat mismatch stays in the audit trail.

const BASE = `${process.env.REACT_APP_API_BASE_URL_DBT || ""}inspection-geo-flag/`;
const PAGE_SIZE = 25;
const EMPTY = { status: "OPEN", text: "", repeatOnly: false, fromDate: "", toDate: "" };

const STATUS = {
  OPEN: { label: "Awaiting senior review", tone: "bad" },
  OVERRIDDEN: { label: "Accepted (override)", tone: "ok" },
  REINSPECT: { label: "Sent back for re-inspection", tone: "warn" },
  SUPERSEDED: { label: "Replaced by a newer point", tone: "info" },
};
const ACTION = {
  RAISED: "Flag raised", RETAKEN_INSIDE: "Point retaken inside the boundary", SUPERSEDED: "Replaced by a newer point outside",
  OVERRIDDEN: "Accepted by senior (override)", REINSPECT: "Sent back for re-inspection",
};

const swalClass = { popup: "iga-swal-popup", confirmButton: "iga-swal-confirm", cancelButton: "iga-swal-cancel" };

const styles = `
  .iga-head { padding:20px 24px; background:linear-gradient(90deg,#1e67a8 0%,#2b7ac0 60%,#3b8dd6 100%); border-radius:12px;
              box-shadow:0 6px 18px rgba(30,103,168,.22); margin-bottom:22px; }
  .iga-head h2 { color:#fff !important; font-weight:700; margin:0 0 4px; }
  .iga-head p { color:#dceafa; margin:0; font-size:.86rem; }
  .iga-wrap { background:#eef2f8; border-radius:14px; padding:18px; }
  .iga-stats { display:flex; gap:12px; flex-wrap:wrap; margin-bottom:14px; }
  .iga-stat { background:#fff; border:1px solid #e3eaf3; border-radius:12px; padding:10px 16px; min-width:170px; }
  .iga-stat .n { font-size:1.4rem; font-weight:800; color:#b4234a; } .iga-stat .l { font-size:.74rem; color:#6b7a8c; font-weight:700; text-transform:uppercase; }
  .iga-filters { background:#fff; border:1px solid #e5e9f2; border-radius:12px; padding:16px; margin-bottom:14px; }
  .iga-filters .form-label { font-size:12px; font-weight:600; color:#526484; margin-bottom:4px; }
  .iga-card { background:#fff; border:1px solid #e3eaf3; border-radius:12px; overflow:hidden; }
  .iga-table { width:100%; font-size:.82rem; border-collapse:collapse; margin:0; }
  .iga-table th { background:#0f6cbe; color:#fff; font-weight:700; padding:9px 10px; white-space:nowrap; }
  .iga-table td { border-top:1px solid #eef2f7; padding:8px 10px; vertical-align:top; }
  .iga-table tr.open td:first-child { box-shadow:inset 3px 0 0 #b4234a; }
  .iga-table tr:hover td { background:#f7faff; }
  .iga-badge { display:inline-flex; border-radius:999px; padding:2px 9px; font-size:.7rem; font-weight:800; white-space:nowrap; }
  .iga-badge.ok { background:#e3f6ec; color:#18794e; } .iga-badge.bad { background:#fde3e8; color:#b4234a; }
  .iga-badge.warn { background:#fff4d6; color:#946200; } .iga-badge.info { background:#eaf3fd; color:#1e67a8; }
  .iga-empty { padding:28px; text-align:center; color:#6b7a8c; font-size:.86rem; }
  .iga-pager { display:flex; justify-content:center; align-items:center; gap:10px; margin:12px 0 4px; font-size:13px; color:#526484; }
  .iga-modal .modal-content { border:none; border-radius:16px; overflow:hidden; box-shadow:0 18px 48px rgba(16,42,77,.25); }
  .iga-modal .modal-header { background:linear-gradient(90deg,#174f86,#3b8dd6); color:#fff; border:none; }
  .iga-modal .modal-title { font-size:1rem; font-weight:800; color:#fff; display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  .iga-modal .btn-close { filter:invert(1) grayscale(1) brightness(2); }
  .iga-modal .modal-body { background:#f6f8fb; }
  .iga-box { background:#fff; border:1px solid #e3eaf3; border-radius:12px; padding:12px 14px; margin-bottom:12px; }
  .iga-box h6 { font-size:.78rem; font-weight:800; color:#1e67a8; text-transform:uppercase; margin:0 0 8px; }
  .iga-kv { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:8px 14px; font-size:.82rem; }
  .iga-kv span { display:block; font-size:.7rem; color:#6b7a8c; font-weight:700; }
  .iga-trail { list-style:none; margin:0; padding:0; font-size:.82rem; }
  .iga-trail li { border-left:2px solid #dbe5f0; padding:0 0 10px 14px; position:relative; }
  .iga-trail li::before { content:""; position:absolute; left:-6px; top:3px; width:10px; height:10px; border-radius:50%; background:#3b8dd6; }
  .iga-trail .m { color:#6b7a8c; font-size:.74rem; } .iga-trail .r { white-space:pre-wrap; color:#364a63; }
  .iga-swal-popup { border-radius:16px !important; }
  .iga-swal-confirm { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .iga-swal-cancel { background:#fff; color:#4a5568; border:1px solid #d5dfeb; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
`;

const dt = (s) => {
  if (!s) return "-";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return String(s);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const mapsUrl = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

/** content of a dbt response; an {error, error_description} content becomes an exception. */
const content = (r) => {
  const c = r.data?.content;
  if (c && !Array.isArray(c) && c.error) throw new Error(c.error_description);
  return c;
};

function InspectionGeoAudit() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [filters, setFilters] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback((f, p) => {
    setLoading(true);
    api.post(`${BASE}search`, { ...f, pageNumber: p, pageSize: PAGE_SIZE })
      .then((r) => { setData(content(r)); setError(null); })
      .catch((e) => { setData({ items: [], totalItems: 0, totalPages: 0 }); setError(e.message); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(applied, page); }, [applied, page, load]);

  const set = (e) => setFilters({ ...filters, [e.target.name]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const search = (e) => { e?.preventDefault(); setPage(0); setApplied({ ...filters }); };
  const reset = () => { setFilters(EMPTY); setPage(0); setApplied(EMPTY); };

  const open = (id) => {
    setReason("");
    api.get(`${BASE}${id}`)
      .then((r) => setDetail(content(r)))
      .catch((e) => Swal.fire({ icon: "warning", title: t("Not available"), text: e.message, buttonsStyling: false, customClass: swalClass }));
  };

  const decide = async (action) => {
    if (reason.trim().length < 10) {
      Swal.fire({ icon: "info", title: t("Reason required"), text: t("Enter the reason (at least 10 characters); it is kept in the audit trail."), buttonsStyling: false, customClass: swalClass });
      return;
    }
    const ok = await Swal.fire({
      icon: "question",
      title: action === "OVERRIDE" ? t("Accept this location and let the case move on?") : t("Send the parcel back for re-inspection?"),
      text: action === "OVERRIDE"
        ? t("The flag is closed as an override with your reason.")
        : t("The post-inspection point is removed; the inspector must take it again before the case can move on."),
      showCancelButton: true, confirmButtonText: t("Confirm"), cancelButtonText: t("Cancel"), buttonsStyling: false, customClass: swalClass,
    });
    if (!ok.isConfirmed) return;
    setBusy(true);
    try {
      const r = await api.post(`${BASE}${detail.flag.id}/review`, { action, reason: reason.trim() });
      setDetail(content(r));
      setReason("");
      load(applied, page);
      Swal.fire({ icon: "success", title: t("Saved"), timer: 1400, showConfirmButton: false, customClass: swalClass });
    } catch (e) {
      Swal.fire({ icon: "warning", title: t("Not saved"), text: e.message, buttonsStyling: false, customClass: swalClass });
    } finally {
      setBusy(false);
    }
  };

  const items = data?.items || [];
  const f = detail?.flag;

  return (
    <Layout title={t("Inspection Location Audit")}>
      <style>{styles}</style>
      <Block.Head>
        <div className="iga-head w-100">
          <h2>{t("Inspection Location Audit")}</h2>
          <p>{t("Post-inspection locations outside the survey boundary captured at pre-inspection. The case waits at post-inspection until you accept it with a reason or send it back for re-inspection.")}</p>
        </div>
      </Block.Head>

      <Block className="mt-n4 iga-wrap">
        {error ? (
          <div className="iga-card iga-empty text-danger"><Icon name="alert-circle" /> {error}</div>
        ) : (
          <>
            <div className="iga-stats">
              <div className="iga-stat"><div className="n">{data?.open ?? "-"}</div><div className="l">{t("Awaiting review")}</div></div>
              <div className="iga-stat"><div className="n">{data?.repeats ?? "-"}</div><div className="l">{t("Repeat mismatches")}</div></div>
              <div className="iga-stat"><div className="n" style={{ color: "#1e67a8" }}>{data?.toleranceM ?? "-"} m</div><div className="l">{t("GPS tolerance")}</div></div>
            </div>

            <Form className="iga-filters" onSubmit={search}>
              <Row className="g-3">
                <Col md={3}>
                  <Form.Label>{t("Status")}</Form.Label>
                  <Form.Select name="status" value={filters.status} onChange={set}>
                    <option value="ALL">{t("All")}</option>
                    {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{t(v.label)}</option>)}
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Form.Label>{t("ARN / FRUITS ID / survey no. / farmer")}</Form.Label>
                  <Form.Control name="text" value={filters.text} onChange={set} />
                </Col>
                <Col md={2}>
                  <Form.Label>{t("Raised from")}</Form.Label>
                  <Form.Control type="date" name="fromDate" value={filters.fromDate} onChange={set} />
                </Col>
                <Col md={2}>
                  <Form.Label>{t("Raised to")}</Form.Label>
                  <Form.Control type="date" name="toDate" value={filters.toDate} min={filters.fromDate || undefined} onChange={set} />
                </Col>
                <Col md={2} className="d-flex align-items-end">
                  <Form.Check type="checkbox" id="iga-repeat" name="repeatOnly" checked={filters.repeatOnly} onChange={set} label={t("Repeat mismatches only")} />
                </Col>
                <Col md={12} className="d-flex gap-2">
                  <Button type="submit" variant="primary"><Icon name="search" /><span>{t("Search")}</span></Button>
                  <Button type="button" variant="light" onClick={reset}>{t("Reset")}</Button>
                </Col>
              </Row>
            </Form>

            <div className="iga-card">
              {loading || !data ? <div className="iga-empty"><Spinner /></div> : items.length === 0 ? (
                <div className="iga-empty">{t("No location flags match these filters.")}</div>
              ) : (
                <div className="table-responsive">
                  <table className="iga-table">
                    <thead>
                      <tr>
                        <th>{t("Status")}</th><th>{t("Application")}</th><th>{t("Survey no.")}</th><th>{t("Outside by")}</th>
                        <th>{t("Inspector")}</th><th>{t("Raised")}</th><th>{t("Decision")}</th><th />
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((i) => {
                        const s = STATUS[i.status] || { label: i.status, tone: "info" };
                        return (
                          <tr key={i.id} className={i.status === "OPEN" ? "open" : ""}>
                            <td>
                              <span className={`iga-badge ${s.tone}`}>{t(s.label)}</span>
                              {i.repeatCount > 0 && <div className="mt-1"><span className="iga-badge bad">{t("Repeat")} #{i.repeatCount + 1}</span></div>}
                            </td>
                            <td><b>{i.arn || `#${i.applicationId}`}</b><div className="text-soft">{i.farmerName || "-"} · {i.fruitsId || ""}</div>
                              <div className="text-soft">{i.subSchemeName || ""}</div></td>
                            <td>{i.surveyNumber || "-"}<div className="text-soft">{[i.talukName, i.districtName].filter(Boolean).join(", ")}</div></td>
                            <td><b>{i.distanceOutsideM} m</b><div className="text-soft">{t("tolerance")} {i.toleranceM} m</div></td>
                            <td>{i.raisedByUsername || "-"}<div className="text-soft">{i.stageName || ""}</div></td>
                            <td className="text-nowrap">{dt(i.raisedDate)}</td>
                            <td>{i.reviewedByUsername ? <>{i.reviewedByUsername}<div className="text-soft">{i.reviewReason}</div></> : "-"}</td>
                            <td><Button size="sm" variant="primary" onClick={() => open(i.id)}><Icon name="eye" /><span>{t("Open")}</span></Button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {(data?.totalPages || 0) > 1 && (
              <div className="iga-pager">
                <Button size="sm" variant="light" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}><Icon name="chevron-left" /></Button>
                <span>{t("Page")} {page + 1} / {data.totalPages}</span>
                <Button size="sm" variant="light" disabled={page + 1 >= data.totalPages || loading} onClick={() => setPage(page + 1)}><Icon name="chevron-right" /></Button>
              </div>
            )}
          </>
        )}
      </Block>

      <Modal show={!!detail} onHide={() => !busy && setDetail(null)} size="lg" centered scrollable dialogClassName="iga-modal">
        <Modal.Header closeButton>
          <Modal.Title>
            <Icon name="map-pin" /> {t("Location flag")} #{f?.id}
            {f && <span className={`iga-badge ${(STATUS[f.status] || {}).tone || "info"}`}>{t((STATUS[f.status] || {}).label || f.status)}</span>}
            {f?.repeatCount > 0 && <span className="iga-badge bad">{t("Repeat")} #{f.repeatCount + 1}</span>}
          </Modal.Title>
        </Modal.Header>
        {f && (
          <Modal.Body>
            <div className="iga-box">
              <h6>{t("Case")}</h6>
              <div className="iga-kv">
                <div><span>{t("ARN")}</span>{f.arn || `#${f.applicationId}`}</div>
                <div><span>{t("Farmer")}</span>{f.farmerName || "-"} · {f.fruitsId || ""}</div>
                <div><span>{t("Sub-scheme")}</span>{f.subSchemeName || "-"}</div>
                <div><span>{t("Survey no.")}</span>{f.surveyNumber || "-"}</div>
                <div><span>{t("Stage when flagged")}</span>{f.stageName || "-"}</div>
                <div><span>{t("Current stage")}</span>{f.currentStageName || "-"}</div>
              </div>
              <Button size="sm" variant="outline-primary" className="mt-2" onClick={() => navigate(`/seriui/pre-inspection-photos/${f.applicationId}`)}>
                <Icon name="camera" /><span>{t("Open the inspection photos")}</span>
              </Button>
            </div>
            <div className="iga-box">
              <h6>{t("Location check")}</h6>
              <div className="iga-kv">
                <div><span>{t("Post-inspection point")}</span>
                  <a href={mapsUrl(f.latitude, f.longitude)} target="_blank" rel="noreferrer">{Number(f.latitude).toFixed(6)}, {Number(f.longitude).toFixed(6)}</a>
                  {f.gpsAccuracyM != null ? ` ±${Math.round(f.gpsAccuracyM)} m` : ""}</div>
                <div><span>{t("Outside the boundary by")}</span><b className="text-danger">{f.distanceOutsideM} m</b> ({t("tolerance")} {f.toleranceM} m)</div>
                <div><span>{t("Taken by")}</span>{f.raisedByUsername || "-"} · {dt(f.raisedDate)}</div>
                <div><span>{t("Pre-inspection corners")}</span>
                  {(f.boundaryPoints || "").split(";").filter(Boolean).map((c, n) => {
                    const [la, lo] = c.split(",");
                    return <div key={n}><a href={mapsUrl(la, lo)} target="_blank" rel="noreferrer">{Number(la).toFixed(6)}, {Number(lo).toFixed(6)}</a></div>;
                  })}
                </div>
              </div>
            </div>
            {(detail.history || []).length > 1 && (
              <div className="iga-box">
                <h6>{t("Earlier flags on this parcel")}</h6>
                {(detail.history || []).filter((h) => h.id !== f.id).map((h) => (
                  <div key={h.id} className="small mb-1">
                    <span className={`iga-badge ${(STATUS[h.status] || {}).tone || "info"}`}>{t((STATUS[h.status] || {}).label || h.status)}</span>{" "}
                    #{h.id} · {h.distanceOutsideM} m · {h.raisedByUsername || "-"} · {dt(h.raisedDate)}
                    {h.reviewReason ? ` · ${h.reviewedByUsername}: ${h.reviewReason}` : ""}
                  </div>
                ))}
              </div>
            )}
            <div className="iga-box">
              <h6>{t("Audit trail")}</h6>
              <ul className="iga-trail">
                {(detail.actions || []).map((a) => (
                  <li key={a.id}>
                    <b>{t(ACTION[a.action] || a.action)}</b>
                    <div className="m">{dt(a.actionDate)} · {a.username || t("system")}</div>
                    {a.remark && <div className="r">{a.remark}</div>}
                  </li>
                ))}
              </ul>
            </div>
            {detail.canReview ? (
              <div className="iga-box mb-0">
                <h6>{t("Senior decision")}</h6>
                <Form.Control as="textarea" rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)}
                  placeholder={t("Reason (required, kept in the audit trail)")} />
                <div className="d-flex gap-2 mt-2 flex-wrap">
                  <Button variant="primary" disabled={busy} onClick={() => decide("OVERRIDE")}>
                    {busy ? <Spinner size="sm" /> : <Icon name="check-circle" />}<span>{t("Accept (override)")}</span>
                  </Button>
                  <Button variant="outline-danger" disabled={busy} onClick={() => decide("REINSPECT")}>
                    <Icon name="reload" /><span>{t("Send back for re-inspection")}</span>
                  </Button>
                </div>
              </div>
            ) : f.status === "OPEN" ? (
              <div className="small text-soft">{t("You cannot decide this flag (the inspector who took the point cannot review it).")}</div>
            ) : null}
          </Modal.Body>
        )}
      </Modal>
    </Layout>
  );
}

export default InspectionGeoAudit;
