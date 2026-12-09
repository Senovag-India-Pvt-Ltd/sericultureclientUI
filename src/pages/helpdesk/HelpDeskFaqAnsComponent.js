import { Card, Form, Row, Col, Button } from "react-bootstrap";
import { Link } from "react-router-dom";
// import Layout from "../../../layout/default";
// import Block from "../../../components/Block/Block";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useState, useEffect } from "react";
import axios from "axios";
// import { Icon } from "../../../components";
import api from "../../services/auth/api";

const baseURL = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const baseURLHelpdesk = process.env.REACT_APP_API_BASE_URL_HELPDESK;

function HelpDeskFaqAnsComponent(props) {
  console.log(props);
  const [data, setData] = useState({
    hdQuestionName: props.query.query,
    hdQuestionAnswerName: "",
    hdFaqUploadPath: "",
  });

  console.log(props.query)

  useEffect(() => {
    if (props.query.query) {
      setData({
        ...data,
        hdQuestionName: props.query.query,
      });
    }
  }, [props.query]);

  // Status IDs differ between databases (3 is "Closed Tickets" in some), so find "Resolved Tickets" by name:
  // the Escalate Dashboard's Resolved count looks for that name.
  const [resolvedStatusId, setResolvedStatusId] = useState(null);
  useEffect(() => {
    api
      .get(baseURL + `hdStatusMaster/get-all`)
      .then((response) => {
        const list = response.data?.content?.hdStatusMaster || [];
        const resolved = list.find(
          (s) => (s.hdStatusName || "").trim().toLowerCase() === "resolved tickets"
        );
        setResolvedStatusId(resolved ? resolved.hdStatusId : null);
      })
      .catch(() => setResolvedStatusId(null));
  }, []);

  const [validated, setValidated] = useState(false);

  let name, value;
  const handleInputs = (e) => {
    name = e.target.name;
    value = e.target.value;
    setData({ ...data, [name]: value });
  };
  const _header = { "Content-Type": "application/json", accept: "*/*" };

  const postData = (event) => {
    const form = event.currentTarget;
    if (form.checkValidity() === false) {
      event.preventDefault();
      event.stopPropagation();
      setValidated(true);
    } else {
      event.preventDefault();
      // event.stopPropagation();
      if (!resolvedStatusId) {
        saveError(
          'Status "Resolved Tickets" was not found in the helpdesk status master. Please ask the administrator to add it.'
        );
        return;
      }
      // The developer's answer is the ticket's solution: mark the ticket Resolved.
      // (The old code sent status 6, which does not exist in hd_status_master, and crashed the page.)
      const resolveTicket = () =>
        api
          .post(baseURLHelpdesk + `hdTicket/edit`, {
            ...props.query,
            solution: data.hdQuestionAnswerName,
            hdStatusId: resolvedStatusId,
          })
          .then(() => {
            setData({
              hdQuestionName: props.query.query,
              hdQuestionAnswerName: "",
              hdFaqUploadPath: "",
            });
            setValidated(false);
            saveSuccess();
          })
          .catch(() =>
            saveError("The ticket status could not be updated. Please try again.")
          );

      api
        .post(baseURL + `hdQuestionMaster/add`, data)
        .then((response) => {
          const content = response.data.content || {};
          // An FAQ with the same question already exists (same query raised before, or an earlier
          // attempt): keep the existing FAQ and still resolve this ticket.
          if (!content.error || /already exist/i.test(content.error_description || "")) {
            resolveTicket();
          } else {
            saveError(content.error_description);
          }
        })
        .catch((err) => {
          const errors = err?.response?.data?.validationErrors;
          saveError(
            errors && Object.keys(errors).length > 0
              ? errors
              : "The answer could not be saved."
          );
        });
      setValidated(true);
    }
  };

  const clear = () => {
    setData({
      hdQuestionName: props.query.query,
      hdQuestionAnswerName: "",
      hdFaqUploadPath: "",
    });
    setValidated(false);
  };

  const navigate = useNavigate();
  const saveSuccess = () => {
    Swal.fire({
      icon: "success",
      title: "Saved successfully",
      // text: "You clicked the button!",
    }).then(() => navigate("/seriui/escalate-dashboard"));
  };
  const saveError = (message) => {
    let errorMessage;
    if (typeof message === "object") {
      errorMessage = Object.values(message).join("<br>");
    } else {
      errorMessage = message;
    }
    Swal.fire({
      icon: "error",
      title: "Save attempt was not successful",
      html: errorMessage,
    });
  };
  return (
    <Form noValidate validated={validated} onSubmit={postData}>
      <Row className="g-3 ">
        <Card>
          <Card.Body>
            {/* <h3>Farmers Details</h3> */}
            <Row className="g-gs">
              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="Hd Question">
                    Questions<span className="text-danger">*</span>
                  </Form.Label>
                  <div className="form-control-wrap">
                    <Form.Control
                      id="hdQuestion"
                      name="hdQuestionName"
                      value={data.hdQuestionName}
                      onChange={handleInputs}
                      type="text"
                      placeholder="Enter Questions"
                      as="textarea"
                      rows={4}
                      required
                      readOnly
                    />
                    <Form.Control.Feedback type="invalid">
                      Questions is required
                    </Form.Control.Feedback>
                  </div>
                </Form.Group>
              </Col>

              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="Question&Answer">
                    Answers <span className="text-danger">*</span>
                  </Form.Label>
                  <div className="form-control-wrap">
                    <Form.Control
                      id="Question&Answer"
                      name="hdQuestionAnswerName"
                      value={data.hdQuestionAnswerName}
                      onChange={handleInputs}
                      // type="text"
                      as="textarea"
                      rows={4}
                      placeholder="Enter Answers"
                      required
                    />
                    <Form.Control.Feedback type="invalid">
                      Answers is Required.
                    </Form.Control.Feedback>
                  </div>
                </Form.Group>
              </Col>

              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="FAQ Upload Path">
                    FAQ Upload Path <span className="text-danger">*</span>
                  </Form.Label>
                  <div className="form-control-wrap">
                    <Form.Control
                      id="FAQUploadPath"
                      name="hdFaqUploadPath"
                      value={data.hdFaqUploadPath}
                      onChange={handleInputs}
                      type="text"
                      placeholder="Enter FAQ Upload Path"
                      // required
                    />
                    {/* <Form.Control.Feedback type="invalid">
                        FAQ Upload Path is Required.
                        </Form.Control.Feedback> */}
                  </div>
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Card>
          <Card.Body>
            <div className="gap-col">
              <ul className="d-flex align-items-center justify-content-center gap g-3">
                <li>
                  {/* <Button type="button" variant="primary" onClick={postData}> */}
                  <Button type="submit" variant="primary">
                    Submit
                  </Button>
                </li>
                <li>
                  <Button type="button" variant="secondary" onClick={clear}>
                    Cancel
                  </Button>
                </li>
              </ul>
            </div>
          </Card.Body>
        </Card>
      </Row>
    </Form>
  );
}

export default HelpDeskFaqAnsComponent;
