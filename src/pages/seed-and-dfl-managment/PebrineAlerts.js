// SD-012: Pebrine alerts and whole-lot rejection.
//
//  PebrineLotAlertsPanel       - grainage: every Pebrine positive lot, reject a lot,
//                                see who already received DFLs from it
//  PebrineBlockedLotsNotice    - grainage: short notice of blocked lots (sale/dispatch pages)
//  PebrineReceivedAlertsNotice - receiving unit: DFLs received from a Pebrine positive lot
import { Card, Button, Modal, Table, Badge, Alert } from "react-bootstrap";
import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import api from "../../services/auth/api";
import { Icon } from "../../components";
import { useTranslation } from "react-i18next";

const baseURLSeedDfl = process.env.REACT_APP_API_BASE_URL_SEED_DFL;

export const PEBRINE_POSITIVE = "Diseased";

const fmtDate = (d) => (d ? String(d).slice(0, 10) : "-");
const num = (n) => (n === null || n === undefined ? 0 : n);

export function LotStatusBadge({ status }) {
  const { t } = useTranslation();
  if (status === "REJECTED") return <Badge bg="secondary">{t("Rejected")}</Badge>;
  if (status === "BLOCKED") return <Badge bg="danger">{t("Blocked")}</Badge>;
  return null;
}

// alert shown right after a positive test is saved
export function showPebrinePositiveAlert(t, lotNumber) {
  return Swal.fire({
    icon: "warning",
    title: t("Pebrine positive - lot blocked"),
    html:
      `${t("Lot")} <b>${lotNumber || ""}</b> ${t(
        "has been blocked. Its DFLs cannot be sold, dispatched or accepted."
      )}<br/><br/>${t(
        "Reject the lot from Pebrine Alerts on the Testing Of Moth/Pupa list to discard its remaining DFLs."
      )}`,
  });
}

function usePebrineAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const load = useCallback(() => {
    setLoading(true);
    api
      .get(baseURLSeedDfl + `Testing/get-pebrine-alerts`)
      .then((res) => setAlerts(Array.isArray(res.data) ? res.data : []))
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { alerts, loading, load };
}

export function PebrineLotAlertsPanel({ onChanged, refreshKey }) {
  const { t } = useTranslation();
  const { alerts, load } = usePebrineAlerts();
  const [recipients, setRecipients] = useState(null); // { lotNumber, rows }

  useEffect(() => {
    if (refreshKey !== undefined) load();
  }, [refreshKey, load]);

  if (!alerts.length) return null;
  const blockedCount = alerts.filter((a) => a.lotStatus !== "REJECTED").length;

  const openRecipients = (a) => {
    api
      .get(baseURLSeedDfl + `Testing/get-pebrine-lot-recipients/${a.id}`)
      .then((res) => setRecipients({ lotNumber: a.lotNumber, rows: Array.isArray(res.data) ? res.data : [] }))
      .catch(() => setRecipients({ lotNumber: a.lotNumber, rows: [] }));
  };

  const rejectLot = (a) => {
    Swal.fire({
      icon: "warning",
      title: `${t("Reject Lot")} ${a.lotNumber}?`,
      html:
        `${t("All remaining DFLs of this lot will be discarded")}: <b>${num(a.remainingDfls)}</b>.<br/>` +
        `${t("This cannot be undone.")}` +
        (num(a.dispatchCount) > 0
          ? `<br/><br/><span style="color:#b42318">${num(a.dflsDispatched)} ${t(
              "DFLs of this lot were already sold/dispatched in"
            )} ${num(a.dispatchCount)} ${t("invoice(s). Inform those recipients.")}</span>`
          : ""),
      input: "textarea",
      inputLabel: t("Rejection Remarks"),
      inputPlaceholder: t("Enter Rejection Remarks"),
      inputAttributes: { maxlength: 500 },
      showCancelButton: true,
      confirmButtonText: t("Yes, reject the lot"),
      confirmButtonColor: "#d92d20",
      cancelButtonText: t("Cancel"),
      inputValidator: (value) => (!value || !value.trim() ? t("Rejection Remarks is required") : undefined),
    }).then((result) => {
      if (!result.isConfirmed) return;
      api
        .post(baseURLSeedDfl + `Testing/reject-pebrine-lot`, {
          id: a.id,
          rejectionRemarks: result.value.trim(),
        })
        .then((res) => {
          if (res.data.error) {
            Swal.fire({ icon: "error", title: t("Attempt was not successful"), text: res.data.message });
          } else {
            Swal.fire({ icon: "success", title: t("Lot rejected"), text: res.data.message });
            load();
            if (onChanged) onChanged();
          }
        })
        .catch(() =>
          Swal.fire({ icon: "error", title: t("Attempt was not successful"), text: t("Something went wrong!") })
        );
    });
  };

  return (
    <Card className="mb-3 pebrine-alert-card">
      <style>{pebrineStyles}</style>
      <Card.Header className="pebrine-alert-header">
        <Icon name="alert-fill" />
        <span>{t("Pebrine Alerts")}</span>
        {blockedCount > 0 ? (
          <Badge bg="light" text="danger" className="ms-2">
            {blockedCount} {t("awaiting rejection")}
          </Badge>
        ) : null}
      </Card.Header>
      <Card.Body className="p-0">
        <div style={{ overflowX: "auto" }}>
          <Table size="sm" className="mb-0 pebrine-table" hover>
            <thead>
              <tr>
                <th>{t("Lot Number")}</th>
                <th>{t("Examination Stage")}</th>
                <th>{t("Examination Date")}</th>
                <th>{t("Diseased Beds / Beds")}</th>
                <th>{t("Remaining DFLs")}</th>
                <th>{t("Already Sold / Dispatched")}</th>
                <th>{t("Status")}</th>
                <th>{t("Action")}</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((a) => (
                <tr key={a.id} className={a.lotStatus === "REJECTED" ? "text-muted" : ""}>
                  <td className="fw-semibold">{a.lotNumber}</td>
                  <td>{a.stage === "COCOON" ? t("Cocoon Test") : a.stage === "MOTH" ? t("Moth Test") : a.stage || "-"}</td>
                  <td>{fmtDate(a.examinationDate)}</td>
                  <td>
                    {a.numberOfDiseasedBeds ?? "-"} / {a.numberOfBeds ?? "-"}
                  </td>
                  <td>{a.lotStatus === "REJECTED" ? 0 : num(a.remainingDfls)}</td>
                  <td>
                    {num(a.dflsDispatched)}
                    {num(a.dispatchCount) > 0 ? ` (${num(a.dispatchCount)} ${t("invoice(s)")})` : ""}
                  </td>
                  <td>
                    <LotStatusBadge status={a.lotStatus || "BLOCKED"} />
                    {a.lotStatus === "REJECTED" ? (
                      <div className="small">
                        {fmtDate(a.rejectedDate)} · {num(a.dflsRejected)} {t("DFLs discarded")}
                        {a.rejectionRemarks ? <div title={a.rejectionRemarks}>{a.rejectionRemarks}</div> : null}
                      </div>
                    ) : null}
                  </td>
                  <td>
                    <div className="d-flex gap-2 flex-nowrap">
                      {a.lotStatus !== "REJECTED" ? (
                        <Button size="sm" variant="danger" onClick={() => rejectLot(a)}>
                          {t("Reject Lot")}
                        </Button>
                      ) : null}
                      {num(a.dispatchCount) > 0 ? (
                        <Button size="sm" variant="outline-danger" onClick={() => openRecipients(a)}>
                          {t("Recipients")}
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </Card.Body>

      <Modal show={!!recipients} onHide={() => setRecipients(null)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {t("DFLs already sold / dispatched from lot")} {recipients ? recipients.lotNumber : ""}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {recipients && recipients.rows.length ? (
            <div style={{ overflowX: "auto" }}>
              <Table size="sm" bordered>
                <thead>
                  <tr>
                    <th>{t("Invoice Number")}</th>
                    <th>{t("Date of Disposal")}</th>
                    <th>{t("Disposed To")}</th>
                    <th>{t("Name and Address")}</th>
                    <th>{t("FRUITS ID")}</th>
                    <th>{t("Number of DFLs")}</th>
                    <th>{t("Receipt Status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {recipients.rows.map((r) => (
                    <tr key={r.sodId}>
                      <td>{r.invoiceNumber || "-"}</td>
                      <td>{fmtDate(r.dateOfDisposal)}</td>
                      <td>{r.userType || "-"}</td>
                      <td>{r.nameAndAddressOfTheFarm || "-"}</td>
                      <td>{r.fruitsId || "-"}</td>
                      <td>{num(r.numberOfDflsDisposed)}</td>
                      <td>
                        {r.isAccepted === 1 ? t("Accepted") : r.isAccepted === 2 ? t("Rejected") : t("Pending")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          ) : (
            <p className="mb-0">{t("No records found")}</p>
          )}
        </Modal.Body>
      </Modal>
    </Card>
  );
}

export function PebrineBlockedLotsNotice() {
  const { t } = useTranslation();
  const { alerts } = usePebrineAlerts();
  const blocked = alerts.filter((a) => a.lotStatus !== "REJECTED");
  if (!blocked.length) return null;
  const lots = [...new Set(blocked.map((a) => a.lotNumber))];
  return (
    <Alert variant="danger" className="mb-3">
      <Icon name="alert-fill" className="me-1" />
      <b>{t("Pebrine positive lots are blocked")}:</b> {lots.join(", ")}.{" "}
      {t("They cannot be sold or dispatched. Reject them from Pebrine Alerts on the Testing Of Moth/Pupa list.")}
    </Alert>
  );
}

export function PebrineReceivedAlertsNotice() {
  const { t } = useTranslation();
  const [rows, setRows] = useState([]);
  useEffect(() => {
    api
      .get(baseURLSeedDfl + `Testing/get-pebrine-alerts-received`)
      .then((res) => setRows(Array.isArray(res.data) ? res.data : []))
      .catch(() => setRows([]));
  }, []);
  if (!rows.length) return null;
  return (
    <Alert variant="danger" className="mb-3">
      <div className="mb-2">
        <Icon name="alert-fill" className="me-1" />
        <b>{t("Pebrine Alert")}:</b>{" "}
        {t("DFLs you received come from lots that their grainage found Pebrine positive. Pending receipts from these lots cannot be accepted. Please reject them.")}
      </div>
      <div style={{ overflowX: "auto" }}>
        <Table size="sm" className="mb-0 bg-white">
          <thead>
            <tr>
              <th>{t("Lot Number")}</th>
              <th>{t("Grainage")}</th>
              <th>{t("Invoice Number")}</th>
              <th>{t("Date of Disposal")}</th>
              <th>{t("Number of DFLs")}</th>
              <th>{t("Examination Date")}</th>
              <th>{t("Receipt Status")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.sodId}>
                <td className="fw-semibold">{r.lotNumber}</td>
                <td>{r.grainageName || "-"}</td>
                <td>{r.invoiceNumber || "-"}</td>
                <td>{fmtDate(r.dateOfDisposal)}</td>
                <td>{num(r.numberOfDflsDisposed)}</td>
                <td>{fmtDate(r.examinationDate)}</td>
                <td>{r.isAccepted === 1 ? t("Accepted") : r.isAccepted === 2 ? t("Rejected") : t("Pending")}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </Alert>
  );
}

const pebrineStyles = `
  .pebrine-alert-card {
    border: 1px solid #f5c2c0;
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 4px 14px rgba(217, 45, 32, 0.12);
  }
  .pebrine-alert-header {
    display: flex;
    align-items: center;
    gap: 8px;
    background: linear-gradient(90deg, #b42318 0%, #d92d20 100%);
    color: #fff;
    font-weight: 700;
    letter-spacing: 0.2px;
  }
  .pebrine-table th {
    background: #fef3f2;
    color: #7a271a;
    font-size: 12.5px;
    font-weight: 600;
    white-space: nowrap;
  }
  .pebrine-table td {
    font-size: 13px;
    vertical-align: middle;
  }
`;
