import { useCallback, useEffect, useState } from "react";
import { Button, Form, Modal, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Layout from "../../../layout/default";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";
import { BASE, STATUS, errorText, fmt, isError, mapLink, styles, swal, useClearFixedHeader } from "./mobileSubsidyUi";

// SV-012: TSC inbox of subsidy cases started by field officers on mobile. Cases are routed to the TSC Geo Mapping
// officer, else the beneficiary's TSC (administrators see all). Process = the existing Service Application page,
// pre-filled from the case; saving there creates the application (ARN) and moves the case to "Application created".

const ROUTING = {
  OFFICER: "Assigned to officer",
  TSC: "Beneficiary's TSC",
  FIELD_OFFICER_TSC: "Field officer's TSC",
  MAPPING_MISSING: "No TSC found",
};

function MobileSubsidyCases() {
  const { t } = useTranslation();
  const headerGapRef = useClearFixedHeader();
  const navigate = useNavigate();
  const [status, setStatus] = useState("SUBMITTED");
  const [q, setQ] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(null);

  const load = useCallback((st = status, text = q) => {
    setLoading(true);
    api.get(BASE + "cases", { params: { status: st, q: text.trim() || undefined } })
      .then((r) => {
        if (isError(r)) { swal({ icon: "warning", title: errorText(r) }); setData({ items: [] }); return; }
        setData(r.data?.content || { items: [] });
      })
      .catch(() => setData({ items: [] }))
      .finally(() => setLoading(false));
  }, [status, q]);

  useEffect(() => { load(status, q); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const process = (c) => {
    if (c.serviceFormId) navigate(`/seriui/service-application-edit/${c.serviceFormId}`);
    else navigate(`/seriui/service-application?mobileSubsidyCaseId=${c.id}`);
  };

  const reject = async (c) => {
    const ans = await swal({
      icon: "warning", title: `${t("Reject case")} ${c.referenceNo}?`, input: "textarea",
      inputPlaceholder: t("Reason (shown to the field officer)"), inputAttributes: { maxlength: 500 },
      showCancelButton: true, confirmButtonText: t("Reject"), cancelButtonText: t("Cancel"),
      inputValidator: (v) => (!v || !v.trim() ? t("Enter the reason") : undefined),
    });
    if (!ans.isConfirmed) return;
    try {
      const r = await api.post(BASE + `cases/${c.id}/reject`, { reason: ans.value });
      if (isError(r)) { swal({ icon: "warning", title: t("Not rejected"), text: errorText(r) }); return; }
      setOpen(null);
      swal({ icon: "success", title: t("Case rejected"), timer: 1600, showConfirmButton: false });
      load();
    } catch {
      swal({ icon: "error", title: t("Not rejected"), text: t("Something went wrong!") });
    }
  };

  const items = data?.items || [];

  return (
    <Layout title={t("Mobile Subsidy Cases")}>
      <style>{styles}</style>
      <div className="msc" ref={headerGapRef}>
        <div className="msc-hero tsc">
          <div className="msc-hero-icon"><Icon name="inbox" /></div>
          <div style={{ flex: "1 1 260px", position: "relative", zIndex: 1 }}>
            <h2>{t("Mobile Subsidy Cases")}</h2>
            <p>{t("Subsidy cases started by field officers on mobile and routed to your TSC. Process them in the Service Application page.")}</p>
          </div>
        </div>

        <div className="msc-card">
          <div className="msc-body">
            <div className="msc-chips">
              {[["SUBMITTED", "New"], ["IN_PROCESS", "Application created"], ["REJECTED", "Rejected"], ["ALL", "All"]].map(([k, l]) => (
                <button type="button" key={k} className={`msc-chip ${status === k ? "on" : ""}`} onClick={() => setStatus(k)}>{t(l)}</button>
              ))}
              <Form.Control placeholder={t("Reference / FRUITS ID / name / ARN")} value={q} onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") load(status, q); }} />
              <Button size="sm" variant="light" onClick={() => load(status, q)} title={t("Search")}><Icon name="search" /></Button>
            </div>

            {loading || !data ? <div className="msc-empty"><Spinner /></div> : items.length === 0 ? (
              <div className="msc-empty"><Icon name="inbox" /><p className="mt-2 mb-0">{t("No cases here.")}</p></div>
            ) : (
              <div className="msc-list">
                {items.map((c) => {
                  const st = STATUS[c.status] || STATUS.SUBMITTED;
                  return (
                    <div key={c.id} className="msc-item">
                      <div className="top">
                        <span className="ref">{c.referenceNo}</span>
                        <span className={`msc-badge ${st.tone}`}><Icon name={st.icon} /> {t(st.label)}</span>
                        <span className="msc-badge type">{t(c.beneficiaryType)}</span>
                        {c.routing === "MAPPING_MISSING" && <span className="msc-badge warn">{t(ROUTING.MAPPING_MISSING)}</span>}
                        <span className="when">{fmt(c.syncedAt)}</span>
                      </div>
                      <div className="ln"><b>{c.beneficiaryName || "-"}</b> · {c.fruitsId}{c.village ? ` · ${c.village}` : ""}{c.taluk ? `, ${c.taluk}` : ""}</div>
                      <div className="ln">{c.subSchemeName}{c.componentName ? ` · ${c.componentName}` : ""} · {t("FY")} {c.financialYear}</div>
                      <div className="ln">{t("Started by")} {c.startedBy || "-"} · {fmt(c.capturedAt)}{c.officerName ? ` · ${t("Officer")}: ${c.officerName}` : ""}</div>
                      {c.arn && <div className="ln">{t("ARN")}: <b>{c.arn}</b>{c.applicationStage ? ` · ${c.applicationStage}` : ""}</div>}
                      {c.status === "REJECTED" && <div className="ln" style={{ color: "#a33d55" }}>{t("Reason")}: {c.rejectReason || "-"}</div>}
                      <div className="acts">
                        <button type="button" onClick={() => setOpen(c)}><Icon name="eye" /> {t("View")}</button>
                        {c.canProcess && <button type="button" className="primary" onClick={() => process(c)}><Icon name="arrow-right" /> {t("Process")}</button>}
                        {c.serviceFormId && <button type="button" className="primary" onClick={() => process(c)}><Icon name="arrow-right" /> {t("Open application")}</button>}
                        {c.canProcess && <button type="button" className="danger" onClick={() => reject(c)}><Icon name="cross-circle" /> {t("Reject")}</button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal show={!!open} onHide={() => setOpen(null)} centered className="msc-modal">
        <Modal.Header closeButton><Modal.Title>{open?.referenceNo}</Modal.Title></Modal.Header>
        <Modal.Body>
          {open && (
            <div className="msc-kv" style={{ marginTop: 0 }}>
              <span>{t("Status")}</span><b>{t((STATUS[open.status] || STATUS.SUBMITTED).label)}</b>
              <span>{t("Beneficiary")}</span><b>{open.beneficiaryName || "-"} · {open.fruitsId} ({t(open.beneficiaryType)})</b>
              <span>{t("Address")}</span><b>{[open.village, open.taluk, open.district].filter(Boolean).join(", ") || "-"}</b>
              <span>{t("Scheme")}</span><b>{open.schemeName}</b>
              <span>{t("Subsidy")}</span><b>{open.subSchemeName}{open.componentName ? ` · ${open.componentName}` : ""}</b>
              <span>{t("Financial year")}</span><b>{open.financialYear || "-"}</b>
              <span>{t("Started by")}</span><b>{open.startedBy || "-"}</b>
              <span>{t("Started on")}</span><b>{fmt(open.capturedAt)} ({t("synced")} {fmt(open.syncedAt)})</b>
              <span>{t("Routed to")}</span><b>{open.tscName || "-"} · {t(ROUTING[open.routing] || open.routing || "-")}{open.officerName ? ` · ${open.officerName}` : ""}</b>
              <span>{t("Location")}</span>
              <b>{open.latitude != null ? (
                <a href={mapLink(open)} target="_blank" rel="noopener noreferrer">{Number(open.latitude).toFixed(5)}, {Number(open.longitude).toFixed(5)}{open.accuracyM != null ? ` (±${Math.round(open.accuracyM)} m)` : ""}</a>
              ) : t("Not captured")}</b>
              {open.remarks && <><span>{t("Remarks")}</span><b>{open.remarks}</b></>}
              {open.arn && <><span>{t("ARN")}</span><b>{open.arn}{open.applicationStage ? ` · ${open.applicationStage}` : ""}</b></>}
              {open.processedBy && <><span>{t("Processed by")}</span><b>{open.processedBy} · {fmt(open.processedAt)}</b></>}
              {open.rejectReason && <><span>{t("Reason")}</span><b>{open.rejectReason}</b></>}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          {open?.canProcess && <Button variant="outline-danger" onClick={() => reject(open)}><Icon name="cross-circle" /> {t("Reject")}</Button>}
          {(open?.canProcess || open?.serviceFormId) && <Button className="msc-btn-primary" onClick={() => process(open)}><Icon name="arrow-right" /> {open.serviceFormId ? t("Open application") : t("Process")}</Button>}
          <Button variant="light" onClick={() => setOpen(null)}>{t("Close")}</Button>
        </Modal.Footer>
      </Modal>
    </Layout>
  );
}

export default MobileSubsidyCases;
