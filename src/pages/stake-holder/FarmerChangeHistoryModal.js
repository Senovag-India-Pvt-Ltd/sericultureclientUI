import React, { useEffect, useState } from "react";
import { Modal, Table, Button, Spinner, Tabs, Tab, Badge } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import api from "../../../src/services/auth/api";

const baseURL2 = process.env.REACT_APP_API_BASE_URL_REGISTRATION;

const HISTORY_TABS = {
  farmer: {
    url: "farmer-history",
    forbidden: "You are not authorised to view farmer change history.",
    failed: "Could not load farmer change history. Please try again.",
    empty: "No changes have been recorded for this farmer yet.",
  },
  land: {
    url: "farmer-land-history",
    forbidden: "You are not authorised to view land details change history.",
    failed: "Could not load land details change history. Please try again.",
    empty: "No land details changes have been recorded for this farmer yet.",
  },
};

const CHANGE_BADGES = {
  REGISTERED: { bg: "info", label: "Registered" },
  ADDED: { bg: "success", label: "Added" },
  UPDATED: { bg: "warning", text: "dark", label: "Updated" },
  REMOVED: { bg: "danger", label: "Removed" },
};

const sourceLabel = (source) => {
  if (!source) return "-";
  const parts = source.split("/").filter(Boolean);
  return parts[parts.length - 1] || source;
};

/** Loads one history list the first time its tab is opened. */
function useHistory(kind, active, farmerId, t) {
  const [state, setState] = useState({ loaded: false, loading: false, data: [], error: "" });

  useEffect(() => {
    setState({ loaded: false, loading: false, data: [], error: "" });
  }, [farmerId]);

  useEffect(() => {
    if (!active || !farmerId || state.loaded || state.loading) return;
    const cfg = HISTORY_TABS[kind];
    setState((s) => ({ ...s, loading: true, error: "" }));
    api
      .get(baseURL2 + `${cfg.url}/${farmerId}`)
      .then((response) =>
        setState({ loaded: true, loading: false, data: response.data.content || [], error: "" })
      )
      .catch((err) => {
        const message =
          err.response && err.response.status === 403 ? t(cfg.forbidden) : t(cfg.failed);
        setState({ loaded: true, loading: false, data: [], error: message });
      });
  }, [active, farmerId, state.loaded, state.loading]); // eslint-disable-line react-hooks/exhaustive-deps

  return state;
}

function HistoryStatus({ state, emptyText, t }) {
  if (state.loading || !state.loaded) {
    return (
      <div className="text-center py-4">
        <Spinner animation="border" size="sm" /> {t("Loading...")}
      </div>
    );
  }
  if (state.error) return <div className="alert alert-danger mb-0">{state.error}</div>;
  if (state.data.length === 0) return <div className="alert alert-info mb-0">{t(emptyText)}</div>;
  return null;
}

function FarmerHistoryTable({ state, t }) {
  const status = <HistoryStatus state={state} emptyText={HISTORY_TABS.farmer.empty} t={t} />;
  if (state.loading || !state.loaded || state.error || state.data.length === 0) return status;
  return (
    <>
      <p className="text-muted small mb-2">
        {t("Newest first. Each group is one save of the farmer record. 'Registered' shows the values the farmer was created with (original FRUITS values for Seva Sindhu farmers).")}
      </p>
      <div className="table-responsive">
        <Table bordered size="sm" className="fh-table mb-0">
          <thead>
            <tr>
              <th>{t("Date & Time")}</th>
              <th>{t("Changed By")}</th>
              <th>{t("Change")}</th>
              <th>{t("Field")}</th>
              <th>{t("Old Value")}</th>
              <th>{t("New Value")}</th>
              <th>{t("Changed Via")}</th>
            </tr>
          </thead>
          <tbody>
            {state.data.map((entry, gi) => {
              const badge = CHANGE_BADGES[entry.changeType || "UPDATED"] || { bg: "secondary", label: entry.changeType };
              return entry.changes.map((change, ci) => (
                <tr key={`${entry.changeBatchId}-${change.field}`} className={gi % 2 === 1 ? "fh-alt" : ""}>
                  {ci === 0 && (
                    <>
                      <td rowSpan={entry.changes.length} className="text-nowrap">{entry.changedOn || "-"}</td>
                      <td rowSpan={entry.changes.length}>{entry.changedBy || "-"}</td>
                      <td rowSpan={entry.changes.length}>
                        <Badge bg={badge.bg} text={badge.text}>{t(badge.label)}</Badge>
                      </td>
                    </>
                  )}
                  <td className="fw-semibold">{t(change.label)}</td>
                  <td className="fh-old">{change.oldValue ?? "-"}</td>
                  <td className="fh-new">{change.newValue ?? "-"}</td>
                  {ci === 0 && (
                    <td rowSpan={entry.changes.length} className="small" title={entry.source || ""}>
                      {sourceLabel(entry.source)}
                    </td>
                  )}
                </tr>
              ));
            })}
          </tbody>
        </Table>
      </div>
    </>
  );
}

function LandHistoryTable({ state, t }) {
  const status = <HistoryStatus state={state} emptyText={HISTORY_TABS.land.empty} t={t} />;
  if (state.loading || !state.loaded || state.error || state.data.length === 0) return status;
  return (
    <>
      <p className="text-muted small mb-2">
        {t("Newest first. Each group is one save of one land parcel.")}
      </p>
      <div className="table-responsive">
        <Table bordered size="sm" className="fh-table mb-0">
          <thead>
            <tr>
              <th>{t("Date & Time")}</th>
              <th>{t("Changed By")}</th>
              <th>{t("Land")}</th>
              <th>{t("Change")}</th>
              <th>{t("Field")}</th>
              <th>{t("Old Value")}</th>
              <th>{t("New Value")}</th>
              <th>{t("Changed Via")}</th>
            </tr>
          </thead>
          <tbody>
            {state.data.map((entry, gi) => {
              const badge = CHANGE_BADGES[entry.changeType] || { bg: "secondary", label: entry.changeType };
              const span = entry.changes.length;
              return entry.changes.map((change, ci) => (
                <tr key={`${entry.changeBatchId}-${change.field}`} className={gi % 2 === 1 ? "fh-alt" : ""}>
                  {ci === 0 && (
                    <>
                      <td rowSpan={span} className="text-nowrap">{entry.changedOn || "-"}</td>
                      <td rowSpan={span}>{entry.changedBy || "-"}</td>
                      <td rowSpan={span} className="text-nowrap">
                        {entry.landLabel || `${t("Land ID")} ${entry.farmerLandDetailsId}`}
                      </td>
                      <td rowSpan={span}>
                        <Badge bg={badge.bg} text={badge.text}>{t(badge.label)}</Badge>
                      </td>
                    </>
                  )}
                  <td className="fw-semibold">{t(change.label)}</td>
                  <td className="fh-old">{change.oldValue ?? "-"}</td>
                  <td className="fh-new">{change.newValue ?? "-"}</td>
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
    </>
  );
}

/**
 * Read-only farmer change history (who / when / old -> new), with tabs for farmer details and land details.
 * Props: show, onHide, farmerId, farmerLabel (optional text shown in the title), defaultTab ("farmer" | "land").
 */
function FarmerChangeHistoryModal({ show, onHide, farmerId, farmerLabel, defaultTab = "farmer" }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState(defaultTab);

  useEffect(() => {
    if (show) setTab(defaultTab);
  }, [show, defaultTab]);

  const farmerHistory = useHistory("farmer", show && tab === "farmer", farmerId, t);
  const landHistory = useHistory("land", show && tab === "land", farmerId, t);

  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <style>{historyStyles}</style>
      <Modal.Header closeButton>
        <Modal.Title>
          {t("Farmer Change History")}
          {farmerLabel ? ` - ${farmerLabel}` : ""}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Tabs activeKey={tab} onSelect={(k) => setTab(k)} className="mb-3 fh-tabs">
          <Tab eventKey="farmer" title={t("Farmer Details")}>
            <FarmerHistoryTable state={farmerHistory} t={t} />
          </Tab>
          <Tab eventKey="land" title={t("Land Details")}>
            <LandHistoryTable state={landHistory} t={t} />
          </Tab>
        </Tabs>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          {t("Close")}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

const historyStyles = `
  .fh-tabs .nav-link {
    font-weight: 600;
    color: #1e67a8;
  }
  .fh-tabs .nav-link.active {
    color: #ffffff;
    background: #1e67a8;
    border-color: #1e67a8;
  }
  .fh-table th {
    background: #1e67a8;
    color: #ffffff;
    font-size: 13px;
    white-space: nowrap;
  }
  .fh-table td {
    font-size: 13px;
    vertical-align: middle;
  }
  .fh-table tr.fh-alt td {
    background: #f5f8fc;
  }
  .fh-table td.fh-old {
    color: #a3261b;
    text-decoration: line-through;
    text-decoration-color: rgba(163, 38, 27, 0.4);
  }
  .fh-table td.fh-new {
    color: #17663a;
    font-weight: 600;
  }
`;

export default FarmerChangeHistoryModal;
