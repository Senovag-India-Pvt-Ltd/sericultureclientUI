// Farmer Indent – Harvest Report.
// One row per harvested crop (DFL issue of the grainage with a Seed Market /
// cocoon entry), in the department's "Harvest Report" column order.
// Same layout / exports as the Indent and Assigned DFLs reports.
import { useMemo, useState } from "react";
import { Button, Form } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { Icon } from "../../components";
import { useFiStore, cropRecords, unitName, fmtDate, harvestTotals, downloadReportPdf } from "./fiData";
import { FiPage, FiCard, SearchBox, FiTable, fiToast, exportReportExcel, translateCols } from "./fiUi";

// Title = logged-in user's grainage + report name, e.g. "MAGADI P1 PM Harvest Report"
const REPORT_NAME = "Harvest Report";
const reportTitle = (grainage, name) => [grainage?.name, name].filter(Boolean).join(" ");

const round = (n, d) => (n === null || n === undefined || n === "" || Number.isNaN(Number(n)) ? null : Number(Number(n).toFixed(d)));

// Columns of the department's "Harvest Report" format, in its order.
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
  { label: "CRC / Direct", width: 39.15, value: (r) => r.unit },
  { label: "No of Dfls Assigned", width: 20, value: (r) => r.a.dflsAssigned, num: true },
  { label: "No of Sheet", width: 12, value: (r) => r.a.sheetsAssigned, num: true },
  { label: "Hatching Date", width: 14.85, value: (r) => fmtDate(r.a.hatchingDate) },
  { label: "Lot No", width: 10, value: (r) => r.a.lotNumber },
  { label: "Spun-on Date", width: 14.85, value: (r) => (r.spunOn ? fmtDate(r.spunOn) : "") },
  { label: "Fitness Certificate", width: 60, value: (r) => r.fcText },
  { label: "Cocoon Qty in Kg", width: 16, value: (r) => r.cocoonKg, num: true },
  { label: "Cocoons/Kg", width: 12, value: (r) => r.perKg, num: true },
  { label: "Cocoons Qty in Nos", width: 18, value: (r) => r.cocoonLakh, num: true },
  { label: "Seed Production Quantity in Kg", width: 30, value: (r) => r.seedKg, num: true },
  { label: "Seed Production Quantity in Nos", width: 30, value: (r) => r.seedLakh, num: true },
  { label: "Seed Production Rate/Kg", width: 22, value: (r) => r.seedRate, num: true },
  { label: "Reeling Quantity in Kg", width: 20, value: (r) => r.reelingKg, num: true },
  { label: "Reeling Quantity in Nos", width: 20, value: (r) => r.reelingLakh, num: true },
  { label: "Reeling Rate/Kg", width: 16, value: (r) => r.reelingRate, num: true },
  { label: "Incentive Amount", width: 16, value: (r) => r.incentive, num: true },
  { label: "Bonus Amount", width: 14, value: (r) => r.bonus, num: true },
  { label: "Average Yield", width: 14, value: (r) => r.avgYield, num: true },
  { label: "Market Date", width: 14.85, value: (r) => (r.marketDate ? fmtDate(r.marketDate) : "") },
  { label: "Market Name", width: 20, value: (r) => r.market },
  { label: "Crop Status", width: 18, value: (r) => r.cropStatus, tr: true },
];

// Filters of the department's Harvest Report screen
const EMPTY_FILTER = { from: "", to: "", unit: "", tsc: "", gp: "" };

function FiHarvestReport() {
  const { t } = useTranslation();
  const s = useFiStore();
  const [form, setForm] = useState(EMPTY_FILTER);
  const [applied, setApplied] = useState(form);
  const [q, setQ] = useState("");
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const all = useMemo(() => {
    return cropRecords(s).filter((r) => r.harvest && !r.discarded).map((r) => {
      const h = r.harvest;
      const tot = h.marketedOnly ? null : harvestTotals(h);
      const perKg = Number(h.cocoonsPerKg) || null;
      return {
        ...r,
        id: r.a.id,
        // "Farmer name/Father name", as in the department format
        farmerName: [r.farmer.name, r.farmer.fatherName].filter(Boolean).join("/"),
        address: r.farmer.address || r.farmer.village,
        unitId: r.indent.unitId,
        unit: r.indent.direct ? "" : unitName(r.indent),
        spunOn: h.spunFrom || r.fc?.spunFrom || h.marketDate || null,
        fc: r.fc,
        market: h.market || "",
        cocoonKg: tot && tot.totalKg ? round(tot.totalKg, 2) : null,
        perKg,
        // number of cocoons, in lakhs (as the department format shows it)
        cocoonLakh: tot && perKg && tot.totalKg ? round(tot.totalNos / 100000, 3) : null,
        seedKg: Number(h.seedKg) ? round(h.seedKg, 2) : null,
        seedLakh: tot && perKg && Number(h.seedKg) ? round(tot.seedNos / 100000, 3) : null,
        seedRate: Number(h.seedRate) ? round(h.seedRate, 2) : null,
        reelingKg: Number(h.reelingKg) ? round(h.reelingKg, 2) : null,
        reelingLakh: tot && perKg && Number(h.reelingKg) ? round(tot.reelingNos / 100000, 3) : null,
        reelingRate: Number(h.reelingRate) ? round(h.reelingRate, 2) : null,
        // amounts are not stored with the seed-market entry (only receipt numbers): blank unless present
        incentive: Number(h.incentive) ? round(h.incentive, 2) : null,
        bonus: Number(h.bonus) ? round(h.bonus, 2) : null,
        // as entered at the seed market; else kg per 100 DFLs
        avgYield: Number(h.averageYield) ? round(h.averageYield, 2)
          : tot && tot.totalKg && r.a.dflsAssigned ? round((tot.totalKg / r.a.dflsAssigned) * 100, 2) : null,
        marketDate: h.marketDate || null,
        cropStatus: r.lastInspection?.cropStatus || (h.marketedOnly ? "Marketed" : "Harvested"),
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
    const d = r.spunOn || "";
    if (f.from && d < f.from) return false;
    if (f.to && d > f.to) return false;
    if (f.unit && r.unitId !== f.unit) return false;
    if (f.tsc && r.farmer.tsc !== f.tsc) return false;
    if (f.gp && r.farmer.hobli !== f.gp) return false;
    return true;
  // latest spun-on date first, as in the department format
  }).sort((a, b) => ((a.spunOn || "") === (b.spunOn || "") ? b.id - a.id : (a.spunOn || "") < (b.spunOn || "") ? 1 : -1)), [all, applied]);

  // Fitness certificate summary, in the screen language
  const fcText = (r) => (r.fc
    ? `${t("Market Date")}: ${fmtDate(r.fc.expectedMarketDate || r.fc.transactionDate)} ${t("Market Name")}: ${r.market || "–"} ${t("Expected Cocoon Harvest (KG)")}: ${r.fc.expectedKg ?? "–"}`
    : "");
  const withFc = useMemo(() => filtered.map((r) => ({ ...r, fcText: fcText(r) })), [filtered, t]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return withFc;
    return withFc.filter((r) => XL_COLS.slice(1).some((c) => String(c.value(r) ?? "").toLowerCase().includes(k)));
  }, [withFc, q]);

  const applyFilter = () => {
    if (form.from && form.to && form.from > form.to) { fiToast(t("From Date cannot be after To Date"), "error"); return; }
    setApplied(form);
  };

  const title = reportTitle(s.grainage, t(REPORT_NAME));
  const dash = (v) => (v === null || v === undefined || v === "" ? "–" : v);
  const num = (label, get, bold, minWidth = "130px") => ({ name: t(label), minWidth, right: true, selector: (r) => get(r) || 0, sortable: true, cell: (r) => (bold ? <b>{dash(get(r))}</b> : dash(get(r))) });
  const date = (label, get, minWidth = "120px") => ({ name: t(label), minWidth, selector: (r) => get(r) || "", sortable: true, cell: (r) => (get(r) ? fmtDate(get(r)) : "–") });
  const columns = [
    { name: t("Farmer ID"), minWidth: "140px", selector: (r) => r.farmer.farmerNumber, sortable: true, cell: (r) => <span className="fi-mono">{dash(r.farmer.farmerNumber)}</span> },
    { name: t("FID Number"), minWidth: "170px", selector: (r) => r.farmer.fruitsId, sortable: true, cell: (r) => <span className="fi-mono">{dash(r.farmer.fruitsId)}</span> },
    { name: t("Farmer Name"), minWidth: "220px", grow: 2, selector: (r) => r.farmerName, sortable: true, cell: (r) => dash(r.farmerName) },
    { name: t("Farmer Mobile"), minWidth: "130px", selector: (r) => r.farmer.mobile, sortable: true, cell: (r) => dash(r.farmer.mobile) },
    { name: t("Farmer Address"), minWidth: "170px", selector: (r) => r.address, sortable: true, cell: (r) => dash(r.address) },
    { name: t("TSC"), minWidth: "130px", selector: (r) => r.farmer.tsc, sortable: true, cell: (r) => dash(r.farmer.tsc) },
    { name: t("Gramapanchayath"), minWidth: "160px", selector: (r) => r.farmer.hobli, sortable: true, cell: (r) => dash(r.farmer.hobli) },
    { name: t("CRC / Direct"), minWidth: "220px", selector: (r) => r.unit, sortable: true, cell: (r) => dash(r.unit) },
    num("No of DFLs Assigned", (r) => r.a.dflsAssigned, true),
    num("No of Sheet", (r) => r.a.sheetsAssigned, false, "110px"),
    date("Hatching Date", (r) => r.a.hatchingDate),
    { name: t("Lot No"), minWidth: "100px", selector: (r) => r.a.lotNumber, sortable: true, cell: (r) => dash(r.a.lotNumber) },
    date("Spun-on Date", (r) => r.spunOn),
    { name: t("Fitness Certificate"), minWidth: "320px", grow: 2, selector: (r) => r.fcText, cell: (r) => <span style={{ whiteSpace: "normal" }}>{dash(r.fcText)}</span> },
    num("Cocoon Qty in Kg", (r) => r.cocoonKg, true),
    num("Cocoons/Kg", (r) => r.perKg, false, "110px"),
    num("Cocoons Qty in Nos", (r) => r.cocoonLakh),
    num("Seed Production Quantity in Kg", (r) => r.seedKg, false, "180px"),
    num("Seed Production Quantity in Nos", (r) => r.seedLakh, false, "180px"),
    num("Seed Production Rate/Kg", (r) => r.seedRate, false, "160px"),
    num("Reeling Quantity in Kg", (r) => r.reelingKg, false, "150px"),
    num("Reeling Quantity in Nos", (r) => r.reelingLakh, false, "150px"),
    num("Reeling Rate/Kg", (r) => r.reelingRate),
    num("Incentive Amount", (r) => r.incentive),
    num("Bonus Amount", (r) => r.bonus),
    num("Average Yield", (r) => r.avgYield),
    date("Market Date", (r) => r.marketDate),
    { name: t("Market Name"), minWidth: "150px", selector: (r) => r.market, sortable: true, cell: (r) => dash(r.market) },
    { name: t("Crop Status"), minWidth: "130px", selector: (r) => r.cropStatus, sortable: true, cell: (r) => dash(t(r.cropStatus)) },
  ];
  // Excel / PDF columns in the current language (English keeps the format wording)
  const xlCols = translateCols(t, XL_COLS);
  const exportCols = xlCols.slice(1).map((c) => ({ label: c.label, value: c.value }));

  const period = [applied.from && fmtDate(applied.from), applied.to && fmtDate(applied.to)].filter(Boolean).join(" " + t("to") + " ");

  return (
    <FiPage title={t("Harvest Report")} subtitle={t("Cocoon harvest of the grainage's DFLs – filter, view and export")}>
      <FiCard>
        <div className="fi-filters">
          <div><div className="fi-label">{t("From Date")}</div><Form.Control type="date" value={form.from} max={form.to || undefined} onChange={set("from")} /></div>
          <div><div className="fi-label">{t("To Date")}</div><Form.Control type="date" value={form.to} min={form.from || undefined} onChange={set("to")} /></div>
          <div><div className="fi-label">{t("CRC / Direct")}</div>
            <Form.Select value={form.unit} onChange={set("unit")}><option value="">{t("All")}</option>{options.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Form.Select></div>
          <div><div className="fi-label">{t("TSC")}</div>
            <Form.Select value={form.tsc} onChange={set("tsc")}><option value="">{t("All")}</option>{options.tscs.map((x) => <option key={x}>{x}</option>)}</Form.Select></div>
          <div><div className="fi-label">{t("Gramapanchayath")}</div>
            <Form.Select value={form.gp} onChange={set("gp")}><option value="">{t("All")}</option>{options.gps.map((x) => <option key={x}>{x}</option>)}</Form.Select></div>
          <div className="d-flex gap-2">
            <Button className="fi-btn" onClick={applyFilter}><Icon name="filter" /> {t("Filter")}</Button>
            <Button className="fi-btn fi-btn-soft" title={t("Clear")} onClick={() => { const f = { ...EMPTY_FILTER }; setForm(f); setApplied(f); }}><Icon name="reload" /></Button>
          </div>
        </div>
      </FiCard>

      <FiCard>
        <FiTable columns={columns} data={rows} exportCols={exportCols} fileName="harvest-report" title={title} showCopy={false}
          subtitle={[s.grainage?.name, period].filter(Boolean).join(" · ")}
          onExcel={(list) => exportReportExcel(title, t(REPORT_NAME), xlCols, list)}
          onPdf={(list, sub) => downloadReportPdf(title, sub, exportCols, list, xlCols[0].label)}
          toolbarRight={<div style={{ minWidth: 240 }}><SearchBox value={q} onChange={setQ} placeholder={t("Search")} /></div>}
          empty={t("No harvest for the selected filters")} emptyIcon="coins" />
      </FiCard>
    </FiPage>
  );
}

export default FiHarvestReport;
