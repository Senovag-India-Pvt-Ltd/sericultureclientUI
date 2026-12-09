import React, { useEffect, useState } from "react";
import { Card, Form, Row, Col, Button, Table, Badge, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import api from "../../../src/services/auth/api";

const baseURL = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const PAGE_SIZE = 20;

const CHANGE_BADGES = {
  ADDED: { bg: "success", label: "Added" },
  UPDATED: { bg: "warning", text: "dark", label: "Updated" },
  REMOVED: { bg: "danger", label: "Removed" },
  DELETED: { bg: "dark", label: "Deleted" },
};

const EMPTY_FILTERS = { entityName: "", entityId: "", changedBy: "", fromDate: "", toDate: "" };

const sourceLabel = (source) => {
  if (!source) return "-";
  const parts = source.split("/").filter(Boolean);
  return parts[parts.length - 1] || source;
};

/**
 * Audit Trail (XC-007, SV-017): read-only history of changes to scheme configuration,
 * payee (vendor / government account) and user / role records, recorded automatically by master-data.
 */
function AuditTrail() {
  const { t } = useTranslation();
  const [types, setTypes] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const [result, setResult] = useState({ items: [], totalItems: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(baseURL + `audit-history/entity-types`)
      .then((res) => setTypes(res.data.content || []))
      .catch(() => setTypes([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    const params = { pageNumber: page, size: PAGE_SIZE };
    Object.entries(applied).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    api
      .get(baseURL + `audit-history/list`, { params })
      .then((res) => setResult(res.data.content || { items: [], totalItems: 0, totalPages: 0 }))
      .catch((err) => {
        setResult({ items: [], totalItems: 0, totalPages: 0 });
        if (err.response && err.response.status === 403) {
          setError(t("You are not authorised to view the audit trail."));
        } else {
          setError(t("Could not load the audit trail. Please try again."));
        }
      })
      .finally(() => setLoading(false));
  }, [applied, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const search = (e) => {
    e.preventDefault();
    setPage(0);
    setApplied({ ...filters });
  };

  const reset = () => {
    setFilters(EMPTY_FILTERS);
    setPage(0);
    setApplied(EMPTY_FILTERS);
  };

  const items = result.items || [];

  return (
    <Layout title={t("Audit Trail")}>
      <style>{auditTrailStyles}</style>
      <Block.Head>
        <div className="at-page-header">
          <Block.Title tag="h2" className="at-page-title">{t("Audit Trail")}</Block.Title>
          <p className="at-page-subtitle mb-0">
            {t("Who changed scheme configuration, payee and user/role records, when, and what changed")}
          </p>
        </div>
      </Block.Head>

      <Block className="mt-n3">
        <Card className="mb-3">
          <Card.Body>
            <Form onSubmit={search}>
              <Row className="g-3 align-items-end">
                <Col lg={3}>
                  <Form.Label>{t("Record Type")}</Form.Label>
                  <Form.Select name="entityName" value={filters.entityName} onChange={handleChange}>
                    <option value="">{t("All record types")}</option>
                    {types.map((type) => (
                      <option key={type.entityName} value={type.entityName}>
                        {t(type.label)}
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col lg={2}>
                  <Form.Label>{t("Record ID")}</Form.Label>
                  <Form.Control name="entityId" value={filters.entityId} onChange={handleChange} placeholder={t("Any")} />
                </Col>
                <Col lg={2}>
                  <Form.Label>{t("Changed By")}</Form.Label>
                  <Form.Control name="changedBy" value={filters.changedBy} onChange={handleChange} placeholder={t("Username")} />
                </Col>
                <Col lg={2}>
                  <Form.Label>{t("From Date")}</Form.Label>
                  <Form.Control type="date" name="fromDate" value={filters.fromDate} onChange={handleChange} />
                </Col>
                <Col lg={2}>
                  <Form.Label>{t("To Date")}</Form.Label>
                  <Form.Control type="date" name="toDate" value={filters.toDate} onChange={handleChange} />
                </Col>
                <Col lg={1} className="d-flex gap-2">
                  <Button type="submit" variant="primary" title={t("Search")}>
                    <Icon name="search" />
                  </Button>
                  <Button type="button" variant="outline-secondary" onClick={reset} title={t("Reset")}>
                    <Icon name="reload" />
                  </Button>
                </Col>
              </Row>
            </Form>
          </Card.Body>
        </Card>

        <Card>
          <Card.Body>
            {loading && (
              <div className="text-center py-4">
                <Spinner animation="border" size="sm" /> {t("Loading...")}
              </div>
            )}
            {!loading && error && <div className="alert alert-danger mb-0">{error}</div>}
            {!loading && !error && items.length === 0 && (
              <div className="alert alert-info mb-0">{t("No changes found for the selected filters.")}</div>
            )}
            {!loading && !error && items.length > 0 && (
              <>
                <p className="text-muted small mb-2">
                  {t("Newest first. Each group is one save of one record.")} {t("Total")}: {result.totalItems}
                </p>
                <div className="table-responsive">
                  <Table bordered size="sm" className="at-table mb-0">
                    <thead>
                      <tr>
                        <th>{t("Date & Time")}</th>
                        <th>{t("Changed By")}</th>
                        <th>{t("Record")}</th>
                        <th>{t("Change")}</th>
                        <th>{t("Field")}</th>
                        <th>{t("Old Value")}</th>
                        <th>{t("New Value")}</th>
                        <th>{t("Changed Via")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((entry, gi) => {
                        const badge = CHANGE_BADGES[entry.changeType] || { bg: "secondary", label: entry.changeType };
                        const span = entry.changes.length;
                        return entry.changes.map((change, ci) => (
                          <tr key={`${entry.changeBatchId}-${change.field}`} className={gi % 2 === 1 ? "at-alt" : ""}>
                            {ci === 0 && (
                              <>
                                <td rowSpan={span} className="text-nowrap">{entry.changedOn || "-"}</td>
                                <td rowSpan={span}>{entry.changedBy || "-"}</td>
                                <td rowSpan={span}>
                                  <div className="fw-semibold">{t(entry.entityLabel)}</div>
                                  <div className="small text-muted">
                                    {t("ID")} {entry.entityId}
                                    {entry.recordLabel ? ` - ${entry.recordLabel}` : ""}
                                  </div>
                                </td>
                                <td rowSpan={span}>
                                  <Badge bg={badge.bg} text={badge.text}>{t(badge.label)}</Badge>
                                </td>
                              </>
                            )}
                            <td className="fw-semibold">{change.label}</td>
                            <td className="at-old">{change.oldValue ?? "-"}</td>
                            <td className="at-new">{change.newValue ?? "-"}</td>
                            {ci === 0 && (
                              <td rowSpan={span} className="small" title={entry.source || ""}>
                                {sourceLabel(entry.source)}
                              </td>
                            )}
                          </tr>
                        ));
                      })}
                    </tbody>
                  </Table>
                </div>
                <div className="d-flex justify-content-between align-items-center mt-3">
                  <span className="small text-muted">
                    {t("Page")} {page + 1} / {Math.max(1, result.totalPages)}
                  </span>
                  <div className="d-flex gap-2">
                    <Button size="sm" variant="outline-primary" disabled={page === 0} onClick={() => setPage(page - 1)}>
                      {t("Previous")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-primary"
                      disabled={page + 1 >= result.totalPages}
                      onClick={() => setPage(page + 1)}
                    >
                      {t("Next")}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Card.Body>
        </Card>
      </Block>
    </Layout>
  );
}

const auditTrailStyles = `
  .at-page-header {
    padding: 20px 24px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border-radius: 12px;
    box-shadow: 0 6px 18px rgba(30, 103, 168, 0.22);
    margin-bottom: 22px;
  }
  .at-page-title {
    margin-bottom: 4px;
    color: #ffffff !important;
    font-weight: 700;
  }
  .at-page-subtitle {
    color: rgba(255, 255, 255, 0.85);
    font-size: 13px;
  }
  .at-table th {
    background: #1e67a8;
    color: #ffffff;
    font-size: 13px;
    white-space: nowrap;
  }
  .at-table td {
    font-size: 13px;
    vertical-align: middle;
  }
  .at-table tr.at-alt td {
    background: #f5f8fc;
  }
  .at-table td.at-old {
    color: #a3261b;
    text-decoration: line-through;
    text-decoration-color: rgba(163, 38, 27, 0.4);
  }
  .at-table td.at-new {
    color: #17663a;
    font-weight: 600;
  }
`;

export default AuditTrail;
