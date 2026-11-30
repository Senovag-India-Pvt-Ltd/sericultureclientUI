import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Col, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import api from "../../services/auth/api";

// SV-004: every crop of a farmer, earlier and current, from all places crops are recorded: DFL / chawki issues, crop
// details (commercial / seed market - deleted ones marked), e-Inward lots, and crop records moved to another farmer by
// an edit. Edited crop details keep their earlier versions (crop_details_history) - shown with the changed fields.
// Backend: dbt /v1/farmer-crop-history

const baseURL = process.env.REACT_APP_API_BASE_URL_DBT;
const swalClass = { popup: "fch-swal-popup", title: "fch-swal-title", confirmButton: "fch-swal-confirm" };
const swal = (o) => Swal.fire({ buttonsStyling: false, customClass: swalClass, ...o });

const dmy = (iso) => {
  if (!iso) return "-";
  const [y, m, d] = String(iso).substring(0, 10).split("-");
  return d && m && y ? `${d}-${m}-${y}` : iso;
};
const num = (v, frac = 2) => (v === null || v === undefined || v === "" ? null : Number(v).toLocaleString("en-IN", { maximumFractionDigits: frac }));

const TYPES = {
  DFL_ISSUE: { label: "DFL issue", icon: "package", tone: "t-dfl" },
  CHAWKI_ISSUE: { label: "Chawki issue", icon: "package", tone: "t-chawki" },
  CROP_COMMERCIAL: { label: "Crop details - commercial", icon: "file-text", tone: "t-crop" },
  CROP_SEED: { label: "Crop details - seed market", icon: "file-text", tone: "t-seed" },
  E_INWARD: { label: "Market e-Inward", icon: "coins", tone: "t-inward" },
};
const SRC = { CROP_COMMERCIAL: "COMMERCIAL", CROP_SEED: "SEED" };
const editLink = (e) =>
  e.type === "CROP_COMMERCIAL" ? `/seriui/crop-details-commercial-market-edit/${e.id}`
    : e.type === "CROP_SEED" ? `/seriui/crop-details-seed-market-edit/${e.id}` : null;

const styles = `
  .fch { --fch-primary:#1e67a8; --fch-ink:#1f2d3d; --fch-muted:#6b7a8c; --fch-line:#e3eaf3; --fch-soft:#f4f8fd; }
  .fch-hero { position:relative; overflow:hidden; display:flex; flex-wrap:wrap; align-items:center; gap:18px; padding:20px 24px; border-radius:16px; margin-bottom:14px;
              background:linear-gradient(120deg,#174f86 0%,#1e67a8 45%,#3b8dd6 100%); box-shadow:0 8px 24px rgba(23,79,134,.28); }
  .fch-hero:after { content:""; position:absolute; right:-60px; top:-80px; width:260px; height:260px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.18),rgba(255,255,255,0) 70%); }
  .fch-hero-icon { width:56px; height:56px; border-radius:14px; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.16); border:1px solid rgba(255,255,255,.28); color:#fff; font-size:1.7rem; flex-shrink:0; }
  .fch-hero h2 { color:#fff !important; margin:0; font-size:1.4rem; font-weight:800; }
  .fch-hero p { color:#dceafa; margin:4px 0 0; font-size:.88rem; }
  .fch-card { background:#fff; border-radius:16px; box-shadow:0 4px 20px rgba(16,42,77,.10); padding:20px 22px 24px; }
  .fch .form-label { font-size:.78rem; font-weight:700; color:#4a5568; text-transform:uppercase; letter-spacing:.03em; }
  .fch .form-control { border-radius:10px; border-color:#d5dfeb; min-height:42px; }
  .fch-panel { background:var(--fch-soft); border:1px solid var(--fch-line); border-radius:14px; padding:16px; }
  .fch-btn { border-radius:10px !important; font-weight:700 !important; min-height:42px; display:inline-flex !important; align-items:center; justify-content:center; gap:6px; }
  .fch-btn-primary { background:linear-gradient(90deg,#1e67a8,#3b8dd6) !important; border:none !important; color:#fff !important; }
  .fch-farmer { display:flex; flex-wrap:wrap; gap:16px; align-items:center; border:1px solid var(--fch-line); border-radius:12px; padding:12px 16px; margin:16px 0 12px; }
  .fch-farmer .av { width:44px; height:44px; border-radius:50%; background:#eaf2fb; color:var(--fch-primary); display:flex; align-items:center; justify-content:center; font-size:1.3rem; }
  .fch-chips { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; }
  .fch-chip { border:1px solid #d5dfeb; background:#fff; color:#4a5568; border-radius:999px; padding:4px 12px; font-size:.78rem; font-weight:700; cursor:pointer; }
  .fch-chip.on { background:#1e67a8; border-color:#1e67a8; color:#fff; }
  .fch-chip .c { opacity:.75; margin-left:4px; }
  .fch-year { font-weight:800; color:var(--fch-ink); margin:18px 0 8px; display:flex; align-items:center; gap:8px; }
  .fch-year:after { content:""; flex:1; height:1px; background:var(--fch-line); }
  .fch-ev { display:flex; gap:12px; border:1px solid var(--fch-line); border-radius:12px; padding:10px 14px; margin-bottom:8px; background:#fff; }
  .fch-ev.deleted { background:#fafbfc; opacity:.85; }
  .fch-ic { width:38px; height:38px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:1.15rem; flex-shrink:0; }
  .t-dfl .fch-ic { background:#eef6ff; color:#1e67a8; } .t-chawki .fch-ic { background:#f1edfd; color:#6b4bc4; }
  .t-crop .fch-ic { background:#e7f7ee; color:#18794e; } .t-seed .fch-ic { background:#fff4e5; color:#b26a00; }
  .t-inward .fch-ic { background:#fdecf0; color:#c43257; }
  .fch-ev-body { flex:1; min-width:0; }
  .fch-ev-head { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; }
  .fch-ev-head b { color:var(--fch-ink); }
  .fch-date { font-size:.8rem; color:var(--fch-muted); font-weight:700; }
  .fch-kv { display:flex; flex-wrap:wrap; gap:4px 16px; font-size:.8rem; color:#4a5568; margin-top:4px; }
  .fch-kv span b { color:var(--fch-ink); font-weight:700; }
  .fch-tag { border-radius:999px; padding:1px 8px; font-size:.68rem; font-weight:800; }
  .fch-tag.del { background:#f0f2f5; color:#6b7a8c; } .fch-tag.moved { background:#fff4e5; color:#b26a00; }
  .fch-tag.ver { background:#eef6ff; color:#1e67a8; } .fch-tag.disc { background:#fdecf0; color:#c43257; }
  .fch-act { display:flex; gap:8px; margin-top:6px; flex-wrap:wrap; }
  .fch-act a, .fch-act button { font-size:.76rem; font-weight:700; color:#1e67a8; background:none; border:none; padding:0; text-decoration:none; display:inline-flex; gap:4px; align-items:center; }
  .fch-empty { text-align:center; padding:32px 16px; color:var(--fch-muted); }
  .fch-empty .icon { font-size:1.8rem; color:var(--fch-primary); }
  .fch-modal .modal-content { border:none; border-radius:16px; overflow:hidden; }
  .fch-modal .modal-header { background:linear-gradient(90deg,#174f86,#3b8dd6); border:none; }
  .fch-modal .modal-title { color:#fff; font-weight:800; font-size:1rem; }
  .fch-modal .btn-close { filter:invert(1) grayscale(1) brightness(2); }
  .fch-ver { border:1px solid var(--fch-line); border-radius:12px; padding:10px 12px; margin-bottom:10px; }
  .fch-ver h6 { font-size:.85rem; font-weight:800; margin:0 0 6px; color:var(--fch-ink); }
  .fch-diff td { font-size:.8rem; padding:4px 8px !important; }
  .fch-diff .old { color:#c43257; text-decoration:line-through; } .fch-diff .new { color:#18794e; font-weight:700; }
  .fch-swal-popup { border-radius:16px !important; } .fch-swal-title { font-size:1.1rem !important; font-weight:800 !important; }
  .fch-swal-confirm { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; border-radius:10px; padding:9px 24px; font-weight:700; }
  @media (max-width:576px) { .fch-card { padding:16px 14px; } }
`;

const SKIP = new Set(["created_by", "modified_by", "created_date", "modified_date"]);
const label = (k) => k.replace(/_/g, " ");

/** Fields that differ between an earlier version and the version after it. */
function diff(olderJson, newerJson) {
  let a = {}, b = {};
  try { a = JSON.parse(olderJson || "{}"); } catch { a = {}; }
  try { b = JSON.parse(newerJson || "{}"); } catch { b = {}; }
  return Object.keys({ ...a, ...b }).filter((k) => !SKIP.has(k) && String(a[k] ?? "") !== String(b[k] ?? ""))
    .map((k) => ({ k, before: a[k], after: b[k] }));
}

function FarmerCropHistory() {
  const { t } = useTranslation();
  const [fid, setFid] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [year, setYear] = useState("ALL");
  const [type, setType] = useState("ALL");
  const [ver, setVer] = useState(null); // { event, data }

  const search = (e) => {
    e.preventDefault();
    if (!fid.trim()) { swal({ icon: "info", title: t("Enter the farmer's FRUITS ID") }); return; }
    setLoading(true);
    api.get(baseURL + "farmer-crop-history", { params: { fruitsId: fid.trim() } })
      .then((res) => {
        if (res.data?.errorCode === -1) { swal({ icon: "warning", title: t("Cannot search"), text: res.data.errorMessages?.[0] }); return; }
        setData(res.data?.content || null);
        setYear("ALL"); setType("ALL");
      })
      .catch(() => swal({ icon: "error", title: t("Search failed"), text: t("Something went wrong!") }))
      .finally(() => setLoading(false));
  };

  const openVersions = (ev) => {
    api.get(baseURL + `farmer-crop-history/versions/${SRC[ev.type]}/${ev.id}`)
      .then((res) => setVer({ event: ev, data: res.data?.content }))
      .catch(() => swal({ icon: "error", title: t("Versions could not be loaded") }));
  };

  const events = useMemo(() => (data?.events || []).filter((e) =>
    (year === "ALL" || (e.date && String(e.date).startsWith(year))) && (type === "ALL" || e.type === type)), [data, year, type]);

  const byYear = useMemo(() => {
    const m = new Map();
    events.forEach((e) => { const y = e.date ? String(e.date).substring(0, 4) : t("No date"); if (!m.has(y)) m.set(y, []); m.get(y).push(e); });
    return [...m.entries()];
  }, [events, t]);

  const details = (e) => {
    const kv = [];
    if (e.race) kv.push([t("Race"), e.race]);
    if (e.dfls !== null && e.dfls !== undefined) kv.push([t("DFLs"), num(e.dfls, 0)]);
    if (e.hatching) kv.push([t("Hatching"), dmy(e.hatching)]);
    if (e.issuedBy) kv.push([t("From"), e.issuedBy]);
    if (e.brushing) kv.push([t("Brushed"), dmy(e.brushing)]);
    if (e.spunOn) kv.push([t("Spun on"), dmy(e.spunOn)]);
    if (e.cocoons !== null && e.cocoons !== undefined) kv.push([t("Cocoons"), num(e.cocoons)]);
    if (e.yield !== null && e.yield !== undefined) kv.push([t("Yield"), num(e.yield)]);
    if (e.market) kv.push([t("Market"), e.market]);
    if (e.rate !== null && e.rate !== undefined) kv.push([t("Rate"), `₹ ${num(e.rate)}`]);
    if (e.lotNo) kv.push([t("Lot"), e.lotNo]);
    if (e.lots !== null && e.lots !== undefined) kv.push([t("Lots"), e.lots]);
    if (e.weightKg !== null && e.weightKg !== undefined) kv.push([t("Kg"), num(e.weightKg, 3)]);
    if (e.amount !== null && e.amount !== undefined) kv.push([t("Amount"), `₹ ${num(e.amount)}`]);
    if (e.inwardStatus) kv.push([t("Status"), e.inwardStatus]);
    if (e.reference) kv.push([t("Ref"), e.reference]);
    return kv;
  };

  return (
    <Layout title={t("Farmer Crop History")}>
      <style>{styles}</style>
      <div className="fch">
        <Block.Head>
          <div className="fch-hero">
            <div className="fch-hero-icon"><Icon name="clock" /></div>
            <div style={{ flex: "1 1 320px", position: "relative", zIndex: 1 }}>
              <h2>{t("Farmer Crop History")}</h2>
              <p>{t("Every crop of a farmer - earlier and current - from DFL issue to market sale. Edited crop records keep their earlier versions.")}</p>
            </div>
          </div>
        </Block.Head>
        <Block>
          <div className="fch-card">
            <Form onSubmit={search} className="fch-panel">
              <Row className="g-3 align-items-end">
                <Col md={8}>
                  <Form.Label>{t("Farmer FRUITS ID")}</Form.Label>
                  <Form.Control value={fid} onChange={(e) => setFid(e.target.value)} placeholder="FID..." maxLength={30} />
                </Col>
                <Col md={4}>
                  <Button type="submit" disabled={loading} className="fch-btn fch-btn-primary w-100">
                    {loading ? <Spinner size="sm" /> : <Icon name="search" />} <span>{t("Show crop history")}</span>
                  </Button>
                </Col>
              </Row>
            </Form>

            {!data && !loading && (
              <div className="fch-empty"><Icon name="search" /><p className="mt-2 mb-0">{t("Enter a FRUITS ID to see all of the farmer's crops, earliest to current.")}</p></div>
            )}
            {loading && <div className="fch-empty"><Spinner /></div>}

            {data && !loading && (
              <>
                <div className="fch-farmer">
                  <div className="av"><Icon name="user" /></div>
                  <div>
                    <div style={{ fontWeight: 800, color: "#1f2d3d" }}>{data.farmer?.name || t("Farmer not found in registration")}</div>
                    <div style={{ fontSize: ".8rem", color: "#4a5568" }}>{[data.fruitsId, data.farmer?.farmerNumber, data.farmer?.mobile].filter(Boolean).join(" · ")}</div>
                  </div>
                  <div className="ms-auto" style={{ fontSize: ".85rem", color: "#4a5568" }}><b style={{ fontSize: "1.1rem", color: "#1f2d3d" }}>{data.total}</b> {t("crop records")}</div>
                </div>

                <div className="fch-chips">
                  <button type="button" className={`fch-chip ${year === "ALL" ? "on" : ""}`} onClick={() => setYear("ALL")}>{t("All years")}</button>
                  {Object.entries(data.perYear || {}).map(([y, c]) => (
                    <button type="button" key={y} className={`fch-chip ${year === y ? "on" : ""}`} onClick={() => setYear(y)}>{y}<span className="c">{c}</span></button>
                  ))}
                </div>
                <div className="fch-chips">
                  <button type="button" className={`fch-chip ${type === "ALL" ? "on" : ""}`} onClick={() => setType("ALL")}>{t("All records")}</button>
                  {Object.entries(data.perType || {}).map(([k, c]) => (
                    <button type="button" key={k} className={`fch-chip ${type === k ? "on" : ""}`} onClick={() => setType(k)}>{t(TYPES[k]?.label || k)}<span className="c">{c}</span></button>
                  ))}
                </div>

                {events.length === 0 ? (
                  <div className="fch-empty"><Icon name="info" /><p className="mt-2 mb-0">{t("No crop records for this selection.")}</p></div>
                ) : byYear.map(([y, list]) => (
                  <div key={y}>
                    <div className="fch-year"><Icon name="calendar" /> {y}</div>
                    {list.map((e) => {
                      const tp = TYPES[e.type] || { label: e.type, icon: "file", tone: "" };
                      return (
                        <div key={`${e.type}-${e.id}-${e.movedAway ? "m" : ""}`} className={`fch-ev ${tp.tone} ${e.deleted ? "deleted" : ""}`}>
                          <div className="fch-ic"><Icon name={tp.icon} /></div>
                          <div className="fch-ev-body">
                            <div className="fch-ev-head">
                              <b>{t(tp.label)}</b>
                              <span className="fch-date">{dmy(e.date)}</span>
                              {e.deleted && <span className="fch-tag del">{t("Deleted")}</span>}
                              {e.discarded && <span className="fch-tag disc">{t("Crop discarded")}</span>}
                              {e.movedAway && <span className="fch-tag moved">{t("Moved to")} {e.movedToFruitsId} {t("by edit on")} {dmy(e.changedOn)}</span>}
                              {e.versions > 0 && <span className="fch-tag ver">{e.versions} {t("earlier version(s)")}</span>}
                            </div>
                            <div className="fch-kv">{details(e).map(([k, v]) => <span key={k}>{k}: <b>{v}</b></span>)}</div>
                            {(e.versions > 0 || e.movedAway || editLink(e)) && (
                              <div className="fch-act">
                                {(e.versions > 0 || e.movedAway) && SRC[e.type] && (
                                  <button type="button" onClick={() => openVersions(e)}><Icon name="clock" /> {t("Versions")}</button>
                                )}
                                {editLink(e) && !e.deleted && !e.movedAway && <Link to={editLink(e)}><Icon name="external" /> {t("Open")}</Link>}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </>
            )}
          </div>
        </Block>
      </div>

      <Modal show={!!ver} onHide={() => setVer(null)} size="lg" centered className="fch-modal">
        <Modal.Header closeButton><Modal.Title>{t("Earlier versions")} - {ver ? t(TYPES[ver.event.type]?.label) : ""} #{ver?.event?.id}</Modal.Title></Modal.Header>
        <Modal.Body style={{ maxHeight: "65vh", overflowY: "auto" }}>
          {ver && (ver.data?.versions || []).length === 0 && <div className="fch-empty">{t("No earlier versions.")}</div>}
          {ver && (ver.data?.versions || []).map((v, i, all) => {
            const newer = i === 0 ? ver.data.current : all[i - 1].snapshot;
            const changes = diff(v.snapshot, newer);
            return (
              <div className="fch-ver" key={v.historyId}>
                <h6>{t("Edited on")} {v.changedOn ? dmy(v.changedOn) : "-"} {String(v.changedOn || "").substring(11, 16)} · {t("by")} {v.changedBy || "-"}</h6>
                {changes.length === 0 ? <div style={{ fontSize: ".8rem", color: "#6b7a8c" }}>{t("Saved without changes.")}</div> : (
                  <Table size="sm" className="fch-diff mb-0">
                    <thead><tr><th>{t("Field")}</th><th>{t("Before")}</th><th>{t("After")}</th></tr></thead>
                    <tbody>{changes.map((c) => (
                      <tr key={c.k}><td>{label(c.k)}</td><td className="old">{String(c.before ?? "-")}</td><td className="new">{String(c.after ?? "-")}</td></tr>
                    ))}</tbody>
                  </Table>
                )}
              </div>
            );
          })}
        </Modal.Body>
      </Modal>
    </Layout>
  );
}

export default FarmerCropHistory;
