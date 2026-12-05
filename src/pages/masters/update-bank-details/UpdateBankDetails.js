import { Card, Form, Row, Col, Button, Modal, Table, Badge, Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import Layout from "../../../layout/default";
import DataTable from "../../../components/AppDataTable";
import Block from "../../../components/Block/Block";
import { useNavigate, useParams} from "react-router-dom";
import Swal from "sweetalert2";
import { Icon } from "../../../components";
import { useState, useEffect } from "react";
import { createTheme } from "react-data-table-component";
// import axios from "axios";
import api from "../../../../src/services/auth/api";
import { useTranslation } from "react-i18next";

const baseURL2 = process.env.REACT_APP_API_BASE_URL_REGISTRATION;
const baseURL1 = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const baseURLFarmer = process.env.REACT_APP_API_BASE_URL_REGISTRATION_FRUITS;

function UpdateBankDetails() {
  // Translation
           const { t } = useTranslation();
    const [loading, setLoading] = useState(false);
    const [isActive, setIsActive] = useState(false);
    const { id } = useParams();
    const [bank, setBank] = useState({
        accountImagePath: "",
        farmerId: "",
        farmerBankName: "",
        farmerBankAccountNumber: "",
        farmerBankBranchName: "",
        farmerBankIfscCode: "",
        lock : "",
      });

     

  const [bankSearch, setBankSearch] = useState({
    text: "",
    select: "mobileNumber",
  });

  const handleFarmerIdInputs = (e) => {
    // debugger;
    let { name, value } = e.target;
    setBankSearch({ ...bankSearch, [name]: value });
  };

  const [validated, setValidated] = useState(false);
  const [validatedDisplay, setValidatedDisplay] = useState(false);

  const handleBankInputs = (e) => {
    const { name } = e.target;
    let value = e.target.value;

    if (
      name === "farmerBankIfscCode" &&
      (value.length < 11 || value.length > 11)
    ) {
      e.target.classList.add("is-invalid");
      e.target.classList.remove("is-valid");
    } else if (name === "farmerBankIfscCode" && value.length === 11) {
      e.target.classList.remove("is-invalid");
      e.target.classList.add("is-valid");
    }
    if(name === "farmerBankIfscCode"){
      setBank({ ...bank, [name]: value.toUpperCase() });
    }
    else if(name === "farmerBankBranchName"){
      setBank({ ...bank, [name]: value.toUpperCase() });
    }
    else if(name === "farmerBankName"){
      setBank({ ...bank, [name]: value.toUpperCase() });
    }
    else{
      setBank({ ...bank, [name]: value });
    } 
  };

  // const _header = { "Content-Type": "application/json", accept: "*/*" };
  const _header = {
    "Content-Type": "application/json",
    accept: "*/*",
    Authorization: `Bearer ${localStorage.getItem("jwtToken")}`,
  };

  const postData = (event) => {
    const form = event.currentTarget;
    if (form.checkValidity() === false) {
      event.preventDefault();
      event.stopPropagation();
      setValidated(true);
    } else {
      event.preventDefault();
     
      api
        .post(baseURL2 + `farmer-bank-account/edit`, bank)
        .then((response) => {
          if (response.data.content.error) {
            saveError(response.data.content.error_description);
          } else {
            saveSuccess();
            setBank({
            accountImagePath: "",
            farmerId: "",
            farmerBankName: "",
            farmerBankAccountNumber: "",
            farmerBankBranchName: "",
            farmerBankIfscCode: "",
            lock : "",
            });
            setValidated(false);
          }
        })

        .catch((err) => {
          if (
            err.response &&
            err.response.data &&
            err.response.data.validationErrors
          ) {
            if (Object.keys(err.response.data.validationErrors).length > 0) {
              saveError(err.response.data.validationErrors);
            }
          }

        });
      setValidated(true);
    }
  };


  const [farmerNumber, setFarmerNumber] = useState("");
  const [farmerDetails, setFarmerDetails] = useState({});

  const display = (event) => {
    const form = event.currentTarget;
    if (form.checkValidity() === false) {
      event.preventDefault();
      event.stopPropagation();
      setValidatedDisplay(true);
    } else {
      event.preventDefault();
  
      // Reset fields
      setFarmerNumber("");
      setValidatedDisplay(false);
      setFarmerDetails({});
      setBank({
        farmerBankName: "",
        farmerBankAccountNumber: "",
        farmerBankBranchName: "",
        farmerBankIfscCode: "",
        remarks: "",
        reasonMasterId: "",
      });
  
      const { text, select } = bankSearch;
      let sendData;
  
      if (select === "mobileNumber") {
        sendData = { mobileNumber: text };
      } else if (select === "fruitsId") {
        sendData = { fruitsId: text };
      } else if (select === "farmerNumber") {
        sendData = { farmerNumber: text };
      }
  
      setLoading(true);
  
      api
        .post(
          baseURLFarmer +
            `farmer/get-farmer-details-by-fruits-id-or-farmer-number-or-mobile-number`,
          sendData
        )
        .then((response) => {
          if (!response.data.content.error) {
            const farmerResponse = response.data.content.farmerResponse;
            setFarmerNumber(farmerResponse.farmerNumber);
            setFarmerDetails(farmerResponse);
            setLoading(false);
            setIsActive(true);
  
            // Set farmerId and fetch bank details
            const farmerId = farmerResponse.farmerId;
            if (farmerId) {
              getBankDetails(farmerId);
            } else {
              console.error("Farmer ID not found in response");
            }
            
          } else {
            searchError(response.data.content.error_description);
          }
        })
        .catch((err) => {
          console.error("Error fetching farmer details:", err);
          updateError(err);
        });
    }
  };

  const getBankDetails = (farmerId) => {
    // setLoading(true);
    api
      .get(baseURL2 + `farmer-bank-account/get-by-farmer-id/${farmerId}`)  // Pass farmerId here
      .then((response) => {
        setBank(response.data.content);
        // setLoading(false);
      })
      .catch((err) => {
        if (
          err.response &&
          err.response.data &&
          err.response.data.validationErrors
        ) {
          if (Object.keys(err.response.data.validationErrors).length > 0) {
            updateError(err.response.data.validationErrors);
          }
        }
      });
  };
  // ---- Bank account change history (XC-007) ----
  const [showHistory, setShowHistory] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [historyError, setHistoryError] = useState("");

  const openHistory = () => {
    const farmerId = farmerDetails && farmerDetails.farmerId;
    if (!farmerId) return;
    setShowHistory(true);
    setHistoryLoading(true);
    setHistoryError("");
    setHistoryData([]);
    api
      .get(baseURL2 + `farmer-bank-account/history/${farmerId}`)
      .then((response) => {
        setHistoryData(response.data.content || []);
      })
      .catch((err) => {
        if (err.response && err.response.status === 403) {
          setHistoryError(t("You are not authorised to view bank account history."));
        } else {
          setHistoryError(t("Could not load bank account history. Please try again."));
        }
      })
      .finally(() => setHistoryLoading(false));
  };

  const reasonName = (reasonMasterId) => {
    if (!reasonMasterId) return "-";
    const found = farmerBankReasonData.find(
      (r) => String(r.farmerBankAccountReasonId) === String(reasonMasterId)
    );
    return found ? found.farmerBankAccountReason : reasonMasterId;
  };

  const changedCell = (row, label, value) => {
    const changed = (row.changedFields || []).includes(label);
    return (
      <td className={changed ? "sh-history-changed" : ""}>
        {value || "-"}
      </td>
    );
  };

  const updateError = (message) => {
    let errorMessage;
    if (typeof message === "object") {
      errorMessage = Object.values(message).join("<br>");
    } else {
      errorMessage = message;
    }
    Swal.fire({
      icon: "error",
      title: t("Save attempt was not successful"),
      html: errorMessage,
    });
  };


  const clear = () => {
    setBank({
      accountImagePath: "",
        farmerId: "",
        farmerBankName: "",
        farmerBankAccountNumber: "",
        farmerBankBranchName: "",
        farmerBankIfscCode: "",
        lock : "",
        remark: "",
        reasonMasterId: "",
    });

  };


  createTheme(
    "solarized",
    {
      text: {
        primary: "#004b8e",
        secondary: "#2aa198",
      },
      background: {
        default: "#fff",
      },
      context: {
        background: "#cb4b16",
        text: "#FFFFFF",
      },
      divider: {
        default: "#d3d3d3",
      },
      action: {
        button: "rgba(0,0,0,.54)",
        hover: "rgba(0,0,0,.02)",
        disabled: "rgba(0,0,0,.12)",
      },
    },
    "light"
  );

  const customStyles = {
    rows: {
      style: {
        minHeight: "45px", // override the row height
      },
    },
    headCells: {
      style: {
        backgroundColor: "#1e67a8",
        color: "#fff",
        fontSize: "14px",
        paddingLeft: "8px", // override the cell padding for head cells
        paddingRight: "8px",
      },
    },
    cells: {
      style: {
        paddingLeft: "8px", // override the cell padding for data cells
        paddingRight: "8px",
      },
    },
  };

 
  // to get Market
  const [farmerBankReasonData, setFarmerBankReasonListData] = useState([]);

  const getFarmerBankReasonList = () => {
    const response = api
      .get(baseURL1 + `farmerBankAccountReason/get-all`)
      .then((response) => {
        setFarmerBankReasonListData(response.data.content.farmerBankAccountReason);
      })
      .catch((err) => {
        setFarmerBankReasonListData([]);
      });
  };

  useEffect(() => {
    getFarmerBankReasonList();
  }, []);

  

  const navigate = useNavigate();
  const saveSuccess = () => {
    Swal.fire({
      icon: "success",
      title: t("Saved successfully"),
      // text: "You clicked the button!",
    });
  };
  const saveError = (message = "Maximum users already created!") => {
    let errorMessage;
    if (typeof message === "object") {
      errorMessage = Object.values(message).join("<br>");
    } else {
      errorMessage = message;
    }
    Swal.fire({
      icon: "error",
      title: t("Attempt was not successful"),
      html: errorMessage,
    });
  };

  const searchError = (message = "Something went wrong!") => {
    let errorMessage;
    if (typeof message === "object") {
      errorMessage = Object.values(message).join("<br>");
    } else {
      errorMessage = message;
    }
    Swal.fire({
      icon: "error",
      title: t("Details not Found"),
      html: errorMessage,
    });
  };

  return (
    <Layout title={t("Update Bank Details")}>
      <style>{updateBankDetailsStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
          <Block.HeadBetween>
            <Block.HeadContent>
              <Block.Title tag="h2" className="sh-page-title">{t("Update Bank Details")}</Block.Title>
            </Block.HeadContent>
            <Block.HeadContent>

            </Block.HeadContent>
          </Block.HeadBetween>
        </div>
      </Block.Head>

      <Block className="mt-n3 sh-form-wrap">
        {/* <Form action="#"> */}
        <Form noValidate validated={validatedDisplay} onSubmit={display}>
          <Card>
            <Card.Body>
              <Row className="g-gs">
              <Col sm={8} lg={12}>
                  <Form.Group as={Row} className="form-group" id="fid">
                    <Form.Label column sm={1} lg={2}>
                      {t("Search Farmer Details By")}
                    </Form.Label>
                    <Col sm={1} lg={2}>
                      <div className="form-control-wrap">
                        <Form.Select
                          name="select"
                          value={bankSearch.select}
                          onChange={handleFarmerIdInputs}
                        >
                          {/* <option value="">Select</option> */}
                          <option value="mobileNumber">{t("Mobile Number")}</option>
                          <option value="fruitsId">{t("Fruits Id")}</option>
                          <option value="farmerNumber">{t("Farmer Number")}</option>
                        </Form.Select>
                      </div>
                    </Col>

                    <Col sm={2} lg={2}>
                      <Form.Control
                        id="fruitsId"
                        name="text"
                        value={bankSearch.text}
                        onChange={handleFarmerIdInputs}
                        type="text"
                        placeholder={t("Search")}
                        required
                      />
                      <Form.Control.Feedback type="invalid">
                        {t("Field Value is Required")}
                      </Form.Control.Feedback>
                    </Col>
                    <Col sm={2} lg={3}>
                      <Button type="submit" variant="primary">
                        {t("Search")}
                      </Button>
                    </Col>
                  </Form.Group>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Form>

        <Form
          noValidate
          validated={validated}
          onSubmit={postData}
        //   className="mt-2"
        >
          <Row className="g-0">
            <Card>
                <Card.Header style={{ fontWeight: "bold" }} className="sh-section-header">
                  <Icon name="edit" />
                  <span>{t("Bank Account Details")}</span>
                </Card.Header>
                <Card.Body>
                  <Row className="g-gs">
                    <Col lg="6">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label htmlFor="farmerBankName">
                          {t("Bank Name")}
                          <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="form-control-wrap">
                          <Form.Control
                            id="farmerBankName"
                            name="farmerBankName"
                            value={bank.farmerBankName}
                            onChange={handleBankInputs}
                            type="text"
                            placeholder={t("Enter Bank Name")}
                            required
                          />
                          <Form.Control.Feedback type="invalid">
                            {t("Bank Name is required")}
                          </Form.Control.Feedback>
                        </div>
                      </Form.Group>
                      </Col>

                      <Col lg="6">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label htmlFor="farmerBankBranchName">
                         {t("Branch Name")}
                          <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="form-control-wrap">
                          <Form.Control
                            id="farmerBankBranchName"
                            name="farmerBankBranchName"
                            value={bank.farmerBankBranchName}
                            onChange={handleBankInputs}
                            type="text"
                            placeholder= {t("Enter Branch Name")}
                            required
                          />
                          <Form.Control.Feedback type="invalid">
                            {t("Branch Name is required")}
                          </Form.Control.Feedback>
                        </div>
                      </Form.Group>
                      </Col>

                      <Col lg="6">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label htmlFor="farmerBankIfscCode">
                         {t("IFSC Code")}
                          <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="form-control-wrap">
                          <Form.Control
                            id="farmerBankIfscCode"
                            name="farmerBankIfscCode"
                            value={bank.farmerBankIfscCode}
                            onChange={handleBankInputs}
                            type="text"
                            maxLength="11"
                            placeholder={t("Enter IFSC Code")}
                            required
                          />
                          <Form.Control.Feedback type="invalid">
                            {t("IFSC Code is required and equals to 11 digit")}
                          </Form.Control.Feedback>
                        </div>
                      </Form.Group>
                    </Col>

                    <Col lg="6">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label htmlFor="farmerBankAccountNumber">
                          {t("Bank Account Number")}
                          <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="form-control-wrap">
                          <Form.Control
                            id="farmerBankAccountNumber"
                            name="farmerBankAccountNumber"
                            value={bank.farmerBankAccountNumber}
                            onChange={handleBankInputs}
                            type="text"
                            placeholder={t("Enter Bank Account Number")}
                            required
                          />
                          <Form.Control.Feedback type="invalid">
                            {t("Bank Account Number is required")}
                          </Form.Control.Feedback>
                        </div>
                      </Form.Group>
                        </Col>

                        <Col lg="6">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label htmlFor="farmerBankAccountNumber">
                          {t("Remarks")}
                          <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="form-control-wrap">
                          <Form.Control
                            id="remark"
                            name="remark"
                            value={bank.remark}
                            onChange={handleBankInputs}
                            // type="textarea"
                            as="textarea"
                            placeholder={t("Enter Remarks")}
                            required
                          />
                          <Form.Control.Feedback type="invalid">
                            {t("Remarks is required")}
                          </Form.Control.Feedback>
                        </div>
                      </Form.Group>
                        </Col>

                        <Col lg="4">
                  <Form.Group className="form-group mt-n4">
                    <Form.Label>
                      {t("Reason")}
                      <span className="text-danger">*</span>
                    </Form.Label>
                    <Col>
                      <div className="form-control-wrap">
                        <Form.Select
                          name="reasonMasterId"
                          value={bank.reasonMasterId}
                          onChange={handleBankInputs}
                          onBlur={() => handleBankInputs}
                          required
                        >
                          <option value="">{t("Select Reason")}</option>
                          {farmerBankReasonData.map((list) => (
                            <option
                              key={list.farmerBankAccountReasonId}
                              value={list.farmerBankAccountReasonId}
                            >
                              {list.farmerBankAccountReason}
                            </option>
                          ))}
                        </Form.Select>
                        {/* <Form.Control.Feedback type="invalid">
                        Reason is required
                        </Form.Control.Feedback> */}
                      </div>
                    </Col>
                  </Form.Group>
                </Col>

                  </Row>
                </Card.Body>
              </Card>

            <div className="gap-col">
              <ul className="d-flex align-items-center justify-content-center gap g-3">
                <li>
                  {/* <Button type="button" variant="primary" onClick={postData}> */}
                  <Button type="submit" variant="primary">
                    {t("Update Bank Details")}
                  </Button>
                </li>
                <li>
                  <Button type="button" variant="secondary" onClick={clear}>
                    {t("Cancel")}
                  </Button>
                </li>
                <li>
                  <Button
                    type="button"
                    variant="outline-primary"
                    onClick={openHistory}
                    disabled={!(farmerDetails && farmerDetails.farmerId)}
                  >
                    <Icon name="history" /> {t("View Change History")}
                  </Button>
                </li>
              </ul>
            </div>
          </Row>
        </Form>
      </Block>

      <Modal show={showHistory} onHide={() => setShowHistory(false)} size="xl" centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {t("Bank Account Change History")}
            {farmerNumber ? ` - ${farmerNumber}` : ""}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {historyLoading && (
            <div className="text-center py-4">
              <Spinner animation="border" size="sm" /> {t("Loading...")}
            </div>
          )}
          {!historyLoading && historyError && (
            <div className="alert alert-danger mb-0">{historyError}</div>
          )}
          {!historyLoading && !historyError && historyData.length === 0 && (
            <div className="alert alert-info mb-0">
              {t("No bank account changes have been recorded for this farmer.")}
            </div>
          )}
          {!historyLoading && !historyError && historyData.length > 0 && (
            <>
              <p className="text-muted small mb-2">
                {t("Newest first. Highlighted cells changed from the previous version of the same account.")}
              </p>
              <div className="table-responsive">
                <Table bordered hover size="sm" className="sh-history-table mb-0">
                  <thead>
                    <tr>
                      <th>{t("Date & Time")}</th>
                      <th>{t("Changed By")}</th>
                      <th>{t("Change")}</th>
                      <th>{t("Bank Name")}</th>
                      <th>{t("Branch Name")}</th>
                      <th>{t("IFSC Code")}</th>
                      <th>{t("Account Number")}</th>
                      <th>{t("Reason")}</th>
                      <th>{t("Remarks")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyData.map((row) => (
                      <tr key={row.farmerBankAccountAuditId}>
                        <td className="text-nowrap">{row.changedOn || "-"}</td>
                        <td>{row.changedBy || "-"}</td>
                        <td>
                          {row.changeType === "ADDED" ? (
                            <Badge bg="success">{t("Added")}</Badge>
                          ) : (
                            <>
                              <Badge bg="warning" text="dark">{t("Updated")}</Badge>
                              {(row.changedFields || []).length > 0 && (
                                <div className="small text-muted mt-1">
                                  {row.changedFields.map((f) => t(f)).join(", ")}
                                </div>
                              )}
                            </>
                          )}
                        </td>
                        {changedCell(row, "Bank Name", row.farmerBankName)}
                        {changedCell(row, "Branch Name", row.farmerBankBranchName)}
                        {changedCell(row, "IFSC Code", row.farmerBankIfscCode)}
                        {changedCell(row, "Account Number", row.farmerBankAccountNumber)}
                        <td>{reasonName(row.reasonMasterId)}</td>
                        <td>{row.remark || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowHistory(false)}>
            {t("Close")}
          </Button>
        </Modal.Footer>
      </Modal>
    </Layout>
  );
}

const updateBankDetailsStyles = `
  .sh-page-header {
    padding: 20px 24px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border-radius: 12px;
    border: none;
    box-shadow: 0 6px 18px rgba(30, 103, 168, 0.22);
    margin-bottom: 22px;
  }
  .sh-page-title {
    margin-bottom: 4px;
    color: #ffffff !important;
    font-weight: 700;
    letter-spacing: 0.2px;
  }
  .sh-cta-btn {
    background: #ffffff;
    color: #1e67a8 !important;
    border: none;
    box-shadow: 0 4px 12px rgba(12, 40, 68, 0.25);
    font-weight: 700;
    padding: 8px 18px;
    border-radius: 8px;
    transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
  }
  .sh-cta-btn:hover {
    background: #eef6ff;
    color: #1e67a8 !important;
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(12, 40, 68, 0.32);
  }
  .sh-form-wrap {
    background: #eef2f8;
    border-radius: 14px;
    padding: 18px;
  }
  .sh-form-wrap .card {
    border: none;
    border-radius: 12px !important;
    box-shadow: 0 4px 14px rgba(30, 103, 168, 0.1);
    overflow: hidden;
  }
  .sh-form-wrap .card-header {
    border-bottom: none !important;
  }
  .sh-section-header {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 700 !important;
    font-size: 1rem !important;
    letter-spacing: 0.3px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important;
    border-left: none !important;
    color: #ffffff !important;
    padding: 14px 20px !important;
  }
  .sh-section-header svg,
  .sh-section-header .icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.22);
    color: #ffffff;
    font-size: 15px;
  }
  .sh-form-wrap .form-label {
    font-weight: 600;
    color: #2b3a55;
    font-size: 13.5px;
  }
  .sh-form-wrap .form-control,
  .sh-form-wrap .form-select {
    border-radius: 8px;
    border: 1px solid #dbe4f0;
    padding: 9px 12px;
    font-size: 13.5px;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .sh-form-wrap .form-control:focus,
  .sh-form-wrap .form-select:focus {
    border-color: #3b8dd6;
    box-shadow: 0 0 0 0.2rem rgba(59, 141, 214, 0.15);
  }
  .sh-save-btn {
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important;
    border: none !important;
    font-weight: 600;
    padding: 8px 22px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    box-shadow: 0 4px 12px rgba(30, 103, 168, 0.25);
  }
  .sh-cancel-btn {
    background: #ffffff !important;
    color: #c43257 !important;
    border: 1px solid #e3496a !important;
    font-weight: 600;
    padding: 8px 22px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: all 0.15s ease;
  }
  .sh-cancel-btn:hover {
    background: linear-gradient(135deg, #e3496a 0%, #c43257 100%) !important;
    color: #ffffff !important;
    border-color: transparent !important;
  }
  .sh-history-table th {
    background: #1e67a8;
    color: #ffffff;
    font-size: 13px;
    white-space: nowrap;
  }
  .sh-history-table td {
    font-size: 13px;
    vertical-align: middle;
  }
  .sh-history-table td.sh-history-changed {
    background: #fff3cd;
    font-weight: 600;
  }
`;

export default UpdateBankDetails;
