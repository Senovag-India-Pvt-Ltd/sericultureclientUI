// TSC – Assigned DFLs: DFLs that grainages issued (Sale/Disposal of DFLs) to
// farmers of the logged-in user's TSC, with each crop followed until harvest.
// Read-only: the grainage that sold the DFLs owns the entries.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Card, Form, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import api from "../../services/auth/api";
import { loadTscOverview, cropRecords, unitName, fmtDate, dflsStatus, downloadReportPdf, CROP_CLOSE_DAYS } from "./fiData";
import { FI_CSS, FiCard, StatCard, Pill, SearchBox, FiTable, farmerInfoColumns, farmerInfoExport, fiToast, exportReportExcel, translateCols } from "./fiUi";
import { DaysBadge, HarvestBadge, StageProgress, dayText } from "./FiAssignedDfls";

const baseURLMasterData = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;

const REPORT_NAME = "Assigned DFLs Report";
const DFLS_TYPES = ["Acid Treated", "Hibernated"];
const DIRECT = "__direct__";
const unitOf = (r) => (r.indent.direct ? "" : unitName(r.indent));
const EMPTY_FILTER = { from: "", to: "", unit: "", grainage: "", gp: "", village: "", dflsType: "" };

// Excel / PDF download in the department's "Assigned DFLS Report" format (same as the
// grainage Assigned DFLs Report), plus the crop status this TSC screen follows.
const XL_COLS = [
  { label: "S No.", width: 6.75, value: (r) => r.__sno, num: true },
  { label: "Farmer Id", width: 13.5, value: (r) => r.farmer.farmerNumber },
  { label: "FID Number", width: 21.6, value: (r) => r.farmer.fruitsId },
  { label: "Farmer Name", width: 32.4, value: (r) => [r.farmer.name, r.farmer.fatherName].filter(Boolean).join("/") },
  { label: "Farmer Mobile", width: 17.55, value: (r) => r.farmer.mobile },
  { label: "Farmer Address", width: 25.65, value: (r) => r.farmer.address || r.farmer.village },
  { label: "Village", width: 18, value: (r) => r.farmer.village },
  { label: "Gramapanchayath", width: 20.25, value: (r) => r.farmer.hobli },
  { label: "No of Dfls Ordered", width: 20, value: (r) => (r.indent.direct ? null : r.indent.dflsOrdered), num: true },
  { label: "No of Sheets Ordered", width: 20, value: (r) => (r.indent.direct ? null : r.indent.sheetsOrdered), num: true },
  { label: "No of Dfls Assigned", width: 20, value: (r) => r.a.dflsAssigned, num: true },
  { label: "No of Sheets Assigned", width: 20, value: (r) => r.a.sheetsAssigned, num: true },
  { label: "Grainage", width: 18, value: (r) => r.a.grainageName },
  { label: "CRC / Direct", width: 39.15, value: (r) => unitOf(r) },
  { label: "Indent ID", width: 16, value: (r) => r.indent.indentNo },
  { label: "Indent Date", width: 14.85, value: (r) => (r.indent.direct || !r.indent.indentDate ? "" : fmtDate(r.indent.indentDate)) },
  { label: "Dfls Assigned Date", width: 18, value: (r) => fmtDate(r.a.assignDate) },
  { label: "Lot No", width: 10, value: (r) => r.a.lotNumber },
  { label: "DFLS Type", width: 14, value: (r) => r.a.dflsType, tr: true },
  { label: "Laid On Date / R/On", width: 20, value: (r) => fmtDate(r.a.laidOnDate) },
  { label: "Hatching Date", width: 14.85, value: (r) => fmtDate(r.a.hatchingDate) },
  { label: "Dispatch Date", width: 14.85, value: (r) => fmtDate(r.a.releaseDate) },
  { label: "No of Days", width: 11, value: (r) => r.day, num: true },
  { label: "DFLs Status", width: 22, value: (r) => dflsStatus(r), tr: true },
];

function FiTscAssignedDfls() {
  const { t } = useTranslation();
  const [data, setData] = useState({ status: "loading" });
  const [pickedTsc, setPickedTsc] = useState("");
  const [tscList, setTscList] = useState([]);
  const [tab, setTab] = useState("running");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(EMPTY_FILTER);
  const [applied, setApplied] = useState(EMPTY_FILTER);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const clearFilter = () => { setForm(EMPTY_FILTER); setApplied(EMPTY_FILTER); };

  const [days, setDays] = useState(undefined); // undefined = default 12 months
  const load = useCallback(async (tscId, nDays) => {
    setData((d) => ({ ...d, status: "loading" }));
    setData(await loadTscOverview(tscId, nDays));
  }, []);
  useEffect(() => { load(); }, [load]);

  // users with no TSC of their own (admin / reports) choose one
  useEffect(() => {
    if (!data.canPickTsc || tscList.length) return;
    api.get(baseURLMasterData + "tscMaster/get-all")
      .then((r) => setTscList((r.data?.content?.tscMaster || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name)))))
      .catch(() => setTscList([]));
  }, [data.canPickTsc, tscList.length]);
  const pickTsc = (id) => { setPickedTsc(id); clearFilter(); setDays(undefined); if (id) load(id); };

  const recs = useMemo(() => (data.status === "ready" ? cropRecords(data) : []), [data]);
  const groups = useMemo(() => ({
    running: recs.filter((r) => !r.discarded && !r.harvest && !r.failed && !r.closed),
    harvested: recs.filter((r) => !r.discarded && r.harvest),
    failed: recs.filter((r) => !r.discarded && r.failed && !r.harvest),
    closed: recs.filter((r) => !r.discarded && r.closed),
    discarded: recs.filter((r) => r.discarded),
  }), [recs]);

  // filter choices come from every DFL issue of the TSC, so they stay the same across tabs
  const options = useMemo(() => {
    const uniq = (list) => [...new Set(list.filter(Boolean))].sort((a, b) => a.localeCompare(b));
    return {
      units: uniq(recs.map(unitOf)),
      hasDirect: recs.some((r) => r.indent.direct),
      grainages: uniq(recs.map((r) => r.a.grainageName)),
      gps: uniq(recs.map((r) => r.farmer.hobli)),
      villages: uniq(recs.filter((r) => !form.gp || r.farmer.hobli === form.gp).map((r) => r.farmer.village)),
    };
  }, [recs, form.gp]);
  const match = (r) => {
    const f = applied;
    const d = r.a.assignDate || "";
    if (f.from && d < f.from) return false;
    if (f.to && d > f.to) return false;
    if (f.unit === DIRECT ? !r.indent.direct : f.unit && unitOf(r) !== f.unit) return false;
    if (f.grainage && r.a.grainageName !== f.grainage) return false;
    if (f.gp && r.farmer.hobli !== f.gp) return false;
    if (f.village && r.farmer.village !== f.village) return false;
    if (f.dflsType && r.a.dflsType !== f.dflsType) return false;
    return true;
  };
  const counts = Object.fromEntries(Object.entries(groups).map(([k, list]) => [k, list.filter(match)]));
  const rows = counts[tab].filter((r) => {
    const k = q.trim().toLowerCase();
    return !k || [r.farmer.name, r.farmer.fruitsId, r.farmer.farmerNumber, r.farmer.mobile, r.a.lotNumber, r.indent.indentNo].some((v) => (v || "").toLowerCase().includes(k));
  }).sort((a, b) => (a.a.hatchingDate < b.a.hatchingDate ? 1 : -1));
  const applyFilter = () => {
    if (form.from && form.to && form.from > form.to) { fiToast(t("From Date cannot be after To Date"), "error"); return; }
    setApplied(form);
    // Every Filter click reloads from the server (fresh data). The default window is
    // the last 12 months; a From Date before that loads back to it (max 10 years).
    let nDays;
    if (form.from) {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const back = Math.ceil((today - new Date(form.from + "T00:00:00")) / 86400000) + 1;
      if (back > 365) nDays = Math.min(back, 3650);
    }
    setDays(nDays);
    load(pickedTsc, nDays);
  };
  const filterOn = Object.values(applied).some(Boolean);
  const totalDfls = (list) => list.reduce((n, r) => n + r.a.dflsAssigned, 0).toLocaleString("en-IN");

  // every row is this TSC, so its column is left out
  const farmerCols = farmerInfoColumns(t, (r) => r.farmer).filter((c) => c.name !== t("TSC"));
  const columns = [
    { name: t("No of Days"), minWidth: "105px", selector: (r) => r.day, sortable: true, cell: (r) => <DaysBadge day={r.day} t={t} /> },
    { name: t("Harvest"), minWidth: "140px", cell: (r) => <HarvestBadge r={r} t={t} /> },
    ...farmerCols,
    { name: t("Grainage"), minWidth: "180px", selector: (r) => r.a.grainageName, sortable: true, cell: (r) => r.a.grainageName || "–" },
    { name: t("Indent ID"), minWidth: "140px", selector: (r) => r.indent.indentNo, sortable: true, cell: (r) => <div><b style={{ whiteSpace: "nowrap" }}>{r.indent.indentNo}</b>{!r.indent.direct && <div className="fi-farmer-sub">{unitName(r.indent)}</div>}</div> },
    { name: t("No of DFLs Assigned"), minWidth: "120px", selector: (r) => r.a.dflsAssigned, sortable: true, cell: (r) => <b>{r.a.dflsAssigned}</b> },
    { name: t("No of Sheets"), minWidth: "100px", cell: (r) => r.a.sheetsAssigned ?? (r.a.eggSheetNumbers || "–") },
    { name: t("DFLs Assign Date"), minWidth: "125px", selector: (r) => r.a.assignDate, sortable: true, cell: (r) => fmtDate(r.a.assignDate) },
    { name: t("Lot No"), minWidth: "110px", selector: (r) => r.a.lotNumber, sortable: true, cell: (r) => <div><b>{r.a.lotNumber || "–"}</b>{r.a.race && <div className="fi-farmer-sub">{r.a.race}</div>}</div> },
    { name: t("Laid on Date"), minWidth: "120px", cell: (r) => fmtDate(r.a.laidOnDate) },
    { name: t("Hatching Date"), minWidth: "130px", selector: (r) => r.a.hatchingDate, sortable: true, cell: (r) => <div><div>{fmtDate(r.a.hatchingDate)}</div><div className="small">{dayText(r.day, t)}</div></div> },
    { name: t("Dispatch Date"), minWidth: "120px", cell: (r) => fmtDate(r.a.releaseDate) },
    { name: t("Last Inspection"), minWidth: "150px", cell: (r) => (r.lastInspection ? <div><div>{fmtDate(r.lastInspection.date)}</div><div className="fi-farmer-sub">{r.lastInspection.cropStatus || r.lastInspection.moult || ""}</div></div> : "–") },
    { name: t("DFLs Status"), minWidth: "190px", cell: (r) => (r.discarded ? <Pill color="grey">{t("Discarded")}</Pill> : r.harvest || r.failed || r.closed ? <Pill color={r.harvest ? "green" : r.failed ? "red" : "grey"}>{t(dflsStatus(r))}</Pill> : <div><div className="fw-semibold small">{t(dflsStatus(r))}</div><StageProgress r={r} /></div>) },
  ];

  const exportCols = [
    { label: "No of Days", value: (r) => r.day }, { label: "DFLs Status", value: (r) => dflsStatus(r) },
    ...farmerInfoExport((r) => r.farmer).filter((c) => c.label !== "TSC"),
    { label: "Grainage", value: (r) => r.a.grainageName }, { label: "Indent ID", value: (r) => r.indent.indentNo },
    { label: "No of DFLs Assigned", value: (r) => r.a.dflsAssigned }, { label: "No of Sheets", value: (r) => r.a.sheetsAssigned ?? r.a.eggSheetNumbers },
    { label: "DFLs Assign Date", value: (r) => fmtDate(r.a.assignDate) }, { label: "Lot No", value: (r) => r.a.lotNumber }, { label: "Race", value: (r) => r.a.race },
    { label: "Laid on Date", value: (r) => fmtDate(r.a.laidOnDate) }, { label: "Hatching Date", value: (r) => fmtDate(r.a.hatchingDate) },
    { label: "Dispatch Date", value: (r) => fmtDate(r.a.releaseDate) },
    { label: "Last Inspection", value: (r) => (r.lastInspection ? `${fmtDate(r.lastInspection.date)} ${r.lastInspection.cropStatus || ""}`.trim() : "") },
  ];

  const TABS = [
    ["running", t("Not Harvested"), "layers", "#c43257"],
    ["harvested", t("Harvested"), "coins", "#15803d"],
    ["failed", t("Crop Failed"), "alert-circle", "#b45309"],
    ["closed", t("Closed"), "check", "#94a3b8"],
    ["discarded", t("Discarded"), "trash", "#64748b"],
  ];
  const tabLabel = TABS.find((x) => x[0] === tab)[1];
  const tscName = data.tsc?.name || "";
  const reportTitle = [tscName && `TSC ${tscName}`, t(REPORT_NAME), `(${tabLabel})`].filter(Boolean).join(" ");
  const xlCols = translateCols(t, XL_COLS);
  const reportCols = xlCols.slice(1).map((c) => ({ label: c.label, value: c.value }));
  const period = [applied.from && fmtDate(applied.from), applied.to && fmtDate(applied.to)].filter(Boolean).join(" " + t("to") + " ");

  const tscPicker = data.canPickTsc && (
    <Form.Select style={{ minWidth: 220 }} value={pickedTsc} onChange={(e) => pickTsc(e.target.value)} aria-label="TSC">
      <option value="">{t("Select TSC")}</option>
      {tscList.map((x) => <option key={x.tscMasterId} value={x.tscMasterId}>{x.name}</option>)}
    </Form.Select>
  );

  return (
    <Layout title={t("TSC – Assigned DFLs")}>
      <style>{FI_CSS}</style>
      <div className="fi-page">
        <Block.Head>
          <div className="fi-header">
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                <span className="fi-chip-light"><Icon name="building" /> TSC: {tscName || "–"}</span>
                <span className="fi-chip-light"><Icon name="calendar" /> {new Date().toLocaleDateString("en-GB")}</span>
              </div>
              <h2>{t("Assigned DFLs")}</h2>
              <p>{t("DFLs issued by grainages to farmers of your TSC – follow each crop until harvest")}</p>
            </div>
            <div className="d-flex gap-2 flex-wrap align-items-center">
              {tscPicker}
              {data.status === "ready" && <Button className="fi-btn fi-btn-white" onClick={() => load(pickedTsc, days)}><Icon name="reload" /> {t("Refresh")}</Button>}
            </div>
          </div>
        </Block.Head>

        {data.status === "loading" ? (
          <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />{t("Loading assigned DFLs…")}</div>
        ) : data.status === "error" ? (
          <Card className="fi-card"><Card.Body className="text-center py-5">
            <Icon name="alert-circle" className="text-danger" style={{ fontSize: "2rem" }} />
            <div className="fw-bold mt-2">{data.error}</div>
            <div className="text-muted small mb-3">
              {data.canPickTsc ? t("Select a TSC above to see its assigned DFLs.") : t("This screen shows DFLs for the TSC linked to your login.")}
            </div>
            {!data.canPickTsc && <Button className="fi-btn fi-btn-soft" onClick={() => load(pickedTsc)}><Icon name="reload" /> {t("Try again")}</Button>}
          </Card.Body></Card>
        ) : (
          <>
            <div className="fi-stats">
              {TABS.map(([k, label, icon, color]) => (
                <StatCard key={k} icon={icon} color={color} label={label} value={counts[k].length} sub={`${totalDfls(counts[k])} DFLs`} selected={tab === k} onClick={() => setTab(k)} />
              ))}
            </div>
            <FiCard
              title={<div className="fi-tabs">{TABS.map(([k, label]) => <button type="button" key={k} className={`fi-tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{label} <span className="fi-tab-count">{counts[k].length}</span></button>)}</div>}
            >
              <div className="fi-filters mb-3">
                <div><div className="fi-label">{t("From Date")}</div><Form.Control type="date" value={form.from} max={form.to || undefined} onChange={set("from")} /></div>
                <div><div className="fi-label">{t("To Date")}</div><Form.Control type="date" value={form.to} onChange={set("to")} /></div>
                <div><div className="fi-label">{t("CRC / Direct")}</div>
                  <Form.Select value={form.unit} onChange={set("unit")}><option value="">{t("All")}</option>{options.hasDirect && <option value={DIRECT}>{t("Direct sale")}</option>}{options.units.map((x) => <option key={x}>{x}</option>)}</Form.Select></div>
                <div><div className="fi-label">{t("Grainage")}</div>
                  <Form.Select value={form.grainage} onChange={set("grainage")}><option value="">{t("All Grainages")}</option>{options.grainages.map((x) => <option key={x}>{x}</option>)}</Form.Select></div>
                <div><div className="fi-label">{t("Gramapanchayath")}</div>
                  <Form.Select value={form.gp} onChange={(e) => setForm({ ...form, gp: e.target.value, village: "" })}><option value="">{t("All")}</option>{options.gps.map((x) => <option key={x}>{x}</option>)}</Form.Select></div>
                <div><div className="fi-label">{t("Village")}</div>
                  <Form.Select value={form.village} onChange={set("village")}><option value="">{t("All Villages")}</option>{options.villages.map((x) => <option key={x}>{x}</option>)}</Form.Select></div>
                <div><div className="fi-label">{t("DFLS Type")}</div>
                  <Form.Select value={form.dflsType} onChange={set("dflsType")}><option value="">{t("All")}</option>{DFLS_TYPES.map((x) => <option key={x} value={x}>{t(x)}</option>)}</Form.Select></div>
                <div className="d-flex gap-2 align-items-end">
                  <Button className="fi-btn" onClick={applyFilter}><Icon name="filter" /> {t("Filter")}</Button>
                  <Button className="fi-btn fi-btn-soft" title={t("Clear")} onClick={() => { clearFilter(); setDays(undefined); load(pickedTsc); }}><Icon name="reload" /></Button>
                </div>
              </div>
              {tab === "closed" && <div className="text-muted small mb-2"><Icon name="info" /> {t("No harvest, failure or seed market record")} {CROP_CLOSE_DAYS} {t("days after hatching.")}</div>}
              <div className="text-muted small mb-2"><Icon name="info" /> {days ? t("DFLs issued since") : t("DFLs issued in the last 12 months")} ({t("from")} {fmtDate(data.fromDate)}) · {t("All-time")}: {data.totals.dfls.toLocaleString("en-IN")} DFLs, {data.totals.farmers.toLocaleString("en-IN")} {t("farmers")}</div>
              <FiTable key={tab} columns={columns} data={rows} exportCols={exportCols} fileName={`tsc-assigned-dfls-${tab}`}
                title={reportTitle} subtitle={[`TSC: ${tscName}`, period || new Date().toLocaleDateString("en-GB")].filter(Boolean).join(" · ")}
                onExcel={(list) => exportReportExcel(reportTitle, t(REPORT_NAME), xlCols, list)}
                onPdf={(list, sub) => downloadReportPdf(reportTitle, sub, reportCols, list, xlCols[0].label)}
                toolbarRight={<div style={{ minWidth: 260 }}><SearchBox value={q} onChange={setQ} placeholder={t("Farmer, FRUITS ID, mobile, lot, indent ID…")} /></div>}
                empty={filterOn ? t("No assigned DFLs for the selected filters") : t("No DFLs assigned to this TSC here")} emptyIcon="package" />
            </FiCard>
          </>
        )}
      </div>
    </Layout>
  );
}

export default FiTscAssignedDfls;
