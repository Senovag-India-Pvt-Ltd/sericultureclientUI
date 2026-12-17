import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";

// SV-020: CRC incentive across multiple TSCs. Chawki incentive for the farmers who bought chawki from a CRC is generated
// from the CRC sales; each application is created through the normal Service Application save and assigned to the first
// approval stage officer of the FARMER's TSC, so sales to farmers of two TSCs follow two approval chains. The DC bill
// tab draws one bill per TSC, showing where each application is in that TSC's chain.

const BASE = `${process.env.REACT_APP_API_BASE_URL_DBT || ""}crc-incentive/`;

const STATUS_TONE = {
  ELIGIBLE: "ok", ALREADY_GENERATED: "info", OPEN_EXCEPTION: "bad", NO_FARMER: "muted", NO_FARMER_TSC: "muted",
  NO_DFLS: "muted", NO_RATE: "warn", NO_APPROVER: "warn",
};

const swalClasses = { popup: "cri-swal-popup", title: "cri-swal-title", confirmButton: "cri-swal-confirm", cancelButton: "cri-swal-cancel" };

const styles = `
  .cri-head { padding:20px 24px; background:linear-gradient(90deg,#1e67a8 0%,#2b7ac0 60%,#3b8dd6 100%); border-radius:12px;
              box-shadow:0 6px 18px rgba(30,103,168,.22); margin-bottom:22px; }
  .cri-head h2 { color:#fff !important; font-weight:700; margin:0 0 4px; }
  .cri-head p { color:#dceafa; margin:0; font-size:.86rem; }
  .cri-wrap { background:#eef2f8; border-radius:14px; padding:18px; }
  .cri-tabs { display:flex; gap:8px; margin-bottom:14px; flex-wrap:wrap; }
  .cri-tabs button { border:1px solid #c7ddf3; background:#fff; color:#1e67a8; border-radius:999px; padding:7px 16px; font-weight:700; font-size:.84rem; }
  .cri-tabs button.on { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border-color:transparent; box-shadow:0 4px 12px rgba(30,103,168,.25); }
  .cri-card { background:#fff; border:1px solid #e3eaf3; border-radius:12px; padding:16px; margin-bottom:14px; }
  .cri-card h6 { font-size:.8rem; font-weight:800; color:#1e67a8; text-transform:uppercase; letter-spacing:.3px; margin:0 0 10px; }
  .cri-card .form-label { font-size:12px; font-weight:600; color:#526484; margin-bottom:4px; }
  .cri-hint { font-size:.78rem; color:#6b7a8c; margin-top:4px; }
  .cri-tscs { display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:12px; margin-bottom:14px; }
  .cri-tsc { background:#fff; border:1px solid #e3eaf3; border-left:4px solid #3b8dd6; border-radius:12px; padding:12px 14px; }
  .cri-tsc b { color:#1f2d3d; font-size:.95rem; } .cri-tsc .s { color:#6b7a8c; font-size:.76rem; }
  .cri-tsc .n { font-size:1.25rem; font-weight:800; color:#1e67a8; margin-top:4px; }
  .cri-tsc .a { font-size:.78rem; color:#364a63; margin-top:2px; }
  .cri-table-card { background:#fff; border:1px solid #e3eaf3; border-radius:12px; overflow:hidden; margin-bottom:14px; }
  .cri-table { width:100%; font-size:.82rem; border-collapse:collapse; margin:0; }
  .cri-table th { background:#0f6cbe; color:#fff; font-weight:700; padding:9px 10px; white-space:nowrap; }
  .cri-table td { border-top:1px solid #eef2f7; padding:8px 10px; vertical-align:top; }
  .cri-table tr.grp td { background:#eaf3fd; color:#174f86; font-weight:800; border-top:2px solid #c7ddf3; }
  .cri-table tr:hover td { background:#f7faff; } .cri-table tr.grp:hover td { background:#eaf3fd; }
  .cri-table .num { text-align:right; white-space:nowrap; }
  .cri-badge { display:inline-flex; border-radius:999px; padding:2px 9px; font-size:.7rem; font-weight:800; white-space:nowrap; }
  .cri-badge.ok { background:#e3f6ec; color:#18794e; } .cri-badge.info { background:#eaf3fd; color:#1e67a8; }
  .cri-badge.bad { background:#fde3e8; color:#b4234a; } .cri-badge.warn { background:#fff4d6; color:#946200; }
  .cri-badge.muted { background:#f0f2f5; color:#6b7a8c; }
  .cri-gen { display:flex; flex-wrap:wrap; gap:10px; align-items:flex-end; }
  .cri-gen textarea { flex:1 1 320px; min-height:64px; font-size:.84rem; border-radius:10px; }
  .cri-empty { padding:28px; text-align:center; color:#6b7a8c; font-size:.86rem; }
  .cri-bill { background:#fff; border:1px solid #e3eaf3; border-radius:12px; margin-bottom:16px; overflow:hidden; }
  .cri-bill-h { display:flex; flex-wrap:wrap; gap:10px; align-items:center; padding:12px 16px; background:linear-gradient(90deg,#f3f8fe,#e2eefb); border-bottom:1px solid #d5e4f4; }
  .cri-bill-h .t { font-weight:800; color:#174f86; font-size:1rem; } .cri-bill-h .m { color:#526484; font-size:.8rem; }
  .cri-bill-h .sp { flex:1; } .cri-bill-h .amt { font-weight:800; color:#18794e; font-size:1.05rem; }
  .cri-swal-popup { border-radius:16px !important; }
  .cri-swal-title { font-size:1.08rem !important; font-weight:800 !important; color:#1f2d3d !important; }
  .cri-swal-confirm { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .cri-swal-cancel { background:#fff; color:#4a5568; border:1px solid #d5dfeb; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .cri-swal-table { width:100%; font-size:.8rem; text-align:left; border-collapse:collapse; }
  .cri-swal-table th, .cri-swal-table td { border-bottom:1px solid #eef2f7; padding:5px 6px; vertical-align:top; }
`;

const rs = (v) => (v === null || v === undefined || v === "" ? "-" : `Rs ${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`);
const dmy = (s) => {
  if (!s) return "-";
  const [y, m, d] = String(s).substring(0, 10).split("-");
  return d && m && y ? `${d}-${m}-${y}` : String(s);
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/** content of a dbt response; an {error, error_description} content becomes an exception. */
const content = (r) => {
  const c = r.data?.content;
  if (c && !Array.isArray(c) && c.error) throw new Error(c.error_description);
  return c;
};
const optKey = (o) => `${o.schemeId}|${o.categoryId}|${o.headOfAccountId}|${o.componentId}`;
const csvCell = (v) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function CrcIncentive() {
  const { t } = useTranslation();
  const [tab, setTab] = useState("generate");
  const [subSchemes, setSubSchemes] = useState([]);
  const [crcs, setCrcs] = useState([]);
  const [subSchemeId, setSubSchemeId] = useState("");
  const [schemeId, setSchemeId] = useState("");
  // scheme / category / head set-up of every chawki incentive sub-scheme, so the scheme can be chosen first
  const [optsBySub, setOptsBySub] = useState(null);
  const [opts, setOpts] = useState(null);
  const [optSel, setOptSel] = useState("");
  const [filters, setFilters] = useState({ crcUserId: "", fromDate: "", toDate: "", text: "" });
  const [preview, setPreview] = useState(null);
  const [selected, setSelected] = useState({});
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const [billFilters, setBillFilters] = useState({ subSchemeId: "", crcUserId: "", fromDate: "", toDate: "", batchRef: "" });
  const [bills, setBills] = useState(null);

  const warn = useCallback((text, title) => Swal.fire({ icon: "warning", title: title || t("Not possible"), text, buttonsStyling: false, customClass: swalClasses }), [t]);

  useEffect(() => {
    api.get(`${BASE}sub-schemes`)
      .then(async (r) => {
        const list = content(r) || [];
        setSubSchemes(list);
        const pairs = await Promise.all(list.map((s) => api.get(`${BASE}options`, { params: { subSchemeId: s.subSchemeId } })
          .then((x) => [s.subSchemeId, content(x)?.options || []])
          .catch(() => [s.subSchemeId, []])));
        setOptsBySub(Object.fromEntries(pairs));
      })
      .catch(() => { setSubSchemes([]); setOptsBySub({}); });
    api.get(`${BASE}crcs`).then((r) => setCrcs(content(r) || [])).catch(() => setCrcs([]));
  }, []);

  useEffect(() => {
    setOpts(null); setOptSel(""); setPreview(null); setSelected({});
    if (!subSchemeId) return;
    api.get(`${BASE}options`, { params: { subSchemeId } })
      .then((r) => {
        const c = content(r);
        setOpts(c);
        const mine = (c?.options || []).filter((o) => !schemeId || String(o.schemeId) === String(schemeId));
        if (mine.length === 1) setOptSel(optKey(mine[0]));
      })
      .catch((e) => warn(e.message));
  }, [subSchemeId, warn]); // eslint-disable-line react-hooks/exhaustive-deps

  const schemes = useMemo(() => {
    const seen = {};
    Object.values(optsBySub || {}).flat().forEach((o) => {
      if (o.schemeId != null && !seen[o.schemeId]) seen[o.schemeId] = { schemeId: o.schemeId, schemeName: o.schemeName || `#${o.schemeId}` };
    });
    return Object.values(seen).sort((a, b) => String(a.schemeName).localeCompare(String(b.schemeName)));
  }, [optsBySub]);
  const schemeSubSchemes = useMemo(() => (schemeId
    ? subSchemes.filter((s) => (optsBySub?.[s.subSchemeId] || []).some((o) => String(o.schemeId) === String(schemeId)))
    : []), [schemeId, subSchemes, optsBySub]);
  const schemeOptions = useMemo(() => (opts?.options || []).filter((o) => String(o.schemeId) === String(schemeId)), [opts, schemeId]);
  const option = useMemo(() => schemeOptions.find((o) => optKey(o) === optSel), [schemeOptions, optSel]);
  const setupBody = () => ({
    subSchemeId: Number(subSchemeId), schemeId: option?.schemeId, categoryId: option?.categoryId,
    headOfAccountId: option?.headOfAccountId, componentId: option?.componentId,
  });

  const runPreview = (e) => {
    e?.preventDefault();
    if (!schemeId || !subSchemeId || !option) { warn(t("Select the scheme, the sub-scheme and the category / head of account.")); return; }
    if (!filters.crcUserId && !filters.fromDate && !filters.toDate && !filters.text.trim()) {
      warn(t("Choose a CRC, a sale period or a search text.")); return;
    }
    setBusy(true);
    api.post(`${BASE}preview`, { ...setupBody(), ...filters })
      .then((r) => {
        const c = content(r);
        setPreview(c);
        const sel = {};
        (c.rows || []).forEach((x) => { if (x.status === "ELIGIBLE") sel[x.chowkiId] = true; });
        setSelected(sel);
      })
      .catch((err) => warn(err.message))
      .finally(() => setBusy(false));
  };

  const eligibleRows = (preview?.rows || []).filter((x) => x.status === "ELIGIBLE");
  const chosen = eligibleRows.filter((x) => selected[x.chowkiId]);
  const chosenAmount = chosen.reduce((s, x) => s + Number(x.amount || 0), 0);
  const allChosen = eligibleRows.length > 0 && chosen.length === eligibleRows.length;

  const grouped = useMemo(() => {
    const g = [];
    const idx = {};
    (preview?.rows || []).forEach((r) => {
      const k = String(r.farmerTscId);
      if (idx[k] === undefined) { idx[k] = g.length; g.push({ key: k, name: r.farmerTscName, taluk: r.talukName, district: r.districtName, rows: [] }); }
      g[idx[k]].rows.push(r);
    });
    return g;
  }, [preview]);

  const generate = async () => {
    if (chosen.length === 0) { warn(t("Select at least one eligible CRC sale.")); return; }
    if (remarks.trim().length < 5) { warn(t("Enter the officer remarks (at least 5 characters); they are recorded on every application."), t("Remarks required")); return; }
    const perTsc = {};
    chosen.forEach((x) => {
      const k = x.farmerTscName || "-";
      perTsc[k] = perTsc[k] || { n: 0, amt: 0, approver: x.approverUsername };
      perTsc[k].n += 1; perTsc[k].amt += Number(x.amount || 0);
    });
    const rows = Object.entries(perTsc).map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${v.n}</td><td>${esc(rs(v.amt))}</td><td>${esc(v.approver || "-")}</td></tr>`).join("");
    const ok = await Swal.fire({
      icon: "question",
      title: t("Generate {{n}} incentive application(s)?", { n: chosen.length }),
      html: `<div style="font-size:.84rem;text-align:left;margin-bottom:8px">${esc(t("Each application goes to the approval chain of the farmer's own TSC:"))}</div>`
        + `<table class="cri-swal-table"><thead><tr><th>${esc(t("Farmer TSC"))}</th><th>${esc(t("Sales"))}</th><th>${esc(t("Amount"))}</th><th>${esc(t("First approver"))}</th></tr></thead><tbody>${rows}</tbody></table>`,
      showCancelButton: true, confirmButtonText: t("Generate"), cancelButtonText: t("Cancel"),
      buttonsStyling: false, customClass: swalClasses,
    });
    if (!ok.isConfirmed) return;
    setBusy(true);
    try {
      const r = await api.post(`${BASE}generate`, { ...setupBody(), ...filters, chowkiIds: chosen.map((x) => x.chowkiId), remarks: remarks.trim() });
      const c = content(r);
      const list = (c.results || []).map((x) => `<tr><td>${esc(x.receiptNo || `#${x.chowkiId}`)}</td><td>${esc(x.farmerTscName || "-")}</td>`
        + `<td><span class="cri-badge ${x.result === "GENERATED" ? "ok" : x.result === "FAILED" ? "bad" : "muted"}">${esc(t(x.result))}</span></td><td>${esc(x.message || "")}</td></tr>`).join("");
      await Swal.fire({
        icon: c.failed ? "warning" : "success",
        title: t("{{g}} generated, {{f}} failed, {{s}} skipped", { g: c.generated, f: c.failed, s: c.skipped }),
        html: `<div style="max-height:320px;overflow:auto"><table class="cri-swal-table"><thead><tr><th>${esc(t("Sale"))}</th><th>${esc(t("Farmer TSC"))}</th><th>${esc(t("Result"))}</th><th>${esc(t("Details"))}</th></tr></thead><tbody>${list}</tbody></table></div>`
          + `<div style="font-size:.78rem;color:#6b7a8c;margin-top:8px">${esc(t("Batch"))} ${esc(c.batchRef)}</div>`,
        width: 760, buttonsStyling: false, customClass: swalClasses,
      });
      setRemarks("");
      setBillFilters((b) => ({ ...b, subSchemeId: String(subSchemeId), batchRef: c.batchRef }));
      runPreview();
    } catch (err) {
      warn(err.message || t("Something went wrong!"));
    } finally {
      setBusy(false);
    }
  };

  const loadBills = useCallback((f) => {
    setBusy(true);
    api.post(`${BASE}bills`, f)
      .then((r) => setBills(content(r)))
      .catch((err) => { setBills({ bills: [] }); warn(err.message); })
      .finally(() => setBusy(false));
  }, [warn]);

  useEffect(() => { if (tab === "bills") loadBills(billFilters); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const printBill = (b) => {
    const rows = b.applications.map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.arn)}</td><td>${esc(a.farmerName || "-")}<br/><small>${esc(a.fruitsId || "")}</small></td>`
      + `<td>${esc(a.receiptNo || `#${a.chowkiId}`)}</td><td>${esc(a.crcUsername || "-")}</td><td class="r">${esc(a.noOfDfls)}</td><td class="r">${esc(a.unitPrice)}</td>`
      + `<td class="r">${esc(Number(a.amount || 0).toFixed(2))}</td><td>${esc(a.stageName || "-")}<br/><small>${esc(a.withUser || "")}</small></td></tr>`).join("");
    const w = window.open("", "_blank");
    if (!w) { warn(t("Allow pop-ups to print the bill.")); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>DC Bill - ${esc(b.tscName)}</title><style>
      body{font-family:Arial,sans-serif;font-size:12px;color:#1f2d3d;margin:24px}h2{margin:0 0 4px;font-size:18px}
      .m{color:#526484;margin-bottom:12px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #c9d3df;padding:5px 6px;vertical-align:top}
      th{background:#eef3f9;text-align:left}.r{text-align:right}tfoot td{font-weight:bold;background:#f6f8fb}.sig{margin-top:48px;display:flex;justify-content:space-between}
      </style></head><body><h2>${esc(t("DC Bill - Chawki Incentive (CRC sales)"))}</h2>`
      + `<div class="m">${esc(t("TSC"))}: <b>${esc(b.tscName)}</b> &nbsp; ${esc(t("Taluk"))}: ${esc(b.talukName || "-")} &nbsp; ${esc(t("District"))}: ${esc(b.districtName || "-")}`
      + ` &nbsp; ${esc(t("DDO"))}: <b>${esc(b.ddoCode || "-")}</b> &nbsp; ${esc(t("Printed"))}: ${esc(new Date().toLocaleString("en-IN"))}</div>`
      + `<table><thead><tr><th>#</th><th>ARN</th><th>${esc(t("Farmer"))}</th><th>${esc(t("CRC sale"))}</th><th>CRC</th><th class="r">DFLs</th><th class="r">${esc(t("Rate"))}</th><th class="r">${esc(t("Amount (Rs)"))}</th><th>${esc(t("Approval stage"))}</th></tr></thead>`
      + `<tbody>${rows}</tbody><tfoot><tr><td colspan="5">${esc(t("Total"))} (${b.applications.length})</td><td class="r">${esc(b.totalDfls)}</td><td></td><td class="r">${esc(Number(b.totalAmount || 0).toFixed(2))}</td><td></td></tr></tfoot></table>`
      + `<div class="sig"><div>${esc(t("Prepared by"))}</div><div>${esc(t("Drawing and Disbursing Officer"))} (${esc(b.firstApprover || "")})</div></div>`
      + `<script>window.onload=function(){window.print();}</script></body></html>`);
    w.document.close();
  };

  const exportBills = () => {
    const head = ["TSC", "Taluk", "District", "DDO", "ARN", "Farmer", "FRUITS ID", "CRC sale", "CRC", "DFLs", "Rate", "Amount", "Approval stage", "With", "Application status", "Batch", "Generated on", "Generated by"];
    const out = [];
    (bills?.bills || []).forEach((b) => b.applications.forEach((a) => out.push([b.tscName, b.talukName, b.districtName, b.ddoCode, a.arn, a.farmerName,
      a.fruitsId, a.receiptNo || `#${a.chowkiId}`, a.crcUsername, a.noOfDfls, a.unitPrice, a.amount, a.stageName, a.withUser, a.applicationStatus,
      a.batchRef, dmy(a.generatedDate), a.generatedByUsername])));
    const csv = "﻿" + [head, ...out].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `crc-incentive-dc-bills-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const setF = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const setB = (e) => setBillFilters({ ...billFilters, [e.target.name]: e.target.value });

  return (
    <Layout title={t("CRC Incentive (by TSC)")}>
      <style>{styles}</style>
      <Block.Head>
        <div className="cri-head w-100">
          <h2>{t("CRC Incentive (by TSC)")}</h2>
          <p>{t("Generate the chawki incentive from CRC sales. Each farmer's incentive follows the approval chain of the farmer's own TSC, and the DC bill is drawn per TSC.")}</p>
        </div>
      </Block.Head>

      <Block className="mt-n4 cri-wrap">
        <div className="cri-tabs">
          <button type="button" className={tab === "generate" ? "on" : ""} onClick={() => setTab("generate")}><Icon name="plus-circle" /> {t("Generate from CRC sales")}</button>
          <button type="button" className={tab === "bills" ? "on" : ""} onClick={() => setTab("bills")}><Icon name="file-text" /> {t("DC bill per TSC")}</button>
        </div>

        {tab === "generate" && (
          <>
            <Form className="cri-card" onSubmit={runPreview}>
              <h6>{t("Incentive and CRC sales")}</h6>
              <Row className="g-3">
                <Col md={4}>
                  <Form.Label>{t("Scheme")} *</Form.Label>
                  <Form.Select value={schemeId} disabled={!optsBySub}
                    onChange={(e) => { setSchemeId(e.target.value); setSubSchemeId(""); }}>
                    <option value="">{optsBySub ? t("Select") : t("Loading...")}</option>
                    {schemes.map((s) => <option key={s.schemeId} value={s.schemeId}>{s.schemeName}</option>)}
                  </Form.Select>
                </Col>
                <Col md={4}>
                  <Form.Label>{t("Incentive sub-scheme")} *</Form.Label>
                  <Form.Select value={subSchemeId} onChange={(e) => setSubSchemeId(e.target.value)} disabled={!schemeId}>
                    <option value="">{t("Select")}</option>
                    {schemeSubSchemes.map((s) => <option key={s.subSchemeId} value={s.subSchemeId}>{s.subSchemeName}</option>)}
                  </Form.Select>
                  {opts?.approvalStageName && <div className="cri-hint">{t("First approval stage")}: <b>{opts.approvalStageName}</b> · {t("FY")} {opts.financialYear?.financialYear}</div>}
                </Col>
                <Col md={4}>
                  <Form.Label>{t("Category / head of account")} *</Form.Label>
                  <Form.Select value={optSel} onChange={(e) => { setOptSel(e.target.value); setPreview(null); }} disabled={!opts}>
                    <option value="">{t("Select")}</option>
                    {schemeOptions.map((o) => (
                      <option key={optKey(o)} value={optKey(o)}>
                        {o.categoryName} · {String(o.scHeadAccountName || "").trim()} · {o.componentName}
                        {o.unitPrice ? ` (Rs ${o.unitPrice} / DFL)` : ` (${t("no rate configured")})`}
                      </option>
                    ))}
                  </Form.Select>
                  {option && !option.unitPrice && <div className="cri-hint text-danger">{t("Set the rate per DFL in Configure Bonus Amount for this component and category.")}</div>}
                </Col>
                <Col md={4}>
                  <Form.Label>{t("CRC")}</Form.Label>
                  <Form.Select name="crcUserId" value={filters.crcUserId} onChange={setF}>
                    <option value="">{t("All CRCs")}</option>
                    {crcs.map((c) => (
                      <option key={c.crcUserId} value={c.crcUserId}>
                        {c.username}{c.name ? ` - ${c.name}` : ""} ({c.sales} {t("sales")}, {c.farmerTscs} {t("TSC(s)")})
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={2}>
                  <Form.Label>{t("Sale date from")}</Form.Label>
                  <Form.Control type="date" name="fromDate" value={filters.fromDate} onChange={setF} />
                </Col>
                <Col md={2}>
                  <Form.Label>{t("Sale date to")}</Form.Label>
                  <Form.Control type="date" name="toDate" value={filters.toDate} min={filters.fromDate || undefined} onChange={setF} />
                </Col>
                <Col md={4}>
                  <Form.Label>{t("Receipt / FRUITS ID / farmer")}</Form.Label>
                  <Form.Control name="text" value={filters.text} onChange={setF} />
                </Col>
                <Col md={12} className="d-flex gap-2">
                  <Button type="submit" variant="primary" disabled={busy}>{busy ? <Spinner size="sm" /> : <Icon name="search" />}<span>{t("Show CRC sales")}</span></Button>
                </Col>
              </Row>
            </Form>

            {preview && (
              <>
                <div className="cri-tscs">
                  {(preview.tscs || []).map((g) => (
                    <div key={String(g.farmerTscId)} className="cri-tsc">
                      <b>{g.farmerTscName || t("No TSC")}</b>
                      <div className="s">{[g.talukName, g.districtName].filter(Boolean).join(", ") || "-"}</div>
                      <div className="n">{g.eligible} / {g.sales}</div>
                      <div className="a">{t("eligible")} · {rs(g.eligibleAmount)}</div>
                      <div className="a">{t("First approver")}: <b>{g.approver || "-"}</b></div>
                    </div>
                  ))}
                </div>

                <div className="cri-table-card">
                  {preview.rows.length === 0 ? <div className="cri-empty">{t("No CRC sales match these filters.")}</div> : (
                    <div className="table-responsive">
                      <table className="cri-table">
                        <thead>
                          <tr>
                            <th>
                              <Form.Check type="checkbox" checked={allChosen} disabled={eligibleRows.length === 0}
                                onChange={() => { const s = {}; if (!allChosen) eligibleRows.forEach((x) => { s[x.chowkiId] = true; }); setSelected(s); }} />
                            </th>
                            <th>{t("CRC sale")}</th><th>{t("Farmer")}</th><th>{t("Sale TSC")}</th><th className="num">DFLs</th>
                            <th className="num">{t("Incentive")}</th><th>{t("First approver")}</th><th>{t("Status")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {grouped.map((g) => [
                            <tr key={`g${g.key}`} className="grp">
                              <td colSpan={8}>{t("Farmer TSC")}: {g.name || t("No TSC")}{g.taluk ? ` · ${g.taluk}` : ""}{g.district ? `, ${g.district}` : ""}</td>
                            </tr>,
                            ...g.rows.map((x) => (
                              <tr key={x.chowkiId}>
                                <td>
                                  <Form.Check type="checkbox" disabled={x.status !== "ELIGIBLE"} checked={!!selected[x.chowkiId]}
                                    onChange={() => setSelected({ ...selected, [x.chowkiId]: !selected[x.chowkiId] })} />
                                </td>
                                <td><b>{x.receiptNo || `#${x.chowkiId}`}</b><div className="text-soft">{dmy(x.dispatchDate || x.hatchingDate)} · {x.crcUsername}</div></td>
                                <td>{x.farmerName || "-"}<div className="text-soft">{x.fruitsId || x.saleFruitsId}</div></td>
                                <td>{x.saleTscName || "-"}</td>
                                <td className="num">{x.numbersOfDfls ?? "-"}</td>
                                <td className="num">{rs(x.amount)}</td>
                                <td>{x.approverUsername || "-"}{x.approverDesignation ? <div className="text-soft">{x.approverDesignation}</div> : null}</td>
                                <td>
                                  <span className={`cri-badge ${STATUS_TONE[x.status] || "muted"}`}>{t(x.statusLabel || x.status)}</span>
                                  {x.arn && <div className="text-soft mt-1">{x.arn}</div>}
                                </td>
                              </tr>
                            )),
                          ])}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="cri-card">
                  <h6>{t("Generate")}</h6>
                  <div className="cri-gen">
                    <Form.Control as="textarea" value={remarks} maxLength={900} onChange={(e) => setRemarks(e.target.value)}
                      placeholder={t("Officer remarks (required) - recorded on every application and its CRC / market reconciliation")} />
                    <Button variant="primary" disabled={busy || chosen.length === 0} onClick={generate}>
                      {busy ? <Spinner size="sm" /> : <Icon name="check-circle" />}
                      <span>{t("Generate {{n}} ({{amt}})", { n: chosen.length, amt: rs(chosenAmount) })}</span>
                    </Button>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {tab === "bills" && (
          <>
            <Form className="cri-card" onSubmit={(e) => { e.preventDefault(); loadBills(billFilters); }}>
              <h6>{t("Generated CRC incentives")}</h6>
              <Row className="g-3">
                <Col md={3}>
                  <Form.Label>{t("Incentive sub-scheme")}</Form.Label>
                  <Form.Select name="subSchemeId" value={billFilters.subSchemeId} onChange={setB}>
                    <option value="">{t("All")}</option>
                    {subSchemes.map((s) => <option key={s.subSchemeId} value={s.subSchemeId}>{s.subSchemeName}</option>)}
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Form.Label>{t("CRC")}</Form.Label>
                  <Form.Select name="crcUserId" value={billFilters.crcUserId} onChange={setB}>
                    <option value="">{t("All CRCs")}</option>
                    {crcs.map((c) => <option key={c.crcUserId} value={c.crcUserId}>{c.username}</option>)}
                  </Form.Select>
                </Col>
                <Col md={2}>
                  <Form.Label>{t("Generated from")}</Form.Label>
                  <Form.Control type="date" name="fromDate" value={billFilters.fromDate} onChange={setB} />
                </Col>
                <Col md={2}>
                  <Form.Label>{t("Generated to")}</Form.Label>
                  <Form.Control type="date" name="toDate" value={billFilters.toDate} min={billFilters.fromDate || undefined} onChange={setB} />
                </Col>
                <Col md={2}>
                  <Form.Label>{t("Batch")}</Form.Label>
                  <Form.Control name="batchRef" value={billFilters.batchRef} onChange={setB} placeholder="CRCI..." />
                </Col>
                <Col md={12} className="d-flex gap-2 flex-wrap">
                  <Button type="submit" variant="primary" disabled={busy}>{busy ? <Spinner size="sm" /> : <Icon name="search" />}<span>{t("Show bills")}</span></Button>
                  <Button type="button" variant="light" onClick={() => { const e = { subSchemeId: "", crcUserId: "", fromDate: "", toDate: "", batchRef: "" }; setBillFilters(e); loadBills(e); }}>{t("Reset")}</Button>
                  <span className="flex-grow-1" />
                  <Button type="button" variant="outline-primary" disabled={!bills?.bills?.length} onClick={exportBills}>
                    <Icon name="download" /><span>{t("Export to Excel (CSV)")}</span>
                  </Button>
                </Col>
              </Row>
            </Form>

            {!bills ? <div className="cri-empty"><Spinner /></div> : bills.bills.length === 0 ? (
              <div className="cri-card cri-empty">{t("No CRC incentives generated for these filters.")}</div>
            ) : bills.bills.map((b) => (
              <div key={String(b.farmerTscId)} className="cri-bill">
                <div className="cri-bill-h">
                  <div>
                    <div className="t">{b.tscName} {t("TSC")}</div>
                    <div className="m">{[b.talukName, b.districtName].filter(Boolean).join(", ")} · {t("DDO")} <b>{b.ddoCode || "-"}</b> · {t("First approver")} <b>{b.firstApprover || "-"}</b></div>
                    <div className="m">{Object.entries(b.byStage || {}).map(([k, v]) => `${k}: ${v}`).join(" · ")}</div>
                  </div>
                  <span className="sp" />
                  <div className="text-end">
                    <div className="amt">{rs(b.totalAmount)}</div>
                    <div className="m">{b.applications.length} {t("application(s)")} · {b.totalDfls} DFLs</div>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => printBill(b)}><Icon name="printer" /><span>{t("Print DC bill")}</span></Button>
                </div>
                <div className="table-responsive">
                  <table className="cri-table">
                    <thead>
                      <tr><th>ARN</th><th>{t("Farmer")}</th><th>{t("CRC sale")}</th><th className="num">DFLs</th><th className="num">{t("Amount")}</th><th>{t("Approval stage")}</th><th>{t("With")}</th></tr>
                    </thead>
                    <tbody>
                      {b.applications.map((a) => (
                        <tr key={a.id}>
                          <td><b>{a.arn}</b><div className="text-soft">{dmy(a.generatedDate)}</div></td>
                          <td>{a.farmerName || "-"}<div className="text-soft">{a.fruitsId}</div></td>
                          <td>{a.receiptNo || `#${a.chowkiId}`}<div className="text-soft">{a.crcUsername}</div></td>
                          <td className="num">{a.noOfDfls}</td>
                          <td className="num">{rs(a.amount)}</td>
                          <td>{a.stageName || "-"}{a.applicationStatus ? <div className="text-soft">{a.applicationStatus}</div> : null}</td>
                          <td>{a.withUser || "-"}{a.withDesignation ? <div className="text-soft">{a.withDesignation}</div> : null}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </>
        )}
      </Block>
    </Layout>
  );
}

export default CrcIncentive;
