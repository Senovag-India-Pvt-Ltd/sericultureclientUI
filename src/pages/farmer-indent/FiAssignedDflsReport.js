// Farmer Indent – Assigned DFLs Report.
// One row per DFL issue (Sale/Disposal of DFLs) of the grainage that is not
// discarded, with the farmer, the indent it fulfilled and the lot details.
// Same layout / exports as the Indent Report.
import { useMemo, useState } from "react";
import { Button, Form } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { Icon } from "../../components";
import { useFiStore, cropRecords, unitName, fmtDate, downloadReportPdf } from "./fiData";
import { FiPage, FiCard, StatCard, SearchBox, FiTable, fiToast, exportReportExcel, translateCols } from "./fiUi";

// Title = logged-in user's grainage + report name, e.g. "MAGADI P1 PM Assigned DFLs Report"
const REPORT_NAME = "Assigned DFLs Report";
const reportTitle = (grainage, name) => [grainage?.name, name].filter(Boolean).join(" ");
const DFLS_TYPES = ["Acid Treated", "Hibernated"];

// Columns of the department's "Assigned DFLS Report" format, in its order.
// width = Excel column width (chars).
const XL_COLS = [
  { label: "S No.", width: 6.75, value: (r) => r.__sno, num: true },
  { label: "Farmer Id", width: 13.5, value: (r) => r.farmer.farmerNumber },
  { label: "FID Number", width: 21.6, value: (r) => r.farmer.fruitsId },
  { label: "Farmer Name", width: 32.4, value: (r) => r.farmerName },
  { label: "Farmer Mobile", width: 17.55, value: (r) => r.farmer.mobile },
  { label: "Farmer Address", width: 25.65, value: (r) => r.address },
  { label: "TSC", width: 16.2, value: (r) => r.farmer.tsc },
  { label: "Gramapanchayath", width: 20.25, value: (r) => r.farmer.hobli },
  { label: "No of Dfls Ordered", width: 20, value: (r) => r.dflsOrdered, num: true },
  { label: "No of Sheets Ordered", width: 20, value: (r) => r.sheetsOrdered, num: true },
  { label: "No of Dfls Assigned", width: 20, value: (r) => r.a.dflsAssigned, num: true },
  { label: "No of Sheets Assigned", width: 20, value: (r) => r.a.sheetsAssigned, num: true },
  { label: "Grainage", width: 14, value: (r) => r.grainageName },
  { label: "CRC / Direct", width: 39.15, value: (r) => r.unit },
  { label: "Indent Date", width: 14.85, value: (r) => (r.indentDate ? fmtDate(r.indentDate) : "") },
  { label: "Dfls Assigned Date", width: 18, value: (r) => fmtDate(r.a.assignDate) },
  { label: "Lot No", width: 10, value: (r) => r.a.lotNumber },
  { label: "Laid On Date / R/On", width: 20, value: (r) => fmtDate(r.a.laidOnDate) },
  { label: "Hatching Date", width: 14.85, value: (r) => fmtDate(r.a.hatchingDate) },
  { label: "Dispatch Date", width: 14.85, value: (r) => fmtDate(r.a.releaseDate) },
];


const EMPTY_FILTER = { from: "", to: "", unit: "", grainage: "", tsc: "", gp: "", dflsType: "" };

function FiAssignedDflsReport() {
  const { t } = useTranslation();
  const s = useFiStore();
  const [form, setForm] = useState(EMPTY_FILTER);
  const [applied, setApplied] = useState(form);
  const [q, setQ] = useState("");
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const all = useMemo(() => {
    const grainageName = s.grainage?.name || "";
    return cropRecords(s).filter((r) => !r.discarded).map((r) => ({
      ...r,
      id: r.a.id,
      // "Farmer name/Father name", as in the department format
      farmerName: [r.farmer.name, r.farmer.fatherName].filter(Boolean).join("/"),
      address: r.farmer.address || r.farmer.village,
      grainageName,
      grainageId: s.grainage?.id,
      // DFLs issued without an indent have nothing ordered
      dflsOrdered: r.indent.direct ? null : r.indent.dflsOrdered,
      sheetsOrdered: r.indent.direct ? null : r.indent.sheetsOrdered,
      indentDate: r.indent.direct ? null : r.indent.indentDate,
      unitId: r.indent.unitId,
      unit: r.indent.direct ? "" : unitName(r.indent),
    }));
  }, [s]);

  const options = useMemo(() => {
    const uniq = (list) => [...new Set(list.filter(Boolean))].sort((a, b) => a.localeCompare(b));
    return {
      units: s.supplyUnits.filter((u) => all.some((r) => r.unitId === u.id)),
      tscs: uniq(all.map((r) => r.farmer.tsc)),
      gps: uniq(all.map((r) => r.farmer.hobli)),
    };
  }, [s, all]);

  const filtered = useMemo(() => all.filter((r) => {
    const f = applied;
    const d = r.a.assignDate || "";
    if (f.from && d < f.from) return false;
    if (f.to && d > f.to) return false;
    if (f.unit && r.unitId !== f.unit) return false;
    if (f.grainage && String(r.grainageId) !== f.grainage) return false;
    if (f.tsc && r.farmer.tsc !== f.tsc) return false;
    if (f.gp && r.farmer.hobli !== f.gp) return false;
    if (f.dflsType && r.a.dflsType !== f.dflsType) return false;
    return true;
  // latest DFL issue first, as in the department format
  }).sort((a, b) => ((a.a.assignDate || "") === (b.a.assignDate || "") ? b.id - a.id : (a.a.assignDate || "") < (b.a.assignDate || "") ? 1 : -1)), [all, applied]);

  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return filtered;
    return filtered.filter((r) => XL_COLS.slice(1).some((c) => String(c.value(r) ?? "").toLowerCase().includes(k)));
  }, [filtered, q]);

  const sheets = rows.reduce((n, r) => n + (Number(r.a.sheetsAssigned) || 0), 0);
  const dfls = rows.reduce((n, r) => n + (Number(r.a.dflsAssigned) || 0), 0);

  const applyFilter = () => {
    if (form.from && form.to && form.from > form.to) { fiToast(t("From Date cannot be after To Date"), "error"); return; }
    setApplied(form);
  };

  const title = reportTitle(s.grainage, t(REPORT_NAME));
  const dash = (v) => (v === null || v === undefined || v === "" ? "–" : v);
  const num = (label, get, bold) => ({ name: t(label), minWidth: "130px", right: true, selector: (r) => get(r) || 0, sortable: true, cell: (r) => (bold ? <b>{dash(get(r))}</b> : dash(get(r))) });
  const date = (label, get, minWidth = "120px") => ({ name: t(label), minWidth, selector: (r) => get(r) || "", sortable: true, cell: (r) => (get(r) ? fmtDate(get(r)) : "–") });
  const columns = [
    { name: t("Farmer ID"), minWidth: "140px", selector: (r) => r.farmer.farmerNumber, sortable: true, cell: (r) => <span className="fi-mono">{dash(r.farmer.farmerNumber)}</span> },
    { name: t("FID Number"), minWidth: "170px", selector: (r) => r.farmer.fruitsId, sortable: true, cell: (r) => <span className="fi-mono">{dash(r.farmer.fruitsId)}</span> },
    { name: t("Farmer Name"), minWidth: "220px", grow: 2, selector: (r) => r.farmerName, sortable: true, cell: (r) => dash(r.farmerName) },
    { name: t("Farmer Mobile"), minWidth: "130px", selector: (r) => r.farmer.mobile, sortable: true, cell: (r) => dash(r.farmer.mobile) },
    { name: t("Farmer Address"), minWidth: "170px", selector: (r) => r.address, sortable: true, cell: (r) => dash(r.address) },
    { name: t("TSC"), minWidth: "130px", selector: (r) => r.farmer.tsc, sortable: true, cell: (r) => dash(r.farmer.tsc) },
    { name: t("Gramapanchayath"), minWidth: "160px", selector: (r) => r.farmer.hobli, sortable: true, cell: (r) => dash(r.farmer.hobli) },
    num("No of DFLs Ordered", (r) => r.dflsOrdered),
    num("No of Sheets Ordered", (r) => r.sheetsOrdered),
    num("No of DFLs Assigned", (r) => r.a.dflsAssigned, true),
    num("No of Sheets Assigned", (r) => r.a.sheetsAssigned),
    { name: t("Grainage"), minWidth: "130px", selector: (r) => r.grainageName, sortable: true, cell: (r) => dash(r.grainageName) },
    { name: t("CRC / Direct"), minWidth: "220px", selector: (r) => r.unit, sortable: true, cell: (r) => dash(r.unit) },
    date("Indent Date", (r) => r.indentDate),
    date("DFLs Assigned Date", (r) => r.a.assignDate, "140px"),
    { name: t("Lot No"), minWidth: "100px", selector: (r) => r.a.lotNumber, sortable: true, cell: (r) => dash(r.a.lotNumber) },
    date("Laid On Date / R/On", (r) => r.a.laidOnDate, "150px"),
    date("Hatching Date", (r) => r.a.hatchingDate),
    date("Dispatch Date", (r) => r.a.releaseDate),
  ];
  // PDF / Print (S.No is added by the table helpers)
  // Excel / PDF columns in the current language (English keeps the format wording)
  const xlCols = translateCols(t, XL_COLS);
  const exportCols = xlCols.slice(1).map((c) => ({ label: c.label, value: c.value }));

  const period = [applied.from && fmtDate(applied.from), applied.to && fmtDate(applied.to)].filter(Boolean).join(" " + t("to") + " ");

  return (
    <FiPage title={t("Assigned DFLs Report")} subtitle={t("DFLs issued to farmers by the grainage – filter, view and export")}>
      <FiCard>
        <div className="fi-filters">
          <div><div className="fi-label">{t("From Date")}</div><Form.Control type="date" value={form.from} max={form.to || undefined} onChange={set("from")} /></div>
          <div><div className="fi-label">{t("To Date")}</div><Form.Control type="date" value={form.to} min={form.from || undefined} onChange={set("to")} /></div>
          <div><div className="fi-label">{t("CRC / Direct")}</div>
            <Form.Select value={form.unit} onChange={set("unit")}><option value="">{t("All")}</option>{options.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Form.Select></div>
          <div><div className="fi-label">{t("Grainage")}</div>
            <Form.Select value={form.grainage} onChange={set("grainage")}><option value="">{t("All")}</option>{s.grainage && <option value={String(s.grainage.id)}>{s.grainage.name}</option>}</Form.Select></div>
          <div><div className="fi-label">{t("TSC")}</div>
            <Form.Select value={form.tsc} onChange={set("tsc")}><option value="">{t("All")}</option>{options.tscs.map((x) => <option key={x}>{x}</option>)}</Form.Select></div>
          <div><div className="fi-label">{t("Gramapanchayath")}</div>
            <Form.Select value={form.gp} onChange={set("gp")}><option value="">{t("All")}</option>{options.gps.map((x) => <option key={x}>{x}</option>)}</Form.Select></div>
          <div><div className="fi-label">{t("DFLS Type")}</div>
            <Form.Select value={form.dflsType} onChange={set("dflsType")}><option value="">{t("All")}</option>{DFLS_TYPES.map((x) => <option key={x} value={x}>{t(x)}</option>)}</Form.Select></div>
          <div className="d-flex gap-2">
            <Button className="fi-btn" onClick={applyFilter}><Icon name="filter" /> {t("Filter")}</Button>
            <Button className="fi-btn fi-btn-soft" title={t("Clear")} onClick={() => { const f = { ...EMPTY_FILTER }; setForm(f); setApplied(f); }}><Icon name="reload" /></Button>
          </div>
        </div>
      </FiCard>

      <div className="fi-stats">
        <StatCard icon="file-docs" color="#15803d" label={t("No of Sheets Assigned")} value={sheets.toLocaleString("en-IN")} />
        <StatCard icon="package" color="#15803d" label={t("No of DFLS Assigned")} value={dfls.toLocaleString("en-IN")} />
      </div>

      <FiCard>
        <FiTable columns={columns} data={rows} exportCols={exportCols} fileName="assigned-dfls-report" title={title} showCopy={false}
          subtitle={[s.grainage?.name, period].filter(Boolean).join(" · ")}
          onExcel={(list) => exportReportExcel(title, t(REPORT_NAME), xlCols, list)}
          onPdf={(list, sub) => downloadReportPdf(title, sub, exportCols, list, xlCols[0].label)}
          toolbarRight={<div style={{ minWidth: 240 }}><SearchBox value={q} onChange={setQ} placeholder={t("Search")} /></div>}
          empty={t("No assigned DFLs for the selected filters")} emptyIcon="package" />
      </FiCard>
    </FiPage>
  );
}

export default FiAssignedDflsReport;
