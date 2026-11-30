import { Card, Form, Row, Col, Table, Spinner, Button } from "react-bootstrap";
import { useState, useEffect, useCallback } from "react";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import api from "../../../src/services/auth/api";
import { useTranslation } from "react-i18next";

const baseURLSeedDfl = process.env.REACT_APP_API_BASE_URL_SEED_DFL;

// SD-008: Show scheduled receipts and deviations.
// Compares the Expected Delivery Date the grainage enters on Sale & Disposal of DFLs (Farm)
// with the Actual Received Date the farm enters when it Accepts the DFLs.

// Backend dates come as "yyyy-MM-dd", [yyyy, MM, dd], an ISO timestamp, or epoch millis.
// Always reduce to a local calendar date so day differences are whole days.
const toDate = (value) => {
  if (value === null || value === undefined || value === "") return null;
  if (Array.isArray(value) && value.length >= 3) {
    return new Date(value[0], value[1] - 1, value[2]);
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const formatDate = (value) => {
  const d = value instanceof Date ? value : toDate(value);
  if (!d) return "-";
  return (
    d.getDate().toString().padStart(2, "0") +
    "/" +
    (d.getMonth() + 1).toString().padStart(2, "0") +
    "/" +
    d.getFullYear()
  );
};

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const diffDays = (from, to) => {
  if (!from || !to) return null;
  return Math.round((to.getTime() - from.getTime()) / 86400000);
};

//  Received On Time : accepted on or before the expected delivery date
//  Delayed          : received after the expected delivery date
//  Overdue          : not yet received and the expected delivery date has passed
//  Awaiting         : not yet received, expected delivery date still ahead
//  Rejected         : the receiving farm rejected the dispatch
const STATUS = {
  ON_TIME: "Received On Time",
  DELAYED: "Delayed",
  OVERDUE: "Overdue",
  AWAITING: "Awaiting Receipt",
  REJECTED: "Rejected",
};

const STATUS_BADGE = {
  [STATUS.ON_TIME]: "sh-badge-green",
  [STATUS.DELAYED]: "sh-badge-red",
  [STATUS.OVERDUE]: "sh-badge-amber",
  [STATUS.AWAITING]: "sh-badge-blue",
  [STATUS.REJECTED]: "sh-badge-grey",
};

// Records saved before the two new dates existed fall back to the date of disposal
// (scheduled) and the accept time (actual).
const buildRow = (row, today) => {
  const dispatched = toDate(row.scheduledDate) || toDate(row.dispatchEntryDate);
  const scheduled = toDate(row.expectedDeliveryDate) || dispatched;
  let actual = null;
  let status;
  let deviation = null;

  if (row.isAccepted === 1) {
    actual =
      toDate(row.actualReceivedDate) ||
      toDate(row.actualReceiptDate) ||
      toDate(row.statusChangedDate);
    deviation = diffDays(scheduled, actual);
    status = deviation !== null && deviation > 0 ? STATUS.DELAYED : STATUS.ON_TIME;
  } else if (row.isAccepted === 2) {
    status = STATUS.REJECTED;
  } else {
    const pendingFor = diffDays(scheduled, today);
    if (pendingFor !== null && pendingFor > 0) {
      status = STATUS.OVERDUE;
      deviation = pendingFor;
    } else {
      status = STATUS.AWAITING;
    }
  }

  return {
    ...row,
    dispatched,
    scheduled,
    actual,
    status,
    deviation,
    flagged: status === STATUS.DELAYED || status === STATUS.OVERDUE,
    dfls: Number(row.numberOfDflsDisposed) || 0,
  };
};

const deviationText = (row, t) => {
  if (row.deviation === null) return "-";
  if (row.status === STATUS.OVERDUE) return `${row.deviation} ${t("days overdue")}`;
  if (row.deviation > 0) return `${row.deviation} ${t("days late")}`;
  if (row.deviation < 0) return `${Math.abs(row.deviation)} ${t("days early")}`;
  return t("On schedule");
};

function ScheduledReceiptsAndDeviations() {
  const { t } = useTranslation();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [statusFilter, setStatusFilter] = useState("");
  const [grainageFilter, setGrainageFilter] = useState("");
  const [search, setSearch] = useState("");

  const loadData = useCallback(() => {
    setLoading(true);
    setErrorMessage("");
    api
      .get(baseURLSeedDfl + `ReceiptOfDflsFromP4GrainageLinesController/get-scheduled-receipt-deviation`)
      .then((response) => {
        setRecords(Array.isArray(response?.data) ? response.data : []);
      })
      .catch((err) => {
        setRecords([]);
        if (err?.response?.status === 404) {
          setErrorMessage(
            t("Scheduled receipt service is not available yet. Please contact the administrator.")
          );
        } else {
          setErrorMessage(t("Could not load scheduled receipts. Please try again."));
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, [t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const today = startOfToday();
  const rows = records.map((r) => buildRow(r, today));

  const grainageOptions = Array.from(
    new Set(rows.map((r) => r.grainageMasterName).filter(Boolean))
  ).sort();

  const searchText = search.trim().toLowerCase();
  const filteredRows = rows.filter((r) => {
    if (statusFilter === "FLAGGED" && !r.flagged) return false;
    if (statusFilter && statusFilter !== "FLAGGED" && r.status !== statusFilter) return false;
    if (grainageFilter && r.grainageMasterName !== grainageFilter) return false;
    if (
      searchText &&
      !`${r.lotNumber || ""} ${r.invoiceNumber || ""}`.toLowerCase().includes(searchText)
    ) {
      return false;
    }
    return true;
  });

  const count = (status) => rows.filter((r) => r.status === status).length;
  const onTimeCount = count(STATUS.ON_TIME);
  const delayedCount = count(STATUS.DELAYED);
  const overdueCount = count(STATUS.OVERDUE);
  const awaitingCount = count(STATUS.AWAITING);
  const delayedRows = rows.filter((r) => r.status === STATUS.DELAYED);
  const avgDelay = delayedRows.length
    ? (delayedRows.reduce((s, r) => s + r.deviation, 0) / delayedRows.length).toFixed(1)
    : null;

  return (
    <Layout title={t("Scheduled Receipts and Deviations")}>
      <style>{scheduledReceiptStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
          <Block.HeadBetween>
            <Block.HeadContent>
              <Block.Title tag="h2" className="sh-page-title">
                {t("Scheduled Receipts and Deviations")}
              </Block.Title>
              <div className="sh-page-subtitle">
                {t("Expected grainage delivery date compared with the actual date the DFLs were received")}
              </div>
            </Block.HeadContent>
            <Block.HeadContent>
              <Button className="sh-cta-btn" onClick={loadData} disabled={loading}>
                <Icon name="reload" />
                <span>{t("Refresh")}</span>
              </Button>
            </Block.HeadContent>
          </Block.HeadBetween>
        </div>
      </Block.Head>

      <Block className="mt-n4 sh-form-wrap">
        <Row className="g-3 mb-3">
          <Col sm="6" lg="3">
            <div className="sh-stat sh-stat-blue">
              <div className="sh-stat-label">{t("Total Dispatches")}</div>
              <div className="sh-stat-value">{rows.length}</div>
              <div className="sh-stat-sub">
                {awaitingCount} {t("awaiting receipt")}
              </div>
            </div>
          </Col>
          <Col sm="6" lg="3">
            <div className="sh-stat sh-stat-green">
              <div className="sh-stat-label">{t("Received On Time")}</div>
              <div className="sh-stat-value">{onTimeCount}</div>
            </div>
          </Col>
          <Col sm="6" lg="3">
            <div className="sh-stat sh-stat-red">
              <div className="sh-stat-label">{t("Received Late")}</div>
              <div className="sh-stat-value">{delayedCount}</div>
              <div className="sh-stat-sub">
                {avgDelay !== null ? `${t("Avg delay")}: ${avgDelay} ${t("days")}` : "-"}
              </div>
            </div>
          </Col>
          <Col sm="6" lg="3">
            <div className="sh-stat sh-stat-amber">
              <div className="sh-stat-label">{t("Overdue (Not Received)")}</div>
              <div className="sh-stat-value">{overdueCount}</div>
            </div>
          </Col>
        </Row>

        <Card className="sh-section-card">
          <Card.Header className="sh-section-header">
            <Icon name="filter" />
            <span>{t("Filter")}</span>
          </Card.Header>
          <Card.Body>
            <Row className="g-gs">
              <Col lg="4">
                <Form.Group className="form-group mt-n4">
                  <Form.Label>{t("Status")}</Form.Label>
                  <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="">{t("All")}</option>
                    <option value="FLAGGED">{t("Deviations only (Delayed + Overdue)")}</option>
                    {Object.values(STATUS).map((s) => (
                      <option key={s} value={s}>
                        {t(s)}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col lg="4">
                <Form.Group className="form-group mt-n4">
                  <Form.Label>{t("Grainage")}</Form.Label>
                  <Form.Select value={grainageFilter} onChange={(e) => setGrainageFilter(e.target.value)}>
                    <option value="">{t("All")}</option>
                    {grainageOptions.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col lg="4">
                <Form.Group className="form-group mt-n4">
                  <Form.Label>{t("Lot / Invoice Number")}</Form.Label>
                  <Form.Control
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t("Search")}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Card className="sh-section-card">
          <Card.Header className="sh-section-header">
            <Icon name="list" />
            <span>{t("Scheduled vs Actual Receipt")}</span>
          </Card.Header>
          <Card.Body className="p-0">
            {loading ? (
              <div className="text-center p-4">
                <Spinner animation="border" size="sm" /> {t("Loading...")}
              </div>
            ) : errorMessage ? (
              <div className="sh-empty sh-empty-error">{errorMessage}</div>
            ) : filteredRows.length === 0 ? (
              <div className="sh-empty">{t("No records found")}</div>
            ) : (
              <div className="table-responsive">
                <Table className="sh-table mb-0" hover>
                  <thead>
                    <tr>
                      <th>{t("Sl.No")}</th>
                      <th>{t("Lot Number")}</th>
                      <th>{t("Grainage")}</th>
                      <th>{t("Line Name")}</th>
                      <th>{t("Invoice Number")}</th>
                      <th className="text-end">{t("No Of DFLs")}</th>
                      <th>{t("Date of disposal")}</th>
                      <th>{t("Expected Delivery Date")}</th>
                      <th>{t("Actual Received Date")}</th>
                      <th>{t("Deviation")}</th>
                      <th>{t("Status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((row, index) => (
                      <tr key={row.sodId ?? index} className={row.flagged ? "sh-row-flagged" : ""}>
                        <td>{index + 1}</td>
                        <td>{row.lotNumber || "-"}</td>
                        <td>{row.grainageMasterName || "-"}</td>
                        <td>{row.lineName || "-"}</td>
                        <td>{row.invoiceNumber || "-"}</td>
                        <td className="text-end">{row.dfls.toLocaleString("en-IN")}</td>
                        <td>{formatDate(row.dispatched)}</td>
                        <td>{formatDate(row.scheduled)}</td>
                        <td>{formatDate(row.actual)}</td>
                        <td className={row.flagged ? "sh-deviation-bad" : ""}>
                          {row.flagged ? <Icon name="alert-fill" className="me-1" /> : null}
                          {deviationText(row, t)}
                        </td>
                        <td>
                          <span className={`sh-badge ${STATUS_BADGE[row.status]}`}>
                            {t(row.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </Card.Body>
        </Card>
      </Block>
    </Layout>
  );
}

const scheduledReceiptStyles = `
  .sh-page-header {
    padding: 20px 24px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border-radius: 12px;
    box-shadow: 0 6px 18px rgba(30, 103, 168, 0.22);
    margin-bottom: 22px;
  }
  .sh-page-title {
    margin-bottom: 4px;
    color: #ffffff !important;
    font-weight: 700;
  }
  .sh-page-subtitle {
    color: rgba(255, 255, 255, 0.85);
    font-size: 13px;
  }
  .sh-cta-btn {
    background: #ffffff !important;
    color: #1e67a8 !important;
    border: none !important;
    box-shadow: 0 4px 12px rgba(12, 40, 68, 0.25);
    font-weight: 700;
    padding: 8px 18px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .sh-form-wrap {
    background: #eef2f8;
    border-radius: 14px;
    padding: 18px;
  }
  .sh-section-card {
    border: none;
    border-radius: 12px !important;
    box-shadow: 0 4px 14px rgba(30, 103, 168, 0.1);
    overflow: hidden;
    margin-bottom: 18px;
  }
  .sh-section-header {
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important;
    border-bottom: none !important;
    padding: 14px 20px !important;
    font-weight: 700 !important;
    color: #ffffff !important;
    font-size: 15px !important;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sh-form-wrap .card-body {
    padding: 20px;
  }
  .sh-form-wrap .form-label {
    font-weight: 600;
    color: #33475b;
    font-size: 13.5px;
  }
  .sh-form-wrap .form-select,
  .sh-form-wrap .form-control {
    border-radius: 8px;
    border: 1px solid #d9e2ec;
    font-size: 13.5px;
  }
  .sh-stat {
    background: #ffffff;
    border-radius: 12px;
    padding: 14px 18px;
    box-shadow: 0 4px 14px rgba(30, 103, 168, 0.1);
    border-left: 5px solid #1e67a8;
    height: 100%;
  }
  .sh-stat-blue { border-left-color: #1e67a8; }
  .sh-stat-amber { border-left-color: #d98e04; }
  .sh-stat-green { border-left-color: #2e8b57; }
  .sh-stat-red { border-left-color: #c0392b; }
  .sh-stat-label {
    font-size: 12px;
    font-weight: 700;
    color: #5a6a7e;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .sh-stat-value {
    font-size: 26px;
    font-weight: 800;
    color: #1f2d3d;
    line-height: 1.2;
  }
  .sh-stat-sub {
    font-size: 12.5px;
    color: #5a6a7e;
  }
  .sh-table th {
    background: #f3f7fc;
    color: #33475b;
    font-size: 12.5px;
    font-weight: 700;
    white-space: nowrap;
  }
  .sh-table td {
    font-size: 13px;
    vertical-align: middle;
  }
  .sh-row-flagged td {
    background: #fff6f5;
  }
  .sh-deviation-bad {
    color: #b42318;
    font-weight: 600;
    white-space: nowrap;
  }
  .sh-badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }
  .sh-badge-green { background: #e3f4ea; color: #1f6f43; }
  .sh-badge-amber { background: #fdf1d8; color: #8a5a00; }
  .sh-badge-red { background: #fde4e1; color: #a5281b; }
  .sh-badge-blue { background: #e4eefb; color: #1e5a99; }
  .sh-badge-grey { background: #eceff3; color: #4b5563; }
  .sh-empty {
    background: #ffffff;
    border-radius: 12px;
    padding: 28px;
    text-align: center;
    color: #5a6a7e;
  }
  .sh-empty-error {
    color: #b42318;
  }
`;

export default ScheduledReceiptsAndDeviations;
