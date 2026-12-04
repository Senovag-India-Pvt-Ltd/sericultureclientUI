import { useCallback, useEffect, useState } from "react";
import { Button, Form, Modal, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import Icon from "../Icon/Icon";
import api from "../../services/auth/api";
import {
  ACTIONS, CRC_EXCEPTION_BASE, LEVELS, SMS, STATUSES, crcStyles, dmy, dmyTime, money, ruleLabel, swalClasses,
} from "./crcExceptionUi";

// SV-019: one CRC sale exception - why it was raised, the sale as recorded then and now, who was alerted (with SMS
// and acknowledgement status), the full action trail, and Review / Close / Reopen with a remark.

const SALE_FIELDS = [
  ["receiptNo", "receiptNo", "Receipt No"],
  ["fruitsId", "fruitsId", "FRUITS ID"],
  ["farmerName", "farmerName", "Farmer"],
  ["lotNumberRsp", "lotRsp", "Lot (RSP)"],
  ["numbersOfDfls", "dfls", "DFLs"],
  ["ratePer100Dfls", "rate", "Rate per 100 DFLs", money],
  ["price", "price", "Price", money],
  ["hatchingDate", "hatchingDate", "Hatching date", dmy],
  ["dispatchDate", "dispatchDate", "Dispatch date", dmy],
];

const same = (a, b) => String(a ?? "").substring(0, 10) === String(b ?? "").substring(0, 10)
  || (a !== null && b !== null && a !== undefined && b !== undefined && Number(a) === Number(b));

function CrcExceptionDetail({ id, show, onHide, onChanged }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [remark, setRemark] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!id) return;
    setData(null);
    api.get(`${CRC_EXCEPTION_BASE}${id}`)
      .then((r) => {
        const c = r.data?.content;
        if (c?.error) {
          Swal.fire({ icon: "warning", title: t("Not available"), text: c.error_description, buttonsStyling: false, customClass: swalClasses });
          onHide();
        } else {
          setData(c);
        }
      })
      .catch(() => { onHide(); });
  }, [id, onHide, t]);

  useEffect(() => { if (show) { setRemark(""); load(); } }, [show, load]);

  const act = (action) => {
    if (action !== "REVIEW" && remark.trim().length < 5) {
      Swal.fire({ icon: "info", title: t("Remark required"), text: t("Enter a remark (at least 5 characters) explaining the decision."),
        buttonsStyling: false, customClass: swalClasses });
      return;
    }
    setBusy(true);
    api.post(`${CRC_EXCEPTION_BASE}${id}/action`, { action, remark: remark.trim() })
      .then((r) => {
        const c = r.data?.content;
        if (c?.error) {
          Swal.fire({ icon: "warning", title: t("Not saved"), text: c.error_description, buttonsStyling: false, customClass: swalClasses });
          return;
        }
        setData(c);
        setRemark("");
        onChanged?.();
        Swal.fire({ icon: "success", title: t("Saved"), timer: 1400, showConfirmButton: false, customClass: swalClasses });
      })
      .catch(() => Swal.fire({ icon: "error", title: t("Not saved"), text: t("Something went wrong!"), buttonsStyling: false, customClass: swalClasses }))
      .finally(() => setBusy(false));
  };

  const e = data?.exception;
  const cur = data?.currentSale;
  const st = STATUSES[e?.status] || { label: e?.status, tone: "closed" };
  const live = e && (e.status === "OPEN" || e.status === "REVIEWED");

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable dialogClassName="crx-modal" contentClassName="border-0">
      <style>{crcStyles}</style>
      <Modal.Header closeButton>
        <Modal.Title>
          <Icon name="shield-alert" />
          <span>{t("CRC sale exception")}{e ? ` #${e.id}` : ""}</span>
          {e && <span className={`crx-badge ${st.tone}`}>{t(st.label)}</span>}
          {e && <span className={`crx-badge ${e.severity === "HIGH" ? "high" : "medium"}`}>{e.severity}</span>}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {!data ? <div className="crx-empty"><Spinner /></div> : (
          <>
            <div className="crx-card">
              <h6>{t(ruleLabel(e.ruleCode, e.ruleLabel))}</h6>
              <div className="crx-reason">{e.detail}</div>
              <div className="text-soft small mt-1">
                {t("Detected")} {dmyTime(e.detectedDate)} · {t("Entered by")} <b>{e.enteredByUsername || "-"}</b>
                {" · "}{e.tscName || "-"}{e.districtName ? `, ${e.districtName}` : ""}
              </div>
            </div>

            <div className="crx-card">
              <h6>{t("Sale")} - {t("as recorded at detection")}{cur ? ` / ${t("now")}` : ""}</h6>
              <div className="crx-grid">
                {SALE_FIELDS.map(([snapKey, curKey, label, fmt]) => {
                  const f = fmt || ((v) => (v === null || v === undefined || v === "" ? "-" : v));
                  const changed = cur && !same(e[snapKey], cur[curKey]);
                  return (
                    <div key={snapKey}>
                      <span>{t(label)}</span>
                      {f(e[snapKey])}
                      {changed && <span className="changed">{t("now")}: {f(cur[curKey])}</span>}
                    </div>
                  );
                })}
              </div>
              {!cur && <div className="text-danger small mt-2">{t("The sale record no longer exists.")}</div>}
            </div>

            <div className="crx-card">
              <h6>{t("Officials alerted")} ({data.recipients.length})</h6>
              {data.recipients.length === 0 ? (
                <div className="text-soft small">{t("No official is mapped to this TSC / taluk / district; visible to state-level users.")}</div>
              ) : (
                <div className="table-responsive">
                  <table className="crx-table">
                    <thead><tr><th>{t("Level")}</th><th>{t("Official")}</th><th>{t("Designation")}</th><th>SMS</th><th>{t("Acknowledged")}</th></tr></thead>
                    <tbody>
                      {data.recipients.map((r) => {
                        const s = SMS[r.smsStatus] || { label: r.smsStatus || "-", tone: "muted" };
                        return (
                          <tr key={r.userMasterId}>
                            <td>{t(LEVELS[r.recipientLevel] || r.recipientLevel)}</td>
                            <td><b>{r.username}</b>{r.name ? <div className="text-soft">{r.name}</div> : null}</td>
                            <td>{r.designation || "-"}</td>
                            <td><span className={`crx-badge ${s.tone}`}>{t(s.label)}</span></td>
                            <td>{r.acknowledgedDate ? dmyTime(r.acknowledgedDate) : <span className="text-soft">{t("Not yet")}</span>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="crx-card">
              <h6>{t("Action trail")}</h6>
              <ul className="crx-trail">
                {data.actions.map((a) => {
                  const k = ACTIONS[a.action] || { label: a.action, tone: "info" };
                  return (
                    <li key={a.id} className={k.tone}>
                      <div className="t">{t(k.label)}</div>
                      <div className="m">{dmyTime(a.actionDate)} · {a.username || t("system")}</div>
                      {a.remark && <div className="r">{a.remark}</div>}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="crx-card mb-0">
              <h6>{live ? t("Review") : t("Reopen")}</h6>
              <div className="crx-act">
                <Form.Control as="textarea" value={remark} maxLength={1000} onChange={(ev) => setRemark(ev.target.value)}
                  placeholder={live ? t("Findings / reason for closing (required to close)") : t("Reason for reopening (required)")} />
                {e.status === "OPEN" && (
                  <Button variant="outline-primary" disabled={busy} onClick={() => act("REVIEW")}>
                    <Icon name="eye" /><span>{t("Mark under review")}</span>
                  </Button>
                )}
                {live && (
                  <Button variant="primary" disabled={busy} onClick={() => act("CLOSE")}>
                    {busy ? <Spinner size="sm" /> : <Icon name="lock" />}<span>{t("Close")}</span>
                  </Button>
                )}
                {!live && (
                  <Button variant="outline-danger" disabled={busy} onClick={() => act("REOPEN")}>
                    {busy ? <Spinner size="sm" /> : <Icon name="unlock" />}<span>{t("Reopen")}</span>
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </Modal.Body>
    </Modal>
  );
}

export default CrcExceptionDetail;
