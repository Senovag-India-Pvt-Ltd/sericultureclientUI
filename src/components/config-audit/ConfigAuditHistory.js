import { useState } from "react";
import { Button, Modal, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Icon from "../Icon/Icon";
import api from "../../services/auth/api";
import { AUDIT_BASE, auditStyles, groupByDay, groupEvents } from "./configAuditUi";
import AuditEventCard from "./AuditEventCard";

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
        <style>{auditStyles + ".cah-day{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:#8094ae;margin:4px 2px 8px}"}</style>
        <Modal.Header closeButton>
          <Modal.Title as="div">
            <div className="d-flex align-items-center gap-2">
              <span className="cah-dot edit"><Icon name="history" /></span>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700, color: "#1c2b46" }}>{t("Change history")}</div>
                <div className="text-soft" style={{ fontSize: 12.5 }}>
                  {title}{title ? " · " : ""}<span className="cah-rec">#{recordId}</span>
                </div>
              </div>
            </div>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ background: "#f9fafc" }}>
          {loading ? (
            <div className="cah-empty"><Spinner /></div>
          ) : error ? (
            <div className="cah-empty"><Icon name="alert-circle" />{error}</div>
          ) : events.length === 0 ? (
            <div className="cah-empty"><Icon name="history" />{t("No changes recorded for this record yet.")}</div>
          ) : (
            groupByDay(events).map((g) => (
              <div key={g.key}>
                <div className="cah-day">{t(g.label)}</div>
                {g.events.map((e) => <AuditEventCard key={e.key} event={e} showScreen={false} />)}
              </div>
            ))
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
