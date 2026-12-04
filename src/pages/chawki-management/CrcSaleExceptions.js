import { useCallback, useEffect, useState } from "react";
import { Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import api from "../../services/auth/api";
import CrcExceptionDetail from "../../components/crc-exception/CrcExceptionDetail";
import {
  CRC_EXCEPTION_BASE, RULES, STATUSES, crcStyles, dmy, dmyTime, ruleLabel, swalClasses,
} from "../../components/crc-exception/crcExceptionUi";
import { refreshCrcSaleExceptionAlert } from "../../layout/default/Header/CrcSaleExceptionAlert";

// SV-019: CRC Sale Exceptions - inconsistent CRC (Chawki Rearing Centre) sale records flagged on save, with who was
// alerted and the review trail. Officials see the exceptions addressed to them; state-level users see all and may
// re-scan saved sales.

const PAGE_SIZE = 25;
const EMPTY = { status: "LIVE", ruleCode: "", severity: "", text: "", fromDate: "", toDate: "", chowkiId: "" };

const pageStyles = `
  .crs-head { padding:20px 24px; background:linear-gradient(90deg,#1e67a8 0%,#2b7ac0 60%,#3b8dd6 100%); border-radius:12px;
              box-shadow:0 6px 18px rgba(30,103,168,.22); margin-bottom:22px; }
  .crs-head h2 { color:#fff !important; font-weight:700; margin:0 0 4px; }
  .crs-head p { color:#dceafa; margin:0; font-size:.86rem; }
  .crs-head .btn { white-space:nowrap; }
  .crs-wrap { background:#eef2f8; border-radius:14px; padding:18px; }
  .crs-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin-bottom:16px; }
  .crs-stat { background:#fff; border-radius:12px; padding:12px 14px; border:1px solid #e3eaf3; cursor:pointer; text-align:left;
              transition:transform .15s, box-shadow .15s; }
  .crs-stat:hover, .crs-stat.on { transform:translateY(-1px); box-shadow:0 6px 16px rgba(30,103,168,.15); }
  .crs-stat.on { border-color:#3b8dd6; }
  .crs-stat .n { font-size:1.5rem; font-weight:800; line-height:1.1; }
  .crs-stat .l { font-size:.74rem; color:#6b7a8c; font-weight:700; text-transform:uppercase; letter-spacing:.3px; }
  .crs-stat.open .n { color:#b4234a; } .crs-stat.reviewed .n { color:#d99a00; } .crs-stat.closed .n { color:#4a5568; }
  .crs-stat.resolved .n { color:#18794e; } .crs-stat.high .n { color:#8f1b3b; }
  .crs-filters { background:#fff; border:1px solid #e5e9f2; border-radius:12px; padding:16px; margin-bottom:16px; }
  .crs-filters .form-label { font-size:12px; font-weight:600; color:#526484; margin-bottom:4px; }
  .crs-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:10px; color:#526484; font-size:13px; }
  .crs-bar .sp { flex:1; }
  .crs-table-card { background:#fff; border:1px solid #e3eaf3; border-radius:12px; overflow:hidden; }
  .crs-table { width:100%; font-size:.82rem; border-collapse:collapse; margin:0; }
  .crs-table th { background:#0f6cbe; color:#fff; font-weight:700; padding:9px 10px; white-space:nowrap; }
  .crs-table td { border-top:1px solid #eef2f7; padding:8px 10px; vertical-align:top; }
  .crs-table tr.live td:first-child { box-shadow:inset 3px 0 0 #b4234a; }
  .crs-table tr:hover td { background:#f7faff; }
  .crs-table .why { color:#364a63; max-width:420px; }
  .crs-table .rcpt { font-weight:800; color:#1e67a8; white-space:nowrap; }
  .crs-new { margin-left:6px; }
  .crs-pager { display:flex; justify-content:center; align-items:center; gap:10px; margin:12px 0 4px; font-size:13px; color:#526484; }
`;

const csvCell = (v) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function CrcSaleExceptions() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const initial = { ...EMPTY, chowkiId: params.get("chowkiId") || "", status: params.get("chowkiId") ? "" : "LIVE" };
  const [filters, setFilters] = useState(initial);
  const [applied, setApplied] = useState(initial);
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [openId, setOpenId] = useState(params.get("id") ? Number(params.get("id")) : null);

  const load = useCallback((f, p) => {
    setLoading(true);
    api.post(`${CRC_EXCEPTION_BASE}search`, { ...f, pageNumber: p, pageSize: PAGE_SIZE })
      .then((r) => {
        const c = r.data?.content || {};
        if (c.error) {
          Swal.fire({ icon: "warning", title: t("Not available"), text: c.error_description, buttonsStyling: false, customClass: swalClasses });
          setData({ items: [], totalItems: 0, totalPages: 0 });
        } else {
          setData(c);
        }
      })
      .catch(() => setData({ items: [], totalItems: 0, totalPages: 0 }))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => { load(applied, page); }, [applied, page, load]);

  // header alert "Open" navigates here with ?id= (also while this page is already open)
  const idParam = params.get("id");
  useEffect(() => { if (idParam) setOpenId(Number(idParam)); }, [idParam]);

  const set = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const apply = (f) => { setPage(0); setApplied({ ...f }); };
  const search = (e) => { e?.preventDefault(); apply(filters); };
  const reset = () => { setFilters(EMPTY); setParams({}); apply(EMPTY); };
  const quickStatus = (status) => { const f = { ...filters, status }; setFilters(f); apply(f); };

  const closeDetail = useCallback(() => {
    setOpenId(null);
    if (params.get("id")) { params.delete("id"); setParams(params, { replace: true }); }
  }, [params, setParams]);

  const changed = useCallback(() => { load(applied, page); refreshCrcSaleExceptionAlert(); }, [load, applied, page]);

  /** Opening an exception addressed to the official counts as acknowledging it. */
  const openException = (i) => {
    setOpenId(i.id);
    const live = i.status === "OPEN" || i.status === "REVIEWED";
    if (live && !i.acknowledgedDate && !data?.stateLevel) {
      api.post(`${CRC_EXCEPTION_BASE}acknowledge`, [i.id]).then(() => refreshCrcSaleExceptionAlert()).catch(() => {});
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const r = await api.post(`${CRC_EXCEPTION_BASE}search`, { ...applied, pageNumber: 0, pageSize: 5000 });
      const items = r.data?.content?.items || [];
      const head = ["Exception ID", "Detected", "Status", "Severity", "Rule", "Reason", "Receipt No", "FRUITS ID", "Farmer",
        "Lot (RSP)", "DFLs", "Rate per 100 DFLs", "Hatching date", "Dispatch date", "TSC", "District", "Entered by",
        "Officials alerted", "Closed on", "Closing remark"];
      const rows = items.map((i) => [i.id, dmyTime(i.detectedDate), (STATUSES[i.status] || {}).label || i.status, i.severity,
        ruleLabel(i.ruleCode, i.ruleLabel), i.detail, i.receiptNo, i.fruitsId, i.farmerName, i.lotNumberRsp, i.numbersOfDfls,
        i.ratePer100Dfls, dmy(i.hatchingDate), dmy(i.dispatchDate), i.tscName, i.districtName, i.enteredByUsername,
        i.recipients, i.closedDate ? dmyTime(i.closedDate) : "", i.closingRemark]);
      const csv = "﻿" + [head, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `crc-sale-exceptions-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      Swal.fire({ icon: "error", title: t("Export failed"), text: t("Something went wrong!"), buttonsStyling: false, customClass: swalClasses });
    } finally {
      setExporting(false);
    }
  };

  const rescan = async () => {
    const res = await Swal.fire({
      icon: "question",
      title: t("Re-check saved CRC sales?"),
      html: `<div style="text-align:left;font-size:.88rem">${t("Runs every rule again on CRC sales dispatched in the period. New exceptions are raised and alerted in e-Reshme; sales that are now correct are auto-resolved.")}</div>`
        + `<label style="display:block;text-align:left;font-size:.8rem;margin-top:12px">${t("Dispatch date from (optional)")}</label>`
        + `<input id="crs-from" type="date" class="swal2-input" style="margin:4px 0 0;width:100%">`
        + `<label style="display:flex;gap:8px;align-items:center;font-size:.82rem;margin-top:12px"><input id="crs-sms" type="checkbox"> ${t("Also send SMS for new exceptions")}</label>`,
      showCancelButton: true,
      confirmButtonText: t("Re-check"),
      cancelButtonText: t("Cancel"),
      buttonsStyling: false,
      customClass: swalClasses,
      preConfirm: () => ({ fromDate: document.getElementById("crs-from").value, sendSms: document.getElementById("crs-sms").checked }),
    });
    if (!res.isConfirmed) return;
    setScanning(true);
    try {
      const r = await api.post(`${CRC_EXCEPTION_BASE}scan`, res.value);
      const c = r.data?.content || {};
      if (c.error) {
        Swal.fire({ icon: "warning", title: t("Not allowed"), text: c.error_description, buttonsStyling: false, customClass: swalClasses });
      } else {
        Swal.fire({ icon: "success", title: t("Re-check finished"), buttonsStyling: false, customClass: swalClasses,
          html: `${t("Sales checked")}: <b>${c.salesChecked}</b><br/>${t("New exceptions")}: <b>${c.exceptionsCreated}</b><br/>`
            + `${t("Auto-resolved")}: <b>${c.exceptionsResolved}</b>${c.errors ? `<br/>${t("Errors")}: <b>${c.errors}</b>` : ""}` });
        changed();
      }
    } catch {
      Swal.fire({ icon: "error", title: t("Re-check failed"), text: t("Something went wrong!"), buttonsStyling: false, customClass: swalClasses });
    } finally {
      setScanning(false);
    }
  };

  const items = data?.items || [];
  const total = data?.totalItems || 0;
  const pages = data?.totalPages || 0;
  const stat = (key, label, tone, value) => (
    <button type="button" className={`crs-stat ${tone} ${applied.status === key ? "on" : ""}`} onClick={() => quickStatus(key)}>
      <div className="n">{value ?? "-"}</div><div className="l">{t(label)}</div>
    </button>
  );

  return (
    <Layout title={t("CRC Sale Exceptions")}>
      <style>{crcStyles + pageStyles}</style>
      <Block.Head>
        <div className="crs-head d-flex flex-wrap align-items-center gap-3 w-100">
          <div className="flex-grow-1">
            <h2>{t("CRC Sale Exceptions")}</h2>
            <p>{t("CRC sale records that failed a consistency check, the officials alerted and the review trail.")}</p>
          </div>
          {data?.stateLevel && (
            <Button variant="light" disabled={scanning} onClick={rescan}>
              {scanning ? <Spinner size="sm" /> : <Icon name="reload" />}<span>{t("Re-check sales")}</span>
            </Button>
          )}
        </div>
      </Block.Head>

      <Block className="mt-n4 crs-wrap">
        <div className="crs-stats">
          {stat("LIVE", "Needs action", "high", (Number(data?.open) || 0) + (Number(data?.reviewed) || 0))}
          {stat("OPEN", "Open", "open", data?.open)}
          {stat("REVIEWED", "Under review", "reviewed", data?.reviewed)}
          {stat("CLOSED", "Closed", "closed", data?.closed)}
          {stat("RESOLVED", "Auto-resolved", "resolved", data?.resolved)}
        </div>

        <Form className="crs-filters" onSubmit={search}>
          <Row className="g-3">
            <Col md={3}>
              <Form.Label>{t("Status")}</Form.Label>
              <Form.Select name="status" value={filters.status} onChange={set}>
                <option value="">{t("All")}</option>
                <option value="LIVE">{t("Needs action (open + under review)")}</option>
                {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{t(v.label)}</option>)}
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Label>{t("Rule")}</Form.Label>
              <Form.Select name="ruleCode" value={filters.ruleCode} onChange={set}>
                <option value="">{t("All rules")}</option>
                {Object.entries(RULES).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Label>{t("Severity")}</Form.Label>
              <Form.Select name="severity" value={filters.severity} onChange={set}>
                <option value="">{t("All")}</option>
                <option value="HIGH">{t("High")}</option>
                <option value="MEDIUM">{t("Medium")}</option>
              </Form.Select>
            </Col>
            <Col md={4}>
              <Form.Label>{t("Receipt / FRUITS ID / farmer / lot")}</Form.Label>
              <Form.Control name="text" value={filters.text} onChange={set} />
            </Col>
            <Col md={3}>
              <Form.Label>{t("Detected from")}</Form.Label>
              <Form.Control type="date" name="fromDate" value={filters.fromDate} onChange={set} />
            </Col>
            <Col md={3}>
              <Form.Label>{t("Detected to")}</Form.Label>
              <Form.Control type="date" name="toDate" value={filters.toDate} min={filters.fromDate || undefined} onChange={set} />
            </Col>
            <Col md={6} className="d-flex align-items-end gap-2 flex-wrap">
              <Button type="submit" variant="primary"><Icon name="search" /><span>{t("Search")}</span></Button>
              <Button type="button" variant="light" onClick={reset}>{t("Reset")}</Button>
              {applied.chowkiId && (
                <span className="crx-badge info">{t("Sale")} #{applied.chowkiId}</span>
              )}
            </Col>
          </Row>
        </Form>

        <div className="crs-bar">
          <span>{total} {t("exception(s)")}</span>
          <span className="sp" />
          <Button size="sm" variant="outline-primary" disabled={exporting || total === 0} onClick={exportCsv}>
            {exporting ? <Spinner size="sm" /> : <Icon name="download" />}<span>{t("Export to Excel (CSV)")}</span>
          </Button>
        </div>

        <div className="crs-table-card">
          {loading || !data ? (
            <div className="crx-empty"><Spinner /></div>
          ) : items.length === 0 ? (
            <div className="crx-empty">{t("No CRC sale exceptions match these filters.")}</div>
          ) : (
            <div className="table-responsive">
              <table className="crs-table">
                <thead>
                  <tr>
                    <th>{t("Status")}</th><th>{t("Rule / reason")}</th><th>{t("Sale")}</th><th>{t("TSC / district")}</th>
                    <th>{t("Detected")}</th><th>{t("Alerted")}</th><th />
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => {
                    const st = STATUSES[i.status] || { label: i.status, tone: "closed" };
                    const live = i.status === "OPEN" || i.status === "REVIEWED";
                    return (
                      <tr key={i.id} className={live ? "live" : ""}>
                        <td>
                          <span className={`crx-badge ${st.tone}`}>{t(st.label)}</span>
                          <div className="mt-1"><span className={`crx-badge ${i.severity === "HIGH" ? "high" : "medium"}`}>{i.severity}</span></div>
                        </td>
                        <td className="why">
                          <b>{t(ruleLabel(i.ruleCode, i.ruleLabel))}</b>
                          {live && !i.acknowledgedDate && !data.stateLevel && (
                            <span className="crx-badge open crs-new">{t("New")}</span>
                          )}
                          <div>{i.detail}</div>
                          {i.closingRemark && <div className="text-soft small mt-1">{t("Remark")}: {i.closingRemark}</div>}
                        </td>
                        <td>
                          <div className="rcpt">{i.receiptNo || `#${i.chowkiId}`}</div>
                          <div>{i.farmerName || "-"}</div>
                          <div className="text-soft">{i.fruitsId}</div>
                          <div className="text-soft">{t("Lot")} {i.lotNumberRsp || "-"} · {i.numbersOfDfls ?? "-"} {t("DFLs")}</div>
                        </td>
                        <td>{i.tscName || "-"}<div className="text-soft">{i.districtName || ""}</div></td>
                        <td className="text-nowrap">{dmyTime(i.detectedDate)}<div className="text-soft">{t("by")} {i.enteredByUsername || "-"}</div></td>
                        <td className="text-center">{i.recipients}</td>
                        <td>
                          <Button size="sm" variant="primary" className="text-nowrap" onClick={() => openException(i)}>
                            <Icon name="eye" /><span>{t("Open")}</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {pages > 1 && (
          <div className="crs-pager">
            <Button size="sm" variant="light" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}><Icon name="chevron-left" /></Button>
            <span>{t("Page")} {page + 1} / {pages}</span>
            <Button size="sm" variant="light" disabled={page + 1 >= pages || loading} onClick={() => setPage(page + 1)}><Icon name="chevron-right" /></Button>
          </div>
        )}
      </Block>

      <CrcExceptionDetail id={openId} show={!!openId} onHide={closeDetail} onChanged={changed} />
    </Layout>
  );
}

export default CrcSaleExceptions;
