// TG-006: freeze a financial year's targets, open a change window for authorised changes, and view the change history.
import { useEffect, useState } from "react";
import { Card, Form, Row, Col, Button, Modal } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import { Icon } from "../../../components";
import DataTable from "../../../components/AppDataTable";
import api from "../../../services/auth/api";
import {
  baseURLTargetSetting, errorText, showError, showSuccess, formatDateTime, useFinancialYears, tcStyles,
} from "./tcShared";

const TABLES = [
  { value: "", label: "All" },
  { value: "mulberry_targets", label: "Mulberry targets" },
  { value: "production_targets", label: "Physical / production targets" },
  { value: "scheme_targets", label: "Scheme targets" },
  { value: "targets", label: "Farm / Grainage / Training targets" },
  { value: "ts_target_freeze", label: "Freeze actions" },
  { value: "ts_target_distribution_config", label: "Distribution method" },
];
const ACTIONS = ["", "INSERT", "UPDATE", "DELETE", "FREEZE", "UNFREEZE", "OPEN_WINDOW", "CLOSE_WINDOW", "CONFIG"];

function TargetFreeze() {
  const { t } = useTranslation();
  const { years } = useFinancialYears();
  const [statusList, setStatusList] = useState([]);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(false);

  const [modal, setModal] = useState(null); // { type, fy }
  const [modalText, setModalText] = useState("");
  const [modalHours, setModalHours] = useState(2);

  const [filter, setFilter] = useState({ financialYearMasterId: "", tableName: "", action: "", changedBy: "" });
  const [history, setHistory] = useState([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadStatus = () => {
    setLoading(true);
    api
      .get(baseURLTargetSetting + `targetFreeze/list`)
      .then((r) => setStatusList(r.data.content || []))
      .catch((e) => {
        setStatusList([]);
        showError(e, "Could not load");
      })
      .finally(() => setLoading(false));
  };

  const emptyFilter = { financialYearMasterId: "", tableName: "", action: "", changedBy: "" };

  const loadHistory = (p = page, s = size, f = filter) => {
    setHistoryLoading(true);
    const params = new URLSearchParams({ pageNumber: p, size: s });
    Object.entries(f).forEach(([k, v]) => v && params.append(k, v));
    api
      .get(baseURLTargetSetting + `targetFreeze/history?${params.toString()}`)
      .then((r) => {
        setHistory(r.data.content.history || []);
        setHistoryTotal(r.data.content.totalRecords || 0);
      })
      .catch(() => {
        setHistory([]);
        setHistoryTotal(0);
      })
      .finally(() => setHistoryLoading(false));
  };

  useEffect(() => {
    loadStatus();
    loadHistory(0, size);
    // any FY id works here: the status call also says whether this user is Head Office
    api
      .get(baseURLTargetSetting + `targetFreeze/status/0`)
      .then((r) => setCanManage(!!r.data.content.canManage))
      .catch(() => setCanManage(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openModal = (type, fy) => {
    setModal({ type, fy });
    setModalText("");
    setModalHours(2);
  };

  const submitModal = () => {
    const { type, fy } = modal;
    const needsText = type === "unfreeze" || type === "window";
    if (needsText && !modalText.trim()) {
      showError(type === "window" ? "Enter the reason for changing frozen targets." : "Enter the remarks for unfreezing.");
      return;
    }
    const urls = {
      freeze: "targetFreeze/freeze",
      unfreeze: "targetFreeze/unfreeze",
      window: "targetFreeze/open-change-window",
      close: "targetFreeze/close-change-window",
    };
    const body = { financialYearMasterId: fy.financialYearMasterId, remarks: modalText, reason: modalText, hours: modalHours };
    api
      .post(baseURLTargetSetting + urls[type], body)
      .then(() => {
        setModal(null);
        showSuccess(
          {
            freeze: "Targets frozen",
            unfreeze: "Targets unfrozen",
            window: "Change window opened",
            close: "Change window closed",
          }[type]
        );
        loadStatus();
        loadHistory(0, size);
        setPage(0);
      })
      .catch((e) => Swal_error(e));
  };

  const Swal_error = (e) => showError(errorText(e), "Not done");

  const statusBadge = (row) => {
    if (!row.frozen) return <span className="tc-badge tc-badge-open">{t("Open")}</span>;
    if (row.changeWindowOpen) return <span className="tc-badge tc-badge-window">{t("Frozen - change window open")}</span>;
    return <span className="tc-badge tc-badge-frozen">{t("Frozen")}</span>;
  };

  const statusColumns = [
    { name: t("Financial Year"), selector: (r) => r.financialYear, cell: (r) => <b>{r.financialYear}{r.isDefault ? " *" : ""}</b>, sortable: true },
    { name: t("Status"), cell: statusBadge, minWidth: "190px" },
    { name: t("Frozen By / On"), cell: (r) => (r.frozen ? `${r.frozenBy || ""} ${formatDateTime(r.frozenDate)}` : r.unfrozenBy ? `Unfrozen by ${r.unfrozenBy} ${formatDateTime(r.unfrozenDate)}` : "-"), minWidth: "200px" },
    { name: t("Remarks"), selector: (r) => r.remarks || "-", wrap: true },
    {
      name: t("Change Window"),
      cell: (r) => (r.changeWindowOpen ? `${r.changeWindowBy} till ${formatDateTime(r.changeWindowUntil)}: ${r.changeWindowReason || ""}` : "-"),
      wrap: true,
      minWidth: "220px",
    },
    {
      name: t("Action"),
      minWidth: "260px",
      omit: !canManage,
      cell: (r) => (
        <div className="d-flex gap-1 flex-wrap py-1">
          {!r.frozen && (
            <Button size="sm" variant="danger" onClick={() => openModal("freeze", r)}>{t("Freeze")}</Button>
          )}
          {r.frozen && !r.changeWindowOpen && (
            <Button size="sm" variant="warning" onClick={() => openModal("window", r)}>{t("Open change window")}</Button>
          )}
          {r.frozen && r.changeWindowOpen && (
            <Button size="sm" variant="secondary" onClick={() => openModal("close", r)}>{t("Close window")}</Button>
          )}
          {r.frozen && (
            <Button size="sm" variant="outline-primary" onClick={() => openModal("unfreeze", r)}>{t("Unfreeze")}</Button>
          )}
        </div>
      ),
    },
  ];

  const historyColumns = [
    { name: t("Date"), selector: (r) => formatDateTime(r.changedDate), minWidth: "150px" },
    { name: t("FY"), selector: (r) => r.financialYear || "-", minWidth: "100px" },
    { name: t("Record"), selector: (r) => r.recordId || "-", minWidth: "80px" },
    { name: t("New values"), cell: (r) => <div className="tc-json">{r.newValues || "-"}</div>, minWidth: "220px" },
    { name: t("Reason"), selector: (r) => r.reason || "-", wrap: true, minWidth: "160px" },
    { name: t("Frozen FY"), selector: (r) => (r.fyFrozen ? "Yes" : "No"), minWidth: "90px" },
    { name: t("Changed By"), cell: (r) => `${r.changedBy || ""}${r.changedByRole ? ` (${r.changedByRole})` : ""}`, minWidth: "170px", wrap: true },
  ];

  const modalTitle = modal && {
    freeze: `Freeze targets for FY ${modal.fy.financialYear}`,
    unfreeze: `Unfreeze targets for FY ${modal.fy.financialYear}`,
    window: `Allow changes to frozen FY ${modal.fy.financialYear}`,
    close: `Close change window for FY ${modal.fy.financialYear}`,
  }[modal.type];

  return (
    <Layout title={t("Target Freeze")}>
      <style>{tcStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
          <Block.Title tag="h2" className="sh-page-title">{t("Target Freeze & Change History")}</Block.Title>
          <div className="sh-page-sub">
            {t("Once a financial year is frozen, its targets cannot be changed. Head Office can open a time-limited change window with a reason; every change is kept in the history below.")}
          </div>
        </div>
      </Block.Head>

      <Block className="mt-n4 sh-form-wrap">
        {!canManage && (
          <div className="alert alert-info py-2">
            {t("You can view the freeze status and history. Only Head Office users can freeze targets or allow changes.")}
          </div>
        )}
        <Card>
          <Card.Header className="sh-section-header"><Icon name="lock" /><span>{t("Financial Year Freeze Status")}</span></Card.Header>
          <Card.Body>
            <DataTable columns={statusColumns} data={statusList} progressPending={loading} pagination paginationPerPage={10} highlightOnHover dense />
          </Card.Body>
        </Card>

        <Card>
          <Card.Header className="sh-section-header"><Icon name="history" /><span>{t("Target Change History")}</span></Card.Header>
          <Card.Body>
            <Row className="g-2 align-items-end mb-3">
              <Col md={3}>
                <Form.Label>{t("Financial Year")}</Form.Label>
                <Form.Select value={filter.financialYearMasterId} onChange={(e) => setFilter({ ...filter, financialYearMasterId: e.target.value })}>
                  <option value="">{t("All")}</option>
                  {years.map((y) => (
                    <option key={y.financialYearMasterId} value={y.financialYearMasterId}>{y.financialYear}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={3}>
                <Form.Label>{t("Target")}</Form.Label>
                <Form.Select value={filter.tableName} onChange={(e) => setFilter({ ...filter, tableName: e.target.value })}>
                  {TABLES.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Label>{t("Action")}</Form.Label>
                <Form.Select value={filter.action} onChange={(e) => setFilter({ ...filter, action: e.target.value })}>
                  {ACTIONS.map((a) => <option key={a} value={a}>{a || t("All")}</option>)}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Label>{t("Changed By")}</Form.Label>
                <Form.Control value={filter.changedBy} placeholder={t("Username")} onChange={(e) => setFilter({ ...filter, changedBy: e.target.value })} />
              </Col>
              <Col md={2} className="d-flex gap-2">
                <Button className="sh-cta-btn-solid" onClick={() => { setPage(0); loadHistory(0, size); }}>{t("Search")}</Button>
                <Button variant="secondary" onClick={() => { setFilter(emptyFilter); setPage(0); loadHistory(0, size, emptyFilter); }}>{t("Clear")}</Button>
              </Col>
            </Row>
            <DataTable
              columns={historyColumns}
              data={history}
              progressPending={historyLoading}
              pagination
              paginationServer
              paginationTotalRows={historyTotal}
              paginationPerPage={size}
              onChangePage={(p) => { setPage(p - 1); loadHistory(p - 1, size); }}
              onChangeRowsPerPage={(s) => { setSize(s); setPage(0); loadHistory(0, s); }}
              noDataComponent={
                <div className="py-4 text-center text-muted">
                  {Object.values(filter).some(Boolean)
                    ? t("No changes match these filters. Click Clear to see all changes.")
                    : t("No changes recorded yet. Every target added, edited or deleted, and every freeze action, will appear here from now on.")}
                </div>
              }
              highlightOnHover
              dense
            />
          </Card.Body>
        </Card>
      </Block>

      <Modal show={!!modal} onHide={() => setModal(null)} centered>
        <Modal.Header closeButton><Modal.Title as="h5">{modalTitle}</Modal.Title></Modal.Header>
        <Modal.Body>
          {modal && modal.type === "freeze" && (
            <p>{t("After freezing, nobody can add, edit or delete targets for this year until Head Office opens a change window or unfreezes it.")}</p>
          )}
          {modal && modal.type === "close" && <p>{t("Frozen targets will be locked again immediately.")}</p>}
          {modal && modal.type !== "close" && (
            <Form.Group className="mb-3">
              <Form.Label>
                {modal.type === "window" ? t("Reason for the change (saved in history)") : t("Remarks")}
                {(modal.type === "window" || modal.type === "unfreeze") && <span className="text-danger"> *</span>}
              </Form.Label>
              <Form.Control as="textarea" rows={3} maxLength={500} value={modalText} onChange={(e) => setModalText(e.target.value)} />
            </Form.Group>
          )}
          {modal && modal.type === "window" && (
            <Form.Group>
              <Form.Label>{t("Keep the window open for")}</Form.Label>
              <Form.Select value={modalHours} onChange={(e) => setModalHours(Number(e.target.value))}>
                {[1, 2, 4, 8, 24, 48, 72].map((h) => <option key={h} value={h}>{h} {t("hours")}</option>)}
              </Form.Select>
            </Form.Group>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setModal(null)}>{t("Cancel")}</Button>
          <Button className="sh-cta-btn-solid" onClick={submitModal}>{t("Confirm")}</Button>
        </Modal.Footer>
      </Modal>
    </Layout>
  );
}

export default TargetFreeze;
