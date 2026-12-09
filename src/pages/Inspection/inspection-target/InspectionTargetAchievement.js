import { Card, Form, Row, Col, Button, Badge, ProgressBar, Nav } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import DatePicker from "react-datepicker";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import { Icon } from "../../../components";
import DataTable from "../../../components/AppDataTable";
import api from "../../../services/auth/api";
import {
  baseURLTargetSetting,
  baseURLMasterData,
  toApiDate,
  toDisplayDate,
  officerLabel,
  STATUS_VARIANT,
  percentVariant,
} from "./inspectionTargetUtils";

// IN-016: target vs achievement by officer and office.
// Achievement comes from the officers' actual field entries, so it updates as soon as an inspection is saved.
const monthStart = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
};

function InspectionTargetAchievement() {
  const myUserId = localStorage.getItem("userMasterId");

  const [filters, setFilters] = useState({
    fromDate: monthStart(),
    toDate: new Date(),
    districtId: "",
    talukId: "",
    tscMasterId: "",
    userMasterId: "",
    inspectionType: "",
    onlyMine: false,
  });
  const [report, setReport] = useState({ rows: [], officerSummary: [], officeSummary: [], totals: null });
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState("office");

  const [users, setUsers] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [taluks, setTaluks] = useState([]);
  const [tscs, setTscs] = useState([]);
  const [inspectionTypes, setInspectionTypes] = useState([]);

  useEffect(() => {
    api.get(baseURLMasterData + `userMaster/get-all`)
      .then((r) => setUsers(r.data.content.userMaster || []))
      .catch(() => setUsers([]));
    api.get(baseURLMasterData + `district/get-all`)
      .then((r) => setDistricts(r.data.content.district || []))
      .catch(() => setDistricts([]));
    api.get(baseURLMasterData + `tscMaster/get-all`)
      .then((r) => setTscs(r.data.content.tscMaster || []))
      .catch(() => setTscs([]));
    api.get(baseURLTargetSetting + `tsInspectionTarget/inspection-types`)
      .then((r) => setInspectionTypes(r.data.content.inspectionTypes || []))
      .catch(() => setInspectionTypes([]));
  }, []);

  useEffect(() => {
    if (!filters.districtId) {
      setTaluks([]);
      return;
    }
    api.get(baseURLMasterData + `taluk/get-by-district-id/${filters.districtId}`)
      .then((r) => setTaluks(r.data.content.taluk || []))
      .catch(() => setTaluks([]));
  }, [filters.districtId]);

  const toId = (v) => (v ? Number(v) : null);

  const loadReport = (f = filters) => {
    if (!f.fromDate || !f.toDate) return;
    setLoading(true);
    api.post(baseURLTargetSetting + `tsInspectionTarget/report`, {
      fromDate: toApiDate(f.fromDate),
      toDate: toApiDate(f.toDate),
      districtId: toId(f.districtId),
      talukId: toId(f.talukId),
      tscMasterId: toId(f.tscMasterId),
      userMasterId: f.onlyMine ? toId(myUserId) : toId(f.userMasterId),
      inspectionType: toId(f.inspectionType),
    })
      .then((r) => {
        const c = r.data.content || {};
        setReport({
          rows: c.rows || [],
          officerSummary: c.officerSummary || [],
          officeSummary: c.officeSummary || [],
          totals: c.totals || null,
        });
      })
      .catch(() => setReport({ rows: [], officerSummary: [], officeSummary: [], totals: null }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setFilter = (name, value) => setFilters((f) => ({ ...f, [name]: value }));

  const toggleMine = (checked) => {
    const next = { ...filters, onlyMine: checked };
    setFilters(next);
    if (checked) setView("day");
    loadReport(next);
  };

  const resetFilters = () => {
    const next = {
      fromDate: monthStart(),
      toDate: new Date(),
      districtId: "",
      talukId: "",
      tscMasterId: "",
      userMasterId: "",
      inspectionType: "",
      onlyMine: false,
    };
    setFilters(next);
    loadReport(next);
  };

  const progressCell = (r) => (
    <div style={{ width: "100%" }}>
      <ProgressBar
        now={Math.min(r.achievementPercent, 100)}
        variant={percentVariant(r.achievementPercent)}
        style={{ height: 6 }}
      />
      <small>{r.achievementPercent}%</small>
    </div>
  );

  const officeColumns = [
    { name: "Office (TSC / Taluk)", selector: (r) => r.name, sortable: true, wrap: true },
    { name: "District", selector: (r) => r.districtName || "-", sortable: true, wrap: true },
    { name: "Officers", selector: (r) => r.officerCount, right: true, width: "100px" },
    { name: "Target", selector: (r) => r.targetCount, sortable: true, right: true, width: "100px" },
    { name: "Achieved", selector: (r) => r.achievedCount, sortable: true, right: true, width: "110px" },
    { name: "Days met", selector: (r) => `${r.daysCompleted} / ${r.daysAllocated}`, width: "110px" },
    { name: "Achievement", selector: (r) => r.achievementPercent, cell: progressCell, sortable: true, width: "160px" },
  ];

  const officerColumns = [
    { name: "Officer", selector: (r) => r.name, sortable: true, wrap: true },
    { name: "Office (TSC / Taluk)", selector: (r) => r.tscName || r.talukName || "-", sortable: true, wrap: true },
    { name: "Inspection", selector: (r) => r.inspectionTypeName, wrap: true },
    { name: "Target", selector: (r) => r.targetCount, sortable: true, right: true, width: "100px" },
    { name: "Achieved", selector: (r) => r.achievedCount, sortable: true, right: true, width: "110px" },
    { name: "Days met", selector: (r) => `${r.daysCompleted} / ${r.daysAllocated}`, width: "110px" },
    { name: "Achievement", selector: (r) => r.achievementPercent, cell: progressCell, sortable: true, width: "160px" },
  ];

  const dayColumns = [
    { name: "Date", selector: (r) => r.targetDate, cell: (r) => toDisplayDate(r.targetDate), sortable: true, width: "110px" },
    { name: "Officer", selector: (r) => r.officerName, sortable: true, wrap: true },
    { name: "Office (TSC / Taluk)", selector: (r) => r.tscName || r.talukName || "-", sortable: true, wrap: true },
    { name: "Inspection", selector: (r) => r.inspectionTypeName, wrap: true },
    { name: "Target", selector: (r) => r.targetCount, sortable: true, right: true, width: "90px" },
    { name: "Achieved", selector: (r) => r.achievedCount, sortable: true, right: true, width: "100px" },
    {
      name: "Status",
      selector: (r) => r.status,
      cell: (r) => <Badge bg={STATUS_VARIANT[r.status] || "secondary"} text={r.status === "Upcoming" ? "dark" : undefined}>{r.status}</Badge>,
      sortable: true,
      width: "150px",
    },
    { name: "Remarks", selector: (r) => r.remarks || "", wrap: true },
  ];

  const views = {
    office: { columns: officeColumns, data: report.officeSummary },
    officer: { columns: officerColumns, data: report.officerSummary },
    day: { columns: dayColumns, data: report.rows },
  };

  const totals = report.totals;

  return (
    <Layout title="Inspection Target vs Achievement">
      <Block.Head>
        <Block.HeadBetween>
          <Block.HeadContent>
            <Block.Title tag="h2">Inspection Target vs Achievement</Block.Title>
          </Block.HeadContent>
          <Block.HeadContent>
            <Link to="/seriui/inspection-target-allocation" className="btn btn-primary">
              <Icon name="plus" />
              <span>Allocate Targets</span>
            </Link>
          </Block.HeadContent>
        </Block.HeadBetween>
      </Block.Head>

      <Block className="mt-n4">
        <Card>
          <Card.Body>
            <Row className="g-3">
              <Col lg="2" md="4">
                <Form.Label>From Date</Form.Label>
                <DatePicker selected={filters.fromDate} onChange={(d) => setFilter("fromDate", d)} dateFormat="dd/MM/yyyy" className="form-control" />
              </Col>
              <Col lg="2" md="4">
                <Form.Label>To Date</Form.Label>
                <DatePicker selected={filters.toDate} onChange={(d) => setFilter("toDate", d)} minDate={filters.fromDate} dateFormat="dd/MM/yyyy" className="form-control" />
              </Col>
              <Col lg="2" md="4">
                <Form.Label>District</Form.Label>
                <Form.Select
                  value={filters.districtId}
                  onChange={(e) => setFilters((f) => ({ ...f, districtId: e.target.value, talukId: "" }))}
                >
                  <option value="">All</option>
                  {districts.map((d) => (
                    <option key={d.districtId} value={d.districtId}>{d.districtName}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col lg="2" md="4">
                <Form.Label>Taluk</Form.Label>
                <Form.Select value={filters.talukId} onChange={(e) => setFilter("talukId", e.target.value)}>
                  <option value="">All</option>
                  {taluks.map((t) => (
                    <option key={t.talukId} value={t.talukId}>{t.talukName}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col lg="2" md="4">
                <Form.Label>Office (TSC)</Form.Label>
                <Form.Select value={filters.tscMasterId} onChange={(e) => setFilter("tscMasterId", e.target.value)}>
                  <option value="">All</option>
                  {tscs.map((t) => (
                    <option key={t.tscMasterId} value={t.tscMasterId}>{t.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col lg="2" md="4">
                <Form.Label>Inspection Type</Form.Label>
                <Form.Select value={filters.inspectionType} onChange={(e) => setFilter("inspectionType", e.target.value)}>
                  <option value="">All</option>
                  {inspectionTypes.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col lg="4" md="6">
                <Form.Label>Officer</Form.Label>
                <Form.Select
                  value={filters.userMasterId}
                  disabled={filters.onlyMine}
                  onChange={(e) => setFilter("userMasterId", e.target.value)}
                >
                  <option value="">All Officers</option>
                  {users.map((u) => (
                    <option key={u.userMasterId} value={u.userMasterId}>{officerLabel(u)}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col lg="4" md="6" className="d-flex align-items-end">
                <Form.Check
                  type="switch"
                  id="onlyMine"
                  label="Show only my targets"
                  checked={filters.onlyMine}
                  disabled={!myUserId}
                  onChange={(e) => toggleMine(e.target.checked)}
                />
              </Col>
              <Col lg="4" className="d-flex align-items-end justify-content-lg-end gap-2">
                <Button variant="primary" onClick={() => loadReport()}>Search</Button>
                <Button variant="secondary" onClick={resetFilters}>Reset</Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {totals && (
          <Row className="g-3 mt-1">
            <Col md="3" xs="6">
              <Card className="h-100"><Card.Body>
                <div className="text-muted small">Target</div>
                <h3 className="mb-0">{totals.targetCount}</h3>
              </Card.Body></Card>
            </Col>
            <Col md="3" xs="6">
              <Card className="h-100"><Card.Body>
                <div className="text-muted small">Achieved</div>
                <h3 className="mb-0">{totals.achievedCount}</h3>
              </Card.Body></Card>
            </Col>
            <Col md="3" xs="6">
              <Card className="h-100"><Card.Body>
                <div className="text-muted small">Achievement</div>
                <h3 className={`mb-0 text-${percentVariant(totals.achievementPercent)}`}>{totals.achievementPercent}%</h3>
              </Card.Body></Card>
            </Col>
            <Col md="3" xs="6">
              <Card className="h-100"><Card.Body>
                <div className="text-muted small">Officer-days target met</div>
                <h3 className="mb-0">{totals.daysCompleted} / {totals.daysAllocated}</h3>
              </Card.Body></Card>
            </Col>
          </Row>
        )}

        <Card className="mt-3">
          <Card.Header>
            <Nav variant="tabs" activeKey={view} onSelect={(k) => setView(k)}>
              <Nav.Item><Nav.Link eventKey="office">By Office</Nav.Link></Nav.Item>
              <Nav.Item><Nav.Link eventKey="officer">By Officer</Nav.Link></Nav.Item>
              <Nav.Item><Nav.Link eventKey="day">Day-wise</Nav.Link></Nav.Item>
            </Nav>
          </Card.Header>
          <Card.Body>
            <DataTable
              tableClassName="data-table-head-light table-responsive"
              columns={views[view].columns}
              data={views[view].data}
              progressPending={loading}
              highlightOnHover
              pagination
              paginationPerPage={10}
            />
            <small className="text-muted d-block mt-2">
              Achieved = crop inspections saved by the officer for that date. It updates as soon as a field entry is saved.
            </small>
          </Card.Body>
        </Card>
      </Block>
    </Layout>
  );
}

export default InspectionTargetAchievement;
