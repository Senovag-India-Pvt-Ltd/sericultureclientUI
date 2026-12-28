import React, { useEffect, useMemo, useState } from "react";
import { Card, Form, Row, Col } from "react-bootstrap";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import api from "../../services/auth/api";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import { tierLabels, filterGrainagesByTier } from "./grainageReportTier";

const baseURL        = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const baseURLSeedDFL = process.env.REACT_APP_API_BASE_URL_SEED_DFL;

const MONTHS = [
  { value: 1,  label: "January"   }, { value: 2,  label: "February"  },
  { value: 3,  label: "March"     }, { value: 4,  label: "April"     },
  { value: 5,  label: "May"       }, { value: 6,  label: "June"      },
  { value: 7,  label: "July"      }, { value: 8,  label: "August"    },
  { value: 9,  label: "September" }, { value: 10, label: "October"   },
  { value: 11, label: "November"  }, { value: 12, label: "December"  },
];

const MONTH_KN = [
  "", "ಜನವರಿ", "ಫೆಬ್ರವರಿ", "ಮಾರ್ಚ್", "ಏಪ್ರಿಲ್", "ಮೇ", "ಜೂನ್",
  "ಜುಲೈ", "ಆಗಸ್ಟ್", "ಸೆಪ್ಟೆಂಬರ್", "ಅಕ್ಟೋಬರ್", "ನವೆಂಬರ್", "ಡಿಸೆಂಬರ್",
];

if (!document.getElementById("gp3l-styles")) {
  const s = document.createElement("style");
  s.id = "gp3l-styles";
  s.innerHTML = `
    .gp3l-swal { border-radius:22px !important; padding:8px !important; box-shadow:0 30px 90px rgba(0,0,0,.22) !important; }
    .gp3l-swal .swal2-title { font-size:21px !important; font-weight:800 !important; color:#1a202c !important; }
    .gp3l-swal .swal2-icon { margin:20px auto 4px !important; }
    .gp3l-swal .swal2-html-container { margin:0 !important; padding:0 !important; }
    .gp3l-swal .swal2-confirm { border-radius:11px !important; padding:12px 30px !important; font-weight:700 !important; }
    @keyframes gp3l-in { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
    .gp3l-wrap { animation: gp3l-in .35s ease; }
    .gp3l-tr:hover td { filter:brightness(.97); transition:filter .12s; }
    .gp3l-table th { letter-spacing:.02em; }
    .gp3l-num { font-feature-settings:"tnum"; font-variant-numeric: tabular-nums; }
    .gp3l-scroll::-webkit-scrollbar { height:9px; }
    .gp3l-scroll::-webkit-scrollbar-track { background:#f1f5f9; border-radius:6px; }
    .gp3l-scroll::-webkit-scrollbar-thumb { background:linear-gradient(135deg,#14b8a6,#5b57ac); border-radius:6px; }
    .gp3l-section-row td {
      background: linear-gradient(135deg,#fef3c7,#fde68a) !important;
      color: #78350f !important;
      font-weight: 800 !important;
      letter-spacing: .02em;
    }
  `;
  document.head.appendChild(s);
}

const sel = { borderRadius: "8px", border: "1.5px solid #d0d9e8", padding: "7px 11px", fontSize: "13px", background: "#f8fafd", color: "#333", width: "100%" };
const lbl = { fontSize: "11px", fontWeight: 700, color: "#5a6a7e", marginBottom: "4px", display: "block", textTransform: "uppercase", letterSpacing: "0.06em" };
const btn = (bg, shadow, disabled) => ({
  background: disabled ? "#c8d6e5" : bg,
  border: "none", borderRadius: "9px", padding: "8px 18px",
  fontWeight: 700, fontSize: "13px", color: "#fff",
  cursor: disabled ? "not-allowed" : "pointer",
  boxShadow: disabled ? "none" : shadow,
  display: "flex", alignItems: "center", gap: "7px", whiteSpace: "nowrap",
  transition: "transform .12s ease, box-shadow .12s ease",
});

const numOrZero = (v) => {
  const n = parseFloat(String(v ?? "").replace(/[^\d.\-]/g, ""));
  return isNaN(n) ? 0 : n;
};

const fmt = (v) => {
  const s = String(v ?? "").trim();
  if (!s) return "";
  const n = parseFloat(s);
  if (isNaN(n)) return s;
  // Percentages (rows 14-16) come as decimals with 3 places: keep all 3.
  if (/^-?\d+\.\d+$/.test(s)) {
    return n.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  }
  if (n === 0) return "0";
  if (Number.isInteger(n)) return n.toLocaleString();
  return n.toLocaleString(undefined, { maximumFractionDigits: 3 });
};

// Section-header rows: serial_numbers 15 and 16 have an empty sub_label
// row (the section heading) and numbered sub-rows (1, 2) underneath.
const isSectionHeader = (row) => {
  const sn  = String(row.serial_number ?? "");
  const sub = String(row.sub_label ?? "");
  return (sn === "15" || sn === "16") && sub === "";
};

function GrainageP3LotwiseMonthlyReport({ tier = "P3" }) {
  const { t, i18n } = useTranslation();
  const L = tierLabels(tier);

  const [filter, setFilter] = useState({ grainageId: "", financialYearMasterId: "", month: "" });
  const [fyStartYear, setFyStartYear] = useState(null);

  const [grainageList,      setGrainageList]      = useState([]);
  const [financialYearList, setFinancialYearList] = useState([]);

  const [dataRows,           setDataRows]           = useState([]);
  const [hasReport,          setHasReport]          = useState(false);
  const [isLoading,          setIsLoading]          = useState(false);
  const [isDownloadingPdf,   setIsDownloadingPdf]   = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);

  useEffect(() => {
    api.get(baseURL + "grainageMaster/get-all")
      .then((r) => setGrainageList(filterGrainagesByTier(r.data.content.grainageMaster, tier)))
      .catch(() => setGrainageList([]));

    api.get(baseURL + "financialYearMaster/get-all")
      .then((r) => setFinancialYearList(r.data.content.financialYearMaster || []))
      .catch(() => setFinancialYearList([]));

    api.get(baseURL + "financialYearMaster/get-is-default")
      .then((r) => {
        const fy = r.data.content;
        if (fy) {
          setFilter((p) => ({ ...p, financialYearMasterId: fy.financialYearMasterId }));
          setFyStartYear(extractYear(fy.financialYear));
        }
      })
      .catch(() => {});
  }, [tier]);

  const extractYear = (str) => {
    if (!str) return null;
    const yr = parseInt(String(str).trim().split("-")[0], 10);
    return isNaN(yr) ? null : yr;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilter((p) => ({ ...p, [name]: value }));
    setHasReport(false);
    setDataRows([]);
    if (name === "financialYearMasterId") {
      const sel2 = financialYearList.find((f) => String(f.financialYearMasterId) === String(value));
      setFyStartYear(sel2 ? extractYear(sel2.financialYear) : null);
    }
  };

  const validate = () => {
    if (!filter.grainageId)            return t("Please select a Grainage.", { ns: "reports" });
    if (!filter.financialYearMasterId) return t("Please select a Financial Year.", { ns: "reports" });
    if (!filter.month)                 return t("Please select a Month.", { ns: "reports" });
    if (!fyStartYear)                  return t("Could not determine the financial year start year.", { ns: "reports" });
    return null;
  };

  const showWarn = (msg) =>
    Swal.fire({
      icon: "warning", title: t("Required Fields", { ns: "reports" }),
      html: `<div style="padding:8px 2px 12px"><div style="background:linear-gradient(135deg,#fffbeb,#fef9ec);border:1.5px solid #fcd34d;border-radius:14px;padding:16px 20px;display:flex;align-items:flex-start;gap:13px;text-align:left"><div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#f59e0b,#fbbf24);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">⚠️</div><div><p style="color:#92400e;font-size:14px;font-weight:700;margin:0 0 5px">${t("Missing Selection", { ns: "reports" })}</p><p style="color:#78350f;font-size:13px;margin:0;line-height:1.65">${msg}</p></div></div></div>`,
      confirmButtonText: t("Got it", { ns: "reports" }), confirmButtonColor: "#d97706",
      background: "#fff", customClass: { popup: "gp3l-swal" },
    });

  const showErr = (title, msg) =>
    Swal.fire({
      icon: "error", title,
      html: `<div style="padding:8px 2px 12px"><div style="background:linear-gradient(135deg,#fff5f5,#fff);border:1.5px solid #feb2b2;border-radius:14px;padding:16px 20px;display:flex;align-items:flex-start;gap:13px;text-align:left"><div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#e53e3e,#fc5c7d);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">🔌</div><div><p style="color:#742a2a;font-size:14px;font-weight:700;margin:0 0 5px">${t("Failed", { ns: "reports" })}</p><p style="color:#9b2c2c;font-size:13px;margin:0;line-height:1.65">${msg}</p></div></div></div>`,
      confirmButtonText: t("Close"), confirmButtonColor: "#e53e3e",
      background: "#fff", customClass: { popup: "gp3l-swal" },
    });

  const params = () => {
    const m = Number(filter.month);
    const year = m >= 4 ? fyStartYear : fyStartYear + 1;
    return { grainageId: filter.grainageId, year, month: m, tier: L.tier };
  };

  const handleView = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) { showWarn(err); return; }
    setIsLoading(true);
    setHasReport(false);
    setDataRows([]);
    try {
      const res = await api.get(baseURLSeedDFL + "grainage-progress-report/p3-lotwise-monthly", { params: params() });
      setDataRows(Array.isArray(res.data) ? res.data : []);
      setHasReport(true);
    } catch (err) {
        const status = err?.response?.status;
        if (status === 404 || status === 204) {
          showErr(t("No Data Found", { ns: "reports" }), t("No data found for the selected filters.", { ns: "reports" }));
        } else {
          const data = err?.response?.data;
          const backendMsg = typeof data === "string"
            ? data
            : (data?.message || data?.error || data?.errorMessage || data?.error_description);
          showErr(t("Fetch Failed", { ns: "reports" }), backendMsg || err?.message || t(L.tt("Failed to load the P3 Lotwise Monthly DFL Production report."), { ns: "reports" }));
        }
      } finally {
      setIsLoading(false);
    }
  };

  const handlePdf = async () => {
    const err = validate();
    if (err) { showWarn(err); return; }
    setIsDownloadingPdf(true);
    try {
      const res = await api.get(baseURLSeedDFL + "grainage-progress-report/p3-lotwise-monthly/pdf", { params: params(), responseType: "blob" });
      window.open(URL.createObjectURL(new Blob([res.data], { type: "application/pdf" })));
    } catch {
      showErr(t("PDF Failed", { ns: "reports" }), t("Could not generate the PDF report.", { ns: "reports" }));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleExcel = async () => {
    const err = validate();
    if (err) { showWarn(err); return; }
    setIsDownloadingExcel(true);
    try {
      const res = await api.get(baseURLSeedDFL + "grainage-progress-report/p3-lotwise-monthly/excel", { params: params(), responseType: "blob" });
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const a = document.createElement("a");
      a.href = url;
      const m = Number(filter.month);
      const year = m >= 4 ? fyStartYear : fyStartYear + 1;
      a.download = `${L.key}_lotwise_monthly_${filter.grainageId}_${year}_${m}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showErr(t("Excel Failed", { ns: "reports" }), t("Could not generate the Excel report.", { ns: "reports" }));
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  const selectedGrainage = grainageList.find((g) => String(g.grainageMasterId) === String(filter.grainageId));
  const monthNum   = Number(filter.month);
  const monthKn    = MONTH_KN[monthNum] || "";
  const monthLabel = MONTHS.find((m) => String(m.value) === String(filter.month))?.label || "";
  const monthYear  = monthNum >= 4 ? fyStartYear : (fyStartYear ? fyStartYear + 1 : null);
  const grainageDisplay = i18n.language === "kn"
    ? (selectedGrainage?.grainageMasterNameInKannada || selectedGrainage?.grainageMasterName || "ಬಿಳಿದೇವಾಲಯ")
    : (selectedGrainage?.grainageMasterName || "ಬಿಳಿದೇವಾಲಯ");

  // Group rows by serial_number to render the SL badge with rowSpan
  const groups = useMemo(() => {
    const g = [];
    let cur = null;
    dataRows.forEach((row) => {
      const sn = String(row.serial_number ?? "");
      if (!cur || cur.sn !== sn) {
        cur = { sn, rows: [row] };
        g.push(cur);
      } else {
        cur.rows.push(row);
      }
    });
    return g;
  }, [dataRows]);

  // KPIs sourced from canonical rows (cy_month = Lot 1, cy_cum = Lot 2)
  const findRow = (sn, sub) => dataRows.find((r) =>
    String(r.serial_number) === String(sn) &&
    (sub === undefined || String(r.sub_label || "") === sub));
  const lot1Number    = String(findRow(2)?.cy_month ?? "").trim();
  const lot2Number    = String(findRow(2)?.cy_cum   ?? "").trim();
  const lot1Dfls      = numOrZero(findRow(11)?.cy_month);
  const lot2Dfls      = numOrZero(findRow(11)?.cy_cum);
  const lot1Disease   = numOrZero(findRow(13)?.cy_month);
  const lot2Disease   = numOrZero(findRow(13)?.cy_cum);
  const lot1Selected  = numOrZero(findRow(8)?.cy_month);
  const lot2Selected  = numOrZero(findRow(8)?.cy_cum);

  return (
    <Layout title={t(L.tt("P3 Lotwise Monthly DFL Production Report"), { ns: "reports" })}>
      <Block.Head>
        <Block.HeadBetween>
          <Block.HeadContent>
            <Block.Title tag="h2">
              {t(L.tt("ಪಿ3 ತಂಡಗಳವಾರು — ಮಾಸಿಕ ಮೊಟ್ಟೆ ಉತ್ಪಾದನೆ"))}
              <span style={{
                display: "inline-flex", alignItems: "center", gap: "4px",
                background: "linear-gradient(135deg,#fef3c7,#fde68a)",
                color: "#92400e", padding: "2px 10px", borderRadius: "20px",
                fontSize: "10.5px", fontWeight: 800, marginLeft: "8px",
                border: "1px solid #fcd34d", verticalAlign: "middle",
              }}>{t(L.tt("P3 · Lotwise (Lot 1 vs Lot 2)"), { ns: "reports" })}</span>
            </Block.Title>
          </Block.HeadContent>
        </Block.HeadBetween>
      </Block.Head>

      <Block className="mt-n4">

        {/* ── Filter Card ──────────────────────────────────────────────── */}
        <Card className="mt-1" style={{ borderRadius: "14px", border: "none", boxShadow: "0 4px 20px rgba(13,78,72,.10)", overflow: "hidden" }}>
          <div style={{
            background: "linear-gradient(135deg,#0f766e 0%,#14b8a6 50%,#5b57ac 100%)",
            padding: "12px 20px", display: "flex", alignItems: "center",
            gap: "12px",
            position: "relative",
          }}>
            <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: "rgba(255,255,255,.18)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", backdropFilter: "blur(6px)" }}>📦</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: "#fff", fontWeight: 800, fontSize: "15px", lineHeight: 1.2, letterSpacing: ".01em" }}>
                {L.K3} ತಂಡಗಳವಾರು ಮಾಸಿಕ ಮೊಟ್ಟೆ ಉತ್ಪಾದನೆ ವರದಿ
                <span style={{ background: "rgba(255,255,255,.22)", padding: "2px 9px", borderRadius: "12px", marginLeft: "8px", fontSize: "10.5px", fontWeight: 800 }}>{L.T3}</span>
              </div>
              <div style={{ color: "rgba(255,255,255,.85)", fontSize: "11px", marginTop: "2px" }}>{L.T3} Lot-wise Monthly DFL Production Report — Lot 1 vs Lot 2 (top-2 lots in month)</div>
            </div>
            {hasReport && (
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <span style={{ background: "rgba(255,255,255,.22)", borderRadius: "20px", padding: "4px 12px", color: "#fff", fontSize: "11px", fontWeight: 700, backdropFilter: "blur(6px)" }}>
                  {monthLabel}{monthKn ? ` · ${monthKn}` : ""} {monthYear || ""}
                </span>
              </div>
            )}
          </div>

          <Card.Body style={{ padding: "16px 20px 18px", background: "linear-gradient(180deg,#ffffff,#f8fffe)" }}>
            <Form onSubmit={handleView}>
              <Row className="g-2 align-items-end">
                <Col md={3}>
                  <label style={lbl}>{t("Grainage")} <span style={{ color: "#e53e3e" }}>*</span></label>
                  <Form.Select name="grainageId" value={filter.grainageId} onChange={handleChange} style={sel}>
                    <option value="">{t("— Select Grainage —", { ns: "reports" })}</option>
                    {grainageList.map((g) => (
                      <option key={g.grainageMasterId} value={g.grainageMasterId}>{i18n.language === "kn" ? (g.grainageMasterNameInKannada || g.grainageMasterName) : g.grainageMasterName}</option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <label style={lbl}>{t("Financial Year")} <span style={{ color: "#e53e3e" }}>*</span></label>
                  <Form.Select name="financialYearMasterId" value={filter.financialYearMasterId} onChange={handleChange} style={sel}>
                    <option value="">{t("— Select Year —", { ns: "reports" })}</option>
                    {financialYearList.map((f) => (
                      <option key={f.financialYearMasterId} value={f.financialYearMasterId}>{f.financialYear}</option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={2}>
                  <label style={lbl}>{t("Month")} <span style={{ color: "#e53e3e" }}>*</span></label>
                  <Form.Select name="month" value={filter.month} onChange={handleChange} style={sel}>
                    <option value="">{t("— Month —", { ns: "reports" })}</option>
                    {MONTHS.map((m) => (
                      <option key={m.value} value={m.value}>{t(m.label, { ns: "reports" })}</option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={4}>
                  <div className="d-flex gap-2 flex-wrap">
                    <button type="submit" disabled={isLoading} style={btn("linear-gradient(135deg,#0f766e,#14b8a6)", "0 4px 12px rgba(15,118,110,.32)", isLoading)}>
                      {isLoading ? <><span className="spinner-border spinner-border-sm" /> {t("Loading…", { ns: "reports" })}</> : <>📋 {t("View")}</>}
                    </button>
                    <button type="button" disabled={isDownloadingPdf} onClick={handlePdf} style={btn("linear-gradient(135deg,#b91c1c,#dc2626)", "0 4px 12px rgba(185,28,28,.30)", isDownloadingPdf)}>
                      {isDownloadingPdf ? <><span className="spinner-border spinner-border-sm" /> …</> : <>📄 {t("PDF")}</>}
                    </button>
                    <button type="button" disabled={isDownloadingExcel} onClick={handleExcel} style={btn("linear-gradient(135deg,#15803d,#16a34a)", "0 4px 12px rgba(21,128,61,.30)", isDownloadingExcel)}>
                      {isDownloadingExcel ? <><span className="spinner-border spinner-border-sm" /> …</> : <>📊 {t("Excel", { ns: "reports" })}</>}
                    </button>
                  </div>
                </Col>
              </Row>
            </Form>
          </Card.Body>
        </Card>

        {/* ── Report Body ──────────────────────────────────────────────── */}
        {hasReport && (
          <div className="gp3l-wrap mt-4">
            {/* KPI pills */}
            <div className="d-flex flex-wrap gap-3 mb-3 align-items-center">
              <div style={{ background: "linear-gradient(135deg,#ccfbf1,#ecfdf5)", border: "1.5px solid #5eead4", borderRadius: "12px", padding: "10px 18px", display: "flex", flexDirection: "column", minWidth: "180px" }}>
                <span style={{ fontSize: "11px", color: "#0f766e", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em" }}>{t("Grainage")}</span>
                <span style={{ fontSize: "14px", color: "#1a202c", fontWeight: 700, marginTop: "2px" }}>{grainageDisplay}</span>
              </div>
              <div style={{ background: "linear-gradient(135deg,#cffafe,#ecfeff)", border: "1.5px solid #67e8f9", borderRadius: "12px", padding: "10px 18px", display: "flex", flexDirection: "column", minWidth: "150px" }}>
                <span style={{ fontSize: "11px", color: "#0e7490", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em" }}>{t("Period", { ns: "reports" })}</span>
                <span style={{ fontSize: "14px", color: "#1a202c", fontWeight: 700, marginTop: "2px" }}>{monthLabel} {monthYear}</span>
              </div>
              <div style={{ background: "linear-gradient(135deg,#ccfbf1,#ecfdf5)", border: "1.5px solid #5eead4", borderRadius: "12px", padding: "10px 18px", display: "flex", flexDirection: "column", minWidth: "180px" }}>
                <span style={{ fontSize: "11px", color: "#0f766e", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em" }}>{t("Lot 1", { ns: "reports" })}</span>
                <span className="gp3l-num" style={{ fontSize: "13.5px", color: "#134e4a", fontWeight: 800, marginTop: "2px" }}>
                  {lot1Number || "—"} &nbsp;·&nbsp; {lot1Dfls.toLocaleString()} DFLs
                </span>
              </div>
              <div style={{ background: "linear-gradient(135deg,#e0e7ff,#eef2ff)", border: "1.5px solid #a5b4fc", borderRadius: "12px", padding: "10px 18px", display: "flex", flexDirection: "column", minWidth: "180px" }}>
                <span style={{ fontSize: "11px", color: "#4338ca", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em" }}>{t("Lot 2", { ns: "reports" })}</span>
                <span className="gp3l-num" style={{ fontSize: "13.5px", color: "#312e81", fontWeight: 800, marginTop: "2px" }}>
                  {lot2Number || "—"} &nbsp;·&nbsp; {lot2Dfls.toLocaleString()} DFLs
                </span>
              </div>
              <div style={{ background: "linear-gradient(135deg,#dcfce7,#ecfdf5)", border: "1.5px solid #86efac", borderRadius: "12px", padding: "10px 18px", display: "flex", flexDirection: "column", minWidth: "200px" }}>
                <span style={{ fontSize: "11px", color: "#15803d", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em" }}>ರೋಗರಹಿತ (Lot 1 / Lot 2)</span>
                <span className="gp3l-num" style={{ fontSize: "14px", color: "#14532d", fontWeight: 800, marginTop: "2px" }}>
                  {lot1Disease.toLocaleString()} &nbsp;·&nbsp; {lot2Disease.toLocaleString()}
                </span>
              </div>
              <div style={{ background: "linear-gradient(135deg,#fef3c7,#fef9ec)", border: "1.5px solid #fcd34d", borderRadius: "12px", padding: "10px 18px", display: "flex", flexDirection: "column", minWidth: "200px" }}>
                <span style={{ fontSize: "11px", color: "#92400e", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".07em" }}>ಆಯ್ಕೆ ಗೂಡುಗಳು (Lot 1 / Lot 2)</span>
                <span className="gp3l-num" style={{ fontSize: "14px", color: "#78350f", fontWeight: 800, marginTop: "2px" }}>
                  {lot1Selected.toLocaleString()} &nbsp;·&nbsp; {lot2Selected.toLocaleString()}
                </span>
              </div>
            </div>

            <Card style={{ borderRadius: "14px", border: "none", boxShadow: "0 6px 28px rgba(13,78,72,.12)", overflow: "hidden" }}>
              {/* Title strip */}
              <div style={{
                background: "linear-gradient(135deg,#134e4a,#0f766e 50%,#5b57ac)",
                color: "#fff", padding: "16px 22px",
                fontWeight: 800, fontSize: "15px", letterSpacing: ".02em",
                textAlign: "center",
              }}>
                {L.K3} ತಂಡಗಳವಾರು &nbsp;·&nbsp; {L.T3} Lot-wise Monthly DFL Production Report
                <div style={{ fontSize: "12px", fontWeight: 600, opacity: .9, marginTop: "4px" }}>
                  ಸರ್ಕಾರಿ ರೇಷ್ಮೆ ಕೃಷಿ {L.K3} ಬಿತ್ತನೆಕೋಠಿ ವಿಭಾಗ, {grainageDisplay} &nbsp;·&nbsp; {monthKn} {monthYear || ""}
                </div>
              </div>

              <div className="gp3l-scroll" style={{ overflowX: "auto" }}>
                <table className="gp3l-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", minWidth: "900px" }}>
                  <thead>
                    <tr>
                      <th style={{
                        background: "linear-gradient(135deg,#1e293b,#36506b)",
                        color: "#fff", padding: "12px 8px", textAlign: "center",
                        border: "1px solid rgba(255,255,255,.18)", fontWeight: 800,
                        whiteSpace: "nowrap", width: "70px",
                      }}>
                        <div style={{ fontSize: "12.5px" }}>ಕ್ರ.ಸಂ.</div>
                        <div style={{ fontSize: "10px", fontWeight: 600, opacity: .85, marginTop: "2px" }}>Sl.No</div>
                      </th>
                      <th style={{
                        background: "linear-gradient(135deg,#1e293b,#36506b)",
                        color: "#fff", padding: "12px 16px", textAlign: "left",
                        border: "1px solid rgba(255,255,255,.18)", fontWeight: 800,
                        minWidth: "360px",
                      }}>
                        <div style={{ fontSize: "12.5px" }}>ವಿವರಗಳು</div>
                        <div style={{ fontSize: "10px", fontWeight: 600, opacity: .85, marginTop: "2px" }}>Description</div>
                      </th>
                      <th style={{
                        background: "linear-gradient(135deg,#334155,#475569)",
                        color: "#fff", padding: "12px 10px", textAlign: "center",
                        border: "1px solid rgba(255,255,255,.18)", fontWeight: 800,
                        minWidth: "100px",
                      }}>
                        <div style={{ fontSize: "12px" }}>ಉಪ ವಿವರ</div>
                        <div style={{ fontSize: "10px", fontWeight: 600, opacity: .85, marginTop: "2px" }}>Sub</div>
                      </th>
                      <th style={{
                        background: "linear-gradient(135deg,#0f766e,#14b8a6)",
                        color: "#fff", padding: "12px 14px", textAlign: "center",
                        border: "1px solid rgba(255,255,255,.18)", fontWeight: 800,
                        minWidth: "160px",
                      }}>
                        <div style={{ fontSize: "13px", fontWeight: 800 }}>ಬೆಳೆ-1</div>
                        <div style={{ fontSize: "10.5px", fontWeight: 600, opacity: .85, marginTop: "2px" }}>Lot 1</div>
                      </th>
                      <th style={{
                        background: "linear-gradient(135deg,#4338ca,#6366f1)",
                        color: "#fff", padding: "12px 14px", textAlign: "center",
                        border: "1px solid rgba(255,255,255,.18)", fontWeight: 800,
                        minWidth: "160px",
                      }}>
                        <div style={{ fontSize: "13px", fontWeight: 800 }}>ಬೆಳೆ-2</div>
                        <div style={{ fontSize: "10.5px", fontWeight: 600, opacity: .85, marginTop: "2px" }}>Lot 2</div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map((grp, gi) => {
                      const altGroup = gi % 2 === 1;
                      return grp.rows.map((row, ri) => {
                        const isFirst = ri === 0;
                        const sub = row.sub_label || "";
                        const desc = row.description_kannada || "";
                        const sectionHeader = isSectionHeader(row);
                        const lot1 = row.cy_month;
                        const lot2 = row.cy_cum;
                        const has = (v) => String(v ?? "").trim() !== "";

                        const subTint =
                          /^[1-9]$/.test(sub)   ? { bg: "linear-gradient(135deg,#e0f2fe,#bae6fd)", color: "#075985" }
                          : sub.includes("ಗುರಿ")   ? { bg: "linear-gradient(135deg,#bbf7d0,#86efac)", color: "#14532d" }
                          : sub.includes("ಸಾಧನೆ") ? { bg: "linear-gradient(135deg,#c7d2fe,#a5b4fc)", color: "#312e81" }
                          : null;

                        if (sectionHeader) {
                          return (
                            <tr key={`${grp.sn}-h-${ri}`} className="gp3l-section-row">
                              <td style={{ padding: "12px 8px", textAlign: "center", borderTop: "2px solid #f59e0b", borderBottom: "1px solid #f59e0b" }}>
                                <span style={{
                                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                                  minWidth: "30px", height: "30px",
                                  borderRadius: "50%", background: "linear-gradient(135deg,#92400e,#78350f)",
                                  color: "#fff", fontWeight: 800, fontSize: "13px",
                                }}>{grp.sn}</span>
                              </td>
                              <td colSpan={4} style={{ padding: "12px 16px", textAlign: "left", borderTop: "2px solid #f59e0b", borderBottom: "1px solid #f59e0b", fontSize: "14px" }}>
                                {desc || "—"}
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <tr key={`${grp.sn}-${ri}`} className="gp3l-tr" style={{ background: altGroup ? "#f8fafc" : "#ffffff" }}>
                            {isFirst && (
                              <td rowSpan={grp.rows.length} style={{
                                padding: "12px 8px", textAlign: "center",
                                borderBottom: "1px solid #cbd5e1", borderRight: "1px solid #e2e8f0",
                                verticalAlign: "middle",
                                background: altGroup ? "#f1f5f9" : "#f8fafc",
                              }}>
                                <span style={{
                                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                                  minWidth: "30px", height: "30px",
                                  borderRadius: "50%", background: "linear-gradient(135deg,#475569,#1e293b)",
                                  color: "#fff", fontWeight: 800, fontSize: "13px",
                                }}>
                                  {grp.sn}
                                </span>
                              </td>
                            )}
                            <td style={{
                              padding: "11px 16px",
                              borderBottom: "1px solid #e2e8f0", borderRight: "1px solid #e2e8f0",
                              color: "#0f172a", fontWeight: 700, fontSize: "13px",
                            }}>
                              {desc || "—"}
                            </td>
                            <td style={{
                              padding: "10px 12px", textAlign: "center",
                              borderBottom: "1px solid #e2e8f0", borderRight: "1px solid #e2e8f0",
                              fontSize: "12px", fontWeight: 700,
                            }}>
                              {sub ? (
                                subTint ? (
                                  <span style={{
                                    display: "inline-block", padding: "4px 12px", borderRadius: "20px",
                                    background: subTint.bg, color: subTint.color,
                                    fontWeight: 700, fontSize: "11.5px",
                                  }}>
                                    {sub}
                                  </span>
                                ) : (
                                  <span style={{ color: "#475569" }}>{sub}</span>
                                )
                              ) : <span style={{ color: "#cbd5e0" }}>—</span>}
                            </td>
                            <td className="gp3l-num" style={{
                              padding: "11px 12px", textAlign: "center",
                              borderBottom: "1px solid #e2e8f0", borderRight: "1px solid #eef2f6",
                              background: has(lot1) ? "linear-gradient(135deg,#ccfbf1,#a7f3d0)" : (altGroup ? "#f8fafc" : "#ffffff"),
                              color: has(lot1) ? "#134e4a" : "#cbd5e0",
                              fontWeight: 800, fontSize: "13px",
                            }}>{has(lot1) ? fmt(lot1) : "—"}</td>
                            <td className="gp3l-num" style={{
                              padding: "11px 12px", textAlign: "center",
                              borderBottom: "1px solid #e2e8f0",
                              background: has(lot2) ? "linear-gradient(135deg,#e0e7ff,#c7d2fe)" : (altGroup ? "#f8fafc" : "#ffffff"),
                              color: has(lot2) ? "#312e81" : "#cbd5e0",
                              fontWeight: 800, fontSize: "13px",
                            }}>{has(lot2) ? fmt(lot2) : "—"}</td>
                          </tr>
                        );
                      });
                    })}
                    {groups.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ padding: "40px 20px", textAlign: "center", color: "#a0aec0", fontSize: "14px" }}>
                          ಯಾವುದೇ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ &nbsp;/&nbsp; No records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Action footer */}
              <div style={{ background: "linear-gradient(135deg,#ecfdf5,#eef2ff)", padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", borderTop: "1.5px solid #c7d2fe" }}>
                <span style={{ fontSize: "12px", color: "#4338ca", fontWeight: 600 }}>
                  {grainageDisplay} — {monthLabel} {monthKn} {monthYear}
                  &nbsp;·&nbsp; {L.K3} / {t(L.tt("P3 Lotwise Monthly Report"), { ns: "reports" })}
                </span>
                <div className="d-flex gap-2 flex-wrap">
                  <button type="button" onClick={handlePdf} disabled={isDownloadingPdf} style={btn("linear-gradient(135deg,#b91c1c,#dc2626)", "0 2px 8px rgba(185,28,28,.25)", isDownloadingPdf)}>
                    {isDownloadingPdf ? <><span className="spinner-border spinner-border-sm" style={{ width: "14px", height: "14px" }} /> {t("Generating…", { ns: "reports" })}</> : <>📄 {t("Download PDF")}</>}
                  </button>
                  <button type="button" onClick={handleExcel} disabled={isDownloadingExcel} style={btn("linear-gradient(135deg,#15803d,#16a34a)", "0 2px 8px rgba(21,128,61,.25)", isDownloadingExcel)}>
                    {isDownloadingExcel ? <><span className="spinner-border spinner-border-sm" style={{ width: "14px", height: "14px" }} /> {t("Exporting…", { ns: "reports" })}</> : <>📊 {t("Download Excel")}</>}
                  </button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </Block>
    </Layout>
  );
}

export default GrainageP3LotwiseMonthlyReport;
