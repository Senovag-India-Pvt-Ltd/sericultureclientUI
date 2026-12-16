// TG-009: bring MGNREGA plantation / nursery progress into DOS from the MGNREGA portal export (Excel template).
import { useEffect, useState } from "react";
import { Card, Form, Row, Col, Button } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import { Icon } from "../../../components";
import DataTable from "../../../components/AppDataTable";
import api from "../../../services/auth/api";
import {
  baseURLTargetSetting, showError, formatDate, formatDateTime, useFinancialYears, useDistricts, tcStyles,
} from "./tcShared";

const num = (v, d = 3) => (v === null || v === undefined ? "-" : Number(v).toLocaleString("en-IN", { maximumFractionDigits: d }));

function MgnregaProgress() {
  const { t } = useTranslation();
  const { years, defaultYear } = useFinancialYears();
  const districts = useDistricts();

  const [filter, setFilter] = useState({ financialYearMasterId: "", districtId: "", workCategory: "", search: "" });
  const [summary, setSummary] = useState([]);
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (defaultYear) {
      setFilter((f) => ({ ...f, financialYearMasterId: f.financialYearMasterId || defaultYear }));
    }
  }, [defaultYear]);

  useEffect(() => { search(0, size); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [filter.financialYearMasterId]);

  const query = (extra = {}) => {
    const params = new URLSearchParams(extra);
    Object.entries(filter).forEach(([k, v]) => v && params.append(k, v));
    return params.toString();
  };

  const search = (p = page, s = size) => {
    setLoading(true);
    const { search: _s, ...summaryFilter } = filter;
    const sp = new URLSearchParams();
    Object.entries(summaryFilter).forEach(([k, v]) => v && sp.append(k, v));
    api.get(baseURLTargetSetting + `mgnrega/progress/summary?${sp.toString()}`)
      .then((r) => setSummary(r.data.content || [])).catch(() => setSummary([]));
    api.get(baseURLTargetSetting + `mgnrega/progress/list?${query({ pageNumber: p, size: s })}`)
      .then((r) => { setList(r.data.content.progress || []); setTotal(r.data.content.totalRecords || 0); })
      .catch(() => { setList([]); setTotal(0); })
      .finally(() => setLoading(false));
  };

  // ---- portal feed (automatic sync) ----
  const [feed, setFeed] = useState(null);
  const [feedLog, setFeedLog] = useState([]);
  const [syncing, setSyncing] = useState(false);

  const loadFeed = () => {
    api.get(baseURLTargetSetting + `mgnrega/progress/feed-config`)
      .then((r) => setFeed(r.data.content)).catch(() => setFeed(null));
    api.get(baseURLTargetSetting + `mgnrega/progress/sync-log?limit=10`)
      .then((r) => setFeedLog(r.data.content || [])).catch(() => setFeedLog([]));
  };

  useEffect(() => { loadFeed(); }, []);

  const syncNow = () => {
    if (!filter.financialYearMasterId) return showError("Select the financial year under Progress in DOS.");
    setSyncing(true);
    api.post(baseURLTargetSetting + `mgnrega/progress/sync?financialYearMasterId=${filter.financialYearMasterId}`)
      .then((r) => {
        const res = r.data.content;
        Swal.fire({
          icon: res.status === "SUCCESS" ? "success" : "warning",
          title: `Portal sync ${res.status}`,
          html: `Rows: ${res.totalRows}<br>Added: ${res.inserted}<br>Updated: ${res.updated}<br>Rejected: ${res.rejected}`,
        });
        search(0, size);
      })
      .catch((e) => showError(e, "Sync failed"))
      .finally(() => { setSyncing(false); loadFeed(); });
  };

  const undoBatch = (batchId) =>
    Swal.fire({ icon: "warning", title: "Remove this upload?", text: "All rows added or updated by this upload will be removed.", showCancelButton: true, confirmButtonText: "Remove" })
      .then((res) => res.isConfirmed &&
        api.post(baseURLTargetSetting + `mgnrega/progress/delete-batch/${batchId}`)
          .then((r) => { Swal.fire({ icon: "success", title: `${r.data.content.deleted} rows removed` }); search(0, size); })
          .catch((e) => showError(e, "Not removed")));

  const columns = [
    { name: t("As On"), selector: (r) => formatDate(r.progressAsOn), minWidth: "100px" },
    { name: t("District / Taluk"), cell: (r) => `${r.districtName}${r.talukName ? " / " + r.talukName : ""}`, minWidth: "150px", wrap: true },
    { name: t("GP / Village"), cell: (r) => `${r.gramPanchayat || "-"} / ${r.villageName || "-"}`, minWidth: "150px", wrap: true },
    { name: t("Work"), cell: (r) => <div><b>{r.workCode}</b><br />{r.workName}</div>, minWidth: "220px", wrap: true },
    { name: t("Category"), selector: (r) => r.workCategory, minWidth: "110px" },
    { name: t("Beneficiary / Job Card"), cell: (r) => <div>{r.beneficiaryName || "-"}<br /><small>{r.jobCardNumber}</small></div>, minWidth: "170px", wrap: true },
    { name: t("Area (Ac)"), selector: (r) => num(r.areaAcres), right: true },
    { name: t("Plants"), selector: (r) => num(r.plantsCount, 0), right: true },
    { name: t("Persondays"), selector: (r) => num(r.persondays, 0), right: true },
    { name: t("Expenditure (Rs)"), selector: (r) => num(r.expenditure, 2), right: true, minWidth: "130px" },
    { name: t("Status"), selector: (r) => r.workStatus || "-" },
    { name: t("Uploaded"), cell: (r) => <div><small>{r.uploadedBy}<br />{formatDateTime(r.uploadedDate)}</small></div>, minWidth: "140px" },
  ];

  const totals = summary.reduce(
    (a, s) => ({
      works: a.works + (s.works || 0), areaAcres: a.areaAcres + Number(s.areaAcres || 0), plantsCount: a.plantsCount + Number(s.plantsCount || 0),
      persondays: a.persondays + Number(s.persondays || 0), expenditure: a.expenditure + Number(s.expenditure || 0),
    }),
    { works: 0, areaAcres: 0, plantsCount: 0, persondays: 0, expenditure: 0 }
  );

  return (
    <Layout title={t("MGNREGA Progress")}>
      <style>{tcStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
          <Block.Title tag="h2" className="sh-page-title">{t("MGNREGA Plantation / Nursery Progress")}</Block.Title>
          <div className="sh-page-sub">{t("MGNREGA mulberry plantation and nursery work progress, received from the MGNREGA portal.")}</div>
        </div>
      </Block.Head>

      <Block className="mt-n4 sh-form-wrap">
        <Card>
          <Card.Header className="sh-section-header"><Icon name="reload" /><span>{t("MGNREGA Portal Feed (automatic)")}</span></Card.Header>
          <Card.Body>
            {feed && !feed.configured && (
              <div className="alert alert-warning py-2 mb-3">
                {t("The automatic feed from the MGNREGA portal is not switched on yet. It needs the portal API details from NIC. Progress will appear below once the feed is switched on.")}
              </div>
            )}
            {feed && feed.configured && (
              <div className="d-flex align-items-center gap-3 flex-wrap mb-3">
                <span className="tc-badge tc-badge-open">{t("Feed on")}</span>
                <span>{t("Source")}: <b>{feed.source}</b> ({feed.format})</span>
                <span>{t("Schedule")}: <code>{feed.schedule}</code></span>
                {feed.canSync && (
                  <Button size="sm" className="sh-cta-btn-solid" disabled={syncing || feed.running} onClick={syncNow}>
                    {syncing || feed.running ? t("Syncing...") : t("Sync now")}
                  </Button>
                )}
                <small className="text-muted">{t("Sync uses the financial year selected in Progress in DOS.")}</small>
              </div>
            )}
            <div className="tc-scroll">
              <table className="tc-table">
                <thead>
                  <tr><th>{t("Started")}</th><th>{t("FY")}</th><th>{t("Status")}</th><th className="num">{t("Rows")}</th><th className="num">{t("Added")}</th>
                    <th className="num">{t("Updated")}</th><th className="num">{t("Rejected")}</th><th>{t("By")}</th><th>{t("Message")}</th><th></th></tr>
                </thead>
                <tbody>
                  {feedLog.length === 0 && <tr><td colSpan={10} className="text-center">{t("No portal sync has run yet.")}</td></tr>}
                  {feedLog.map((l) => (
                    <tr key={l.id}>
                      <td>{formatDateTime(l.startedAt)}</td><td>{l.financialYear}</td>
                      <td><span className={`tc-badge ${l.status === "SUCCESS" ? "tc-badge-open" : l.status === "FAILED" ? "tc-badge-frozen" : "tc-badge-window"}`}>{l.status}</span></td>
                      <td className="num">{l.totalRows ?? "-"}</td><td className="num">{l.inserted ?? "-"}</td><td className="num">{l.updated ?? "-"}</td>
                      <td className="num">{l.rejected ?? "-"}</td><td>{l.triggeredBy}</td><td style={{ maxWidth: 280 }}>{l.message || "-"}</td>
                      <td>
                        {feed && feed.canSync && (l.inserted > 0 || l.updated > 0) && (
                          <Button size="sm" variant="outline-danger" onClick={() => undoBatch(l.importBatchId)}>{t("Undo")}</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card.Body>
        </Card>

        <Card>
          <Card.Header className="sh-section-header"><Icon name="bar-chart" /><span>{t("Progress in DOS")}</span></Card.Header>
          <Card.Body>
            <Row className="g-2 align-items-end mb-3">
              <Col md={2}>
                <Form.Label>{t("Financial Year")}</Form.Label>
                <Form.Select value={filter.financialYearMasterId} onChange={(e) => setFilter({ ...filter, financialYearMasterId: e.target.value })}>
                  <option value="">{t("All")}</option>
                  {years.map((y) => <option key={y.financialYearMasterId} value={y.financialYearMasterId}>{y.financialYear}</option>)}
                </Form.Select>
              </Col>
              <Col md={3}>
                <Form.Label>{t("District")}</Form.Label>
                <Form.Select value={filter.districtId} onChange={(e) => setFilter({ ...filter, districtId: e.target.value })}>
                  <option value="">{t("All")}</option>
                  {districts.map((d) => <option key={d.districtId} value={d.districtId}>{d.districtName}</option>)}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Label>{t("Category")}</Form.Label>
                <Form.Select value={filter.workCategory} onChange={(e) => setFilter({ ...filter, workCategory: e.target.value })}>
                  <option value="">{t("All")}</option>
                  <option value="PLANTATION">{t("Plantation")}</option>
                  <option value="NURSERY">{t("Nursery")}</option>
                </Form.Select>
              </Col>
              <Col md={3}>
                <Form.Label>{t("Search")}</Form.Label>
                <Form.Control value={filter.search} placeholder={t("Work code, name, beneficiary, job card, village")}
                  onChange={(e) => setFilter({ ...filter, search: e.target.value })}
                  onKeyDown={(e) => { if (e.key === "Enter") { setPage(0); search(0, size); } }} />
              </Col>
              <Col md={2} className="d-flex gap-2">
                <Button className="sh-cta-btn-solid" onClick={() => { setPage(0); search(0, size); }}>{t("Search")}</Button>
                <Button variant="secondary" onClick={() => setFilter({ financialYearMasterId: defaultYear || "", districtId: "", workCategory: "", search: "" })}>{t("Clear")}</Button>
              </Col>
            </Row>

            <h6 className="mb-2">{t("Summary (latest figures per work)")}</h6>
            <div className="tc-scroll mb-4">
              <table className="tc-table">
                <thead>
                  <tr><th>{t("District")}</th><th>{t("Category")}</th><th className="num">{t("Works")}</th><th className="num">{t("Area (Acres)")}</th>
                    <th className="num">{t("Plants / Saplings")}</th><th className="num">{t("Persondays")}</th><th className="num">{t("Expenditure (Rs)")}</th><th>{t("Latest As On")}</th></tr>
                </thead>
                <tbody>
                  {summary.length === 0 && <tr><td colSpan={8} className="text-center">{t("There are no records to display")}</td></tr>}
                  {summary.map((s, i) => (
                    <tr key={i}>
                      <td>{s.districtName}</td><td>{s.workCategory}</td><td className="num">{s.works}</td><td className="num">{num(s.areaAcres)}</td>
                      <td className="num">{num(s.plantsCount, 0)}</td><td className="num">{num(s.persondays, 0)}</td><td className="num">{num(s.expenditure, 2)}</td>
                      <td>{formatDate(s.latestProgressAsOn)}</td>
                    </tr>
                  ))}
                  {summary.length > 1 && (
                    <tr style={{ fontWeight: 600, background: "#f8fafc" }}>
                      <td colSpan={2}>{t("Total")}</td><td className="num">{totals.works}</td><td className="num">{num(totals.areaAcres)}</td>
                      <td className="num">{num(totals.plantsCount, 0)}</td><td className="num">{num(totals.persondays, 0)}</td><td className="num">{num(totals.expenditure, 2)}</td><td></td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <DataTable columns={columns} data={list} progressPending={loading} pagination paginationServer
              paginationTotalRows={total} paginationPerPage={size}
              onChangePage={(p) => { setPage(p - 1); search(p - 1, size); }}
              onChangeRowsPerPage={(s) => { setSize(s); setPage(0); search(0, s); }}
              highlightOnHover dense />
          </Card.Body>
        </Card>
      </Block>
    </Layout>
  );
}

export default MgnregaProgress;
