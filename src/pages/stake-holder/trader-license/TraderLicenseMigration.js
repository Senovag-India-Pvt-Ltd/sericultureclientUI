import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Col, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";

// SR-016: migrate the legacy trader licence register without re-issuing licences and without duplicates.
//  - Verify licence: retrieve a licence number and see its e-Reshme record(s) and migration status.
//  - Import legacy register: existing licences are preserved and linked; missing ones are created with their
//    ORIGINAL licence number; re-importing changes nothing; repeated / invalid rows are rejected.
//  - Duplicates: licence numbers held by more than one separate trader licence.
// Backend: farmer-registration /v1/trader-license-migration/*

const baseURL = process.env.REACT_APP_API_BASE_URL_REGISTRATION;
const swalClass = { popup: "tlm-swal-popup", title: "tlm-swal-title", confirmButton: "tlm-swal-confirm", cancelButton: "tlm-swal-cancel" };
const swal = (o) => Swal.fire({ buttonsStyling: false, customClass: swalClass, ...o });
const dmy = (iso) => {
  if (!iso) return "-";
  const [y, m, d] = String(iso).substring(0, 10).split("-");
  return d && m && y ? `${d}-${m}-${y}` : iso;
};
const fileSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

const STATUS = {
  NOT_FOUND: { tone: "grey", icon: "search", title: "Not in e-Reshme", text: "No trader record holds this licence number and it has not been migrated. Import it from the legacy register." },
  IN_ERESHME: { tone: "blue", icon: "check-circle", title: "In e-Reshme (not from the legacy register)", text: "One trader licence holds this number. It has not appeared in a legacy register import." },
  MIGRATED_CREATED: { tone: "green", icon: "check-circle", title: "Migrated - created with its original number", text: "The legacy licence was created in e-Reshme with the same licence number. No new number was issued." },
  MIGRATED_LINKED: { tone: "green", icon: "check-circle", title: "Migrated - existing record preserved", text: "The licence already existed in e-Reshme. It was linked to the legacy record; nothing was created or changed." },
  MIGRATED_WITH_DIFFERENCES: { tone: "amber", icon: "alert-circle", title: "Migrated - details differ", text: "The record was preserved and linked, but the legacy register has different details. Check and correct if needed." },
  DUPLICATE: { tone: "red", icon: "alert-circle", title: "Duplicate - held by more than one licence", text: "Two or more separate trader licences use this number. Keep the correct one and deactivate the others." },
  MIGRATED_RECORD_MISSING: { tone: "red", icon: "alert-circle", title: "Migrated record no longer active", text: "This licence was migrated, but its e-Reshme record has since been deactivated." },
};

const styles = `
  .tlm { --tlm-primary:#1e67a8; --tlm-ink:#1f2d3d; --tlm-muted:#6b7a8c; --tlm-line:#e3eaf3; --tlm-soft:#f4f8fd; }
  .tlm-hero { position:relative; overflow:hidden; display:flex; flex-wrap:wrap; align-items:center; gap:18px; padding:20px 24px; border-radius:16px; margin-bottom:14px;
              background:linear-gradient(120deg,#174f86 0%,#1e67a8 45%,#3b8dd6 100%); box-shadow:0 8px 24px rgba(23,79,134,.28); }
  .tlm-hero:after { content:""; position:absolute; right:-60px; top:-80px; width:260px; height:260px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.18),rgba(255,255,255,0) 70%); }
  .tlm-hero-icon { width:56px; height:56px; border-radius:14px; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.16); border:1px solid rgba(255,255,255,.28); color:#fff; font-size:1.7rem; flex-shrink:0; }
  .tlm-hero h2 { color:#fff !important; margin:0; font-size:1.4rem; font-weight:800; }
  .tlm-hero p { color:#dceafa; margin:4px 0 0; font-size:.88rem; }
  .tlm-card { background:#fff; border-radius:16px; box-shadow:0 4px 20px rgba(16,42,77,.10); overflow:hidden; }
  .tlm-tabs { display:flex; gap:6px; padding:14px 18px 0; border-bottom:1px solid var(--tlm-line); background:#fbfdff; flex-wrap:wrap; }
  .tlm-tab { border:none; background:transparent; padding:10px 16px 12px; font-weight:700; color:var(--tlm-muted); font-size:.92rem; border-bottom:3px solid transparent; display:flex; align-items:center; gap:8px; }
  .tlm-tab.active { color:var(--tlm-primary); border-bottom-color:var(--tlm-primary); }
  .tlm-tab .cnt { background:#fdecf0; color:#c43257; border-radius:99px; padding:0 7px; font-size:.72rem; }
  .tlm-body { padding:20px 22px 24px; }
  .tlm .form-label { font-size:.78rem; font-weight:700; color:#4a5568; text-transform:uppercase; letter-spacing:.03em; }
  .tlm .form-control { border-radius:10px; border-color:#d5dfeb; min-height:42px; }
  .tlm-panel { background:var(--tlm-soft); border:1px solid var(--tlm-line); border-radius:14px; padding:16px; }
  .tlm-btn { border-radius:10px !important; font-weight:700 !important; min-height:42px; display:inline-flex !important; align-items:center; justify-content:center; gap:6px; }
  .tlm-btn-primary { background:linear-gradient(90deg,#1e67a8,#3b8dd6) !important; border:none !important; color:#fff !important; }
  .tlm-btn-light { background:#fff !important; border:1px solid #d5dfeb !important; color:#4a5568 !important; }
  .tlm-status { display:flex; gap:14px; align-items:flex-start; border-radius:14px; padding:14px 16px; margin:18px 0 14px; border:1px solid; }
  .tlm-status .ic { font-size:1.6rem; }
  .tlm-status h6 { margin:0 0 2px; font-weight:800; }
  .tlm-status p { margin:0; font-size:.84rem; }
  .tlm-status.green { background:#eefaf3; border-color:#bfe6cf; color:#18794e; }
  .tlm-status.blue { background:#eef6ff; border-color:#c7ddf3; color:#1e67a8; }
  .tlm-status.amber { background:#fff8ec; border-color:#f3d9a8; color:#a15c00; }
  .tlm-status.red { background:#fdf0f3; border-color:#f3c3cf; color:#c43257; }
  .tlm-status.grey { background:#f4f6f9; border-color:#dde3ea; color:#4a5568; }
  .tlm-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:12px; }
  .tlm-box { border:1px solid var(--tlm-line); border-radius:12px; padding:12px 14px; background:#fff; }
  .tlm-box .lbl { font-size:.7rem; text-transform:uppercase; letter-spacing:.05em; color:var(--tlm-muted); font-weight:700; margin-bottom:6px; }
  .tlm-kv { display:grid; grid-template-columns:130px 1fr; gap:4px 10px; font-size:.84rem; }
  .tlm-kv span { color:var(--tlm-muted); }
  .tlm-kv b { color:var(--tlm-ink); font-weight:700; word-break:break-word; }
  .tlm-diff { margin-top:8px; font-size:.8rem; color:#a15c00; background:#fff8ec; border-radius:8px; padding:6px 10px; }
  .tlm-wrap { border:1px solid var(--tlm-line); border-radius:12px; overflow:auto; max-height:480px; }
  .tlm-table { margin:0 !important; }
  .tlm-table thead th { position:sticky; top:0; z-index:1; background:#f4f8fd !important; font-size:.72rem; text-transform:uppercase; letter-spacing:.04em; color:#5a6b80; white-space:nowrap; padding:10px 12px !important; }
  .tlm-table td { font-size:.84rem; vertical-align:middle; padding:9px 12px !important; border-color:#eef2f7 !important; }
  .tlm-table .num { text-align:right; }
  .tlm-tag { border-radius:99px; padding:1px 8px; font-size:.7rem; font-weight:800; }
  .tlm-tag.mig { background:#eef6ff; color:#1e67a8; }
  .tlm-steps { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:14px; }
  .tlm-step { border:1px solid var(--tlm-line); border-radius:14px; padding:16px; display:flex; flex-direction:column; gap:10px; }
  .tlm-step h6 { margin:0; font-weight:800; color:var(--tlm-ink); display:flex; align-items:center; gap:10px; }
  .tlm-step .no { width:28px; height:28px; border-radius:50%; background:linear-gradient(135deg,#1e67a8,#3b8dd6); color:#fff; display:flex; align-items:center; justify-content:center; font-size:.85rem; }
  .tlm-step p { margin:0; font-size:.8rem; color:var(--tlm-muted); }
  .tlm-drop { border:2px dashed #c4d4e8; border-radius:12px; background:var(--tlm-soft); padding:16px; text-align:center; cursor:pointer; }
  .tlm-drop.over { border-color:#3b8dd6; background:#eaf3fd; }
  .tlm-drop .icon { font-size:1.7rem; color:var(--tlm-primary); }
  .tlm-file { display:flex; align-items:center; gap:10px; border:1px solid #cfe3d6; background:#f2fbf5; border-radius:12px; padding:10px 12px; }
  .tlm-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:10px; margin-top:12px; }
  .tlm-stat { border:1px solid var(--tlm-line); border-radius:12px; padding:10px 12px; }
  .tlm-stat b { display:block; font-size:1.15rem; }
  .tlm-stat span { font-size:.7rem; color:var(--tlm-muted); text-transform:uppercase; font-weight:700; letter-spacing:.04em; }
  .tlm-stat.green b { color:#18794e; } .tlm-stat.blue b { color:#1e67a8; } .tlm-stat.amber b { color:#a15c00; } .tlm-stat.red b { color:#c43257; }
  .tlm-rules { border-radius:12px; background:#f6f9fd; border:1px solid var(--tlm-line); border-left:4px solid #3b8dd6; padding:12px 16px; margin-top:16px; font-size:.8rem; color:#4a5568; }
  .tlm-rules ul { margin:6px 0 0; padding-left:18px; }
  .tlm-empty { text-align:center; padding:30px 16px; color:var(--tlm-muted); }
  .tlm-empty .icon { font-size:1.8rem; color:var(--tlm-primary); }
  .tlm-section { display:flex; align-items:center; gap:10px; margin:20px 0 10px; }
  .tlm-section h6 { margin:0; font-weight:800; color:var(--tlm-ink); }
  .tlm-modal .modal-content { border:none; border-radius:16px; overflow:hidden; }
  .tlm-modal .modal-header { background:linear-gradient(90deg,#174f86,#3b8dd6); border:none; }
  .tlm-modal .modal-title { color:#fff; font-weight:800; font-size:1rem; }
  .tlm-modal .btn-close { filter:invert(1) grayscale(1) brightness(2); }
  .tlm-swal-popup { border-radius:16px !important; }
  .tlm-swal-title { font-size:1.1rem !important; font-weight:800 !important; }
  .tlm-swal-confirm { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; border-radius:10px; padding:9px 24px; font-weight:700; margin:0 6px; }
  .tlm-swal-cancel { background:#fff; color:#4a5568; border:1px solid #d5dfeb; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  @media (max-width:576px) { .tlm-body { padding:16px 14px; } .tlm-kv { grid-template-columns:1fr; } }
`;

function TraderRows({ rows, t }) {
  return (
    <div className="tlm-wrap">
      <Table hover size="sm" className="tlm-table">
        <thead>
          <tr><th>{t("Licence no.")}</th><th>{t("Trader")}</th><th>{t("Type")}</th><th>{t("Market")}</th><th>{t("ARN")}</th><th>{t("Issued")}</th><th>{t("Created by / on")}</th><th /></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.traderLicenseId}>
              <td><b>{r.traderLicenseNumber}</b></td>
              <td>{r.traderName || "-"}<div style={{ fontSize: ".74rem", color: "#6b7a8c" }}>{r.mobileNumber || ""}</div></td>
              <td>{r.traderTypeName || "-"}</td>
              <td>{r.marketName || "-"}</td>
              <td>{r.arnNumber || "-"} {r.migratedRecord && <span className="tlm-tag mig">{t("Migrated")}</span>}</td>
              <td>{dmy(r.issueDate)}</td>
              <td>{r.createdBy || "-"}<div style={{ fontSize: ".74rem", color: "#6b7a8c" }}>{dmy(r.createdOn)}</div></td>
              <td><Link to={`/seriui/issue-new-trader-license-view/${r.traderLicenseId}`} style={{ fontWeight: 700, whiteSpace: "nowrap" }}><Icon name="external" /> {t("Open")}</Link></td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

function TraderLicenseMigration() {
  const { t } = useTranslation();
  const [tab, setTab] = useState("verify");

  // verify
  const [licence, setLicence] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);

  // import
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [importing, setImporting] = useState(false);
  const [lastRun, setLastRun] = useState(null);
  const [history, setHistory] = useState([]);
  const [errorsOf, setErrorsOf] = useState(null);
  const fileInput = useRef(null);

  // duplicates
  const [dups, setDups] = useState(null);
  const [loadingDups, setLoadingDups] = useState(false);

  const loadHistory = () => {
    api.get(baseURL + "trader-license-migration/imports").then((r) => setHistory(r.data?.content || [])).catch(() => setHistory([]));
  };
  const loadDups = () => {
    setLoadingDups(true);
    api.get(baseURL + "trader-license-migration/duplicates").then((r) => setDups(r.data?.content || [])).catch(() => setDups([])).finally(() => setLoadingDups(false));
  };
  useEffect(() => { loadHistory(); loadDups(); }, []);

  const verify = (e, value) => {
    if (e) e.preventDefault();
    const v = (value ?? licence).trim();
    if (!v) { swal({ icon: "info", title: t("Enter the trader licence number") }); return; }
    setLicence(v);
    setTab("verify");
    setVerifying(true);
    api.get(baseURL + "trader-license-migration/verify", { params: { licenceNumber: v } })
      .then((r) => {
        if (r.data?.errorCode === -1) { swal({ icon: "warning", title: t("Cannot verify"), text: r.data.errorMessages?.[0] }); setResult(null); }
        else setResult(r.data?.content || null);
      })
      .catch(() => swal({ icon: "error", title: t("Verification failed"), text: t("Something went wrong!") }))
      .finally(() => setVerifying(false));
  };

  const downloadTemplate = () => {
    api.get(baseURL + "trader-license-migration/template", { responseType: "blob" }).then((res) => {
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url; a.download = "legacy-trader-licence-template.csv";
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    }).catch(() => swal({ icon: "error", title: t("Template could not be downloaded") }));
  };

  const pick = (f) => {
    if (!f) return;
    if (!/\.(xlsx|xls|csv)$/i.test(f.name)) { swal({ icon: "warning", title: t("Choose a .xlsx or .csv file") }); return; }
    setFile(f);
  };
  const clearFile = () => { setFile(null); if (fileInput.current) fileInput.current.value = ""; };

  const runImport = async () => {
    if (!file) { swal({ icon: "info", title: t("Choose the legacy register file (.xlsx or .csv)") }); return; }
    const ok = await swal({
      icon: "question", title: t("Import the legacy register?"),
      text: t("Licences already in e-Reshme are only linked. Missing licences are created with their original licence number."),
      showCancelButton: true, confirmButtonText: t("Import"), cancelButtonText: t("Cancel"),
    });
    if (!ok.isConfirmed) return;
    const fd = new FormData();
    fd.append("file", file);
    setImporting(true);
    try {
      const res = await api.post(baseURL + "trader-license-migration/import", fd, { headers: { "Content-Type": "multipart/form-data" } });
      if (res.data?.errorCode === -1) { swal({ icon: "warning", title: t("Import not done"), text: res.data.errorMessages?.[0] }); return; }
      const run = res.data?.content;
      setLastRun(run); clearFile(); loadHistory(); loadDups();
      swal({ icon: run?.rejected || run?.mismatches ? "warning" : "success", title: t("Import finished"), text: run?.message });
    } catch (err) {
      swal({ icon: "error", title: t("Import failed"), text: err?.response?.status === 413 ? t("The file is too large. Split it into smaller files.") : t("Something went wrong!") });
    } finally {
      setImporting(false);
    }
  };

  const showErrors = (run) => {
    api.get(baseURL + `trader-license-migration/imports/${run.importId}/errors`)
      .then((r) => setErrorsOf({ run, rows: r.data?.content || [] }))
      .catch(() => setErrorsOf({ run, rows: [] }));
  };

  const st = result ? STATUS[result.status] || STATUS.NOT_FOUND : null;
  const mig = result?.migration;

  const runStats = (r) => (
    <div className="tlm-stats">
      <div className="tlm-stat"><b>{r.totalRows}</b><span>{t("Rows in file")}</span></div>
      <div className="tlm-stat green"><b>{r.created}</b><span>{t("Created (original no.)")}</span></div>
      <div className="tlm-stat blue"><b>{r.linked}</b><span>{t("Already in e-Reshme")}</span></div>
      <div className="tlm-stat"><b>{r.unchanged}</b><span>{t("Migrated earlier")}</span></div>
      <div className="tlm-stat amber"><b>{r.mismatches}</b><span>{t("Details differ")}</span></div>
      <div className="tlm-stat red"><b>{r.rejected}</b><span>{t("Rejected")}</span></div>
    </div>
  );

  return (
    <Layout title={t("Trader Licence Migration")}>
      <style>{styles}</style>
      <div className="tlm">
        <Block.Head>
          <div className="tlm-hero">
            <div className="tlm-hero-icon"><Icon name="file-check" /></div>
            <div style={{ flex: "1 1 320px", position: "relative", zIndex: 1 }}>
              <h2>{t("Trader Licence Migration")}</h2>
              <p>{t("Bring the legacy trader licence register into e-Reshme - existing licences keep their number, nothing is re-issued or duplicated.")}</p>
            </div>
          </div>
        </Block.Head>

        <Block>
          <div className="tlm-card">
            <div className="tlm-tabs">
              <button type="button" className={`tlm-tab ${tab === "verify" ? "active" : ""}`} onClick={() => setTab("verify")}><Icon name="search" /> {t("Verify licence")}</button>
              <button type="button" className={`tlm-tab ${tab === "import" ? "active" : ""}`} onClick={() => setTab("import")}><Icon name="upload-cloud" /> {t("Import legacy register")}</button>
              <button type="button" className={`tlm-tab ${tab === "dups" ? "active" : ""}`} onClick={() => setTab("dups")}>
                <Icon name="copy" /> {t("Duplicates")} {dups && dups.length > 0 && <span className="cnt">{dups.length}</span>}
              </button>
            </div>

            <div className="tlm-body">
              {tab === "verify" && (
                <>
                  <Form onSubmit={verify} className="tlm-panel">
                    <Row className="g-3 align-items-end">
                      <Col md={8}>
                        <Form.Label>{t("Trader licence number")}</Form.Label>
                        <Form.Control value={licence} onChange={(e) => setLicence(e.target.value)} placeholder="BBNR0032" maxLength={100} />
                      </Col>
                      <Col md={4}>
                        <Button type="submit" disabled={verifying} className="tlm-btn tlm-btn-primary w-100">
                          {verifying ? <Spinner size="sm" /> : <Icon name="search" />} <span>{t("Retrieve & verify")}</span>
                        </Button>
                      </Col>
                    </Row>
                  </Form>

                  {!result && !verifying && (
                    <div className="tlm-empty"><Icon name="file-check" /><p className="mt-2 mb-0">{t("Enter a licence number to see its e-Reshme record and migration status. Case and spaces are ignored.")}</p></div>
                  )}

                  {result && st && (
                    <>
                      <div className={`tlm-status ${st.tone}`}>
                        <Icon name={st.icon} className="ic" />
                        <div><h6>{t(st.title)}</h6><p>{t(st.text)}</p></div>
                      </div>
                      <div className="tlm-grid mb-3">
                        <div className="tlm-box">
                          <div className="lbl">{t("Legacy register")}</div>
                          {mig ? (
                            <div className="tlm-kv">
                              <span>{t("Licence no.")}</span><b>{mig.legacyLicenceNumber}</b>
                              <span>{t("Trader")}</span><b>{mig.legacyTraderName || "-"}</b>
                              <span>{t("Mobile")}</span><b>{mig.legacyMobile || "-"}</b>
                              <span>{t("Type")}</span><b>{mig.legacyTraderType || "-"}</b>
                              <span>{t("Issued")}</span><b>{dmy(mig.legacyIssueDate)}</b>
                              <span>{t("Migration")}</span><b>{mig.outcome === "CREATED" ? t("Created with original number") : t("Linked to existing record")} · {t("import")} #{mig.importId}</b>
                            </div>
                          ) : <div style={{ fontSize: ".84rem", color: "#6b7a8c" }}>{t("Not in any legacy register import.")}</div>}
                          {mig?.mismatch && <div className="tlm-diff"><Icon name="alert-circle" /> {mig.mismatch}</div>}
                        </div>
                        <div className="tlm-box">
                          <div className="lbl">{t("e-Reshme")}</div>
                          <div className="tlm-kv">
                            <span>{t("Records")}</span><b>{result.records.length}</b>
                            <span>{t("Separate licences")}</span><b style={{ color: result.separateLicences > 1 ? "#c43257" : undefined }}>{result.separateLicences}</b>
                            <span>{t("Licence no.")}</span><b>{result.records[0]?.traderLicenseNumber || "-"}</b>
                          </div>
                          {result.separateLicences <= 1 && result.records.length > 1 && (
                            <div style={{ fontSize: ".78rem", color: "#6b7a8c", marginTop: 6 }}>{t("One licence registered for several markets - not a duplicate.")}</div>
                          )}
                        </div>
                      </div>
                      {result.records.length > 0 && <TraderRows rows={result.records} t={t} />}
                    </>
                  )}
                </>
              )}

              {tab === "import" && (
                <>
                  <div className="tlm-steps">
                    <div className="tlm-step">
                      <h6><span className="no">1</span> {t("Get the template")}</h6>
                      <p>{t("Export the legacy register in these columns. Required: licence number, trader name, trader type, issue date (dd-mm-yyyy).")}</p>
                      <Button className="tlm-btn tlm-btn-light mt-auto" onClick={downloadTemplate}><Icon name="download" /> <span>{t("Download template")}</span></Button>
                    </div>
                    <div className="tlm-step">
                      <h6><span className="no">2</span> {t("Choose the register file")}</h6>
                      <input ref={fileInput} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => pick(e.target.files?.[0])} />
                      {file ? (
                        <div className="tlm-file">
                          <Icon name="file-xls" />
                          <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: ".85rem" }}>{file.name}</b><div style={{ fontSize: ".74rem", color: "#6b7a8c" }}>{fileSize(file.size)}</div></div>
                          <button type="button" className="btn btn-link p-0 text-danger" onClick={clearFile} aria-label={t("Remove file")}><Icon name="cross-circle" /></button>
                        </div>
                      ) : (
                        <div className={`tlm-drop ${drag ? "over" : ""}`} role="button" tabIndex={0}
                          onClick={() => fileInput.current?.click()}
                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInput.current?.click(); }}
                          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}>
                          <Icon name="upload-cloud" /><div style={{ fontWeight: 700, fontSize: ".85rem" }}>{t("Drop the file here or click to browse")}</div>
                          <div style={{ fontSize: ".74rem", color: "#6b7a8c" }}>.xlsx · .csv</div>
                        </div>
                      )}
                    </div>
                    <div className="tlm-step">
                      <h6><span className="no">3</span> {t("Import")}</h6>
                      <p>{t("Safe to run again with a newer register - licences already migrated are skipped.")}</p>
                      <Button className="tlm-btn tlm-btn-primary mt-auto" disabled={importing} onClick={runImport}>
                        {importing ? <><Spinner size="sm" /> <span>{t("Importing...")}</span></> : <><Icon name="upload-cloud" /> <span>{t("Import")}</span></>}
                      </Button>
                    </div>
                  </div>

                  <div className="tlm-rules">
                    <b><Icon name="info" /> {t("How licences are preserved")}</b>
                    <ul>
                      <li>{t("Matched on licence number (case and spaces ignored).")}</li>
                      <li>{t("Already in e-Reshme: the existing record and licence are kept and linked - nothing is created.")}</li>
                      <li>{t("Not in e-Reshme: created with the SAME licence number (no new number is issued, ARN 'MIG/<licence>').")}</li>
                      <li>{t("A licence repeated in the file, or migrated before, is never created twice.")}</li>
                    </ul>
                  </div>

                  {lastRun && (
                    <>
                      <div className="tlm-section"><h6>{t("Last import")}</h6><span style={{ fontSize: ".8rem", color: "#6b7a8c" }}>{lastRun.fileName}</span>
                        {lastRun.rejected > 0 && <Button size="sm" variant="outline-danger" className="ms-auto" onClick={() => showErrors(lastRun)}>{t("View rejected rows")}</Button>}
                      </div>
                      {runStats(lastRun)}
                    </>
                  )}

                  <div className="tlm-section"><h6>{t("Import history")}</h6></div>
                  {history.length === 0 ? <div className="tlm-empty">{t("No imports yet.")}</div> : (
                    <div className="tlm-wrap">
                      <Table size="sm" hover className="tlm-table">
                        <thead><tr><th>#</th><th>{t("File")}</th><th>{t("When")}</th><th className="num">{t("Rows")}</th><th className="num">{t("Created")}</th><th className="num">{t("Linked")}</th><th className="num">{t("Earlier")}</th><th className="num">{t("Differ")}</th><th className="num">{t("Rejected")}</th><th /></tr></thead>
                        <tbody>
                          {history.map((h) => (
                            <tr key={h.importId}>
                              <td>{h.importId}</td><td>{h.fileName}</td><td>{dmy(h.runAt)}</td>
                              <td className="num">{h.totalRows}</td><td className="num">{h.created}</td><td className="num">{h.linked}</td>
                              <td className="num">{h.unchanged}</td><td className="num">{h.mismatches}</td><td className="num">{h.rejected}</td>
                              <td>{h.rejected > 0 && <Button size="sm" variant="link" className="p-0 text-danger" onClick={() => showErrors(h)}>{t("Errors")}</Button>}</td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  )}
                </>
              )}

              {tab === "dups" && (
                <>
                  <div className="d-flex align-items-center gap-2 mb-3 flex-wrap">
                    <span style={{ fontSize: ".85rem", color: "#4a5568" }}>{t("Licence numbers used by more than one separate trader licence. New duplicates are now blocked; these existed before.")}</span>
                    <Button size="sm" className="tlm-btn tlm-btn-light ms-auto" style={{ minHeight: 32 }} onClick={loadDups} disabled={loadingDups}>{loadingDups ? <Spinner size="sm" /> : <Icon name="reload" />} <span>{t("Refresh")}</span></Button>
                  </div>
                  {!dups || loadingDups ? <div className="tlm-empty"><Spinner /></div> : dups.length === 0 ? (
                    <div className="tlm-empty"><Icon name="check-circle" /><p className="mt-2 mb-0">{t("No duplicate licence numbers.")}</p></div>
                  ) : dups.map((d) => (
                    <div key={d.licenceKey} className="mb-3">
                      <div className="tlm-section" style={{ marginTop: 6 }}>
                        <h6>{d.licenceKey}</h6>
                        <span className="tlm-tag" style={{ background: "#fdecf0", color: "#c43257" }}>{d.separateLicences} {t("separate licences")}</span>
                        <Button size="sm" variant="link" className="ms-auto p-0" onClick={() => verify(null, d.licenceKey)}>{t("Verify")}</Button>
                      </div>
                      <TraderRows rows={d.traders} t={t} />
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </Block>
      </div>

      <Modal show={!!errorsOf} onHide={() => setErrorsOf(null)} size="lg" centered className="tlm-modal">
        <Modal.Header closeButton><Modal.Title>{t("Rejected rows")} - {errorsOf?.run?.fileName}</Modal.Title></Modal.Header>
        <Modal.Body style={{ maxHeight: "60vh", overflowY: "auto" }}>
          {errorsOf && errorsOf.rows.length === 0 ? <div className="tlm-empty">{t("No rejected rows.")}</div> : (
            <Table size="sm" className="tlm-table">
              <thead><tr><th>{t("Row")}</th><th>{t("Licence")}</th><th>{t("Reason")}</th></tr></thead>
              <tbody>{(errorsOf?.rows || []).map((r, i) => <tr key={i}><td>{r.row}</td><td>{r.licenceNumber || "-"}</td><td>{r.message}</td></tr>)}</tbody>
            </Table>
          )}
        </Modal.Body>
      </Modal>
    </Layout>
  );
}

export default TraderLicenseMigration;
