import React, { useEffect, useMemo, useState } from "react";
import { Form, Row, Col, Button, Table, Badge, Spinner, Modal, Tabs, Tab } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import { ChartLine, ChartBar, ChartDoughnut } from "../../components/Chart/Charts";
import api from "../../services/auth/api";
import HelpdeskSlaTab from "./HelpdeskSlaTab";
import { KpiTile, SectionCard, HELPDESK_ANALYTICS_STYLES } from "./HelpdeskAnalyticsUi";

const baseURLHelpdesk = process.env.REACT_APP_API_BASE_URL_HELPDESK;
const baseURLMaster = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;

const PALETTE = ["#1e67a8", "#e85347", "#f4bd0e", "#1ee0ac", "#816bff", "#09c2de", "#ff63a5", "#526484", "#ffa353", "#364a63"];

const STATUS_OPTIONS = [
  { value: "PLANNED", label: "Planned", bg: "secondary" },
  { value: "IN_PROGRESS", label: "In Progress", bg: "info" },
  { value: "COMPLETED", label: "Completed", bg: "success" },
  { value: "DROPPED", label: "Dropped", bg: "dark" },
];

const today = () => new Date().toISOString().slice(0, 10);
const monthsAgo = (n) => {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  d.setDate(1);
  return d.toISOString().slice(0, 10);
};

const EMPTY_FILTERS = { fromDate: monthsAgo(6), toDate: today(), moduleId: "", severityId: "", districtId: "" };

const EMPTY_ACTION = {
  hdImprovementActionId: null,
  issueTitle: "",
  hdModuleId: "",
  hdCategoryId: "",
  hdSubCategoryId: "",
  problemFound: "",
  actionTaken: "",
  responsiblePerson: "",
  targetDate: "",
  completedDate: "",
  actionStatus: "PLANNED",
  resultRemarks: "",
};

const shorten = (s, n = 28) => (s && s.length > n ? s.slice(0, n - 1) + "…" : s);
const monthLabel = (ym) => {
  const [y, m] = ym.split("-");
  return new Date(Number(y), Number(m) - 1, 1).toLocaleString("en-IN", { month: "short", year: "2-digit" });
};
const errorText = (err, fallback) => {
  const msgs = err && err.response && err.response.data && err.response.data.errorMessages;
  return Array.isArray(msgs) && msgs.length ? msgs.join("\n") : fallback;
};

/**
 * Helpdesk Analytics (HD-009): ticket trends and patterns for corrective action, and the corrective
 * action register showing what was done about each issue and whether tickets dropped afterwards.
 */
function HelpdeskAnalytics() {
  const { t } = useTranslation();
  const [masters, setMasters] = useState({ modules: [], severities: [], districts: [], categories: [], subCategories: [] });
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [tab, setTab] = useState("analytics");

  // Corrective action register
  const [actions, setActions] = useState({ items: [], totalItems: 0, totalPages: 0 });
  const [actionPage, setActionPage] = useState(0);
  const [actionStatusFilter, setActionStatusFilter] = useState("");
  const [actionsLoading, setActionsLoading] = useState(false);
  const [actionsError, setActionsError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_ACTION);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = (url, key) =>
      api
        .get(baseURLMaster + url)
        .then((res) => (res.data.content && res.data.content[key]) || [])
        .catch(() => []);
    Promise.all([
      load("hdModuleMaster/get-all", "hdModuleMaster"),
      load("hdSeverityMaster/get-all", "hdSeverityMaster"),
      load("district/get-all", "district"),
      load("hdCategoryMaster/get-all", "hdCategoryMaster"),
      load("hdSubCategoryMaster/get-all", "hdSubCategoryMaster"),
    ]).then(([modules, severities, districts, categories, subCategories]) =>
      setMasters({ modules, severities, districts, categories, subCategories })
    );
  }, []);

  const queryParams = (f) => {
    const params = {};
    Object.entries(f).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    return params;
  };

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .get(baseURLHelpdesk + "hd-analytics/summary", { params: queryParams(applied) })
      .then((res) => setData(res.data.content))
      .catch((err) => {
        setData(null);
        setError(
          err.response && err.response.status === 403
            ? t("You are not authorised to view helpdesk analytics.")
            : t("Could not load helpdesk analytics. Please try again.")
        );
      })
      .finally(() => setLoading(false));
  }, [applied]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadActions = () => {
    setActionsLoading(true);
    setActionsError("");
    const params = { pageNumber: actionPage, size: 10 };
    if (actionStatusFilter) params.status = actionStatusFilter;
    api
      .get(baseURLHelpdesk + "hd-improvement-action/list", { params })
      .then((res) => setActions(res.data.content || { items: [], totalItems: 0, totalPages: 0 }))
      .catch((err) => {
        setActions({ items: [], totalItems: 0, totalPages: 0 });
        setActionsError(errorText(err, t("Could not load corrective actions. Please try again.")));
      })
      .finally(() => setActionsLoading(false));
  };

  useEffect(() => {
    loadActions();
  }, [actionPage, actionStatusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const search = (e) => {
    e.preventDefault();
    setApplied({ ...filters });
  };
  const reset = () => {
    setFilters(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
  };

  const download = () => {
    setDownloading(true);
    api
      .get(baseURLHelpdesk + "hd-analytics/export", { params: queryParams(applied), responseType: "blob" })
      .then((res) => {
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `helpdesk-analytics-${applied.fromDate}-to-${applied.toDate}.xlsx`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      })
      .catch(() => Swal.fire({ icon: "error", title: t("Download failed"), text: t("Please try again.") }))
      .finally(() => setDownloading(false));
  };

  // ---------------------------------------------------------------- charts

  const charts = useMemo(() => {
    if (!data) return null;
    const trend = data.monthlyTrend || [];
    const bar = (items, label, color) => ({
      labels: items.slice(0, 10).map((i) => shorten(i.label)),
      datasets: [{ label, data: items.slice(0, 10).map((i) => i.total), backgroundColor: color, borderRadius: 4, barPercentage: 0.7 }],
      legend: false,
    });
    const doughnut = (items) => ({
      labels: items.map((i) => i.label),
      datasets: [{ data: items.map((i) => i.total), backgroundColor: items.map((_, n) => PALETTE[n % PALETTE.length]), borderWidth: 1 }],
      legend: true,
    });
    return {
      trend: {
        labels: trend.map((m) => monthLabel(m.month)),
        datasets: [
          { label: t("Raised"), data: trend.map((m) => m.raised), borderColor: "#1e67a8", backgroundColor: "rgba(30,103,168,0.12)", fill: true, tension: 0.3, borderWidth: 2, pointRadius: 3 },
          { label: t("Resolved / Closed"), data: trend.map((m) => m.resolvedOrClosed), borderColor: "#1ee0ac", backgroundColor: "transparent", tension: 0.3, borderWidth: 2, pointRadius: 3 },
          { label: t("Escalated"), data: trend.map((m) => m.escalated), borderColor: "#e85347", backgroundColor: "transparent", tension: 0.3, borderWidth: 2, pointRadius: 3 },
        ],
        legend: true,
      },
      modules: bar(data.byModule || [], t("Tickets"), "#1e67a8"),
      subCategories: bar(data.bySubCategory || [], t("Tickets"), "#816bff"),
      districts: bar(data.byDistrict || [], t("Tickets"), "#09c2de"),
      severity: doughnut(data.bySeverity || []),
      status: doughnut(data.byStatus || []),
    };
  }, [data, t]);

  // ---------------------------------------------------------------- corrective action form

  const openForm = (action) => {
    setForm(
      action
        ? {
            ...EMPTY_ACTION,
            ...Object.fromEntries(Object.entries(action).filter(([k]) => k in EMPTY_ACTION).map(([k, v]) => [k, v ?? ""])),
          }
        : EMPTY_ACTION
    );
    setShowForm(true);
  };

  const logActionFor = (issue) => {
    openForm({
      ...EMPTY_ACTION,
      issueTitle: `${issue.moduleName} - ${issue.subCategoryName}`,
      hdModuleId: issue.moduleId || "",
      hdCategoryId: issue.categoryId || "",
      hdSubCategoryId: issue.subCategoryId || "",
      problemFound: `${issue.total} tickets from ${issue.raisedByUsers} users between ${issue.firstRaised} and ${issue.lastRaised} (${data.fromDate} to ${data.toDate}).`,
    });
  };

  const handleForm = (e) => {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    if (name === "hdCategoryId") next.hdSubCategoryId = "";
    if (name === "actionStatus" && value !== "COMPLETED") next.completedDate = "";
    setForm(next);
  };

  const saveAction = (e) => {
    e.preventDefault();
    setSaving(true);
    const body = { ...form };
    ["hdModuleId", "hdCategoryId", "hdSubCategoryId"].forEach((k) => {
      body[k] = body[k] ? Number(body[k]) : null;
    });
    ["targetDate", "completedDate", "actionTaken", "resultRemarks"].forEach((k) => {
      if (!body[k]) body[k] = null;
    });
    api
      .post(baseURLHelpdesk + "hd-improvement-action/save", body)
      .then(() => {
        setShowForm(false);
        Swal.fire({ icon: "success", title: t("Corrective action saved"), timer: 1500, showConfirmButton: false });
        setTab("actions");
        if (actionPage === 0) loadActions();
        else setActionPage(0);
        setApplied({ ...applied }); // refresh "actions logged" against repeat issues
      })
      .catch((err) => Swal.fire({ icon: "error", title: t("Not saved"), text: errorText(err, t("Please try again.")) }))
      .finally(() => setSaving(false));
  };

  const deleteAction = (action) => {
    Swal.fire({
      icon: "warning",
      title: t("Remove this corrective action?"),
      text: action.issueTitle,
      showCancelButton: true,
      confirmButtonText: t("Remove"),
    }).then((r) => {
      if (!r.isConfirmed) return;
      api
        .delete(baseURLHelpdesk + `hd-improvement-action/delete/${action.hdImprovementActionId}`)
        .then(() => {
          loadActions();
          setApplied({ ...applied });
        })
        .catch((err) => Swal.fire({ icon: "error", title: t("Not removed"), text: errorText(err, t("Please try again.")) }));
    });
  };

  const subCategoryOptions = masters.subCategories.filter(
    (s) => !form.hdCategoryId || String(s.hdCategoryId) === String(form.hdCategoryId)
  );

  // ---------------------------------------------------------------- render

  const kpi = (label, value, color, hint, icon) => (
    <KpiTile label={label} value={value} color={color} hint={hint} icon={icon} />
  );

  const chartCard = (title, chart, icon = "bar-chart", height = 260) => (
    <SectionCard title={title} icon={icon} className="h-100">
      <div style={{ height }}>{chart}</div>
    </SectionCard>
  );

  const statusBadge = (value) => {
    const s = STATUS_OPTIONS.find((o) => o.value === value) || { bg: "secondary", label: value };
    return <Badge bg={s.bg}>{t(s.label)}</Badge>;
  };

  const effectCell = (a) => {
    if (!a.effect) {
      return <span className="text-muted small">{a.actionStatus === "COMPLETED" ? "-" : t("After completion")}</span>;
    }
    const e = a.effect;
    const change = e.changePercent;
    const color = change == null ? "#526484" : change <= 0 ? "#17663a" : "#a3261b";
    return (
      <div className="small">
        <div>
          {e.perMonthBefore} → {e.perMonthAfter} {t("per month")}
        </div>
        <div style={{ color, fontWeight: 600 }}>
          {change == null ? t("No earlier tickets") : `${change > 0 ? "+" : ""}${change}%`}
        </div>
        <div className="text-muted">
          {t("{{b}} tickets in {{bd}} days before, {{a}} in {{ad}} days after", {
            b: e.ticketsBefore,
            bd: e.daysBefore,
            a: e.ticketsAfter,
            ad: e.daysAfter,
          })}
        </div>
      </div>
    );
  };

  return (
    <Layout title={t("Helpdesk Analytics")}>
      <style>{HELPDESK_ANALYTICS_STYLES}</style>
      <div className="ha-page">
      <Block.Head>
        <div className="ha-page-header d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <Block.Title tag="h2" className="ha-page-title">{t("Helpdesk Analytics")}</Block.Title>
            <p className="ha-page-subtitle mb-0">
              {t("Ticket trends, SLA performance and repeat issues, and the corrective actions taken to improve the service")}
            </p>
          </div>
          <div className="d-flex gap-2">
            <Button variant="light" className="ha-cta-btn" onClick={() => openForm(null)}>
              <Icon name="plus" /> <span>{t("Log Corrective Action")}</span>
            </Button>
            <Button variant="light" className="ha-cta-btn" onClick={download} disabled={downloading || !data}>
              {downloading ? <Spinner animation="border" size="sm" /> : <Icon name="download" />}{" "}
              <span>{t("Download Excel")}</span>
            </Button>
          </div>
        </div>
      </Block.Head>

      <Block className="mt-n3">
        <SectionCard title={t("Filters")} icon="filter" className="mb-3">
            <Form onSubmit={search}>
              <Row className="g-3 align-items-end">
                <Col md={6} lg={2}>
                  <Form.Label>{t("From Date")}</Form.Label>
                  <Form.Control type="date" name="fromDate" value={filters.fromDate} onChange={handleFilter} max={filters.toDate || undefined} />
                </Col>
                <Col md={6} lg={2}>
                  <Form.Label>{t("To Date")}</Form.Label>
                  <Form.Control type="date" name="toDate" value={filters.toDate} onChange={handleFilter} min={filters.fromDate || undefined} />
                </Col>
                <Col md={4} lg={2}>
                  <Form.Label>{t("Module")}</Form.Label>
                  <Form.Select name="moduleId" value={filters.moduleId} onChange={handleFilter}>
                    <option value="">{t("All modules")}</option>
                    {masters.modules.map((m) => (
                      <option key={m.hdModuleId} value={m.hdModuleId}>{m.hdModuleName}</option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={4} lg={2}>
                  <Form.Label>{t("Severity")}</Form.Label>
                  <Form.Select name="severityId" value={filters.severityId} onChange={handleFilter}>
                    <option value="">{t("All severities")}</option>
                    {masters.severities.map((s) => (
                      <option key={s.hdSeverityId} value={s.hdSeverityId}>{s.hdSeverityName}</option>
                    ))}
                  </Form.Select>
                </Col>
                <Col md={4} lg={2}>
                  <Form.Label>{t("District")}</Form.Label>
                  <Form.Select name="districtId" value={filters.districtId} onChange={handleFilter}>
                    <option value="">{t("All districts")}</option>
                    {masters.districts.map((d) => (
                      <option key={d.districtId} value={d.districtId}>{d.districtName}</option>
                    ))}
                  </Form.Select>
                </Col>
                <Col lg={2} className="d-flex gap-2">
                  <Button type="submit" variant="primary">
                    <Icon name="search" /> <span>{t("Apply")}</span>
                  </Button>
                  <Button type="button" variant="outline-secondary" onClick={reset} title={t("Reset")}>
                    <Icon name="reload" />
                  </Button>
                </Col>
              </Row>
            </Form>
        </SectionCard>

        <Tabs activeKey={tab} onSelect={(k) => setTab(k)} className="ha-tabs">
          <Tab eventKey="analytics" title={t("Trends & Patterns")}>
            {loading && (
              <div className="text-center py-5">
                <Spinner animation="border" size="sm" /> {t("Loading...")}
              </div>
            )}
            {!loading && error && <div className="alert alert-danger">{error}</div>}
            {!loading && !error && data && (
              <>
                <Row className="g-3 mb-3">
                  {kpi(t("Total Tickets"), data.totalTickets, "#1e67a8", `${data.fromDate} → ${data.toDate}`, "file-text")}
                  {kpi(t("Resolved / Closed"), data.resolvedOrClosedTickets, "#1f7a36",
                    data.totalTickets ? `${Math.round((data.resolvedOrClosedTickets * 100) / data.totalTickets)}%` : "", "check-circle-fill")}
                  {kpi(t("Pending"), data.pendingTickets, "#c47a00", undefined, "clock")}
                  {kpi(t("Escalated"), data.escalatedTickets, "#c0392b", undefined, "alert-circle")}
                  {kpi(t("Repeat Issues"), data.repeatIssueCount, "#6a3fb5", t("raised {{n}}+ times", { n: data.repeatThreshold }), "repeat")}
                </Row>

                {data.totalTickets === 0 ? (
                  <div className="alert alert-info">{t("No tickets were raised for the selected filters.")}</div>
                ) : (
                  <>
                    <Row className="g-3 mb-3">
                      <Col lg={8}>{chartCard(t("Monthly Trend"), <ChartLine data={charts.trend} />, "trend-up")}</Col>
                      <Col lg={4}>{chartCard(t("By Status"), <ChartDoughnut data={charts.status} />, "pie")}</Col>
                    </Row>
                    <Row className="g-3 mb-3">
                      <Col lg={6}>{chartCard(t("Top Modules"), <ChartBar data={charts.modules} />)}</Col>
                      <Col lg={6}>{chartCard(t("Top Sub-Categories (issue types)"), <ChartBar data={charts.subCategories} />, "tag")}</Col>
                    </Row>
                    <Row className="g-3 mb-3">
                      <Col lg={8}>{chartCard(t("Top Districts"), <ChartBar data={charts.districts} />, "map-pin")}</Col>
                      <Col lg={4}>{chartCard(t("By Severity"), <ChartDoughnut data={charts.severity} />, "pie")}</Col>
                    </Row>

                    <SectionCard title={t("Repeat Issues")} icon="repeat" note={data.repeatIssues.length}>
                        <p className="ha-help mb-3">
                          {t("Sub-categories raised {{n}} or more times in the period. Log a corrective action to record the follow-up.", { n: data.repeatThreshold })}
                        </p>
                        {data.repeatIssues.length === 0 ? (
                          <div className="alert alert-info mb-0">{t("No repeat issues in the selected period.")}</div>
                        ) : (
                          <div className="table-responsive">
                            <Table bordered hover size="sm" className="ha-table mb-0">
                              <thead>
                                <tr>
                                  <th>{t("Module")}</th>
                                  <th>{t("Category")}</th>
                                  <th>{t("Sub-Category")}</th>
                                  <th className="text-end">{t("Tickets")}</th>
                                  <th className="text-end">{t("Pending")}</th>
                                  <th className="text-end">{t("Users")}</th>
                                  <th>{t("First / Last Raised")}</th>
                                  <th>{t("Follow-up")}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {data.repeatIssues.map((i) => (
                                  <tr key={`${i.moduleId}-${i.subCategoryId}`}>
                                    <td>{i.moduleName}</td>
                                    <td>{i.categoryName}</td>
                                    <td className="fw-semibold">{i.subCategoryName}</td>
                                    <td className="text-end">{i.total}</td>
                                    <td className="text-end">{i.pending}</td>
                                    <td className="text-end">{i.raisedByUsers}</td>
                                    <td className="text-nowrap small">{i.firstRaised} / {i.lastRaised}</td>
                                    <td className="text-nowrap">
                                      {i.correctiveActions > 0 && (
                                        <Badge bg="success" className="me-2">
                                          {t("{{n}} logged", { n: i.correctiveActions })}
                                        </Badge>
                                      )}
                                      <Button size="sm" variant="outline-primary" onClick={() => logActionFor(i)}>
                                        {t("Log Action")}
                                      </Button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </Table>
                          </div>
                        )}
                    </SectionCard>
                  </>
                )}
              </>
            )}
          </Tab>

          <Tab eventKey="sla" title={t("SLA Performance")}>
            {tab === "sla" && <HelpdeskSlaTab filters={applied} />}
          </Tab>

          <Tab eventKey="actions" title={t("Corrective Action Register")}>
            <SectionCard
              title={t("Corrective Action Register")}
              icon="task-c"
              note={actions.totalItems || 0}
              actions={
                <>
                  <Form.Select size="sm" style={{ width: 180 }} value={actionStatusFilter}
                    onChange={(e) => { setActionPage(0); setActionStatusFilter(e.target.value); }}>
                    <option value="">{t("All statuses")}</option>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>{t(s.label)}</option>
                    ))}
                  </Form.Select>
                  <Button size="sm" variant="light" onClick={() => openForm(null)}>
                    <Icon name="plus" /> <span>{t("Add")}</span>
                  </Button>
                </>
              }
            >
                <p className="ha-help mb-3">
                  {t("Each action records the issue found, what was done, who owns it and the result. For completed actions, tickets per month are compared for 90 days before and after completion.")}
                </p>
                {actionsLoading && (
                  <div className="text-center py-4">
                    <Spinner animation="border" size="sm" /> {t("Loading...")}
                  </div>
                )}
                {!actionsLoading && actionsError && <div className="alert alert-danger mb-0">{actionsError}</div>}
                {!actionsLoading && !actionsError && actions.items.length === 0 && (
                  <div className="alert alert-info mb-0">{t("No corrective actions have been logged yet.")}</div>
                )}
                {!actionsLoading && !actionsError && actions.items.length > 0 && (
                  <>
                    <div className="table-responsive">
                      <Table bordered size="sm" className="ha-table mb-0">
                        <thead>
                          <tr>
                            <th>{t("Issue")}</th>
                            <th>{t("Problem Found")}</th>
                            <th>{t("Action Taken")}</th>
                            <th>{t("Responsible")}</th>
                            <th>{t("Target / Completed")}</th>
                            <th>{t("Status")}</th>
                            <th>{t("Effect on Tickets")}</th>
                            <th>{t("Result / Remarks")}</th>
                            <th>{t("Logged By")}</th>
                            <th></th>
                          </tr>
                        </thead>
                        <tbody>
                          {actions.items.map((a) => (
                            <tr key={a.hdImprovementActionId}>
                              <td>
                                <div className="fw-semibold">{a.issueTitle}</div>
                                <div className="small text-muted">
                                  {[a.moduleName, a.categoryName, a.subCategoryName].filter(Boolean).join(" / ") || t("General")}
                                </div>
                              </td>
                              <td className="small ha-wrap">{a.problemFound}</td>
                              <td className="small ha-wrap">{a.actionTaken || "-"}</td>
                              <td>{a.responsiblePerson}</td>
                              <td className="text-nowrap small">
                                <div>{a.targetDate || "-"}</div>
                                <div className="text-success">{a.completedDate || ""}</div>
                              </td>
                              <td>
                                {statusBadge(a.actionStatus)}
                                {a.overdue && <Badge bg="danger" className="ms-1">{t("Overdue")}</Badge>}
                              </td>
                              <td>{effectCell(a)}</td>
                              <td className="small ha-wrap">{a.resultRemarks || "-"}</td>
                              <td className="small">
                                <div>{a.createdBy}</div>
                                <div className="text-muted">{a.createdDate}</div>
                              </td>
                              <td className="text-nowrap">
                                <Button size="sm" variant="outline-primary" className="me-1" onClick={() => openForm(a)} title={t("Edit")}>
                                  <Icon name="edit" />
                                </Button>
                                <Button size="sm" variant="outline-danger" onClick={() => deleteAction(a)} title={t("Remove")}>
                                  <Icon name="trash" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                    <div className="d-flex justify-content-between align-items-center mt-3">
                      <span className="small text-muted">
                        {t("Total")}: {actions.totalItems} · {t("Page")} {actionPage + 1} / {Math.max(1, actions.totalPages)}
                      </span>
                      <div className="d-flex gap-2">
                        <Button size="sm" variant="outline-primary" disabled={actionPage === 0} onClick={() => setActionPage(actionPage - 1)}>
                          {t("Previous")}
                        </Button>
                        <Button size="sm" variant="outline-primary" disabled={actionPage + 1 >= actions.totalPages} onClick={() => setActionPage(actionPage + 1)}>
                          {t("Next")}
                        </Button>
                      </div>
                    </div>
                  </>
                )}
            </SectionCard>
          </Tab>
        </Tabs>
      </Block>
      </div>

      <Modal show={showForm} onHide={() => setShowForm(false)} size="lg" backdrop="static">
        <Form onSubmit={saveAction}>
          <Modal.Header closeButton>
            <Modal.Title>
              {form.hdImprovementActionId ? t("Edit Corrective Action") : t("Log Corrective Action")}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col md={12}>
                <Form.Label>{t("Issue")} <span className="text-danger">*</span></Form.Label>
                <Form.Control name="issueTitle" value={form.issueTitle} onChange={handleForm} required maxLength={250}
                  placeholder={t("e.g. Database connection errors in DBT")} />
              </Col>
              <Col md={4}>
                <Form.Label>{t("Module")}</Form.Label>
                <Form.Select name="hdModuleId" value={form.hdModuleId} onChange={handleForm}>
                  <option value="">{t("Any")}</option>
                  {masters.modules.map((m) => (
                    <option key={m.hdModuleId} value={m.hdModuleId}>{m.hdModuleName}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>{t("Category")}</Form.Label>
                <Form.Select name="hdCategoryId" value={form.hdCategoryId} onChange={handleForm}>
                  <option value="">{t("Any")}</option>
                  {masters.categories.map((c) => (
                    <option key={c.hdCategoryId} value={c.hdCategoryId}>{c.hdCategoryName}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>{t("Sub-Category")}</Form.Label>
                <Form.Select name="hdSubCategoryId" value={form.hdSubCategoryId} onChange={handleForm}>
                  <option value="">{t("Any")}</option>
                  {subCategoryOptions.map((s) => (
                    <option key={s.hdSubCategoryId} value={s.hdSubCategoryId}>{s.hdSubCategoryName}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={12}>
                <Form.Label>{t("Problem Found")} <span className="text-danger">*</span></Form.Label>
                <Form.Control as="textarea" rows={2} name="problemFound" value={form.problemFound} onChange={handleForm} required maxLength={2000}
                  placeholder={t("What the ticket pattern showed and the likely cause")} />
              </Col>
              <Col md={12}>
                <Form.Label>
                  {t("Action Taken")} {form.actionStatus === "COMPLETED" && <span className="text-danger">*</span>}
                </Form.Label>
                <Form.Control as="textarea" rows={2} name="actionTaken" value={form.actionTaken} onChange={handleForm} maxLength={2000}
                  required={form.actionStatus === "COMPLETED"}
                  placeholder={t("Fix, training, FAQ, process change, etc.")} />
              </Col>
              <Col md={6}>
                <Form.Label>{t("Responsible Person")} <span className="text-danger">*</span></Form.Label>
                <Form.Control name="responsiblePerson" value={form.responsiblePerson} onChange={handleForm} required maxLength={250} />
              </Col>
              <Col md={6}>
                <Form.Label>{t("Status")} <span className="text-danger">*</span></Form.Label>
                <Form.Select name="actionStatus" value={form.actionStatus} onChange={handleForm} required>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>{t(s.label)}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={6}>
                <Form.Label>{t("Target Date")} <span className="text-danger">*</span></Form.Label>
                <Form.Control type="date" name="targetDate" value={form.targetDate} onChange={handleForm} required />
              </Col>
              <Col md={6}>
                <Form.Label>
                  {t("Completed Date")} {form.actionStatus === "COMPLETED" && <span className="text-danger">*</span>}
                </Form.Label>
                <Form.Control type="date" name="completedDate" value={form.completedDate} onChange={handleForm}
                  disabled={form.actionStatus !== "COMPLETED"} required={form.actionStatus === "COMPLETED"} max={today()} />
              </Col>
              <Col md={12}>
                <Form.Label>{t("Result / Remarks")}</Form.Label>
                <Form.Control as="textarea" rows={2} name="resultRemarks" value={form.resultRemarks} onChange={handleForm} maxLength={2000}
                  placeholder={t("Outcome observed after the action")} />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setShowForm(false)}>{t("Cancel")}</Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? <Spinner animation="border" size="sm" /> : t("Save")}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Layout>
  );
}

export default HelpdeskAnalytics;
