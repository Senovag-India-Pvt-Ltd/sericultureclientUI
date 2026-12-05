import { Card, Form, Row, Col, Button, Badge, Modal } from "react-bootstrap";
import { Link } from "react-router-dom";
import Swal from "sweetalert2/src/sweetalert2.js";
import { useEffect, useMemo, useState } from "react";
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
} from "./inspectionTargetUtils";

// IN-016: assign daily field-inspection targets to officers.
const emptyForm = {
  userMasterId: "",
  districtId: "",
  talukId: "",
  tscMasterId: "",
  inspectionType: "1",
  fromDate: new Date(),
  toDate: new Date(),
  targetCount: "",
  skipSundays: true,
  remarks: "",
};

function InspectionTargetAllocation() {
  const [data, setData] = useState(emptyForm);
  const [validated, setValidated] = useState(false);
  const [saving, setSaving] = useState(false);

  const [users, setUsers] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [taluks, setTaluks] = useState([]);
  const [tscs, setTscs] = useState([]);
  const [inspectionTypes, setInspectionTypes] = useState([{ id: 1, name: "Crop Inspection" }]);

  // Upcoming targets list (today onwards).
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listOfficer, setListOfficer] = useState("");
  const [editRow, setEditRow] = useState(null);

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
      .then((r) => r.data.content.inspectionTypes && setInspectionTypes(r.data.content.inspectionTypes))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!data.districtId) {
      setTaluks([]);
      return;
    }
    api.get(baseURLMasterData + `taluk/get-by-district-id/${data.districtId}`)
      .then((r) => setTaluks(r.data.content.taluk || []))
      .catch(() => setTaluks([]));
  }, [data.districtId]);

  const loadUpcoming = () => {
    setLoading(true);
    const from = new Date();
    const to = new Date();
    to.setDate(to.getDate() + 92);
    api.post(baseURLTargetSetting + `tsInspectionTarget/report`, {
      fromDate: toApiDate(from),
      toDate: toApiDate(to),
      userMasterId: listOfficer || null,
    })
      .then((r) => setRows((r.data.content.rows || []).slice().reverse()))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUpcoming();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listOfficer]);

  const handleInputs = (e) => {
    const { name, value, type, checked } = e.target;
    setData({ ...data, [name]: type === "checkbox" ? checked : value });
  };

  // Picking an officer fills in their office from the user master; it can still be changed.
  const handleOfficer = (e) => {
    const id = e.target.value;
    const user = users.find((u) => String(u.userMasterId) === id);
    setData({
      ...data,
      userMasterId: id,
      districtId: user && user.districtId ? String(user.districtId) : "",
      talukId: user && user.talukId ? String(user.talukId) : "",
      tscMasterId: user && user.tscMasterId ? String(user.tscMasterId) : "",
    });
  };

  const workingDays = useMemo(() => {
    if (!data.fromDate || !data.toDate || data.toDate < data.fromDate) return 0;
    let count = 0;
    const d = new Date(data.fromDate);
    d.setHours(0, 0, 0, 0);
    const end = new Date(data.toDate);
    end.setHours(0, 0, 0, 0);
    while (d <= end) {
      if (!(data.skipSundays && d.getDay() === 0)) count++;
      d.setDate(d.getDate() + 1);
    }
    return count;
  }, [data.fromDate, data.toDate, data.skipSundays]);

  const showError = (message) =>
    Swal.fire({ icon: "error", title: "Save attempt was not successful", html: message });

  const postData = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.checkValidity() === false || !data.fromDate || !data.toDate) {
      event.stopPropagation();
      setValidated(true);
      return;
    }
    setSaving(true);
    api.post(baseURLTargetSetting + `tsInspectionTarget/add`, {
      userMasterId: Number(data.userMasterId),
      districtId: data.districtId ? Number(data.districtId) : null,
      talukId: data.talukId ? Number(data.talukId) : null,
      tscMasterId: data.tscMasterId ? Number(data.tscMasterId) : null,
      inspectionType: Number(data.inspectionType),
      fromDate: toApiDate(data.fromDate),
      toDate: toApiDate(data.toDate),
      targetCount: Number(data.targetCount),
      skipSundays: data.skipSundays,
      remarks: data.remarks,
    })
      .then((r) => {
        const c = r.data.content;
        if (c.error) {
          showError(c.error_description);
          return;
        }
        Swal.fire({
          icon: "success",
          title: "Target allocated",
          text: `${c.createdCount} day(s) allocated` + (c.updatedCount ? `, ${c.updatedCount} existing day(s) updated` : ""),
        });
        setData({ ...emptyForm, inspectionType: data.inspectionType });
        setValidated(false);
        loadUpcoming();
      })
      .catch(() => showError("Something went wrong. Please try again."))
      .finally(() => setSaving(false));
  };

  const saveEdit = () => {
    if (!editRow.targetCount || Number(editRow.targetCount) <= 0) {
      showError("Daily target must be greater than zero");
      return;
    }
    api.post(baseURLTargetSetting + `tsInspectionTarget/edit`, {
      tsInspectionTargetId: editRow.tsInspectionTargetId,
      targetCount: Number(editRow.targetCount),
      remarks: editRow.remarks,
    })
      .then((r) => {
        if (r.data.content.error) {
          showError(r.data.content.error_description);
          return;
        }
        setEditRow(null);
        loadUpcoming();
      })
      .catch(() => showError("Something went wrong. Please try again."));
  };

  const deleteRow = (row) => {
    Swal.fire({
      title: "Remove this target?",
      text: `${row.officerName} – ${toDisplayDate(row.targetDate)}`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, remove it",
    }).then((result) => {
      if (!result.isConfirmed) return;
      api.delete(baseURLTargetSetting + `tsInspectionTarget/delete/${row.tsInspectionTargetId}`)
        .then((r) => {
          if (r.data.content.error) showError(r.data.content.error_description);
          loadUpcoming();
        })
        .catch(() => showError("Something went wrong. Please try again."));
    });
  };

  const columns = [
    { name: "Date", selector: (r) => r.targetDate, cell: (r) => toDisplayDate(r.targetDate), sortable: true, width: "110px" },
    { name: "Officer", selector: (r) => r.officerName, sortable: true, wrap: true },
    { name: "Office (TSC / Taluk)", selector: (r) => r.tscName || r.talukName || "-", sortable: true, wrap: true },
    { name: "Inspection", selector: (r) => r.inspectionTypeName, wrap: true },
    { name: "Target", selector: (r) => r.targetCount, sortable: true, right: true, width: "90px" },
    { name: "Achieved", selector: (r) => r.achievedCount, sortable: true, right: true, width: "100px" },
    {
      name: "Status",
      cell: (r) => <Badge bg={STATUS_VARIANT[r.status] || "secondary"} text={r.status === "Upcoming" ? "dark" : undefined}>{r.status}</Badge>,
      width: "130px",
    },
    {
      name: "Action",
      cell: (r) =>
        r.editable ? (
          <div className="d-flex gap-1">
            <Button size="sm" variant="primary" onClick={() => setEditRow({ ...r })}>Edit</Button>
            <Button size="sm" variant="danger" onClick={() => deleteRow(r)}>Remove</Button>
          </div>
        ) : null,
      width: "150px",
    },
  ];

  return (
    <Layout title="Allocate Daily Inspection Targets">
      <Block.Head>
        <Block.HeadBetween>
          <Block.HeadContent>
            <Block.Title tag="h2">Allocate Daily Inspection Targets</Block.Title>
          </Block.HeadContent>
          <Block.HeadContent>
            <Link to="/seriui/inspection-target-achievement" className="btn btn-primary">
              <Icon name="growth" />
              <span>Target vs Achievement</span>
            </Link>
          </Block.HeadContent>
        </Block.HeadBetween>
      </Block.Head>

      <Block className="mt-n4">
        <Form noValidate validated={validated} onSubmit={postData}>
          <Card>
            <Card.Header>Assign Target</Card.Header>
            <Card.Body>
              <Row className="g-gs">
                <Col lg="4">
                  <Form.Group className="form-group">
                    <Form.Label>Officer<span className="text-danger">*</span></Form.Label>
                    <Form.Select name="userMasterId" value={data.userMasterId} onChange={handleOfficer} required>
                      <option value="">Select Officer</option>
                      {users.map((u) => (
                        <option key={u.userMasterId} value={u.userMasterId}>{officerLabel(u)}</option>
                      ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">Officer is required</Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col lg="4">
                  <Form.Group className="form-group">
                    <Form.Label>Inspection Type<span className="text-danger">*</span></Form.Label>
                    <Form.Select name="inspectionType" value={data.inspectionType} onChange={handleInputs} required>
                      {inspectionTypes.map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col lg="4">
                  <Form.Group className="form-group">
                    <Form.Label>Daily Target (No. of inspections)<span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      type="number"
                      min={1}
                      name="targetCount"
                      value={data.targetCount}
                      onChange={handleInputs}
                      placeholder="Enter daily target"
                      required
                    />
                    <Form.Control.Feedback type="invalid">Daily target must be at least 1</Form.Control.Feedback>
                  </Form.Group>
                </Col>

                <Col lg="4">
                  <Form.Group className="form-group">
                    <Form.Label>District</Form.Label>
                    <Form.Select
                      name="districtId"
                      value={data.districtId}
                      onChange={(e) => setData({ ...data, districtId: e.target.value, talukId: "" })}
                    >
                      <option value="">Select District</option>
                      {districts.map((d) => (
                        <option key={d.districtId} value={d.districtId}>{d.districtName}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col lg="4">
                  <Form.Group className="form-group">
                    <Form.Label>Taluk</Form.Label>
                    <Form.Select name="talukId" value={data.talukId} onChange={handleInputs}>
                      <option value="">Select Taluk</option>
                      {taluks.map((t) => (
                        <option key={t.talukId} value={t.talukId}>{t.talukName}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col lg="4">
                  <Form.Group className="form-group">
                    <Form.Label>Office (TSC)</Form.Label>
                    <Form.Select name="tscMasterId" value={data.tscMasterId} onChange={handleInputs}>
                      <option value="">Select TSC</option>
                      {tscs.map((t) => (
                        <option key={t.tscMasterId} value={t.tscMasterId}>{t.name}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>

                <Col lg="2">
                  <Form.Group className="form-group">
                    <Form.Label>From Date<span className="text-danger">*</span></Form.Label>
                    <DatePicker
                      selected={data.fromDate}
                      onChange={(d) => setData({ ...data, fromDate: d, toDate: data.toDate && d && data.toDate < d ? d : data.toDate })}
                      minDate={new Date()}
                      dateFormat="dd/MM/yyyy"
                      className="form-control"
                      required
                    />
                  </Form.Group>
                </Col>
                <Col lg="2">
                  <Form.Group className="form-group">
                    <Form.Label>To Date<span className="text-danger">*</span></Form.Label>
                    <DatePicker
                      selected={data.toDate}
                      onChange={(d) => setData({ ...data, toDate: d })}
                      minDate={data.fromDate || new Date()}
                      dateFormat="dd/MM/yyyy"
                      className="form-control"
                      required
                    />
                  </Form.Group>
                </Col>
                <Col lg="4">
                  <Form.Group className="form-group">
                    <Form.Label>Remarks</Form.Label>
                    <Form.Control name="remarks" value={data.remarks} onChange={handleInputs} maxLength={500} placeholder="Optional" />
                  </Form.Group>
                </Col>
                <Col lg="4" className="d-flex align-items-end">
                  <div>
                    <Form.Check
                      type="checkbox"
                      id="skipSundays"
                      name="skipSundays"
                      label="Skip Sundays"
                      checked={data.skipSundays}
                      onChange={handleInputs}
                    />
                    <small className="text-muted">
                      {workingDays} day(s) × {data.targetCount || 0} = <strong>{workingDays * (Number(data.targetCount) || 0)}</strong> inspections
                    </small>
                  </div>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          <div className="gap-col mt-3">
            <ul className="d-flex align-items-center justify-content-center gap g-3">
              <li>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? "Saving..." : "Allocate"}
                </Button>
              </li>
              <li>
                <Button type="button" variant="secondary" onClick={() => { setData(emptyForm); setValidated(false); }}>
                  Cancel
                </Button>
              </li>
            </ul>
          </div>
        </Form>

        <Card className="mt-3">
          <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span>Allocated Targets (today onwards)</span>
            <Form.Select size="sm" style={{ maxWidth: 320 }} value={listOfficer} onChange={(e) => setListOfficer(e.target.value)}>
              <option value="">All Officers</option>
              {users.map((u) => (
                <option key={u.userMasterId} value={u.userMasterId}>{officerLabel(u)}</option>
              ))}
            </Form.Select>
          </Card.Header>
          <Card.Body>
            <DataTable
              tableClassName="data-table-head-light table-responsive"
              columns={columns}
              data={rows}
              progressPending={loading}
              highlightOnHover
              pagination
              paginationPerPage={10}
            />
          </Card.Body>
        </Card>
      </Block>

      <Modal show={!!editRow} onHide={() => setEditRow(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Edit Target</Modal.Title>
        </Modal.Header>
        {editRow && (
          <Modal.Body>
            <p className="mb-2">
              <strong>{editRow.officerName}</strong> – {toDisplayDate(editRow.targetDate)} ({editRow.inspectionTypeName})
            </p>
            <Form.Group className="form-group">
              <Form.Label>Daily Target</Form.Label>
              <Form.Control
                type="number"
                min={1}
                value={editRow.targetCount}
                onChange={(e) => setEditRow({ ...editRow, targetCount: e.target.value })}
              />
            </Form.Group>
            <Form.Group className="form-group mt-2">
              <Form.Label>Remarks</Form.Label>
              <Form.Control
                value={editRow.remarks || ""}
                maxLength={500}
                onChange={(e) => setEditRow({ ...editRow, remarks: e.target.value })}
              />
            </Form.Group>
          </Modal.Body>
        )}
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setEditRow(null)}>Cancel</Button>
          <Button variant="primary" onClick={saveEdit}>Save</Button>
        </Modal.Footer>
      </Modal>
    </Layout>
  );
}

export default InspectionTargetAllocation;
