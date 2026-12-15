import { useTranslation } from "react-i18next";
import Icon from "../Icon/Icon";
import { ACTIONS, fieldLabel, fmtDate, fmtTime, relTime, show } from "./configAuditUi";

// SV-017: one change event (a save) of a scheme rule / parameter: who, when, and old -> new per field.
// Shared by the Scheme Config Audit Log page and the per-record History popup so both look the same.
function AuditEventCard({ event, showScreen = true }) {
  const { t } = useTranslation();
  const a = ACTIONS[event.action] || { label: event.action, tone: "edit", icon: "edit-alt" };
  const user = event.changedBy || "-";

  return (
    <div className={`cah-card tone-${a.tone}`}>
      <div className="cah-card-hd">
        <span className={`cah-dot ${a.tone}`}><Icon name={a.icon} /></span>
        <div className="cah-card-title">
          <div className="cah-card-line1">
            {showScreen && <span className="cah-screen">{event.configName}</span>}
            {event.recordId && <span className="cah-rec">#{event.recordId}</span>}
            <span className={`cah-badge ${a.tone}`}>{t(a.label)}</span>
          </div>
          <div className="cah-card-line2">
            <span className="cah-avatar">{user.charAt(0).toUpperCase()}</span>
            <b>{user}</b>
            {event.roleName && <span className="cah-role">{event.roleName}</span>}
          </div>
        </div>
        <div className="cah-when" title={fmtDate(event.changedDate)}>
          <span className="rel">{relTime(event.changedDate)}</span>
          <span className="abs">{fmtTime(event.changedDate)}</span>
        </div>
      </div>

      {event.fields.length > 0 ? (
        <div className="cah-diff">
          <div className="cah-diff-head">
            <span>{t("Field")}</span><span>{t("Old value")}</span><span /><span>{t("New value")}</span>
          </div>
          {event.fields.map((f) => (
            <div className="cah-diff-row" key={f.id}>
              <span className="fld">{fieldLabel(f.fieldName)}</span>
              <span className={`val ${f.oldValue != null && f.oldValue !== "" ? "cah-old" : "cah-none"}`}>{show(f.oldValue)}</span>
              <span className="arr"><Icon name="arrow-long-right" /></span>
              <span className={`val ${f.newValue != null && f.newValue !== "" ? "cah-new" : "cah-none"}`}>{show(f.newValue)}</span>
            </div>
          ))}
        </div>
      ) : event.action === "DENIED" ? (
        <div className="cah-denied">
          <Icon name="shield-alert" />
          <div>
            <div>{t("This change was blocked because the user's role does not have permission for this screen. Nothing was saved.")}</div>
            {event.requestPath && <code>{event.requestPath}</code>}
          </div>
        </div>
      ) : (
        event.requestPath && <div className="cah-path"><code>{event.requestPath}</code></div>
      )}
    </div>
  );
}

export default AuditEventCard;
