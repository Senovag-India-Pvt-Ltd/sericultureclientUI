import { Card, Form, Row, Col, Button } from "react-bootstrap";
import { useState, useEffect } from "react";
import DatePicker from "react-datepicker";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import api from "../../../src/services/auth/api";
import { Icon } from "../../components";

const baseURL = process.env.REACT_APP_API_BASE_URL_TRAINING;

const EVENT_TYPES = [
  "Inaugural Session",
  "Technical Session",
  "Practical / Demonstration",
  "Field Visit",
  "Group Discussion",
  "Valedictory Session",
  "Other",
];
const ASSESSMENT_TYPES = [
  "Pre Training Assessment",
  "Post Training Assessment",
  "Final Assessment",
  "Participant Feedback",
];
const RESULTS = ["Excellent", "Good", "Satisfactory", "Needs Improvement"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const emptyEvent = { eventDate: null, eventType: "", eventTitle: "", description: "" };
const emptyAssessment = {
  assessmentType: "",
  assessmentDate: null,
  participantsAssessed: "",
  averageScore: "",
  result: "",
  outcomeRemarks: "",
};

// yyyy-MM-dd of the picked day (local date, no timezone shift)
const toLocalDateString = (date) => {
  if (!date) return "";
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// "2026-11-20" -> "20/11/2026"
const displayDate = (value) => {
  if (!value) return "";
  const [y, m, d] = String(value).substring(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

// long text (even without spaces) wraps inside the cell instead of widening the table
const wrapCell = { whiteSpace: "pre-wrap", wordBreak: "break-word", overflowWrap: "anywhere", minWidth: "160px" };

const toDateOnly = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

/**
 * Key events and assessment of a completed training.
 * editable = true  -> add / delete forms (Events & Assessment page)
 * editable = false -> read-only tables (Training Schedule View page)
 */
function TrainingOutcomeSection({ trScheduleId, startDate, editable = false }) {
  const { t } = useTranslation();
  const [events, setEvents] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [trainingCompleted, setTrainingCompleted] = useState(false);
  const [loading, setLoading] = useState(true);

  const [eventData, setEventData] = useState(emptyEvent);
  const [eventFile, setEventFile] = useState(null);
  const [eventValidated, setEventValidated] = useState(false);
  const [eventSaving, setEventSaving] = useState(false);

  const [assessmentData, setAssessmentData] = useState(emptyAssessment);
  const [assessmentFile, setAssessmentFile] = useState(null);
  const [assessmentValidated, setAssessmentValidated] = useState(false);
  const [assessmentSaving, setAssessmentSaving] = useState(false);

  const getData = () => {
    if (!trScheduleId) return;
    setLoading(true);
    api
      .get(baseURL + `trTrainingOutcome/get-by-schedule/${trScheduleId}`)
      .then((response) => {
        const content = response.data.content || {};
        setEvents(content.events || []);
        setAssessments(content.assessments || []);
        setTrainingCompleted(!!content.trainingCompleted);
        setLoading(false);
      })
      .catch(() => {
        setEvents([]);
        setAssessments([]);
        setLoading(false);
      });
  };

  useEffect(() => {
    getData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trScheduleId]);

  const showError = (message) =>
    Swal.fire({ icon: "error", title: t("Not Saved"), text: message || t("Something went wrong!") });

  const pickFile = (e, setter, inputId) => {
    const file = e.target.files && e.target.files[0];
    if (file && file.size > MAX_FILE_SIZE) {
      Swal.fire({ icon: "warning", title: t("File size should be less than 5MB") });
      document.getElementById(inputId).value = "";
      setter(null);
      return;
    }
    setter(file || null);
  };

  const downloadFile = async (filePath, fileName) => {
    try {
      const response = await api.get(baseURL + `api/s3/download`, {
        params: { fileName: filePath },
        responseType: "arraybuffer",
      });
      const url = URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName || filePath.split("/").pop();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      Swal.fire({ icon: "error", title: t("Unable to download the file") });
    }
  };

  const submitEvent = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setEventValidated(true);
    if (!e.currentTarget.checkValidity() || !eventData.eventDate) return;

    const formData = new FormData();
    formData.append("trScheduleId", trScheduleId);
    formData.append("eventDate", toLocalDateString(eventData.eventDate));
    formData.append("eventType", eventData.eventType);
    formData.append("eventTitle", eventData.eventTitle);
    formData.append("description", eventData.description);
    if (eventFile) formData.append("multipartFile", eventFile);

    setEventSaving(true);
    api
      .post(baseURL + `trTrainingOutcome/event/add`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((response) => {
        setEventSaving(false);
        const content = response.data.content || {};
        if (content.error) {
          showError(content.error_description);
          return;
        }
        Swal.fire({ icon: "success", title: t("Event saved successfully") });
        setEventData(emptyEvent);
        setEventFile(null);
        setEventValidated(false);
        document.getElementById("trEventFile").value = "";
        getData();
      })
      .catch(() => {
        setEventSaving(false);
        showError();
      });
  };

  const submitAssessment = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setAssessmentValidated(true);
    if (!e.currentTarget.checkValidity() || !assessmentData.assessmentDate) return;

    const formData = new FormData();
    formData.append("trScheduleId", trScheduleId);
    formData.append("assessmentType", assessmentData.assessmentType);
    formData.append("assessmentDate", toLocalDateString(assessmentData.assessmentDate));
    if (assessmentData.participantsAssessed !== "")
      formData.append("participantsAssessed", assessmentData.participantsAssessed);
    if (assessmentData.averageScore !== "")
      formData.append("averageScore", assessmentData.averageScore);
    formData.append("result", assessmentData.result);
    formData.append("outcomeRemarks", assessmentData.outcomeRemarks);
    if (assessmentFile) formData.append("multipartFile", assessmentFile);

    setAssessmentSaving(true);
    api
      .post(baseURL + `trTrainingOutcome/assessment/add`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((response) => {
        setAssessmentSaving(false);
        const content = response.data.content || {};
        if (content.error) {
          showError(content.error_description);
          return;
        }
        Swal.fire({ icon: "success", title: t("Assessment saved successfully") });
        setAssessmentData(emptyAssessment);
        setAssessmentFile(null);
        setAssessmentValidated(false);
        document.getElementById("trAssessmentFile").value = "";
        getData();
      })
      .catch(() => {
        setAssessmentSaving(false);
        showError();
      });
  };

  const deleteConfirm = (kind, id) => {
    Swal.fire({
      title: t("Are you sure?"),
      text: t("It will delete permanently!"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("Yes, delete it!"),
    }).then((result) => {
      if (!result.isConfirmed) return;
      api
        .delete(baseURL + `trTrainingOutcome/${kind}/delete/${id}`)
        .then((response) => {
          const content = response.data.content || {};
          if (content.error) {
            showError(content.error_description);
            return;
          }
          Swal.fire(t("Deleted"), t("You successfully deleted this record"), "success");
          getData();
        })
        .catch(() => showError());
    });
  };

  const fileCell = (row) =>
    row.filePath ? (
      <Button
        variant="primary"
        size="sm"
        className="d-inline-flex align-items-center gap-1 text-nowrap"
        onClick={() => downloadFile(row.filePath, row.fileName)}
      >
        <Icon name="download" />
        {t("Download")}
      </Button>
    ) : (
      "-"
    );

  const minDate = toDateOnly(startDate);
  const today = new Date();
  const canAdd = editable && trainingCompleted;

  return (
    <>
      {editable && !loading && !trainingCompleted && (
        <div className="alert alert-warning mt-3 mb-0">
          {t(
            "Training is not completed yet. Events and assessment can be added only after the date of completion."
          )}
        </div>
      )}

      {/* ---------------- Key events ---------------- */}
      <Card className="mt-3">
        <Card.Header className="sh-section-header">
          <Icon name="calendar" />
          <span>{t("Training Key Events")}</span>
        </Card.Header>
        <Card.Body>
          {canAdd && (
            <Form noValidate validated={eventValidated} onSubmit={submitEvent} className="mb-4">
              <Row className="g-3">
                <Col lg="3">
                  <Form.Group>
                    <Form.Label>
                      {t("Event Date")}<span className="text-danger">*</span>
                    </Form.Label>
                    <div className="form-control-wrap">
                      <DatePicker
                        selected={eventData.eventDate}
                        onChange={(date) => setEventData({ ...eventData, eventDate: date })}
                        dateFormat="dd/MM/yyyy"
                        minDate={minDate}
                        maxDate={today}
                        className="form-control"
                        placeholderText={t("Select Date")}
                        required
                      />
                    </div>
                    {eventValidated && !eventData.eventDate && (
                      <div className="text-danger small">{t("Event Date is required")}</div>
                    )}
                  </Form.Group>
                </Col>
                <Col lg="3">
                  <Form.Group>
                    <Form.Label>{t("Event Type")}</Form.Label>
                    <Form.Select
                      value={eventData.eventType}
                      onChange={(e) => setEventData({ ...eventData, eventType: e.target.value })}
                    >
                      <option value="">{t("Select Event Type")}</option>
                      {EVENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {t(type)}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col lg="6">
                  <Form.Group>
                    <Form.Label>
                      {t("Event Title")}<span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      maxLength={250}
                      value={eventData.eventTitle}
                      onChange={(e) => setEventData({ ...eventData, eventTitle: e.target.value })}
                      placeholder={t("Enter Event Title")}
                      required
                    />
                    <Form.Control.Feedback type="invalid">
                      {t("Event Title is required")}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col lg="6">
                  <Form.Group>
                    <Form.Label>{t("Description")}</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      maxLength={2000}
                      value={eventData.description}
                      onChange={(e) => setEventData({ ...eventData, description: e.target.value })}
                      placeholder={t("Enter what happened in this event")}
                    />
                  </Form.Group>
                </Col>
                <Col lg="4">
                  <Form.Group>
                    <Form.Label htmlFor="trEventFile">
                      {t("Evidence (Photo / Pdf / Doc, Max: 5MB)")}
                    </Form.Label>
                    <Form.Control
                      type="file"
                      id="trEventFile"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                      onChange={(e) => pickFile(e, setEventFile, "trEventFile")}
                    />
                  </Form.Group>
                </Col>
                <Col lg="2" className="d-flex align-items-end">
                  <Button type="submit" variant="success" disabled={eventSaving}>
                    {eventSaving ? t("Saving...") : t("Add Event")}
                  </Button>
                </Col>
              </Row>
            </Form>
          )}

          <div className="table-responsive">
            <table className="table small table-bordered mb-0">
              <thead>
                <tr>
                  <th>{t("Sl.No")}</th>
                  <th>{t("Event Date")}</th>
                  <th>{t("Event Type")}</th>
                  <th>{t("Event Title")}</th>
                  <th>{t("Description")}</th>
                  <th>{t("Evidence")}</th>
                  {canAdd && <th>{t("Action")}</th>}
                </tr>
              </thead>
              <tbody>
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={canAdd ? 7 : 6} className="text-center">
                      {loading ? t("Loading...") : t("No events added")}
                    </td>
                  </tr>
                ) : (
                  events.map((row, index) => (
                    <tr key={row.trTrainingEventId}>
                      <td>{index + 1}</td>
                      <td className="text-nowrap">{displayDate(row.eventDate)}</td>
                      <td>{row.eventType || "-"}</td>
                      <td style={wrapCell}>{row.eventTitle}</td>
                      <td style={wrapCell}>{row.description || "-"}</td>
                      <td>{fileCell(row)}</td>
                      {canAdd && (
                        <td>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => deleteConfirm("event", row.trTrainingEventId)}
                          >
                            <Icon name="trash" />
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card.Body>
      </Card>

      {/* ---------------- Assessment ---------------- */}
      <Card className="mt-3">
        <Card.Header className="sh-section-header">
          <Icon name="file-check" />
          <span>{t("Training Assessment / Outcome")}</span>
        </Card.Header>
        <Card.Body>
          {canAdd && (
            <Form
              noValidate
              validated={assessmentValidated}
              onSubmit={submitAssessment}
              className="mb-4"
            >
              <Row className="g-3">
                <Col lg="3">
                  <Form.Group>
                    <Form.Label>
                      {t("Assessment Type")}<span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select
                      value={assessmentData.assessmentType}
                      onChange={(e) =>
                        setAssessmentData({ ...assessmentData, assessmentType: e.target.value })
                      }
                      required
                    >
                      <option value="">{t("Select Assessment Type")}</option>
                      {ASSESSMENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {t(type)}
                        </option>
                      ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">
                      {t("Assessment Type is required")}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col lg="3">
                  <Form.Group>
                    <Form.Label>
                      {t("Assessment Date")}<span className="text-danger">*</span>
                    </Form.Label>
                    <div className="form-control-wrap">
                      <DatePicker
                        selected={assessmentData.assessmentDate}
                        onChange={(date) =>
                          setAssessmentData({ ...assessmentData, assessmentDate: date })
                        }
                        dateFormat="dd/MM/yyyy"
                        minDate={minDate}
                        maxDate={today}
                        className="form-control"
                        placeholderText={t("Select Date")}
                        required
                      />
                    </div>
                    {assessmentValidated && !assessmentData.assessmentDate && (
                      <div className="text-danger small">{t("Assessment Date is required")}</div>
                    )}
                  </Form.Group>
                </Col>
                <Col lg="2">
                  <Form.Group>
                    <Form.Label>{t("Participants Assessed")}</Form.Label>
                    <Form.Control
                      type="number"
                      min="0"
                      step="1"
                      value={assessmentData.participantsAssessed}
                      onChange={(e) =>
                        setAssessmentData({ ...assessmentData, participantsAssessed: e.target.value })
                      }
                      placeholder="0"
                    />
                    <Form.Control.Feedback type="invalid">
                      {t("Enter a valid number")}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col lg="2">
                  <Form.Group>
                    <Form.Label>{t("Average Score (%)")}</Form.Label>
                    <Form.Control
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={assessmentData.averageScore}
                      onChange={(e) =>
                        setAssessmentData({ ...assessmentData, averageScore: e.target.value })
                      }
                      placeholder="0 - 100"
                    />
                    <Form.Control.Feedback type="invalid">
                      {t("Score must be between 0 and 100")}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col lg="2">
                  <Form.Group>
                    <Form.Label>
                      {t("Result")}<span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select
                      value={assessmentData.result}
                      onChange={(e) => setAssessmentData({ ...assessmentData, result: e.target.value })}
                      required
                    >
                      <option value="">{t("Select Result")}</option>
                      {RESULTS.map((r) => (
                        <option key={r} value={r}>
                          {t(r)}
                        </option>
                      ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">
                      {t("Result is required")}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col lg="6">
                  <Form.Group>
                    <Form.Label>{t("Outcome / Remarks")}</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      maxLength={2000}
                      value={assessmentData.outcomeRemarks}
                      onChange={(e) =>
                        setAssessmentData({ ...assessmentData, outcomeRemarks: e.target.value })
                      }
                      placeholder={t("Enter outcome of the training")}
                    />
                  </Form.Group>
                </Col>
                <Col lg="4">
                  <Form.Group>
                    <Form.Label htmlFor="trAssessmentFile">
                      {t("Assessment Report (Pdf / Doc / Photo, Max: 5MB)")}
                    </Form.Label>
                    <Form.Control
                      type="file"
                      id="trAssessmentFile"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                      onChange={(e) => pickFile(e, setAssessmentFile, "trAssessmentFile")}
                    />
                  </Form.Group>
                </Col>
                <Col lg="2" className="d-flex align-items-end">
                  <Button type="submit" variant="success" disabled={assessmentSaving}>
                    {assessmentSaving ? t("Saving...") : t("Add Assessment")}
                  </Button>
                </Col>
              </Row>
            </Form>
          )}

          <div className="table-responsive">
            <table className="table small table-bordered mb-0">
              <thead>
                <tr>
                  <th>{t("Sl.No")}</th>
                  <th>{t("Assessment Type")}</th>
                  <th>{t("Assessment Date")}</th>
                  <th>{t("Participants Assessed")}</th>
                  <th>{t("Average Score (%)")}</th>
                  <th>{t("Result")}</th>
                  <th>{t("Outcome / Remarks")}</th>
                  <th>{t("Report")}</th>
                  {canAdd && <th>{t("Action")}</th>}
                </tr>
              </thead>
              <tbody>
                {assessments.length === 0 ? (
                  <tr>
                    <td colSpan={canAdd ? 9 : 8} className="text-center">
                      {loading ? t("Loading...") : t("No assessment added")}
                    </td>
                  </tr>
                ) : (
                  assessments.map((row, index) => (
                    <tr key={row.trTrainingAssessmentId}>
                      <td>{index + 1}</td>
                      <td>{row.assessmentType}</td>
                      <td className="text-nowrap">{displayDate(row.assessmentDate)}</td>
                      <td>{row.participantsAssessed ?? "-"}</td>
                      <td>{row.averageScore ?? "-"}</td>
                      <td>{row.result}</td>
                      <td style={wrapCell}>{row.outcomeRemarks || "-"}</td>
                      <td>{fileCell(row)}</td>
                      {canAdd && (
                        <td>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() =>
                              deleteConfirm("assessment", row.trTrainingAssessmentId)
                            }
                          >
                            <Icon name="trash" />
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card.Body>
      </Card>
    </>
  );
}

export default TrainingOutcomeSection;
