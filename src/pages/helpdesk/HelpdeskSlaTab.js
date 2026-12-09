import React, { useEffect, useMemo, useState } from "react";
import { Form, Row, Col, Button, Table, Badge, Spinner, Modal } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import { Icon } from "../../components";
import { ChartBar } from "../../components/Chart/Charts";
import api from "../../services/auth/api";
import { KpiTile, SectionCard } from "./HelpdeskAnalyticsUi";

const baseURLHelpdesk = process.env.REACT_APP_API_BASE_URL_HELPDESK;

const SLA_FILTERS = [
  { value: "", label: "All tickets" },
  { value: "BREACHED", label: "Breached (response or resolution)" },
  { value: "RESPONSE_BREACHED", label: "Response breached" },
  { value: "RESOLUTION_BREACHED", label: "Resolution breached" },
  { value: "MET", label: "Met (both)" },
  { value: "PENDING", label: "Pending (not yet due)" },
  { value: "PAUSED", label: "Paused (user not reachable)" },
];

const SLA_BADGE = {
  MET: { bg: "success", label: "Met" },
  BREACHED: { bg: "danger", label: "Breached" },
  PENDING: { bg: "warning", text: "dark", label: "Pending" },
  NO_TARGET: { bg: "secondary", label: "No SLA" },
  PAUSED: { bg: "info", text: "dark", label: "Paused" },
};

const RESUME_REASON = {
  USER_REPLIED: "User replied",
  STAFF_MESSAGE: "Staff message",
  STATUS_CHANGE: "Status changed",
  ASSIGNED: "Assigned",
  SOLUTION: "Solution submitted",
};

const hrs = (h) => (h === null || h === undefined ? "-" : `${h} h`);
const pct = (p) => (p === null || p === undefined ? "-" : `${p}%`);
const monthLabel = (ym) => {
  const [y, m] = ym.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleString("en-IN", { month: "short", year: "2-digit" });
};
const errorText = (err, fallback) => {
  const msgs = err && err.response && err.response.data && err.response.data.errorMessages;
  return Array.isArray(msgs) && msgs.length ? msgs.join("\n") : fallback;
};

/** Outcome of one SLA leg: badge, and for a breach how many hours late. */
function SlaCell({ status, deviation, actual, due, pausedSince, pausedHours, t }) {
  const b = SLA_BADGE[status] || { bg: "secondary", label: status || "-" };
  return (
    <div className="small">
      <Badge bg={b.bg} text={b.text}>{t(b.label)}</Badge>
      {status === "BREACHED" && deviation != null && (
        <span className="ms-1 text-danger fw-semibold">{t("by {{h}} h", { h: deviation })}</span>
      )}
      {status === "PAUSED" && pausedSince && (
        <div className="text-muted mt-1">{t("Waiting for user since {{d}}", { d: pausedSince })}</div>
      )}
      {pausedHours != null && (
        <div className="text-muted">{t("Waiting for user")}: {pausedHours} h</div>
      )}
      <div className="text-muted mt-1">
        {t("Due")}: {due || "-"}
      </div>
      <div>
        {t("Done")}: {actual || "-"}
      </div>
    </div>
  );
}

/**
 * SLA Performance (HD-006): response and resolution times of helpdesk tickets against the agreed SLA hours,
 * breaches and how late, summary %, SLA settings and each ticket's status history.
 */
function HelpdeskSlaTab({ filters }) {
  const { t } = useTranslation();
  const [slaStatus, setSlaStatus] = useState("");
  const [excludeEstimated, setExcludeEstimated] = useState(false);
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [detail, setDetail] = useState(null);
  const [settings, setSettings] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const params = useMemo(() => {
    const p = {};
    Object.entries(filters || {}).forEach(([k, v]) => {
      if (v && k !== "categoryId") p[k] = v;
    });
    if (slaStatus) p.slaStatus = slaStatus;
    if (excludeEstimated) p.excludeEstimated = true;
    return p;
  }, [filters, slaStatus, excludeEstimated]);

  useEffect(() => {
    setPage(0);
  }, [params]);

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .get(baseURLHelpdesk + "hd-sla/report", { params: { ...params, pageNumber: page, size: 20 } })
      .then((res) => setData(res.data.content))
      .catch((err) => {
        setData(null);
        setError(
          err.response && err.response.status === 403
            ? t("You are not authorised to view helpdesk analytics.")
            : errorText(err, t("Could not load the SLA report. Please check that the SLA tables have been created."))
        );
      })
      .finally(() => setLoading(false));
  }, [params, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const download = () => {
    setDownloading(true);
    api
      .get(baseURLHelpdesk + "hd-sla/export", { params, responseType: "blob" })
      .then((res) => {
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `helpdesk-sla-${data ? data.fromDate : ""}-to-${data ? data.toDate : ""}.xlsx`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      })
      .catch(() => Swal.fire({ icon: "error", title: t("Download failed"), text: t("Please try again.") }))
      .finally(() => setDownloading(false));
  };

  const openTicket = (id) => {
    setDetail({ loading: true });
    api
      .get(baseURLHelpdesk + `hd-sla/ticket/${id}`)
      .then((res) => setDetail(res.data.content))
      .catch((err) => setDetail({ error: errorText(err, t("Could not load the ticket history.")) }));
  };

  const openSettings = () => {
    setSettings({ loading: true });
    api
      .get(baseURLHelpdesk + "hd-sla/settings")
      .then((res) => setSettings(res.data.content))
      .catch((err) => setSettings({ error: errorText(err, t("Could not load SLA settings.")) }));
  };

  const changeSetting = (i, key, value) => {
    const severities = settings.severities.map((s, n) => (n === i ? { ...s, [key]: value } : s));
    setSettings({ ...settings, severities });
  };

  const saveSettings = () => {
    setSavingSettings(true);
    api
      .post(
        baseURLHelpdesk + "hd-sla/settings",
        settings.severities.map((s) => ({ hdSeverityId: s.hdSeverityId, responseHours: s.responseHours, resolutionHours: s.resolutionHours }))
      )
      .then((res) => {
        setSettings(res.data.content);
        Swal.fire({ icon: "success", title: t("SLA hours saved"), text: t("They apply to tickets raised from now on."), timer: 2500 });
      })
      .catch((err) => Swal.fire({ icon: "error", title: t("Not saved"), text: errorText(err, t("Please try again.")) }))
      .finally(() => setSavingSettings(false));
  };

  const chart = useMemo(() => {
    if (!data || !data.monthly) return null;
    return {
      labels: data.monthly.map((m) => monthLabel(m.month)),
      datasets: [
        { label: t("Resolved within SLA"), data: data.monthly.map((m) => m.resolutionMet), backgroundColor: "#1ee0ac", stack: "a" },
        { label: t("Resolution breached"), data: data.monthly.map((m) => m.resolutionBreached), backgroundColor: "#e85347", stack: "a" },
      ],
      legend: true,
      stacked: true,
    };
  }, [data, t]);

  const s = (data && data.summary) || {};
  const kpi = (label, value, color, hint, icon) => (
    <KpiTile label={label} value={value} color={color} hint={hint} icon={icon} />
  );

  return (
    <>
      <SectionCard title={t("SLA Performance")} icon="clock" className="mb-3" bodyClassName="py-3"
        actions={
          <>
            <Button size="sm" variant="light" onClick={openSettings}>
              <Icon name="setting" /> <span>{t("SLA Settings")}</span>
            </Button>
            <Button size="sm" variant="light" onClick={download} disabled={downloading || !data}>
              {downloading ? <Spinner animation="border" size="sm" /> : <Icon name="download" />} <span>{t("Download SLA Excel")}</span>
            </Button>
          </>
        }
      >
          <Row className="g-3 align-items-end">
            <Col md={4} lg={3}>
              <Form.Label className="small mb-1">{t("SLA outcome")}</Form.Label>
              <Form.Select size="sm" value={slaStatus} onChange={(e) => setSlaStatus(e.target.value)}>
                {SLA_FILTERS.map((f) => (
                  <option key={f.value} value={f.value}>{t(f.label)}</option>
                ))}
              </Form.Select>
            </Col>
            <Col md={8} lg={9} className="pb-1">
              <Form.Check
                type="switch"
                id="sla-exclude-estimated"
                label={t("Only tickets tracked since SLA go-live (exclude estimated)")}
                checked={excludeEstimated}
                onChange={(e) => setExcludeEstimated(e.target.checked)}
              />
            </Col>
          </Row>
          <div className="ha-help mt-3">
            {t("Period, module, severity and district come from the filters above. The SLA clock counts working hours only ({{hours}} on working days): it stops outside office hours, on weekly offs ({{off}}) and while staff have marked the user as not reachable (until the user replies or staff act). Response = first reply, status change or assignment by staff; resolution = first time Resolved or Closed.", {
              hours: (data && data.officeHours) || "10:00 to 18:00",
              off: (data && data.weeklyOff) || t("every Sunday, 2nd and 4th Saturday"),
            })}
            {data && data.allDaysModules && <> {t("Exception")} - {data.allDaysModules}.</>}
          </div>
      </SectionCard>

      {loading && (
        <div className="text-center py-5">
          <Spinner animation="border" size="sm" /> {t("Loading...")}
        </div>
      )}
      {!loading && error && <div className="alert alert-danger">{error}</div>}
      {!loading && !error && data && (
        <>
          <Row className="g-3 mb-3">
            {kpi(t("Tickets"), s.total || 0, "#1e67a8", `${data.fromDate} → ${data.toDate}`, "file-text")}
            {kpi(t("Response SLA met"), pct(s.responseMetPercent), "#1f7a36",
              t("{{m}} met · {{b}} breached", { m: s.responseMet || 0, b: s.responseBreached || 0 }), "check-circle-fill")}
            {kpi(t("Resolution SLA met"), pct(s.resolutionMetPercent), "#1f7a36",
              t("{{m}} met · {{b}} breached", { m: s.resolutionMet || 0, b: s.resolutionBreached || 0 }), "done")}
            {kpi(t("Avg First Response"), hrs(s.avgResponseHours), "#6a3fb5", undefined, "clock")}
            {kpi(t("Avg Resolution"), hrs(s.avgResolutionHours), "#0b7d95", undefined, "activity")}
            {kpi(t("Open, not yet due"), s.resolutionPending || 0, "#c47a00",
              s.resolutionPaused ? t("{{n}} paused – user not reachable", { n: s.resolutionPaused }) : undefined, "pause-circle")}
          </Row>
          {s.estimated > 0 && !excludeEstimated && (
            <div className="ha-note">
              {t("{{n}} tickets were raised before SLA tracking started (marked ~). They are counted as Met; only tickets raised from SLA go-live are checked against the SLA. Switch on 'Only tickets tracked since SLA go-live' to hide them.", { n: s.estimated })}
            </div>
          )}

          <Row className="g-3 mb-3">
            <Col lg={7}>
              <SectionCard title={t("Resolution SLA by Month")} icon="bar-chart" className="h-100">
                  <div style={{ height: 260 }}>{chart && <ChartBar data={chart} />}</div>
              </SectionCard>
            </Col>
            <Col lg={5}>
              <SectionCard title={t("By Severity")} icon="pie" className="h-100">
                  <div className="table-responsive">
                    <Table bordered size="sm" className="ha-table mb-0">
                      <thead>
                        <tr>
                          <th>{t("Severity")}</th>
                          <th>{t("Target")}</th>
                          <th className="text-end">{t("Tickets")}</th>
                          <th className="text-end">{t("Response met")}</th>
                          <th className="text-end">{t("Resolution met")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(data.bySeverity || []).map((r) => (
                          <tr key={r.severity}>
                            <td>{r.severity}</td>
                            <td className="small text-nowrap">{hrs(r.responseTargetHours)} / {hrs(r.resolutionTargetHours)}</td>
                            <td className="text-end">{r.total}</td>
                            <td className="text-end">{pct(r.responseMetPercent)}</td>
                            <td className="text-end">{pct(r.resolutionMetPercent)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
              </SectionCard>
            </Col>
          </Row>

          <SectionCard title={t("Ticket SLA Log")} icon="list-thumb" note={`${t("Total")}: ${data.totalItems}`}>
              {data.tickets.length === 0 ? (
                <div className="alert alert-info mb-0">{t("No tickets for the selected filters.")}</div>
              ) : (
                <>
                  <div className="table-responsive">
                    <Table bordered hover size="sm" className="ha-table mb-0">
                      <thead>
                        <tr>
                          <th>{t("Ticket")}</th>
                          <th>{t("Module / Severity")}</th>
                          <th>{t("Status")}</th>
                          <th>{t("Raised")}</th>
                          <th>{t("First Response")}</th>
                          <th>{t("Resolution")}</th>
                          <th>{t("Assigned To")}</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.tickets.map((r) => (
                          <tr key={r.hdTicketId}>
                            <td>
                              <div className="fw-semibold">
                                {r.ticketNumber || r.hdTicketId}
                                {r.estimated && <span className="text-muted" title={t("Raised before SLA tracking started - counted as Met")}> ~</span>}
                              </div>
                              <div className="small text-muted ha-wrap">{r.query}</div>
                            </td>
                            <td className="small">
                              <div>{r.module}</div>
                              <div className="text-muted">{r.severity}</div>
                            </td>
                            <td className="small">
                              {r.status}
                              {r.reopenCount > 0 && <Badge bg="info" className="ms-1">{t("Reopened {{n}}", { n: r.reopenCount })}</Badge>}
                            </td>
                            <td className="small text-nowrap">
                              <div>{r.raisedOn}</div>
                              <div className="text-muted">{r.raisedBy}</div>
                            </td>
                            <td className="text-nowrap">
                              <SlaCell status={r.responseSla} deviation={r.responseDeviationHours} actual={r.firstResponseOn} due={r.responseDueOn} t={t} />
                            </td>
                            <td className="text-nowrap">
                              <SlaCell status={r.resolutionSla} deviation={r.resolutionDeviationHours} actual={r.resolvedOn} due={r.resolutionDueOn} pausedSince={r.pausedSince} pausedHours={r.pausedHours} t={t} />
                            </td>
                            <td className="small">{r.assignedTo || "-"}</td>
                            <td>
                              <Button size="sm" variant="outline-primary" onClick={() => openTicket(r.hdTicketId)} title={t("Timeline")}>
                                <Icon name="clock" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mt-3">
                    <span className="small text-muted">
                      {t("Page")} {page + 1} / {Math.max(1, data.totalPages)}
                    </span>
                    <div className="d-flex gap-2">
                      <Button size="sm" variant="outline-primary" disabled={page === 0} onClick={() => setPage(page - 1)}>
                        {t("Previous")}
                      </Button>
                      <Button size="sm" variant="outline-primary" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>
                        {t("Next")}
                      </Button>
                    </div>
                  </div>
                </>
              )}
          </SectionCard>
        </>
      )}

      {/* One ticket: SLA times and status history */}
      <Modal show={!!detail} onHide={() => setDetail(null)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{t("Ticket SLA Timeline")} {detail && detail.ticketNumber ? `- ${detail.ticketNumber}` : ""}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {detail && detail.loading && <Spinner animation="border" size="sm" />}
          {detail && detail.error && <div className="alert alert-danger mb-0">{detail.error}</div>}
          {detail && detail.hdTicketId && (
            <>
              <Row className="g-3 mb-3 small">
                <Col md={4}>
                  <div className="text-muted">{t("Raised")}</div>
                  <div className="fw-semibold">{detail.raisedOn}</div>
                  <div>{detail.raisedBy}</div>
                </Col>
                <Col md={4}>
                  <div className="text-muted">{t("First Response")} ({t("target")} {hrs(detail.responseTargetHours)})</div>
                  <SlaCell status={detail.responseSla} deviation={detail.responseDeviationHours} actual={detail.firstResponseOn} due={detail.responseDueOn} t={t} />
                  <div className="text-muted">{detail.firstResponseBy} {detail.firstResponseType ? `(${detail.firstResponseType})` : ""}</div>
                </Col>
                <Col md={4}>
                  <div className="text-muted">{t("Resolution")} ({t("target")} {hrs(detail.resolutionTargetHours)})</div>
                  <SlaCell status={detail.resolutionSla} deviation={detail.resolutionDeviationHours} actual={detail.resolvedOn} due={detail.resolutionDueOn} pausedSince={detail.pausedSince} pausedHours={detail.pausedHours} t={t} />
                  <div className="text-muted">{detail.resolvedBy}</div>
                </Col>
              </Row>
              {detail.estimated && (
                <div className="alert alert-light border small">{t("Raised before SLA tracking started: counted as Met. Times shown are estimated.")}</div>
              )}
              {detail.pauses && detail.pauses.length > 0 && (
                <>
                  <h6 className="ha-card-title">{t("SLA Paused – User Not Reachable")}</h6>
                  <Table bordered size="sm" className="ha-table mb-3">
                    <thead>
                      <tr>
                        <th>{t("Paused")}</th>
                        <th>{t("Resumed")}</th>
                        <th>{t("Reason resumed")}</th>
                        <th className="text-end">{t("Working hours")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.pauses.map((p, i) => (
                        <tr key={i}>
                          <td className="text-nowrap">{p.pausedOn}<div className="text-muted">{p.pausedBy}</div></td>
                          <td className="text-nowrap">
                            {p.resumedOn ? <>{p.resumedOn}<div className="text-muted">{p.resumedBy}</div></> : <Badge bg="info" text="dark">{t("Still paused")}</Badge>}
                          </td>
                          <td>{p.resumeReason ? t(RESUME_REASON[p.resumeReason] || p.resumeReason) : "-"}</td>
                          <td className="text-end">{hrs(p.pausedHours)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </>
              )}
              <h6 className="ha-card-title">{t("Status / Assignment History")}</h6>
              {detail.history.length === 0 ? (
                <div className="text-muted small">{t("No status changes recorded yet.")}</div>
              ) : (
                <Table bordered size="sm" className="ha-table mb-0">
                  <thead>
                    <tr>
                      <th>{t("When")}</th>
                      <th>{t("By")}</th>
                      <th>{t("Status")}</th>
                      <th>{t("Assigned To")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.history.map((h, i) => (
                      <tr key={i}>
                        <td className="text-nowrap">{h.changedOn}</td>
                        <td>{h.changedBy}</td>
                        <td>{h.oldStatus ? `${h.oldStatus} → ` : ""}<strong>{h.newStatus || "-"}</strong></td>
                        <td>
                          {h.oldAssignedTo !== h.newAssignedTo
                            ? `${h.oldAssignedTo || "-"} → ${h.newAssignedTo || "-"}`
                            : h.newAssignedTo || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </>
          )}
        </Modal.Body>
      </Modal>

      {/* SLA hours per severity */}
      <Modal show={!!settings} onHide={() => setSettings(null)}>
        <Modal.Header closeButton>
          <Modal.Title>{t("SLA Settings")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {settings && settings.loading && <Spinner animation="border" size="sm" />}
          {settings && settings.error && <div className="alert alert-danger mb-0">{settings.error}</div>}
          {settings && settings.severities && (
            <>
              <p className="small text-muted">
                {t("Working hours allowed per severity, counted only in office hours ({{hours}}) on working days, so 8 h = 1 working day (RFP: Severity 1 < 8 h, Severity 2 < 16 h, Severity 3 < 24 h, Severity 4 < 7 working days = 56 h). Changes apply to tickets raised from now on; past tickets keep the targets they were raised with.", {
                  hours: (data && data.officeHours) || "10:00 to 18:00",
                })}
              </p>
              <Table bordered size="sm" className="ha-table mb-0">
                <thead>
                  <tr>
                    <th>{t("Severity")}</th>
                    <th>{t("First response (hours)")}</th>
                    <th>{t("Resolution (hours)")}</th>
                  </tr>
                </thead>
                <tbody>
                  {settings.severities.map((r, i) => (
                    <tr key={r.hdSeverityId}>
                      <td>{r.severity}</td>
                      <td>
                        <Form.Control size="sm" type="number" min="0.5" step="0.5" value={r.responseHours ?? ""}
                          disabled={!settings.canEdit} onChange={(e) => changeSetting(i, "responseHours", e.target.value)} />
                      </td>
                      <td>
                        <Form.Control size="sm" type="number" min="0.5" step="0.5" value={r.resolutionHours ?? ""}
                          disabled={!settings.canEdit} onChange={(e) => changeSetting(i, "resolutionHours", e.target.value)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              {!settings.canEdit && <div className="small text-muted mt-2">{t("You can view but not change the SLA hours.")}</div>}
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setSettings(null)}>{t("Close")}</Button>
          {settings && settings.canEdit && (
            <Button variant="primary" onClick={saveSettings} disabled={savingSettings}>
              {savingSettings ? <Spinner animation="border" size="sm" /> : t("Save")}
            </Button>
          )}
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default HelpdeskSlaTab;
