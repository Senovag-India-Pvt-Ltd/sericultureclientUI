// SV-012: read-only card on the Service Application page when it was opened from a field officer's mobile subsidy case.
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Icon } from "../../../components";
import { mapLink, fmt, styles as msStyles } from "./mobileSubsidyUi";

function MobileSubsidyCaseBanner({ info }) {
  const { t } = useTranslation();
  if (!info) return null;
  const state = info.loadError ? "error" : info.serviceFormId ? "done" : info.status === "REJECTED" ? "error" : !info.canProcess ? "warn" : "ok";
  const message = info.loadError
    ? info.loadError
    : info.serviceFormId
    ? t("The application has been created for this case.")
    : info.status === "REJECTED"
    ? `${t("This case was rejected")}: ${info.rejectReason || "-"}`
    : !info.canProcess
    ? t("This case is routed to another TSC.")
    : t("FRUITS ID, scheme, sub-scheme and component are filled from the case. Complete the remaining details and save.");
  return (
    <div className={`msc-banner is-${state}`}>
      <style>{msStyles}</style>
      <div className="msc-banner-head">
        <span className="msc-banner-icon"><Icon name="mobile" /></span>
        <div>
          <div className="msc-banner-title">{t("Source: Field officer mobile case")} {info.referenceNo && <b>{info.referenceNo}</b>}</div>
          <div className="msc-banner-msg">{message}</div>
        </div>
      </div>
      {!info.loadError && (
        <div className="msc-kv">
          <span>{t("Beneficiary")}</span><b>{info.beneficiaryName || "-"} · {info.fruitsId} ({t(info.beneficiaryType || "")})</b>
          <span>{t("Subsidy")}</span><b>{info.subSchemeName || "-"}{info.componentName ? ` · ${info.componentName}` : ""}</b>
          <span>{t("Started by")}</span><b>{info.startedBy || "-"} · {fmt(info.capturedAt)}</b>
          {info.latitude != null && (
            <><span>{t("Location")}</span><b><a href={mapLink(info)} target="_blank" rel="noopener noreferrer">{Number(info.latitude).toFixed(5)}, {Number(info.longitude).toFixed(5)}</a>{info.accuracyM != null ? ` (±${Math.round(info.accuracyM)} m)` : ""}</b></>
          )}
          {info.remarks && <><span>{t("Remarks")}</span><b>{info.remarks}</b></>}
          {info.serviceFormId && <><span>{t("Application")}</span><b><Link to={`/seriui/service-application-edit/${info.serviceFormId}`}>{info.arn || t("Open")}</Link></b></>}
        </div>
      )}
    </div>
  );
}

export default MobileSubsidyCaseBanner;
