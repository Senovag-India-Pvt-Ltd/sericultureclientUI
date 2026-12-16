// Farmer Indent – Indent Report.
// Same columns / Excel layout as the department's "Indent Report" format:
// title row over all columns, one header row, one row per indent.
import { useMemo, useState } from "react";
import { Button, Form } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { format, startOfMonth } from "date-fns";
import { Icon } from "../../components";
import { useFiStore, farmerById, unitName, statusLabel, fmtDate, todayIso, unknownFarmer, downloadReportPdf } from "./fiData";
import { FiPage, FiCard, StatCard, SearchBox, FiTable, fiToast, exportReportExcel, translateCols } from "./fiUi";

// Title = logged-in user's grainage + report name, e.g. "MAGADI P1 PM Indent Report"
const REPORT_NAME = "Indent Report";
const reportTitle = (grainage, name) => [grainage?.name, name].filter(Boolean).join(" ");
const DFLS_TYPES = ["Acid Treated", "Hibernated"];

// Excel columns, in the order of the format. width = Excel column width (chars).
const XL_COLS = [
  { label: "S No.", width: 6.75, value: (r) => r.__sno, num: true },
  { label: "Farmer Id", width: 13.5, value: (r) => r.farmer.farmerNumber },
  { label: "FID Number", width: 21.6, value: (r) => r.farmer.fruitsId },
  { label: "Farmer Name", width: 32.4, value: (r) => r.farmerName },
  { label: "Farmer Mobile", width: 17.55, value: (r) => r.farmer.mobile },
  { label: "Farmer Address", width: 25.65, value: (r) => r.address },
  { label: "TSC", width: 16.2, value: (r) => r.farmer.tsc },
  { label: "Gramapanchayath", width: 20.25, value: (r) => r.farmer.hobli },
  { label: "No of Dfls Ordered", width: 24.3, value: (r) => r.dflsOrdered, num: true },
  { label: "No of Sheets Ordered", width: 27, value: (r) => r.sheetsOrdered, num: true },
  { label: "Grainage", width: 10.8, value: (r) => r.grainageName },
  { label: "CRC / Direct", width: 39.15, value: (r) => r.unit },
  { label: "Indent Date", width: 14.85, value: (r) => fmtDate(r.indentDate) },
  { label: "Indent Status", width: 36.45, value: (r) => r.statusText },
  { label: "Assigned or Not", width: 20.25, value: (r) => r.assignedText, tr: true },
];


const firstOfMonth = () => format(startOfMonth(new Date()), "yyyy-MM-dd");
const EMPTY_FILTER = { from: "", to: "", unit: "", grainage: "", tsc: "", gp: "", dflsType: "" };

function FiIndentReport() {
  const { t } = useTranslation();
  const s = useFiStore();
  const [form, setForm] = useState(() => ({ ...EMPTY_FILTER, from: firstOfMonth(), to: todayIso() }));
  const [applied, setApplied] = useState(form);
  const [q, setQ] = useState("");
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // one row per (not cancelled) indent, joined with farmer and the DFL issue
  const all = useMemo(() => {
    const grainageName = s.grainage?.name || "";
    return s.indents.filter((i) => !i.cancelled).map((i) => {
      const farmer = farmerById(s, i.farmerId) || unknownFarmer(i.fruitsId);
      const sale = s.assignments.find((a) => a.indentId === i.id && !a.discarded);
      const assigned = i.status === "assigned";
      return {
        ...i,
        farmer,
        // "Farmer name/Father name", as in the department format
        farmerName: [farmer.name, farmer.fatherName].filter(Boolean).join("/"),
        address: farmer.address || farmer.village,
        grainageName,
        unit: unitName(i),
        dflsType: sale?.dflsType || "",
        statusText: statusLabel(i.status),
        assigned,
        assignedText: assigned ? "Assigned" : "Not Assigned",
      };
    });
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
    if (f.from && r.indentDate < f.from) return false;
    if (f.to && r.indentDate > f.to) return false;
    if (f.unit && r.unitId !== f.unit) return false;
    if (f.grainage && String(r.grainageId) !== f.grainage) return false;
    if (f.tsc && r.farmer.tsc !== f.tsc) return false;
    if (f.gp && r.farmer.hobli !== f.gp) return false;
    if (f.dflsType && r.dflsType !== f.dflsType) return false;
    return true;
  }).sort((a, b) => (a.indentDate === b.indentDate ? a.id - b.id : a.indentDate < b.indentDate ? -1 : 1)), [all, applied]);

  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return filtered;
    return filtered.filter((r) => XL_COLS.slice(1).some((c) => String(c.value(r) ?? "").toLowerCase().includes(k)));
  }, [filtered, q]);

  const sheets = rows.reduce((n, r) => n + (Number(r.sheetsOrdered) || 0), 0);
  const dfls = rows.reduce((n, r) => n + (Number(r.dflsOrdered) || 0), 0);

  const applyFilter = () => {
    if (form.from && form.to && form.from > form.to) { fiToast(t("From Date cannot be after To Date"), "error"); return; }
    setApplied(form);
  };

  const title = reportTitle(s.grainage, t(REPORT_NAME));
  const dash = (v) => (v === null || v === undefined || v === "" ? "–" : v);
  const columns = [
    { name: t("Farmer ID"), minWidth: "140px", selector: (r) => r.farmer.farmerNumber, sortable: true, cell: (r) => <span className="fi-mono">{dash(r.farmer.farmerNumber)}</span> },
    { name: t("FID Number"), minWidth: "170px", selector: (r) => r.farmer.fruitsId, sortable: true, cell: (r) => <span className="fi-mono">{dash(r.farmer.fruitsId)}</span> },
    { name: t("Farmer Name"), minWidth: "200px", grow: 2, selector: (r) => r.farmerName, sortable: true, cell: (r) => dash(r.farmerName) },
    { name: t("Farmer Mobile"), minWidth: "130px", selector: (r) => r.farmer.mobile, sortable: true, cell: (r) => dash(r.farmer.mobile) },
    { name: t("Farmer Address"), minWidth: "170px", selector: (r) => r.address, sortable: true, cell: (r) => dash(r.address) },
    { name: t("TSC"), minWidth: "130px", selector: (r) => r.farmer.tsc, sortable: true, cell: (r) => dash(r.farmer.tsc) },
    { name: t("Gramapanchayath"), minWidth: "160px", selector: (r) => r.farmer.hobli, sortable: true, cell: (r) => dash(r.farmer.hobli) },
    { name: t("No of DFLs Ordered"), minWidth: "130px", right: true, selector: (r) => r.dflsOrdered || 0, sortable: true, cell: (r) => <b>{dash(r.dflsOrdered)}</b> },
    { name: t("No of Sheets Ordered"), minWidth: "130px", right: true, selector: (r) => r.sheetsOrdered || 0, sortable: true, cell: (r) => dash(r.sheetsOrdered) },
    { name: t("Grainage"), minWidth: "130px", selector: (r) => r.grainageName, sortable: true, cell: (r) => dash(r.grainageName) },
    { name: t("CRC / Direct"), minWidth: "220px", selector: (r) => r.unit, sortable: true, cell: (r) => dash(r.unit) },
    { name: t("Indent Date"), minWidth: "120px", selector: (r) => r.indentDate, sortable: true, cell: (r) => fmtDate(r.indentDate) },
    { name: t("Indent Status"), minWidth: "220px", selector: (r) => r.statusText, sortable: true, cell: (r) => r.statusText },
    { name: t("Assigned or Not"), minWidth: "140px", selector: (r) => r.assignedText, sortable: true, cell: (r) => <span style={{ fontWeight: 700, color: r.assigned ? "#15803d" : "#b45309" }}>{t(r.assignedText)}</span> },
  ];
  // Copy / PDF / Print (S.No is added by the table helpers)
  // Excel / PDF columns in the current language (English keeps the format wording)
  const xlCols = translateCols(t, XL_COLS);
  const exportCols = xlCols.slice(1).map((c) => ({ label: c.label, value: c.value }));

  const period = [applied.from && fmtDate(applied.from), applied.to && fmtDate(applied.to)].filter(Boolean).join(" " + t("to") + " ");

  return (
    <FiPage title={t("Indent Report")} subtitle={t("Farmer indents placed with the grainage – filter, view and export")}>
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
        <StatCard icon="file-docs" color="#15803d" label={t("No of Sheets Ordered")} value={sheets.toLocaleString("en-IN")} />
        <StatCard icon="package" color="#15803d" label={t("No of DFLS Ordered")} value={dfls.toLocaleString("en-IN")} />
      </div>

      <FiCard>
        <FiTable columns={columns} data={rows} exportCols={exportCols} fileName="indent-report" title={title} showCopy={false}
          subtitle={[s.grainage?.name, period].filter(Boolean).join(" · ")}
          onExcel={(list) => exportReportExcel(title, t(REPORT_NAME), xlCols, list)}
          onPdf={(list, sub) => downloadReportPdf(title, sub, exportCols, list, xlCols[0].label)}
          toolbarRight={<div style={{ minWidth: 240 }}><SearchBox value={q} onChange={setQ} placeholder={t("Search")} /></div>}
          empty={t("No indents for the selected filters")} emptyIcon="file-docs" />
      </FiCard>
    </FiPage>
  );
}

export default FiIndentReport;
