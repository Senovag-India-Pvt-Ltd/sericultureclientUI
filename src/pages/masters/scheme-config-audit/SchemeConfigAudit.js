import { useCallback, useEffect, useState } from "react";
import { Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";
import {
  ACTIONS, AUDIT_BASE, auditStyles, fieldLabel, fmtDate, groupEvents, show,
} from "../../../components/config-audit/configAuditUi";

// SV-017: Scheme Config Audit Log. Every add / change / delete of a scheme rule or incentive / subsidy parameter
// (Component Type, Component, Unit Cost, Scheme Quota, Calculation masters, Bonus and RH Amount) with old and new
// values, who made it, their role and when, plus attempts refused because the role lacked the screen permission.

const PAGE_SIZE = 50;
const EMPTY = { configName: "", action: "", changedBy: "", recordId: "", fromDate: "", toDate: "" };

const pageStyles = `
.sca-filters{background:#fff;border:1px solid #e5e9f2;border-radius:12px;padding:16px;margin-bottom:16px}
.sca-filters .form-label{font-size:12px;font-weight:600;color:#526484;margin-bottom:4px}
.sca-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px;color:#526484;font-size:13px}
.sca-bar .sp{flex:1}
.sca-event-screen{font-weight:700;color:#364a63}
.sca-pager{display:flex;justify-content:center;align-items:center;gap:10px;margin:8px 0 4px;font-size:13px;color:#526484}
`;

const csvCell = (v) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function SchemeConfigAudit() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [names, setNames] = useState([]);
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    api.get(AUDIT_BASE + "config-names")
      .then((r) => setNames(r.data?.content?.configNames || []))
      .catch(() => setNames([]));
  }, []);

  const load = useCallback((f, p) => {
    setLoading(true);
    api.post(AUDIT_BASE + "search", { ...f, pageNumber: p, pageSize: PAGE_SIZE })
      .then((r) => {
        const c = r.data?.content || {};
        if (c.error) {
          Swal.fire({ icon: "warning", title: t("Not available"), text: c.error_description });
          setData({ items: [], totalItems: 0, totalPages: 0 });
        } else {
          setData(c);
        }
      })
      .catch(() => setData({ items: [], totalItems: 0, totalPages: 0 }))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => { load(applied, page); }, [applied, page, load]);

  const set = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const search = (e) => { e?.preventDefault(); setPage(0); setApplied({ ...filters }); };
  const reset = () => { setFilters(EMPTY); setPage(0); setApplied(EMPTY); };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const r = await api.post(AUDIT_BASE + "search", { ...applied, pageNumber: 0, pageSize: 5000 });
      const items = r.data?.content?.items || [];
      const head = ["Date", "Screen", "Record ID", "Action", "Field", "Old value", "New value", "Changed by", "Role", "Service"];
      const rows = items.map((i) => [
        fmtDate(i.changedDate), i.configName, i.recordId, (ACTIONS[i.action] || {}).label || i.action,
        fieldLabel(i.fieldName), i.oldValue, i.newValue, i.changedBy, i.roleName, i.sourceService,
      ]);
      const csv = "﻿" + [head, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `scheme-config-audit-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      Swal.fire({ icon: "error", title: t("Export failed"), text: t("Something went wrong!") });
    } finally {
      setExporting(false);
    }
  };

  const events = groupEvents(data?.items);
  const total = data?.totalItems || 0;
  const pages = data?.totalPages || 0;

  return (
    <Layout title={t("Scheme Config Audit Log")}>
      <style>{auditStyles + pageStyles}</style>
      <Block.Head>
        <Block.HeadBetween>
          <Block.HeadContent>
            <Block.Title tag="h2">{t("Scheme Config Audit Log")}</Block.Title>
            <p className="text-soft mb-0">
              {t("Changes to scheme rules and incentive / subsidy parameters, with old and new values, who changed them and when.")}
            </p>
          </Block.HeadContent>
        </Block.HeadBetween>
      </Block.Head>

      <Block className="mt-3">
        <Form className="sca-filters" onSubmit={search}>
          <Row className="g-3">
            <Col md={4}>
              <Form.Label>{t("Screen")}</Form.Label>
              <Form.Select name="configName" value={filters.configName} onChange={set}>
                <option value="">{t("All screens")}</option>
                {names.map((n) => <option key={n} value={n}>{n}</option>)}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Label>{t("Action")}</Form.Label>
              <Form.Select name="action" value={filters.action} onChange={set}>
                <option value="">{t("All")}</option>
                {Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{t(v.label)}</option>)}
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Label>{t("Changed by (username)")}</Form.Label>
              <Form.Control name="changedBy" value={filters.changedBy} onChange={set} />
            </Col>
            <Col md={3}>
              <Form.Label>{t("Record ID")}</Form.Label>
              <Form.Control name="recordId" value={filters.recordId} onChange={set} />
            </Col>
            <Col md={3}>
              <Form.Label>{t("From date")}</Form.Label>
              <Form.Control type="date" name="fromDate" value={filters.fromDate} onChange={set} />
            </Col>
            <Col md={3}>
              <Form.Label>{t("To date")}</Form.Label>
              <Form.Control type="date" name="toDate" value={filters.toDate} min={filters.fromDate || undefined} onChange={set} />
            </Col>
            <Col md={6} className="d-flex align-items-end gap-2">
              <Button type="submit" variant="primary"><Icon name="search" /><span>{t("Search")}</span></Button>
              <Button type="button" variant="light" onClick={reset}>{t("Reset")}</Button>
            </Col>
          </Row>
        </Form>

        <div className="sca-bar">
          <span>{total} {t("field change(s)")}</span>
          <span className="sp" />
          <Button size="sm" variant="outline-primary" disabled={exporting || total === 0} onClick={exportCsv}>
            {exporting ? <Spinner size="sm" /> : <Icon name="download" />}
            <span>{t("Export to Excel (CSV)")}</span>
          </Button>
        </div>

        {loading || !data ? (
          <div className="cah-empty"><Spinner /></div>
        ) : events.length === 0 ? (
          <div className="cah-empty cah-event">{t("No changes match these filters.")}</div>
        ) : (
          events.map((e) => {
            const a = ACTIONS[e.action] || { label: e.action, tone: "edit" };
            return (
              <div key={e.key} className="cah-event">
                <div className="hd">
                  <span className={`cah-badge ${a.tone}`}>{t(a.label)}</span>
                  <span className="sca-event-screen">{e.configName}</span>
                  {e.recordId && <span>#{e.recordId}</span>}
                  <span>· {fmtDate(e.changedDate)}</span>
                  <span>· <b>{e.changedBy || "-"}</b>{e.roleName ? ` (${e.roleName})` : ""}</span>
                </div>
                {e.fields.length > 0 ? (
                  <table className="cah-table">
                    <thead>
                      <tr><th style={{ width: "34%" }}>{t("Field")}</th><th>{t("Old value")}</th><th>{t("New value")}</th></tr>
                    </thead>
                    <tbody>
                      {e.fields.map((f) => (
                        <tr key={f.id}>
                          <td>{fieldLabel(f.fieldName)}</td>
                          <td className={f.oldValue != null ? "cah-old" : ""}>{show(f.oldValue)}</td>
                          <td className={f.newValue != null ? "cah-new" : ""}>{show(f.newValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-soft small">{e.requestPath}</div>
                )}
              </div>
            );
          })
        )}

        {pages > 1 && (
          <div className="sca-pager">
            <Button size="sm" variant="light" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>
              <Icon name="chevron-left" />
            </Button>
            <span>{t("Page")} {page + 1} / {pages}</span>
            <Button size="sm" variant="light" disabled={page + 1 >= pages || loading} onClick={() => setPage(page + 1)}>
              <Icon name="chevron-right" />
            </Button>
          </div>
        )}
      </Block>
    </Layout>
  );
}

export default SchemeConfigAudit;
