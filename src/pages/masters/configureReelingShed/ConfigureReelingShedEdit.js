import { Card, Form, Row, Col, Button } from "react-bootstrap";
import { Link, useParams, useNavigate } from "react-router-dom";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import Swal from "sweetalert2";
import { Icon } from "../../../components";
import { useState, useEffect } from "react";
import api from "../../../../src/services/auth/api";
import { useTranslation } from "react-i18next";
import ConfigAuditHistory from "../../../components/config-audit/ConfigAuditHistory";

const baseURL = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;

function ConfigureReelingShedEdit() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState({
    reelingUnit: "",
    reelingSqft: "",
    categoryId: "",
    componentId: "",
    componentTypeId: "",
    unitCost: "",
    min: "",
    max: "",
  });

  const [loading, setLoading] = useState(false);
  const [validated, setValidated] = useState(false);

  const handleInputs = (e) => {
    const { name, value } = e.target;
    setData({ ...data, [name]: value });
  };

  const [scCategoryListData, setScCategoryListData] = useState([]);
  
    const getCategoryList = () => {
      api
        .get(baseURL + `scCategory/get-all`)
        .then((response) => {
          if (response.data.content.scCategory) {
            setScCategoryListData(response.data.content.scCategory);
          }
        })
        .catch((err) => {
          setScCategoryListData([]);
          // alert(err.response.data.errorMessages[0].message[0].message);
        });
    };
  
    useEffect(() => {
      getCategoryList();
    }, []);
  
    // to get component
    const [scComponentListData, setScComponentListData] = useState([]);
  
    const getComponentList = () => {
      api
        .get(baseURL + `scComponent/get-all`)
        .then((response) => {
          setScComponentListData(response.data.content.scComponent);
        })
        .catch((err) => {
          setScComponentListData([]);
        });
    };
  
    useEffect(() => {
      getComponentList();
    }, []);

    const [machineTypeListData, setMachineTypeListData] = useState([]);
          
            const getMachineTypeList = () => {
              api
                .get(baseURL + `machine-type-master/get-all`)
                .then((response) => {
                  setMachineTypeListData(response.data.content.machineTypeMaster);
                })
                .catch((err) => {
                  setMachineTypeListData([]);
                });
            };
          
            useEffect(() => {
              getMachineTypeList();
            }, []);
  
  //   // to get sc-sub-scheme-details by sc-scheme-details
  //     const [scSubSchemeDetailsListData, setScSubSchemeDetailsListData] = useState(
  //       []
  //     );
  //     const getSubSchemeList = () => {
  //       api
  //         .get(baseURL + `scSubSchemeDetails/get-all`)
  //         .then((response) => {
  //           if (response.data.content.scSubSchemeDetails) {
  //             setScSubSchemeDetailsListData(
  //               response.data.content.scSubSchemeDetails
  //             );
  //           }
  //         })
  //         .catch((err) => {
  //           setScSubSchemeDetailsListData([]);
  //           // alert(err.response.data.errorMessages[0].message[0].message);
  //         });
  //     };
    
  //     useEffect(() => {
  //       getSubSchemeList();
  //     }, []);
  
      // to get Sub Scheme
        const [subSchemeListData, setSubSchemeListData] = useState([]);
      
        const getSubSchemeList = () => {
          const response = api
            .get(baseURL + `scSubSchemeDetails/get-all`)
            .then((response) => {
              setSubSchemeListData(response.data.content.scSubSchemeDetails);
            })
            .catch((err) => {
              setSubSchemeListData([]);
            });
        };
      
        useEffect(() => {
          getSubSchemeList();
        }, []);
  
  // --- Get by ID ---
  const getIdList = () => {
    setLoading(true);
    api
      .get(`${baseURL}configureReelingShed/get/${id}`)
      .then((res) => {
        setData(res.data.content);
        setLoading(false);
      })
      .catch((err) => {
        const message =
          err.response?.data?.errorMessages?.[0]?.message?.[0]?.message ||
          "Something went wrong!";
        Swal.fire({
          icon: "error",
          title: message,
        }).then(() => navigate("/seriui/configure-reeling-shed-list"));
        setLoading(false);
      });
  };

  useEffect(() => {
    getCategoryList();
    getComponentList();
    getSubSchemeList();
    getIdList();
  }, [id]);

  // --- Submit Update ---
  const postData = (event) => {
    const form = event.currentTarget;
    if (form.checkValidity() === false) {
      event.preventDefault();
      event.stopPropagation();
      setValidated(true);
    } else {
      event.preventDefault();
      api
        .post(`${baseURL}configureReelingShed/edit`, { ...data, configureReelingShedId: id })
        .then((res) => {
          if (res.data.content.error) {
            updateError(res.data.content.error_description);
          } else {
            updateSuccess();
            setValidated(false);
          }
        })
        .catch((err) => {
          if (err.response?.data?.validationErrors) {
            updateError(err.response.data.validationErrors);
          }
        });
    }
  };

  const updateSuccess = () => {
    Swal.fire({
      icon: "success",
      title: t("Updated successfully"),
    }).then(() => navigate("/seriui/configure-reeling-shed-list"));
  };

  const updateError = (message) => {
    let errorMessage =
      typeof message === "object" ? Object.values(message).join("<br>") : message;
    Swal.fire({
      icon: "error",
      title: t("Update failed"),
      html: errorMessage,
    });
  };

  const clear = () => {
    setData({
      reelingUnit: "",
      reelingSqft: "",
      categoryId: "",
      componentId: "",
      componentTypeId: "",
      unitCost: "",
      min: "",
      max: "",
    });
  };

  return (
    <Layout title={t("Edit Configure Reeling Shed/Adopting Silent Generator/Adopting Solar power Generator/Adopting Solar Water Heater")}>
      <style>{configureReelingShedEditStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
          <Block.HeadBetween>
            <Block.HeadContent>
              <Block.Title tag="h2" className="sh-page-title">{t("Edit Configure Reeling Shed/Adopting Silent Generator/Adopting Solar power Generator/Adopting Solar Water Heater")}</Block.Title>
            </Block.HeadContent>
            <Block.HeadContent>
              <ul className="d-flex">
                <li className="me-2 d-flex align-items-center">
                  <ConfigAuditHistory entityName="ConfigureReelingShed" recordId={id} title={t("Configure Reeling Shed")} />
                </li>
                <li>
                  <Link
                    to="/seriui/configure-reeling-shed-list"
                    className="btn btn-primary btn-md d-md-none sh-cta-btn"
                  >
                    <Icon name="arrow-long-left" />
                    <span>{t("Go To List")}</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/seriui/configure-reeling-shed-list"
                    className="btn btn-primary d-none d-md-inline-flex sh-cta-btn"
                  >
                    <Icon name="arrow-long-left" />
                    <span>{t("Go To List")}</span>
                  </Link>
                </li>
              </ul>
            </Block.HeadContent>
          </Block.HeadBetween>
        </div>
      </Block.Head>

      <Block className="mt-n4 sh-form-wrap">
        <Form noValidate validated={validated} onSubmit={postData}>
          <Row className="g-3">
            <Card>
              <Card.Header className="sh-section-header">
                <Icon name="edit" />
                <span>{t("Edit Configure Reeling Shed Details")}</span>
              </Card.Header>
              <Card.Body>
                {loading ? (
                  <h1 className="d-flex justify-content-center align-items-center">
                    {t("Loading")}...
                  </h1>
                ) : (
                  <Row className="g-gs">
                     {/* Unit Cost */}
                                     <Col lg="6">
                                        <Form.Group className="form-group mt-n4">
                                          <Form.Label>
                                            {t("Machine Type")} <span className="text-danger">*</span>
                                          </Form.Label>
                                          <Form.Select
                                            name="machineTypeId"
                                            value={data.machineTypeId}
                                            onChange={handleInputs}
                                            onBlur={() => handleInputs}
                                            required
                                            isInvalid={
                                              data.machineTypeId === undefined ||
                                              data.machineTypeId === "0"
                                            }
                                          >
                                            <option value="">{t("Select Machine Type")}</option>
                                            {machineTypeListData.map((list) => (
                                              <option
                                                key={list.machineTypeId}
                                                value={list.machineTypeId}
                                              >
                                                {list.machineTypeName}
                                              </option>
                                            ))}
                                          </Form.Select>
                                          <Form.Control.Feedback type="invalid">
                                            {t("Machine Type is required")}
                                          </Form.Control.Feedback>
                                        </Form.Group>
                                      </Col>
                    
                                       {/* Unit Cost */}
                                      <Col lg="6">
                                        <Form.Group className="form-group mt-n4">
                                          <Form.Label htmlFor="reelingSqft">
                                            {t("Sqft/KW/Generator Capacity/Water Heater Capacity")} <span className="text-danger">*</span>
                                          </Form.Label>
                                          <div className="form-control-wrap">
                                            <Form.Control
                                              id="reelingSqft"
                                              name="reelingSqft"
                                              value={data.reelingSqft}
                                              onChange={handleInputs}
                                              type="text"
                                              placeholder={t("Enter reelingSqft")}
                                              required
                                            />
                                            <Form.Control.Feedback type="invalid">
                                              {t("reelingSqft is required")}
                                            </Form.Control.Feedback>
                                          </div>
                                        </Form.Group>
                                      </Col>

                                     <Col lg="6">
                                        <Form.Group className="form-group mt-n4">
                                          <Form.Label htmlFor="reelingUnit">
                                            {t("Model(Only For Solar Water Heater)")} <span className="text-danger">*</span>
                                          </Form.Label>
                                          <div className="form-control-wrap">
                                            <Form.Control
                                              id="reelingUnit"
                                              name="reelingUnit"
                                              value={data.reelingUnit}
                                              onChange={handleInputs}
                                              type="text"
                                              placeholder={t("Enter Reeling Unit")}
                                              // required
                                            />
                                            {/* <Form.Control.Feedback type="invalid">
                                              {t("Reeling Unit is required")}
                                            </Form.Control.Feedback> */}
                                          </div>
                                        </Form.Group>
                                      </Col>

<Col lg="6">
                  <Form.Group className="form-group mt-n4">
                    <Form.Label>
                      {t("Component Type")}
                      <span className="text-danger">*</span>
                    </Form.Label>
                    <div className="form-control-wrap">
                      <Form.Select
                        name="componentTypeId"
                        value={data.componentTypeId}
                        onChange={handleInputs}
                        onBlur={() => handleInputs}
                        required
                        isInvalid={
                          data.componentTypeId === undefined ||
                          data.componentTypeId === "0"
                        }
                      >
                        <option value="">{t("Select Component Type")}</option>
                        {subSchemeListData &&
                          subSchemeListData.map((list) => (
                            <option
                          key={list.scSubSchemeDetailsId}
                          value={list.scSubSchemeDetailsId} // ✅ sending numeric ID
                        >
                          {list.subSchemeName}
                        </option>

                          ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                      {t("Component Type is required")}
                      </Form.Control.Feedback>
                    </div>
                  </Form.Group>
                </Col>
                  

                  {/* Component */}
                                  <Col lg="6">
                                    <Form.Group className="form-group mt-n4">
                                      <Form.Label>{t("Component")}</Form.Label>
                                      <Form.Select
                                        name="componentId"
                                        value={data.componentId}
                                        onChange={handleInputs}
                                        required
                                      >
                                        <option value="">{t("Select Component")}</option>
                                        {scComponentListData.map((list) => (
                                          <option key={list.scComponentId} value={list.scComponentId}>
                                            {list.scComponentName}
                                          </option>
                                        ))}
                                      </Form.Select>
                                      <Form.Control.Feedback type="invalid">
                                        {t("Component is required")}
                                      </Form.Control.Feedback>
                                    </Form.Group>
                                  </Col>




              

{/* Category */}
                  <Col lg="6">
                    <Form.Group className="form-group mt-n4">
                      <Form.Label>{t("Category")}</Form.Label>
                      <Form.Select
                        name="categoryId"
                        value={data.categoryId}
                        onChange={handleInputs}
                        required
                      >
                        <option value="">{t("Select Category")}</option>
                        {scCategoryListData.map((list) => (
                          <option key={list.scCategoryId} value={list.scCategoryId}>
                            {list.categoryName}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {t("Category is required")}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>


                  {/* Unit Cost */}
                  <Col lg="6">
                    <Form.Group className="form-group mt-n4">
                      <Form.Label htmlFor="unitCost">
                        {t("Unit Cost")} <span className="text-danger">*</span>
                      </Form.Label>
                      <div className="form-control-wrap">
                        <Form.Control
                          id="unitCost"
                          name="unitCost"
                          value={data.unitCost}
                          onChange={handleInputs}
                          type="text"
                          placeholder={t("Enter Unit Cost")}
                          required
                        />
                        <Form.Control.Feedback type="invalid">
                          {t("Unit Cost is required")}
                        </Form.Control.Feedback>
                      </div>
                    </Form.Group>
                  </Col>

                  {/* Min */}
                  <Col lg="6">
                    <Form.Group className="form-group mt-n4">
                      <Form.Label htmlFor="min">
                        {t("Min")} <span className="text-danger">*</span>
                      </Form.Label>
                      <div className="form-control-wrap">
                        <Form.Control
                          id="min"
                          name="min"
                          value={data.min}
                          onChange={handleInputs}
                          type="text"
                          placeholder={t("Enter Min")}
                          required
                        />
                        <Form.Control.Feedback type="invalid">
                          {t("Min is required")}
                        </Form.Control.Feedback>
                      </div>
                    </Form.Group>
                  </Col>

                  {/* Max */}
                  <Col lg="6">
                    <Form.Group className="form-group mt-n4">
                      <Form.Label htmlFor="max">
                        {t("Max")} <span className="text-danger">*</span>
                      </Form.Label>
                      <div className="form-control-wrap">
                        <Form.Control
                          id="max"
                          name="max"
                          value={data.max}
                          onChange={handleInputs}
                          type="text"
                          placeholder={t("Enter Max")}
                          required
                        />
                        <Form.Control.Feedback type="invalid">
                          {t("Max is required")}
                        </Form.Control.Feedback>
                      </div>
                    </Form.Group>
                  </Col>
                  </Row>
                )}
              </Card.Body>
            </Card>

            {/* Action Buttons */}
            <Card>
              <Card.Body>
                <div className="gap-col">
                  <ul className="d-flex align-items-center justify-content-center gap g-3">
                    <li>
                      <Button type="submit" variant="primary" className="sh-save-btn">
                        <Icon name="save" />
                        <span>{t("Update")}</span>
                      </Button>
                    </li>
                    <li>
                      <Button type="button" variant="secondary" onClick={clear} className="sh-cancel-btn">
                        <Icon name="cross" />
                        <span>{t("Cancel")}</span>
                      </Button>
                    </li>
                  </ul>
                </div>
              </Card.Body>
            </Card>
          </Row>
        </Form>
      </Block>
    </Layout>
  );
}

const configureReelingShedEditStyles = `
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
    color: #33475b;
    font-size: 13.5px;
  }
  .sh-form-wrap .form-control,
  .sh-form-wrap .form-select {
    border-radius: 8px;
    border: 1.5px solid #dbe4ee;
    padding: 9px 12px;
    font-size: 13.5px;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .sh-form-wrap .form-control:hover,
  .sh-form-wrap .form-select:hover {
    border-color: #9fc0e0;
  }
  .sh-form-wrap .form-control:focus,
  .sh-form-wrap .form-select:focus {
    border-color: #1e67a8;
    box-shadow: 0 0 0 0.2rem rgba(30, 103, 168, 0.15);
  }
  .sh-form-wrap .form-control[readonly] {
    background-color: #f4f6f9;
  }
  .sh-form-wrap .form-control.is-invalid,
  .sh-form-wrap .form-select.is-invalid {
    border-color: #e3496a;
  }
  .sh-form-wrap .text-danger {
    color: #e3496a !important;
  }
  .sh-save-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border: none;
    font-weight: 600;
    box-shadow: 0 4px 12px rgba(30, 103, 168, 0.25);
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }
  .sh-save-btn:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(30, 103, 168, 0.32);
  }
  .sh-cancel-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: #ffffff;
    color: #e3496a;
    border: 1.5px solid #e3496a;
    border-radius: 8px;
    font-weight: 600;
    transition: background-color 0.15s ease, color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
  }
  .sh-cancel-btn:hover:not(:disabled),
  .sh-cancel-btn:focus:not(:disabled) {
    background: linear-gradient(135deg, #e3496a 0%, #c43257 100%);
    color: #ffffff;
    border-color: transparent;
    transform: translateY(-1px);
    box-shadow: 0 6px 14px rgba(227, 73, 106, 0.32);
  }
`;

export default ConfigureReelingShedEdit;
