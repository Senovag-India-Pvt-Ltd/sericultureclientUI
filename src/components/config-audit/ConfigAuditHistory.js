import { useState } from "react";
import { Button, Modal, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Icon from "../Icon/Icon";
import api from "../../services/auth/api";
import { ACTIONS, AUDIT_BASE, auditStyles, fieldLabel, fmtDate, groupEvents, show } from "./configAuditUi";

// SV-017: "History" button for a scheme rule / parameter record. Opens the record's audit trail: every add, change
// (old -> new value per field), delete and refused attempt, with who did it, their role and when.
function ConfigAuditHistory({ entityName, recordId, title, size, className }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");

  const load = () => {
    setOpen(true);
    setLoading(true);
    setError("");
    api
      .post(AUDIT_BASE + "history", { entityName, recordId: String(recordId) })
      .then((r) => {
        const c = r.data?.content || {};
        if (c.error) {
          setError(c.error_description || t("Not available"));
          setEvents([]);
        } else {
          setEvents(groupEvents(c.items));
        }
      })
      .catch(() => {
        setError(t("Something went wrong!"));
        setEvents([]);
      })
      .finally(() => setLoading(false));
  };

  if (recordId === undefined || recordId === null || recordId === "") return null;

  return (
    <>
      <Button
        type="button"
        variant="outline-secondary"
        size={size}
        className={className}
        onClick={load}
        title={t("Change history")}
      >
        <Icon name="history" />
        <span>{t("History")}</span>
      </Button>

      <Modal show={open} onHide={() => setOpen(false)} size="lg" centered scrollable>
        <style>{auditStyles}</style>
        <Modal.Header closeButton>
          <Modal.Title>
            {t("Change history")}
            {title ? ` · ${title}` : ""} <small className="text-soft">#{recordId}</small>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ background: "#f9fafc" }}>
          {loading ? (
            <div className="cah-empty"><Spinner /></div>
          ) : error ? (
            <div className="cah-empty">{error}</div>
          ) : events.length === 0 ? (
            <div className="cah-empty">{t("No changes recorded for this record yet.")}</div>
          ) : (
            events.map((e) => {
              const a = ACTIONS[e.action] || { label: e.action, tone: "edit" };
              return (
                <div key={e.key} className="cah-event">
                  <div className="hd">
                    <span className={`cah-badge ${a.tone}`}>{t(a.label)}</span>
                    <span>{fmtDate(e.changedDate)}</span>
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
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={() => setOpen(false)}>{t("Close")}</Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default ConfigAuditHistory;
