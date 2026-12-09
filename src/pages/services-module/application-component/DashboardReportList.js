import {
  Card,
  Button,
  Row,
  Col,
  Form,
  Modal,
  Accordion,
} from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import { Icon } from "../../../components";
import DataTable from "../../../components/AppDataTable";
import Swal from "sweetalert2";
import { createTheme } from "react-data-table-component";
import { useNavigate } from "react-router-dom";
import React from "react";
import { useState, useRef } from "react";
import { useEffect } from "react";
import DatePicker from "react-datepicker";
import axios from "axios";
import api from "../../../services/auth/api";
import { useReconciliationFlags, reconciliationColumn } from "./ReconciliationFlag";
import { useKsrsacFlags } from "./KsrsacFlag";
import ReactSelect from "react-select";
import { useTranslation } from "react-i18next";
import { reference } from "@popperjs/core";

const SwalStyled = Swal.mixin({
  confirmButtonColor: "#1e67a8",
  cancelButtonColor: "#e74c3c",
});

const baseURL = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const baseURLDBT = process.env.REACT_APP_API_BASE_URL_DBT;
const baseURLMasterData = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const baseURLReport = process.env.REACT_APP_API_BASE_URL_REPORT;

function DashboardReportList() {
   const { t } = useTranslation();
  const { id } = useParams();
  const [listData, setListData] = useState({});
  // SV-018: CRC sale / rearing record / market sale check stored with each incentive application
  const reconciliationFlags = useReconciliationFlags(listData);
  // IN-009: open the pre-inspection corner / centre photos of a case
  const navigateTo = useNavigate();
  // IN-010: KSRSAC location flag of those photos
  const ksrsacFlags = useKsrsacFlags(listData);
  const [page, setPage] = useState(0);
  const countPerPage = 35;
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(false);
  const _params = { params: { pageNumber: page, size: countPerPage } };
  const [applicationDetails, setApplicationDetails] = useState([]);
  const [actionFarmerData, setActionFarmerData] = useState({});
  // console.log("actionFarmerData", actionFarmerData);
  // console.log("actionFarmerDatasasa", !!actionFarmerData[0]?.applicationFormId);

  const [data, setData] = useState({
    userMasterId: "",
    stepId: "",
  });

  const [schemeDataListIds, setSchemeDataListIds] = useState([]);
  const [recordFromAppForm, setRecordFromAppForm] = useState([]);
  const [permission, setPermission] = useState(false);
  const [reportingOfficerDdoCode, setReportingOfficerDdoCode] = useState("");
  const [reportingOfficerKhazaneRecipientId, setReportingOfficerKhazaneRecipientId] = useState("");

  const [pushToDbtStatus, setPushToDbtStatus] = useState(false);
  const [directlyToFruits, setDirectlyToFruits] = useState(false);

  const handleDateChange = (date, type) => {
    const formattedDate =
      date.getFullYear() +
      "-" +
      (date.getMonth() + 1).toString().padStart(2, "0") +
      "-" +
      date.getDate().toString().padStart(2, "0");
    console.log("formattedDate", formattedDate);
    setPushToDbtData((prev) => ({ ...prev, [type]: formattedDate }));
  };

  const parseDate = (value) => {
  if (!value) return null;

  // If already a Date object → return as-is
  if (value instanceof Date) return value;

  // If value is not a string → return null (avoid crash)
  if (typeof value !== "string") return null;

  // If string is not in YYYY-MM-DD format → return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const [y, m, d] = value.split("-");
  return new Date(y, m - 1, d);
};

  const handleDateForPropasalChange = (date, type) => {
    const formattedDate =
      date.getFullYear() +
      "-" +
      (date.getMonth() + 1).toString().padStart(2, "0") +
      "-" +
      date.getDate().toString().padStart(2, "0");
    console.log("formattedDate", formattedDate);
    setActionData((prev) => ({ ...prev, [type]: formattedDate }));
  };

  const [showModal, setShowModal] = useState(false);

  // const handleShowModal = () => setShowModal(true);
  const handleShowModal = (fid) => {
    setShowModal(true);
    // getActionFarmerList(fid); // Call getList with userId and stepId
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setDisplaySubmit(true);
    setEscrowBankData({
      escrowBankName: "", escrowBankAddress: "", escrowBankIfsc: "",
      escrowBankMicr: "", escrowAccountNumber: "", escrowBankLetterDate: "",
      escrowBankManagerName: "",
    });
    setProformaVendor1(emptyVendor());
    setProformaVendor2(emptyVendor());
    setProformaComponents([]);
    setVendor1Open(false);
    setVendor2Open(false);
    setComponentDetailsOpen(true);
    setAdvancePayment("");
    setFirstRelease("");
    setFinalRelease("");
    setCstriFirstLetterNo("");
    setCstriFirstLetterDate("");
    setCstriFinalLetterNo("");
    setCstriFinalLetterDate("");

    if (timeoutIdRef.current) {
      clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }
  };

  const [showModal1, setShowModal1] = useState(false);

  const handleShowModal1 = () => setShowModal1(true);
  const handleCloseModal1 = () => setShowModal1(false);

  const [showModal2, setShowModal2] = useState(false);

  const handleShowModal2 = () => setShowModal2(true);
  const handleCloseModal2 = () => setShowModal2(false);

  const [showModal3, setShowModal3] = useState(false);

  // const handleShowModal3 = () => setShowModal3(true);
  const handleShowModal3 = (index) => {
    setDbtPushedList((prev) => prev.filter((_, i) => i !== index));
    setShowModal3(true);
  };

  const handleCloseModal3 = () => setShowModal3(false);

  const [showModal4, setShowModal4] = useState(false);

  // const handleShowModal4 = () => setShowModal4(true);
const handleShowModal4 = (item) => {
  const subSchemeId = item?.subSchemeId;
  const approvalStageId = item?.approvalStageId;

  if (subSchemeId && approvalStageId) {
    getApprovalStageBeforeStepListDataList(subSchemeId, approvalStageId);
  }

  setShowModal4(true);
};

  const handleCloseModal4 = () => setShowModal4(false);

  const [changeable, setChangeable] = useState({
    fid: "",
    schemeId: "",
    componentType: "",
  });

  const checkToShowModal = (fid, schemeId, applicationId, componentType) => {
    setChangeable((prev) => ({ ...prev, fid, schemeId, componentType }));
    getActionFarmerList(fid, schemeId, componentType);
  };

  const [sendApplicationFormServiceData, setSendApplicationFormServiceData] =
    useState([]);
  // const receiveData = (data,i) => {
  //   console.log("i",i);

  //   setSendApplicationFormServiceData(prev=>[...prev,data]);
  //   handleShowModal3(i);
  //  };

  //  const receiveData = (data, i) => {
  //   console.log("i", i);

  //   setSendApplicationFormServiceData((prev) => {
  //     const updatedData = [...prev,...actionFarmerData];
  //     updatedData[i] = {...data,actionFarmerData};
  //     return updatedData;
  //   });

  //   handleShowModal3(i);
  // };

  const receiveData = (data, i) => {
    console.log("i", i);
    setPushToDbtData((prev) => ({ ...prev, row: i }));
    setSendApplicationFormServiceData((prev) => {
      const updatedData = [...prev];
      if (i < updatedData.length) {
        updatedData[i] = { ...data, ...actionFarmerData[0] };
      } else {
        updatedData.push({ ...data, ...actionFarmerData[0] });
      }
      return updatedData;
    });

    handleShowModal3(i);
  };

  const receiveDataForPushToDbt = (data, i) => {
    console.log("i", i);
    setPushToDbtData((prev) => ({ ...prev, row: i }));
    setSendApplicationFormServiceData((prev) => {
      const updatedData = [...prev];
      if (i < updatedData.length) {
        // updatedData[i] = { ...data, ...actionFarmerData[0] };
        updatedData[i] = { ...data };
      } else {
        // updatedData.push({ ...data, ...actionFarmerData[0] });
        updatedData.push({ ...data });
      }
      return updatedData;
    });

    handleShowModal3(i);
  };

  const [schemeDataList, setSchemeDataList] = useState([]);

const handleDrawingOfficerChange = (index, selectedUserId) => {
  setPushToDBTListData((prevList) => {
    const updatedList = [...prevList];
    if (updatedList[index]) {
      updatedList[index] = { ...updatedList[index], userId: selectedUserId };
    }
    return updatedList;
  });
};

const handleDrawingOfficerChangeForSanction = (index, selectedUserId) => {
  setRecordFromAppForm((prevList) => {
    const updatedList = [...prevList];
    if (updatedList[index]) {
      updatedList[index] = { ...updatedList[index], userId: selectedUserId };
    }
    return updatedList;
  });
};





  const schemeDetailsListColumn = [
    {
      name: "Select",
      selector: "select",
      cell: (row, i) => (
        <input
          type="checkbox"
          name="selectedLand"
          value={i}
          checked={schemeDataListIds.includes(i)}
          onChange={() => handleCheckboxChange(i, row)}
        />
      ),
      // ignoreRowClick: true,
      // allowOverflow: true,
      button: true,
    },
    {
      name: "Scheme Quota Name",
      selector: (row) => row.schemeQuotaName,
      cell: (row) => <span>{row.schemeQuotaName}</span>,
      sortable: true,
      hide: "md",
    },
    {
      name: "Component Type",
      selector: (row) => row.schemeSubSchemeName,
      cell: (row) => <span>{row.schemeSubSchemeName}</span>,
      sortable: true,
      hide: "md",
    },
    {
      name: "Component Name",
      selector: (row) => row.schemeComponentName,
      cell: (row) => <span>{row.schemeComponentName}</span>,
      sortable: true,
      hide: "md",
    },
    {
      name: "Eligible Amount",
      selector: (row) => row.eligibleAmount,
      cell: (row) => <span>{row.eligibleAmount}</span>,
      sortable: true,
      hide: "md",
    },
    {
      name: "Scheme Amount",
      selector: (row) => row.schemeAmount,
      cell: (row) => <span>{row.schemeAmount}</span>,
      sortable: true,
      hide: "md",
    },
    {
      name: "Share Percentage",
      selector: (row) => row.shareInPercentage,
      cell: (row) => <span>{row.shareInPercentage}</span>,
      sortable: true,
      hide: "md",
    },
    // {
    //   name: "Calculated Eligible Amount",
    //   selector: (row) => row.calculatedEligibleAmount,
    //   cell: (row) => <span>{row.calculatedEligibleAmount}</span>,
    //   sortable: true,
    //   hide: "md",
    // },
    {
      name: "Final Amount",
      selector: (row) => row.subsidyAmount,
      cell: (row) => <span>{row.subsidyAmount}</span>,
      sortable: true,
      hide: "md",
    },
    {
    name: "Drawing Officer",
    selector: (row) => row.userId || "",
    cell: (row, i) => (
      <Form.Select
        size="sm"
        value={row.userId || ""}
        onChange={(e) => handleDrawingOfficerChange(i, e.target.value)}
        style={{
    borderColor: !row.userId ? "red" : "#ced4da",
  }}
      >
        {/* <option value="">-- Select Officer --</option>
        {userForDrawingOfficersData.map((user) => (
          <option key={user.userId} value={user.userId}>
            {user.userName}
          </option>
        ))}
      </Form.Select> */}
      <option value="">-- Select Officer --</option>
      {(drawingOfficerUsers[i] || []).map((user) => (
        <option key={user.userId} value={user.userId}>
          {user.userName}
        </option>
      ))}
    </Form.Select>
    
    ),
    sortable: false,
    hide: "md",
  },
    {
      name: "Action",
      cell: (row, i) => (
        <>
          <Button
            variant="primary"
            size="sm"
            onClick={() => receiveData(row, i)}
            className="ms-1"
          >
            Add
          </Button>
        </>
      ),
      sortable: true,
      hide: "md",
      grow: 2,
    },
  ];

  const schemeDetailsPushToDbtListColumn = [
    {
      name: "Select",
      selector: "select",
      cell: (row, i) => (
        <input
          type="checkbox"
          name="selectedLand"
          value={i}
          checked={schemeDataListIds.includes(i)}
          onChange={() => handleCheckboxChange(i, row)}
        />
      ),
      // ignoreRowClick: true,
      // allowOverflow: true,
      button: true,
      omit: directlyToFruits,
    },
    {
      name: "Scheme Quota Name",
      selector: (row) => row.schemeQuotaName,
      cell: (row) => <span>{row.schemeQuotaName}</span>,
      sortable: true,
      hide: "md",
    },
    {
      name: "Component Type",
      selector: (row) => row.schemeSubSchemeName,
      cell: (row) => <span>{row.schemeSubSchemeName}</span>,
      sortable: true,
      hide: "md",
    },
    {
      name: "Component Name",
      selector: (row) => row.schemeComponentName,
      cell: (row) => <span>{row.schemeComponentName}</span>,
      sortable: true,
      hide: "md",
    },
    // { 
    //   name: "Allocated Amount",
    //   selector: (row) => row.allocatedAmount,
    //   cell: (row) => <span>{row.allocatedAmount}</span>,
    //   sortable: true,
    //   hide: "md",
    // },
    // {
    //   name: "Share Percentage",
    //   selector: (row) => row.shareInPercentage,
    //   cell: (row) => <span>{row.shareInPercentage}</span>,
    //   sortable: true,
    //   hide: "md",
    // },
    {
      name: "Subsidy Amount",
      selector: (row) => row.subsidyAmount,
      cell: (row) => <span>{row.subsidyAmount}</span>,
      sortable: true,
      hide: "md",
    },
  //   {
  //   name: "Drawing Officer",
  //   selector: (row) => row.userId || "",
  //   cell: (row, i) => (
  //     <Form.Select
  //       size="sm"
  //       value={row.userId || ""}
  //       onChange={(e) => handleDrawingOfficerChangeForSanction(i, e.target.value)}
  //     >
  //       <option value="">-- Select Officer --</option>
  //       {userForDrawingOfficersData.map((user) => (
  //         <option key={user.userId} value={user.userId}>
  //           {user.userName}
  //         </option>
  //       ))}
  //     </Form.Select>
  //   ),
  //   sortable: false,
  //   hide: "md",
  // },

    {
      name: "Action",
      cell: (row, i) => (
        <>
          <Button
            variant="primary"
            size="sm"
            onClick={() => receiveDataForPushToDbt(row, i)}
            className="ms-1"
          >
            Add
          </Button>
        </>
      ),
      sortable: true,
      hide: "md",
      omit: { directlyToFruits },
    },
    {
      name: "Action",
      cell: (row, i) => (
        <>
          <Button
            variant="primary"
            size="sm"
            onClick={() => saveApplicationForm(row, i)}
            className="ms-1"
            disabled={actionData.rejectType === "Permanent"}
          >
            Save
          </Button>
        </>
      ),
      sortable: true,
      hide: "md",
      omit: !directlyToFruits || !!actionFarmerData[0]?.applicationFormId,
    },
  ];

  // to get approvalStageAfterNextStep
  const [
    approvalStageAfterNextStepListData,
    setApprovalStageAfterNextStepListData,
  ] = useState([]);
  const getApprovalAfterStageNextStepList = (subSchemeId, approvalStageId) => {
    api
      .post(
        baseURLDBT +
          `service/getNextStepDetailsAfterSubmitBySubSchemeIdAndApprovalStageId?subSchemeId=${subSchemeId}&approvalStageId=${approvalStageId}`
      )
      .then((response) => {
        if (response.data.content) {
          setApprovalStageAfterNextStepListData(response.data.content);
        }
      })
      .catch((err) => {
        setApprovalStageAfterNextStepListData([]);
        // alert(err.response.data.errorMessages[0].message[0].message);
      });
  };

  const [approvalStageSameStepListData, setApprovalStageSameStepListData] =
    useState([]);
  const getApprovalStageSameStepList = (subSchemeId, approvalStageId) => {
    api
      .post(
        baseURLDBT +
          `service/getSameStepDetailsAfterSubmitBySubSchemeIdAndApprovalStageId?subSchemeId=${subSchemeId}&approvalStageId=${approvalStageId}`
      )
      .then((response) => {
        if (response.data.content) {
          setApprovalStageSameStepListData(response.data.content);
        }
      })
      .catch((err) => {
        setApprovalStageSameStepListData([]);
        // alert(err.response.data.errorMessages[0].message[0].message);
      });
  };

  // to get approvalStage Before Step
  const [
    approvalStageBeforeStepListData,
    setApprovalStageBeforeStepListData,
  ] = useState([]);
  const getApprovalStageBeforeStepListDataList = (
    subSchemeId,
    approvalStageId
  ) => {
    api
      .post(
        baseURLDBT +
          `service/getRejectedBeforeStepDetailsAfterSubmitBySubSchemeIdAndApprovalStageId?subSchemeId=${subSchemeId}&approvalStageId=${approvalStageId}`
      )
      .then((response) => {
        if (response.data.content) {
          setApprovalStageBeforeStepListData(response.data.content);
        }
      })
      .catch((err) => {
        setApprovalStageBeforeStepListData([]);
        // alert(err.response.data.errorMessages[0].message[0].message);
      });
  };


  const [
    approvalRejectStageBeforeStepListData,
    setApprovalRejectStageBeforeStepListData,
  ] = useState([]);
  const getApprovalRejectStageBeforeStepListDataList = (
    subSchemeId,
    approvalStageId
  ) => {
    api
      .post(
        baseURLDBT +
          `service/getRejectedBeforeStepDetailsAfterSubmitBySubSchemeIdAndApprovalStageId?subSchemeId=${subSchemeId}&approvalStageId=${approvalStageId}`
      )
      .then((response) => {
        if (response.data.content) {
          setApprovalRejectStageBeforeStepListData(response.data.content);
        }
      })
      .catch((err) => {
        setApprovalRejectStageBeforeStepListData([]);
        // alert(err.response.data.errorMessages[0].message[0].message);
      });
  };

  // useEffect(() => {
  //   if (data.scSubSchemeDetailsId) {
  //     getApprovalBeforeStageNextStepList(data.scSubSchemeDetailsId);
  //   }
  // }, [data.scSubSchemeDetailsId]);

  const [applicationFormId, setApplicationFormId] = useState(null);

  const [componentType, setComponentType] = useState(null);

  const [schemeId, setSchemeId] = useState(null);

  const [workOrderSchemeId, setWorkOrderSchemeId] = useState(null);
  const [categoryId, setCategoryId] = useState(null);
  const [workOrderNumber, setWorkOrderNumber] = useState(null);
  const [workOrderForScheme, setWorkOrderForScheme] = useState(null);
  const [sanctionOrderNumber, setSanctionOrderNumber] = useState(null);
  const [sanctionOrderForScheme, setSanctionOrderForScheme] = useState(null);

  // ARM Beneficiary Selection Letter — 3 inline fields
  const [armGovtApprovalDate, setArmGovtApprovalDate] = useState("");
  const [armEOfficeFileNo, setArmEOfficeFileNo] = useState("");
  const [armSelectionProceedingsDate, setArmSelectionProceedingsDate] = useState("");

  

  const [userId, setId] = useState(localStorage.getItem("userMasterId"));

  const [districtId, setDistrictId] = useState(null);
  const [divisionId, setDivisionId] = useState(null);
  const [talukId, setTalukId] = useState(null);
  const [designationId, setDesignationId] = useState(null);
  const [userFromDistrictData, setUserFromDistrictData] = useState([]);

  const [actionData, setActionData] = useState({
    applicationFormId: "",
    workOrderNumber: "",
    sanctionOrderNumber: "",
    sanctionAmount: "",
    lat: "",
    lon: "",
    description: "",
    rejectedReasonId: "",
    userId: "",
    stepId: "",
    rejectType: "",
    eligibleAmount: "",
    sanctionNo: "",
    rejectReasonWorkflowMasterId:"",
    comment: "",
    proposalDate: "",
    selectionLetterDate: "",
    empanelledVendorApprovedBy: "",
    letterNo: "",
    empanelledVendorDate: "",
  });

  const [allowAnyUser, setAllowAnyUser] = useState(false);

  // ARM Stage — Escrow Bank Account Card fields
  const [escrowBankData, setEscrowBankData] = useState({
    escrowBankName: "",
    escrowBankAddress: "",
    escrowBankIfsc: "",
    escrowBankMicr: "",
    escrowAccountNumber: "",
    escrowBankLetterDate: "",
    escrowBankManagerName: "",
  });
  const handleEscrowBankInput = (e) => {
    const { name, value } = e.target;
    setEscrowBankData((prev) => ({ ...prev, [name]: value }));
  };

  // ARM Stage — Proforma Invoice Table state
  const emptyVendor = () => ({
    vendorName: "", vendorAddress: "", mfrAddress: "",
    bankName: "", bankAddress: "", accountNo: "", micrCode: "",
    invoiceNo: "", invoiceDate: "",
  });
  const [proformaVendor1, setProformaVendor1] = useState(emptyVendor());
  const [proformaVendor2, setProformaVendor2] = useState(emptyVendor());
  const [proformaComponents, setProformaComponents] = useState([]);
  const [proformaLoading, setProformaLoading] = useState(false);
  const [vendor1Open, setVendor1Open] = useState(false);
  const [vendor2Open, setVendor2Open] = useState(false);
  const [componentDetailsOpen, setComponentDetailsOpen] = useState(true);
  const [advancePayment, setAdvancePayment] = useState("");
  const [firstRelease, setFirstRelease] = useState("");
  const [finalRelease, setFinalRelease] = useState("");
  const [cstriFirstLetterNo, setCstriFirstLetterNo] = useState("");
  const [cstriFirstLetterDate, setCstriFirstLetterDate] = useState("");
  const [cstriFinalLetterNo, setCstriFinalLetterNo] = useState("");
  const [cstriFinalLetterDate, setCstriFinalLetterDate] = useState("");

  const handleVendorInput = (setter) => (e) => {
    const { name, value } = e.target;
    setter((prev) => ({ ...prev, [name]: value }));
  };

  const handleInvoiceRowChange = (idx, field, value) => {
    setProformaComponents((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      const qty  = parseFloat(updated[idx].invoiceQty      || 0);
      const rate = parseFloat(updated[idx].invoiceUnitRate || 0);
      updated[idx].invoiceTotal = (qty * rate).toFixed(2);
      const subsidyPct = parseFloat(updated[idx].centralPercentage || 0) +
                         parseFloat(updated[idx].statePercentage   || 0);
      updated[idx].eligibleAmount = (parseFloat(updated[idx].invoiceTotal) * (subsidyPct / 100)).toFixed(2);
      return updated;
    });
  };

  const loadArmProformaComponents = async (componentName, categoryId) => {
    if (!componentName || !categoryId) return;
    // Derive arm_ends from component name: "120 Ends Automatic Reeling Machine" → "120"
    const armEnds = componentName.split(" ")[0];
    setProformaLoading(true);
    try {
      const res = await api.get(
        baseURLMasterData + `armCalculation/get-by-arm-ends-and-category`,
        { params: { armEnds, scCategoryId: categoryId } }
      );
      const rows = (res.data.content?.armCalculation || []).map((c) => {
        const guidelineTotal = parseFloat(c.unitCost || 0);
        const subsidyPct     = parseFloat(c.centralPercentage || 0) + parseFloat(c.statePercentage || 0);
        return {
          armCalculationId:  c.armCalculationId,
          componentId:       c.componentId,
          componentTypeId:   c.componentTypeId,
          componentName:     c.equipmentName,
          guidelineQty:      parseFloat(c.quantity || 0),
          guidelineUnitRate: parseFloat(c.unitRate || 0),
          guidelineTotal,
          centralPercentage: parseFloat(c.centralPercentage || 0),
          statePercentage:   parseFloat(c.statePercentage || 0),
          invoiceQty:        "",
          invoiceUnitRate:   parseFloat(c.unitRate || 0),
          invoiceTotal:      "",
          // eligibleAmount is only meaningful once a real tax-invoice Qty is
          // entered (see handleInvoiceRowChange) -- leave blank until then,
          // instead of showing a guideline-based estimate for an unfilled row.
          eligibleAmount:    "",
        };
      });
      setProformaComponents(rows);
    } catch (err) {
      console.error("Failed to load ARM components:", err);
    } finally {
      setProformaLoading(false);
    }
  };

  //  to get data from api
  const getIdList = () => {
    setLoading(true);
    api
      .get(baseURLMasterData + `userMaster/get-join/${userId}`)
      .then((response) => {
        setDistrictId(response.data.content.districtId);
        setTalukId(response.data.content.talukId);
        setDesignationId(response.data.content.designationId);
        setDivisionId(response.data.content.divisionMasterId);
        getList(
          response.data.content.districtId,
          response.data.content.talukId
        );
        setAllowAnyUser(response.data.content.allowAnyUser === true);
        setLoading(false);
      })
      .catch((err) => {
        const message = err.response.data.errorMessages[0].message[0].message;
        setData({});
        // editError(message);
        setLoading(false);
      });
  };

  // to get user list
    const [userListData, setUserListData] = useState([]);
  
    const getUserList = () => {
      api
        .get(baseURLMasterData + `userMaster/get-all`)
        .then((response) => {
          setUserListData(response.data.content.userMaster);
        })
        .catch((err) => {
          setUserListData([]);
        });
    };
  
    useEffect(() => {
    if (allowAnyUser) {
      getUserList();
    }
  }, [allowAnyUser]);

  const getUserFromDistrictList = (
    subSchemeId,
    approvalStageId,
    districtId,
    talukId
  ) => {
    api
      .post(
        baseURLDBT +
          `service/getUserBySubSchemeIdAndScApprovalStageIdAndTalukIdAndDistrictId?subSchemeId=${subSchemeId}&approvalStageId=${approvalStageId}&districtId=${districtId}&talukId=${talukId}`
      )
      .then((response) => {
        if (response.data.content) {
          setUserFromDistrictData(response.data.content);
        }
      })
      .catch((err) => {
        setUserFromDistrictData([]);
        // alert(err.response.data.errorMessages[0].message[0].message);
      });
  };

  useEffect(() => {
    if (actionData.stepId)
      getUserFromDistrictList(
        subSchemeId,
        actionData.stepId,
        districtId,
        talukId
      );
  }, [actionData.stepId]);

  

  

  const [userOfStepsToApproveData, setUserOfStepsToApproveData] = useState([]);

  const getUserOfStepsToApproveList = (
    subSchemeId,
    approvalStageId,
    districtId,
    talukId,
    designationStep
  ) => {
    api
      .post(
        baseURLDBT +
          `service/getUserBySubSchemeIdAndScApprovalStageIdAndTalukIdAndDistrictIdForSameStep?subSchemeId=${subSchemeId}&approvalStageId=${approvalStageId}&districtId=${districtId}&talukId=${talukId}&designationStep=${designationStep}`
      )
      .then((response) => {
        if (response.data.content) {
          setUserOfStepsToApproveData(response.data.content);
        }
      })
      .catch((err) => {
        setUserOfStepsToApproveData([]);
        // alert(err.response.data.errorMessages[0].message[0].message);
      });
  };

  useEffect(() => {
    if (actionData.stepId)
      getUserOfStepsToApproveList(
        subSchemeId,
        actionData.stepId,
        districtId,
        talukId,
        actionFarmerData[0]?.designationStep
      );
  }, [actionData.stepId]);

  

//   const getUserForDrawingOfficer = (
//     subSchemeId,
//     scComponentId,
//     schemeQuotaId,
//     talukId,
//     districtId,
//   ) => {
//     api
//       .post(
//         baseURLDBT +
//           `service/getUserForDrawingOfficer?subSchemeId=${subSchemeId}&scComponentId=${scComponentId}&schemeQuotaId=${schemeQuotaId}&districtId=${districtId}&talukId=${talukId}`
//       )
//       .then((response) => {
//         if (response.data.content) {
//           setUserForDrawingOfficersData(response.data.content);
//         }
//       })
//       .catch((err) => {
//         setUserForDrawingOfficersData([]);
//         // alert(err.response.data.errorMessages[0].message[0].message);
//       });
//   };

//  useEffect(() => {
//   if (
//     actionData.subSchemeId &&
//     actionData.scComponentId &&
//     actionData.schemeQuotaId &&
//     districtId &&
//     talukId
//   ) {
//     getUserForDrawingOfficer(
//       actionData.subSchemeId,
//       actionData.scComponentId,
//       actionData.schemeQuotaId,
//       talukId,
//       districtId
//     );
//   }
// }, [actionData.subSchemeId, actionData.scComponentId, actionData.schemeQuotaId, talukId, districtId]);


  const getList = async (district, taluk) => {
    setLoading(true);
    try {
      const response = await api.post(
        baseURLDBT + `service/getInProgressTaskListByUserIdAndStepId`,
        {},
        { params: { userId: localStorage.getItem("userMasterId"), stepId: id } }
      );

      setListData(response.data.content);
      const scApplicationFormIds = response.data.content.map(
        (item) => item.scApplicationFormId
      );

      const data = response.data.content; // Store the response data in a variable
      setAssignData(data);

      // Extract and set the applicationDocumentId
      const applicationDocumentId = data[0]?.applicationDocumentId; // Use data variable here
      setApplicationFormId(applicationDocumentId);

      const schemeId = data[0]?.schemeId; // Use data variable here
      setSchemeId(schemeId);

      // Extract subSchemeId and approvalStageId
      const subSchemeId = data[0]?.subSchemeId;
      const approvalStageId = data[0]?.approvalStageId;
      // const schemeId = data[0]?.schemeId;

      if (subSchemeId && approvalStageId && district && taluk) {
        await getUserFromDistrictList(
          subSchemeId,
          approvalStageId,
          district,
          taluk
        );
      }

      // setAllApplicationIds(scApplicationFormIds);
    } catch (err) {
      setListData({});
    } finally {
      setLoading(false);
    }
  };

  // useEffect(() => {

  // }, [userId]);

  useEffect(() => {
    getIdList();
    //  getList();
  }, []);

  const [subSchemeId, setSubSchemeId] = useState(null); // State to hold subSchemeId
  const [approvalStageId, setApprovalStageId] = useState(null);
  const [isSanctionOrderAllowed, setIsSanctionOrderAllowed] = useState(false);
  const [displaySubmit, setDisplaySubmit] = useState(true);

  const timeoutIdRef = useRef(null);
  const thirtyMinHold = (e) => {
    timeoutIdRef.current = setTimeout(() => {
      setDisplaySubmit(false);
      setShowModal6(false);
    }, 15000);
  };

  // const getActionFarmerList = (fid,schemeId) => {
  //   setLoading(true);
  //   api
  //     .post(
  //       baseURLDBT + `service/getInProgressTaskListByUserIdAndStepId`,
  //       {},
  //       {
  //         params: {
  //           userId: localStorage.getItem("userMasterId"),
  //           stepId: id,
  //           fid: fid,
  //           schemeId: schemeId,
  //         },
  //       }
  //     )
  //     .then((response) => {
  //       const data = response.data.content; // Store the response data in a variable
  //       const recordData = data[0];
  //       setActionFarmerData(data);
  //        const subSchemeId = recordData?.subSchemeId;
  //        const designationStep = recordData?.designationStep;

  //     if (recordData.financialDelegation) {
  //       const amountToPass =
  //         !recordData.eligibleAmount || recordData.eligibleAmount === 0
  //           ? recordData.schemeAmount
  //           : recordData.eligibleAmount;

  //       api
  //         .post(
  //           baseURLDBT + `service/checkApprovalPower`,
  //           {},
  //           {
  //             params: {
  //               approvalStageId: recordData.approvalStageId,
  //               designationId,
  //               schemeAmount: amountToPass,
  //               subSchemeId: recordData.subSchemeId,
  //               applicationFormId: recordData.applicationDocumentId,
  //             },
  //           }
  //         )
  //         .then((response) => {
  //           const isAllowed = response.data;

  //           setIsSanctionOrderAllowed(isAllowed);

  //           if (isAllowed) {
  //             // Call for "after next step" and "user from district" when isSanctionOrderAllowed is true
  //             getApprovalAfterStageNextStepList(recordData.subSchemeId, recordData.approvalStageId);
  //             getUserFromDistrictList(
  //               recordData.subSchemeId,
  //               // recordData.approvalStageId,
  //               approvalStageId,
  //               districtId,
  //               talukId
  //             );
  //           } else {
  //             // Call for "same step" and "user of steps to approve" when isSanctionOrderAllowed is false
  //             getApprovalStageSameStepList(recordData.subSchemeId, recordData.approvalStageId);
  //             getUserOfStepsToApproveList(
  //               recordData.subSchemeId,
  //               // recordData.approvalStageId,
  //               approvalStageId,
  //               districtId,
  //               talukId,
  //               designationStep,
  //             );
  //           }

  //           handleShowModal(fid);
  //         })
  //         .catch((err) => {
  //           setIsSanctionOrderAllowed(false);
  //           // Fallback logic when checkApprovalPower fails
  //           getApprovalStageSameStepList(recordData.subSchemeId, recordData.approvalStageId);
  //           getUserOfStepsToApproveList(
  //             recordData.subSchemeId,
  //             // recordData.approvalStageId,
  //             approvalStageId,
  //             districtId,
  //             talukId,
  //             designationStep,
  //           );
  //           handleShowModal(fid);
  //         });
  //     } else {
  //       // When financialDelegation is false, no need to check isSanctionOrderAllowed
  //       getApprovalAfterStageNextStepList(recordData.subSchemeId, recordData.approvalStageId);
  //       getUserFromDistrictList(
  //         recordData.subSchemeId,
  //         // recordData.approvalStageId,
  //         approvalStageId,
  //         districtId,
  //         talukId
  //       );
  //       handleShowModal(fid);
  //     }

  //       if (recordData.pushToDbt) {
  //         api
  //           .post(
  //             baseURLDBT +
  //               `service/getApplicationDetailsFromScApplicationFormServiceId`,
  //             { scApplicationFormServiceId: recordData.applicationDocumentId }
  //           )
  //           .then((response) => {
  //             setRecordFromAppForm(
  //               response.data.content[0].applicationDetailsResponses
  //             );
  //           })
  //           .catch((err) => {
  //             setRecordFromAppForm([]);
  //           });
  //       }

  //       // Extract and set the applicationDocumentId
  //       const applicationDocumentId = recordData?.applicationDocumentId; // Use data variable here
  //       setApplicationFormId(applicationDocumentId); // Set applicationFormId here

  //       // Extract categoryId and componentId
  //       const categoryId = recordData?.categoryId;
  //       const componentId = recordData?.componentId;
  //       const schemeId = recordData?.schemeId;

  //       // // Fetch DBT List using extracted categoryId and componentId
  //       // if (categoryId && componentId) {
  //       //   getPushToDBTList(categoryId, componentId);
  //       // }
  //       // Ensure the applicationDocumentId is passed here
  //     if (categoryId && componentId && schemeId && applicationDocumentId) {
  //       getPushToDBTList(categoryId, componentId, schemeId,applicationDocumentId);
  //     }

  //       setSubSchemeId(subSchemeId); // Set subSchemeId from recordData

  //       // Set the applicationDocumentId for both uploadDocuments and sanctionOrderData
  //       setUploadDocuments((prev) => ({
  //         ...prev,
  //         applicationFormId: applicationDocumentId, // Set applicationDocumentId here
  //       }));

  //       setSanctionOrderData((prev) => ({
  //         ...prev,
  //         applicationFormId: applicationDocumentId, // Set applicationDocumentId here
  //       }));

  //       setLoading(false);
  //     })
  //     .catch((err) => {
  //       setActionFarmerData({});
  //       setLoading(false);
  //     });
  // };

  const [allowDbtPush, setAllowDbtPush] = useState(true);


  const getActionFarmerList = async (fid, schemeId, componentType) => {
    setLoading(true);
    api
      .post(
        baseURLDBT + `service/getInProgressTaskListByUserIdAndStepId`,
        {},
        {
          params: {
            userId: localStorage.getItem("userMasterId"),
            stepId: id,
            fid: fid,
            schemeId: schemeId,
            componentType: componentType,
          },
        }
      )
      .then((response) => {
        const data = response.data.content;
        const recordData = data[0];
        setActionFarmerData(data);
        // Load ARM proforma components when stage is PROFORMA_INVOICE
        if (recordData.armStageConfig === "PROFORMA_INVOICE" &&
            recordData.workOrderForScheme === "Automatic Reeling Machine Unit") {
          loadArmProformaComponents(recordData.componentName, recordData.categoryId);
        }
        setAllowDbtPush(recordData.allowDbtPush === true);
        if (recordData.pushToDbt) {
          setFieldsDisabled(recordData.pushToDbt);
        }
        if (recordData.directlyToFruits && !recordData.armFlow) {
          setFieldsDisabled(recordData.directlyToFruits);
        }

        setDirectlyToFruits(recordData.directlyToFruits === true);

          /* ===========================
            🎯 MAIN RULE — ACTION CLICK
          =========================== */
        if (recordData.directlyToFruits === true && !recordData.armFlow) {
          // Submit must start as DISABLED always (non-ARM only)
          setDisplaySubmit(true);
        } else {
          // Keep existing behavior
          setDisplaySubmit(false);
        }

        // if(recordData.directlyToFruits){
        //   setDisplaySubmit(true);
        // }else{
        //   setDisplaySubmit(false);
        // }
  //       if (recordData.directlyToFruits) {
  // // 👇 NEW CONDITION
  //       if (recordData.allowDbtPush === false) {
  //             setDisplaySubmit(true);   // disable Submit
  //           } else {
  //             setDisplaySubmit(false);  // enable Submit (existing behavior)
  //           }
  //         } else {
  //           // ❗ DO NOT TOUCH existing non-direct logic
  //           setDisplaySubmit(false);
  //         }


        setPushToDbtStatus(recordData.pushToDbt);
        setDirectlyToFruits(recordData.directlyToFruits);
        const subSchemeId = recordData?.subSchemeId;
        isSanctionEnabledFromDB(subSchemeId);

        const designationStep = recordData?.designationStep;
        const applicationDocumentId = recordData?.applicationDocumentId;
        const categoryId = recordData?.categoryId;
        const componentId = recordData?.componentId;
        const componentType = recordData?.componentType;
        const schemeId = recordData?.schemeId;
        setApplicationFormId(recordData?.applicationDocumentId);
        setWorkOrderSchemeId(recordData?.schemeId);
        setCategoryId(recordData?.categoryId);

        setWorkOrderNumber(recordData?.workOrderNumber);
        setWorkOrderForScheme(recordData?.workOrderForScheme);

        setSanctionOrderNumber(recordData?.sanctionOrderNumber);
        setSanctionOrderForScheme(recordData?.sanctionOrderForScheme);

        if (recordData.financialDelegation) {
          const amountToPass =
            !recordData.eligibleAmount || recordData.eligibleAmount === 0
              ? recordData.schemeAmount
              : recordData.eligibleAmount;

          api
            .post(
              baseURLDBT + `service/checkApprovalPower`,
              {},
              {
                params: {
                  approvalStageId: recordData.approvalStageId,
                  designationId,
                  schemeAmount: amountToPass,
                  subSchemeId: recordData.subSchemeId,
                  applicationFormId: recordData.applicationDocumentId,
                },
              }
            )
            .then((response) => {
              const isAllowed = response.data;
              setIsSanctionOrderAllowed(isAllowed);

              if (isAllowed) {
                getApprovalAfterStageNextStepList(
                  recordData.subSchemeId,
                  recordData.approvalStageId
                );
                getUserFromDistrictList(
                  recordData.subSchemeId,
                  recordData.approvalStageId,
                  districtId,
                  talukId
                );
              } else {
                getApprovalStageSameStepList(
                  recordData.subSchemeId,
                  recordData.approvalStageId
                );
                getUserOfStepsToApproveList(
                  recordData.subSchemeId,
                  approvalStageId,
                  districtId,
                  talukId,
                  designationStep
                );
              }

              // ✅ **Move `fieldsShouldBeDisabled` logic inside `if (isAllowed)`**
              // if (isAllowed) {
              //   const sanctionOrderNumber = recordData?.sanctionOrderNumber;
              //   const fieldsShouldBeDisabled =
              //     recordData?.sanctionOrder && !sanctionOrderNumber;

              //   if (fieldsShouldBeDisabled) {
              //     SwalStyled.fire({
              //       title: "Action Required!",
              //       text: "After Generating Sanction Order, please verify and upload the Sanction Order before sending it to the next step.",
              //       icon: "warning",
              //       confirmButtonText: "OK",
              //     });
              //   }
              //   setFieldsSanctionOrderDisabled(fieldsShouldBeDisabled);
              // }

              handleShowModal(fid);
            })
            .catch(() => {
              setIsSanctionOrderAllowed(false);
              getApprovalStageSameStepList(
                recordData.subSchemeId,
                recordData.approvalStageId
              );
              getUserOfStepsToApproveList(
                recordData.subSchemeId,
                approvalStageId,
                districtId,
                talukId,
                designationStep
              );
              handleShowModal(fid);
            });
        } else {
          if (recordData.directlyToFruits) {
            api
              .get(
                baseURLMasterData +
                  `userHierarchyMapping/getByReporteeUserMasterId/${localStorage.getItem(
                    "userMasterId"
                  )}`
              )
              .then((response) => {
                if (response.data.content.error) {
                  SwalStyled.fire({
                    title: "Action Required!",
                    text: "You Don't have any Reporting Officer, Please add Reporting Officer and proceed.",
                    icon: "warning",
                    confirmButtonText: "OK",
                  });
                  getList();
                } else {
                  getApprovalAfterStageNextStepList(
                    recordData.subSchemeId,
                    recordData.approvalStageId
                  );
                  getUserFromDistrictList(
                    recordData.subSchemeId,
                    recordData.approvalStageId,
                    districtId,
                    talukId
                  );
                  if (response.data.content.reportToUserMasterId) {
                    getUserMastersList(
                      response.data.content.reportToUserMasterId
                    );
                  }
                  handleShowModal(fid);
                }
              })
              .catch(() => {});
          } else {
            getApprovalAfterStageNextStepList(
              recordData.subSchemeId,
              recordData.approvalStageId
            );
            getUserFromDistrictList(
              recordData.subSchemeId,
              recordData.approvalStageId,
              districtId,
              talukId
            );
            handleShowModal(fid);
          }
        }

        if (categoryId && componentId && schemeId  && applicationDocumentId && subSchemeId) {
          getPushToDBTList(
            categoryId,
            componentId,
            schemeId,
            applicationDocumentId,
            subSchemeId,
            componentType,
          );
        }

        setSubSchemeId(subSchemeId);
        setUploadDocuments((prev) => ({
          ...prev,
          applicationFormId: applicationDocumentId,
        }));
        setSanctionOrderData((prev) => ({
          ...prev,
          applicationFormId: applicationDocumentId,
        }));

        setLoading(false);
      })
      .catch(() => {
        setActionFarmerData({});
        setLoading(false);
      });
  };

  // useEffect(() => {
  //   if (districtId && talukId) {
  //     // Call getActionFarmerList after districtId and talukId are available
  //     getActionFarmerList();
  //   }
  // }, [districtId, talukId]);

  // to get push to dbt details
  const [isAllSchemesSelected, setIsAllSchemesSelected] = useState(false);

  const [pushToDBTListData, setPushToDBTListData] = useState([]);
  const [schemeQuotaListCount, setSchemeQuotaListCount] = useState(0);
  const getPushToDBTList = (
  categoryId,
  componentId,
  schemeId,
  applicationFormId,
  subSchemeId,
  componentType
) => {
  api
    .post(
      baseURLDBT +
        `service/getDetailsByComponentIdAndCategoryId?categoryId=${categoryId}&componentId=${componentId}&schemeId=${schemeId}&applicationFormId=${applicationFormId}&subSchemeId=${subSchemeId}&componentType=${componentType}`
    )
    .then((response) => {
      if (response.data.content) {
        const dbtData = response.data.content;

        setSchemeQuotaListCount(dbtData.length);
        setRecordFromAppForm(dbtData);
        setPushToDBTListData(dbtData); // Save full list

        // Optional: if dbtData is an array, handle accordingly
        const firstRecord = Array.isArray(dbtData) ? dbtData[0] : dbtData;
        const { subsidyAmount, calculatedEligibleAmount, schemeQuotaPaymentType,subSchemeId, scComponentId, schemeQuotaId  } = firstRecord;

        // Set subsidy and eligible amount in actionData
        setActionData((prevData) => ({
          ...prevData,
          subsidyAmount: subsidyAmount || "",
          calculatedEligibleAmount: calculatedEligibleAmount || "",
          schemeQuotaPaymentType: schemeQuotaPaymentType || "", 
          subSchemeId: subSchemeId,
          scComponentId: scComponentId,
          schemeQuotaId: schemeQuotaId,// Save for later use
        }));
      }
    })
    .catch((err) => {
      setPushToDBTListData([]);
    });
};

const [userForDrawingOfficersData, setUserForDrawingOfficersData] = useState([]);

  const [drawingOfficerUsers, setDrawingOfficerUsers] = useState({});

const getUserForDrawingOfficer = (
  rowIndex,
  subSchemeId,
  scComponentId,
  schemeQuotaId,
  divisionId
  // talukId,
  // districtId
) => {
  api
    .post(
      baseURLDBT +
        `service/getUserForDrawingOfficerByDivision?subSchemeId=${subSchemeId}&scComponentId=${scComponentId}&schemeQuotaId=${schemeQuotaId}&divisionId=${divisionId}`
    )
    .then((response) => {
      if (response.data.content) {
        setDrawingOfficerUsers((prev) => ({
          ...prev,
          [rowIndex]: response.data.content,
        }));
      }
    })
    .catch((err) => {
      setDrawingOfficerUsers((prev) => ({
        ...prev,
        [rowIndex]: [],
      }));
    });
};
useEffect(() => {
  pushToDBTListData.forEach((row, index) => {
    getUserForDrawingOfficer(
      index,
      row.subSchemeId,
      row.scComponentId,
      row.schemeQuotaId,
      // talukId,
      // districtId
      divisionId
    );
  });
}, [pushToDBTListData, divisionId]);

// useEffect(() => {
//   if (actionFarmerData.length > 0 && actionFarmerData[0].sanctionOrder) {
//     setIsAllSchemesSelected(
//       pushToDBTListData.length > 0 &&
//       pushToDBTListData.every((item) => item.isSelected) &&  // depends on how you mark selected
//       pushToDBTListData.length === schemeQuotaListCount
//     );
//   } else {
//     setIsAllSchemesSelected(true); // not sanction order → always allow submit
//   }
// }, [pushToDBTListData, schemeQuotaListCount, actionFarmerData]);


  // const getPushToDBTList = (
  //   categoryId,
  //   componentId,
  //   schemeId,
  //   applicationFormId,
  //   componentType
  // ) => {
  //   api
  //     .post(
  //       baseURLDBT +
  //         `service/getDetailsByComponentIdAndCategoryId?categoryId=${categoryId}&componentId=${componentId}&schemeId=${schemeId}&applicationFormId=${applicationFormId}&componentType=${componentType}`
  //     )
  //     .then((response) => {
  //       if (response.data.content) {
  //         const dbtData = response.data.content;
  //         setSchemeQuotaListCount(dbtData.length);
  //         setRecordFromAppForm(dbtData);

  //         // Assuming subsidy amount is in dbtData, update actionData
  //         // setActionData((prevData) => ({
  //         //   ...prevData,
  //         //   subsidyAmount: dbtData.subsidyAmount || "", // adjust according to your actual data structure
  //         // }));
  //         setActionData((prevData) => ({
  //           ...prevData,
  //           subsidyAmount: dbtData.subsidyAmount || "", // adjust according to your actual data structure
  //           calculatedEligibleAmount: dbtData.calculatedEligibleAmount || "",
  //           schemeQuotaPaymentType: dbtData.schemeQuotaPaymentType || "", // assuming eligibleAmount exists in dbtData
  //         }));

  //         setPushToDBTListData(response.data.content);
  //       }
  //     })
  //     .catch((err) => {
  //       setPushToDBTListData([]);
  //       // alert(err.response.data.errorMessages[0].message[0].message);
  //     });
  // };

  // to get push to dbt details
  const [checkApprovalListData, setCheckApprovalListData] = useState([]);
  const getCheckApprovalList = (
    approvalStageId,
    designationId,
    schemeAmount
  ) => {
    api
      .post(
        baseURLDBT +
          `service/checkApprovalPower?approvalStageId=${approvalStageId}&designationId=${designationId}&schemeAmount=${schemeAmount}`
      )
      .then((response) => {
        if (response.data.content) {
          const dbtData = response.data.content;

          setCheckApprovalListData(response.data.content);
        }
      })
      .catch((err) => {
        setCheckApprovalListData([]);
        // alert(err.response.data.errorMessages[0].message[0].message);
      });
  };

  // useEffect(() => {
  //   if (data.scSubSchemeDetailsId) {
  //     getPushToDBTListList(data.scSubSchemeDetailsId);
  //   }
  // }, [data.scSubSchemeDetailsId]);

  // to get uploadable documents
  const [allDocList, setAllDocList] = useState([]);
  const [filteredDocList, setFilteredDocList] = useState([]);

  useEffect(() => {
    api
      .get(baseURLMasterData + `documentMaster/get-all`)
      .then((response) => {
        setAllDocList(response.data.content.documentMaster || []);
      })
      .catch(() => {
        setAllDocList([]);
      });
  }, []);

  useEffect(() => {
    const schemeId = actionFarmerData[0]?.schemeId;
    const subSchemeId = actionFarmerData[0]?.subSchemeId;
    if (schemeId && subSchemeId) {
      api
        .get(baseURLMasterData + `schemeDocumentMaster/get-by-scheme-and-sub-scheme`, {
          params: {
            scSchemeDetailsId: schemeId,
            scSubSchemeDetailsId: subSchemeId,
          },
        })
        .then((res) => {
          const mappings = res.data.content.schemeDocumentMaster || [];
          if (mappings.length === 0) {
            setFilteredDocList(allDocList);
          } else {
            setFilteredDocList(
              mappings.map((m) => ({
                documentMasterId: m.documentId,
                documentMasterName: m.documentMasterName,
              }))
            );
          }
        })
        .catch(() => {
          setFilteredDocList(allDocList);
        });
    } else {
      setFilteredDocList(allDocList);
    }
  }, [actionFarmerData, allDocList]);

  const [applicationIds, setApplicationIds] = useState([]);
  const [unselectedApplicationIds, setUnselectedApplicationIds] = useState([]);
  const [allApplicationIds, setAllApplicationIds] = useState([]);

  const handleCheckboxChange = (_id, data) => {
    console.log("handleCheckboxChange", data);
    if (schemeDataListIds.includes(_id)) {
      const dataList = [...schemeDataListIds];
      const newDataList = dataList.filter((data) => data !== _id);
      const newSendApplicationFormServiceData =
        sendApplicationFormServiceData.filter((_, index) => index !== _id);
      console.log("newDataList", newDataList);
      setSchemeDataListIds(newDataList);
      setSendApplicationFormServiceData(newSendApplicationFormServiceData);
    } else {
      setSchemeDataListIds((prev) => [...prev, _id]);
      // setSendApplicationFormServiceData((prev) => [
      //   ...prev,
      //   ...actionFarmerData,
      // ]);
      setSendApplicationFormServiceData((prev) => {
        const updatedData = [...prev];
        updatedData[_id] = { ...data, ...actionFarmerData[0] };
        console.log("checkingUpdateData", updatedData);
        return updatedData;
      });
    }
  };

  useEffect(() => {
    setUnselectedApplicationIds(
      allApplicationIds.filter((id) => !applicationIds.includes(id))
    );
  }, [allApplicationIds, applicationIds]);

  //   console.log("Unselected",unselectedApplicationIds);
  const [validated, setValidated] = useState(false);

  // to get userList
  // const [userListData, setUserListData] = useState([]);

  // const getUserList = () => {
  //   const response = api
  //     .get(baseURLMasterData + `userMaster/get-all`)
  //     .then((response) => {
  //       setUserListData(response.data.content.userMaster);
  //     })
  //     .catch((err) => {
  //       setUserListData([]);
  //     });
  // };

  // useEffect(() => {
  //   getUserList();
  // }, []);

  // useEffect(() => {
  //   if (data.scSubSchemeDetailsId && data.approvalStageId) {
  //     getUserFromDistrictList(

  //       districtId,
  //       talukId
  //     );
  //   }
  // }, [data.scSubSchemeDetailsId, data.approvalStageId]);

   const isSanctionEnabledFromDB = async (scSubSchemeDetailsId) => {
  if (!scSubSchemeDetailsId) return false;

  try {
    const resp = await api.get(
      baseURLMasterData +
        `scSubSchemeDetails/is-sanction-enabled/${scSubSchemeDetailsId}`
    );
    return resp.data === true; // true = sanction already generated
  } catch (err) {
    console.error("Sanction check failed", err);
    return false; // fail-safe → allow generation
  }
};

//   const callWorkOrderAcknowledgment = (
//   workOrderForScheme,
//   applicationFormId,
//   workOrderSchemeId,
//   subSchemeId,
//   categoryId
// ) => {

//   if (
//     workOrderForScheme === "Silk Samagra State" ||
//     workOrderForScheme === "Silk Samagra Central"
//   ) {
//     generateWorkOrderAcknowledgmentRH(applicationFormId, workOrderSchemeId);

//   } else if (
//     workOrderForScheme === "PDMC" ||
//     workOrderForScheme === "PMKSY"
//   ) {
//     generateWorkOrderAcknowledgment(applicationFormId, workOrderSchemeId);

//   } else if (
//     workOrderForScheme === "Reeling Shed-PSF" ||
//     workOrderForScheme === "Silk Incentive-PSF"
//   ) {
//     generateWorkOrderReelingShed(applicationFormId, workOrderSchemeId, subSchemeId,categoryId);

//   } else if (workOrderForScheme === "Adopting Heat Recovery Unit-PSF") {
//     generateWorkOrderOrderHRU(applicationFormId, workOrderSchemeId, subSchemeId,categoryId);
//   }
// };

const callWorkOrderAcknowledgment = async (
  workOrderForScheme,
  applicationFormId,
  workOrderSchemeId,
  subSchemeId,
  categoryId
) => {
  // 🔴 DB check
  const isEnabled = await isSanctionEnabledFromDB(subSchemeId);

  if (!isEnabled) {
    SwalStyled.fire({
      icon: "warning",
      title: "Work Order Not Allowed",
      text: "Work Order generation is not enabled for this scheme.",
    });
    return; // ❌ STOP here
  }

  // ✅ Existing logic continues
  if (
    workOrderForScheme === "Silk Samagra State" ||
    workOrderForScheme === "Silk Samagra Central"
  ) {
    generateWorkOrderAcknowledgmentRH(
      applicationFormId,
      workOrderSchemeId
    );

  } else if (
    workOrderForScheme === "PDMC" ||
    workOrderForScheme === "PMKSY"
  ) {
    generateWorkOrderAcknowledgment(
      applicationFormId,
      workOrderSchemeId
    );

  } else if (
    workOrderForScheme === "Reeling Shed-PSF" ||
    workOrderForScheme === "Silk Incentive-PSF"
  ) {
    generateWorkOrderReelingShed(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );

  // } else if (workOrderForScheme === "Adopting Heat Recovery Unit-PSF") {
  //   generateWorkOrderOrderHRU(
  //     applicationFormId,
  //     workOrderSchemeId,
  //     subSchemeId,
  //     categoryId
  //   );

    } else if (workOrderForScheme === "Adopting Boiler-PSF") {
    generateWorkOrderOrderAdoptingBoiler(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );

   } else if (workOrderForScheme === "SS Construction Of Low Cost Shed to Permanent Rearing House") {
  generateWorkOrderRHSSconstruction(
    applicationFormId,
    workOrderSchemeId
  );

} else if (workOrderForScheme === "SDP Construction Of  Low Cost Shed to  Permanent  Rearing House") {
  generateWorkOrderRHSDPconstruction(
    applicationFormId,
    workOrderSchemeId
  );

} else if (workOrderForScheme === "ICB-PSF") {
  generateWorkOrderOrderICB(
    applicationFormId,
    workOrderSchemeId,
    subSchemeId,
    categoryId
  );

} else if (workOrderForScheme === "Adopting Heat Recovery Unit-PSF") {
    generateWorkOrderOrderAdoptingHeatRecoveryUnit(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );

    } else if (workOrderForScheme === "Adopting Silent Generator") {
    generateWorkOrderOrderAdoptingSilentGenerator(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );


    } else if (workOrderForScheme === "Adopting Solar power Generator") {
    generateWorkOrderOrderAdoptingSolarPowerGenerator(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );

    } else if (workOrderForScheme === "Adopting Solar Water Heater") {
    generateWorkOrderOrderAdoptingSolarWaterHeater(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );

    } else if (workOrderForScheme === "MERM-PSF") {
    generateWorkOrderOrderMERM(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );

    } else if (workOrderForScheme === "IMCB-PSF") {
    generateWorkOrderOrderIMCB(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );

    } else if (workOrderForScheme === "Rearing Equipment SS") {
    generateWorkOrderOrderRearingEquipmentSS(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );

    } else if (workOrderForScheme === "Registered Private Bivoltine Chawki Rearing Center Subsidy") {
    generateWorkOrderOrderRegisteredPrivateBivCRC(
      applicationFormId,
      workOrderSchemeId,
      subSchemeId,
      categoryId
    );

    } else if (workOrderForScheme === "SDP RH 225") {
    generateWorkOrderRHSDP225(applicationFormId, workOrderSchemeId, subSchemeId, categoryId);

    } else if (workOrderForScheme === "SDP Low Cost Shed") {
    generateWorkOrderRHSDPLowCostShed(applicationFormId, workOrderSchemeId, subSchemeId, categoryId);

    } else if (workOrderForScheme === "Automatic Reeling Machine Unit") {
    generateSelectionARM(applicationFormId, workOrderSchemeId, subSchemeId, categoryId,
      armGovtApprovalDate, armEOfficeFileNo, armSelectionProceedingsDate);

  }
};

const generateSanctionOrderRHSSConstruction = async (applicationFormId, schemeId) => {
  try {
    const response = await api.post(
      baseURLReport + `getSanctionOrderRHSSConstruction`,
      {
        applicationFormId,
        schemeId,
        subSchemeId,
        categoryId,
      },
      { responseType: "blob" }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);

  } catch (error) {
    console.error("Sanction order error:", error);
  }
};

const handleDownloadWorkOrder = async (viewDetailsData) => {
  try {

    const isEnabled = await isSanctionEnabledFromDB(
      actionFarmerData[0]?.subSchemeId
    );

    if (!isEnabled) {
      SwalStyled.fire({
        icon: "warning",
        title: "Work Order Not Allowed",
        text: "Work Order generation is not enabled for this scheme.",
      });
      return;
    }
    // ✅ WORK ORDER LOGIC (UNCHANGED)
    if (
      viewDetailsData.workOrderForScheme === "PDMC" ||
      viewDetailsData.workOrderForScheme === "PMKSY"
    ) {
      generateWorkOrderAcknowledgment(
        viewDetailsData.applicationFormId,
        viewDetailsData.workOrderSchemeId
      );

    } else if (
      viewDetailsData.workOrderForScheme === "Silk Samagra State" ||
      viewDetailsData.workOrderForScheme === "Silk Samagra Central"
    ) {
      generateWorkOrderAcknowledgmentRH(
        viewDetailsData.applicationFormId,
        viewDetailsData.workOrderSchemeId
      );

    } else if (
      viewDetailsData.workOrderForScheme === "SS Construction Of Low Cost Shed to Permanent Rearing House"
    ) {
      generateWorkOrderRHSSconstruction(
        viewDetailsData.applicationFormId,
        viewDetailsData.workOrderSchemeId
      );

    }
    else if (
      viewDetailsData.workOrderForScheme === "SDP Construction Of  Low Cost Shed to  Permanent  Rearing House"
    ) {
      generateWorkOrderRHSDPconstruction(
        viewDetailsData.applicationFormId,
        viewDetailsData.workOrderSchemeId
      );

    } else if (
      viewDetailsData.workOrderForScheme === "Reeling Shed-PSF" ||
      viewDetailsData.workOrderForScheme === "Silk Incentive-PSF"
    ) {
      generateWorkOrderReelingShed(
        viewDetailsData.applicationFormId,
        viewDetailsData.workOrderSchemeId,
        viewDetailsData.subSchemeId,
        viewDetailsData.categoryId
      );

    } else if (viewDetailsData.workOrderForScheme === "SDP RH 225") {
      generateWorkOrderRHSDP225(
        viewDetailsData.applicationFormId,
        viewDetailsData.workOrderSchemeId,
        viewDetailsData.subSchemeId,
        viewDetailsData.categoryId
      );

    } else if (viewDetailsData.workOrderForScheme === "SDP Low Cost Shed") {
      generateWorkOrderRHSDPLowCostShed(
        viewDetailsData.applicationFormId,
        viewDetailsData.workOrderSchemeId,
        viewDetailsData.subSchemeId,
        viewDetailsData.categoryId
      );

    } else if (viewDetailsData.workOrderForScheme === "Automatic Reeling Machine Unit") {
      generateSelectionARM(
        viewDetailsData.applicationFormId,
        viewDetailsData.workOrderSchemeId,
        viewDetailsData.subSchemeId,
        viewDetailsData.categoryId
      );

    } else {
      console.error("Unknown Work Order scheme type");
    }

  } catch (error) {
    console.error("Error while downloading work order:", error);
    SwalStyled.fire({
      icon: "error",
      title: "Error",
      text: "Failed to download work order. Please try again.",
    });
  }
};




  const generateWorkOrderAcknowledgment = async (
    applicationFormId,
    schemeId
  ) => {
    try {
      const response = await api.post(
        baseURLReport + `pdmcWorkOrder`,
        {
          applicationFormId: applicationFormId,
          schemeId: schemeId,
        },
        {
          responseType: "blob", //Force to receive data in a Blob Format
        }
      );

      const file = new Blob([response.data], { type: "application/pdf" });
      const fileURL = URL.createObjectURL(file);
      window.open(fileURL);
    } catch (error) {
      // console.log("error", error);
    }
  };

  const generateWorkOrderAcknowledgmentRH = async (applicationFormId, schemeId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `getWorkOrder`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }   
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};


const generateWorkOrderRHSSconstruction = async (applicationFormId, schemeId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `getWorkOrderRHSSconstruction`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }   
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderRHSDPconstruction = async (applicationFormId, schemeId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `getWorkOrderSDPConstruction`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }   
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderRHSDP225 = async (applicationFormId, schemeId, subSchemeId, categoryId) => {
  try {
    const response = await api.post(
      baseURLReport + `getRHSDP225WorkOrder`,
      { applicationFormId, schemeId, subSchemeId, categoryId },
      { responseType: "blob" }
    );
    const file = new Blob([response.data], { type: "application/pdf" });
    window.open(URL.createObjectURL(file));
  } catch (error) {
    console.error("Error generating SDP RH 225 work order:", error);
  }
};

const generateWorkOrderRHSDPLowCostShed = async (applicationFormId, schemeId, subSchemeId, categoryId) => {
  try {
    const response = await api.post(
      baseURLReport + `getRHSDPLowCostShedWorkOrder`,
      { applicationFormId, schemeId, subSchemeId, categoryId },
      { responseType: "blob" }
    );
    const file = new Blob([response.data], { type: "application/pdf" });
    window.open(URL.createObjectURL(file));
  } catch (error) {
    console.error("Error generating SDP Low Cost Shed work order:", error);
  }
};

const generateWorkOrderReelingShed = async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `selection-reeling-shed`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

// const generateWorkOrderOrderHRU = async (applicationFormId, schemeId,subSchemeId,categoryId) => {
//   try {
//     // ✅ Get userId from localStorage
//     const userId = localStorage.getItem("userMasterId");

//     const response = await api.post(
//       baseURLReport + `getWorkOrderHRU`,
//       {
//         applicationFormId: applicationFormId,
//         schemeId: schemeId,
//         subSchemeId: subSchemeId,
//         categoryId:categoryId // ✅ Added userId
//       },
//       {
//         responseType: "blob", // Force to receive data in a Blob Format
//       }
//     );

//     const file = new Blob([response.data], { type: "application/pdf" });
//     const fileURL = URL.createObjectURL(file);
//     window.open(fileURL);
//   } catch (error) {
//     console.error("Error generating work order acknowledgment:", error);
//   }
// };


const generateWorkOrderOrderAdoptingBoiler = async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `selection-boiler`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};


const generateWorkOrderOrderAdoptingHeatRecoveryUnit= async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `selection-heat-recovery-unit`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderOrderAdoptingSilentGenerator= async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `selection-silent-generator`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderOrderAdoptingSolarPowerGenerator= async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `selection-solar-generator`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderOrderAdoptingSolarWaterHeater= async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `selection-solar-water-heater`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderOrderMERM= async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `selection-MERM`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderOrderRearingEquipmentSS= async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `SelectionRearingEquipmentSS`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderOrderRegisteredPrivateBivCRC= async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `SelectionCRC`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderOrderICB= async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `selection-icb`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateWorkOrderOrderIMCB= async (applicationFormId, schemeId,subSchemeId,categoryId) => {
  try {
    // ✅ Get userId from localStorage
    const userId = localStorage.getItem("userMasterId");

    const response = await api.post(
      baseURLReport + `selection-imcb`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId:categoryId // ✅ Added userId
      },
      {
        responseType: "blob", // Force to receive data in a Blob Format
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating work order acknowledgment:", error);
  }
};

const generateSelectionARM = async (applicationFormId, schemeId, subSchemeId, categoryId,
    inlineGovtDate, inlineEOfficeNo, inlineProcDate) => {

  // Use inline page values if provided; otherwise fall back to SweetAlert popup
  let formValues, isConfirmed;
  if (inlineGovtDate || inlineEOfficeNo || inlineProcDate) {
    formValues = {
      dateOfGovtApproval:            inlineGovtDate  || "",
      eOfficeFileNo:                  inlineEOfficeNo || "",
      dateOfArmSelectionProceedings:  inlineProcDate  || "",
    };
    isConfirmed = true;
  } else {
    const result = await SwalStyled.fire({
      title: "ARM Selection Letter Details",
      html: `
        <div style="text-align:left; font-size:13px;">
          <label style="display:block;margin-bottom:4px;font-weight:600;">
            Date of Government Approval of Beneficiary Selection
          </label>
          <input id="swal-govt-date" type="date" class="swal2-input" style="margin:0 0 12px;width:100%;" />

          <label style="display:block;margin-bottom:4px;font-weight:600;">
            E-Office File No.
          </label>
          <input id="swal-efile-no" type="text" class="swal2-input"
            placeholder="Enter E-Office File No."
            style="margin:0 0 12px;width:100%;" />

          <label style="display:block;margin-bottom:4px;font-weight:600;">
            Date of ARM Beneficiary Selection Proceedings
          </label>
          <input id="swal-proc-date" type="date" class="swal2-input" style="margin:0;width:100%;" />
        </div>`,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Generate PDF",
      cancelButtonText: "Cancel",
      preConfirm: () => ({
        dateOfGovtApproval: document.getElementById("swal-govt-date").value,
        eOfficeFileNo: document.getElementById("swal-efile-no").value,
        dateOfArmSelectionProceedings: document.getElementById("swal-proc-date").value,
      }),
    });
    formValues = result.value;
    isConfirmed = result.isConfirmed;
  }

  if (!isConfirmed) return;

  try {
    // Save the 3 admin fields to sc_application_form_service
    const params = new URLSearchParams({ applicationFormId });
    if (formValues.dateOfGovtApproval)
      params.append("dateOfGovtApproval", formValues.dateOfGovtApproval);
    if (formValues.eOfficeFileNo)
      params.append("eOfficeFileNo", formValues.eOfficeFileNo);
    if (formValues.dateOfArmSelectionProceedings)
      params.append("dateOfArmSelectionProceedings", formValues.dateOfArmSelectionProceedings);

    await api.post(baseURLDBT + `service/updateArmSelectionFields?${params.toString()}`);

    // Generate the PDF
    const response = await api.post(
      baseURLReport + `selection-arm`,
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId: categoryId,
      },
      { responseType: "blob" }
    );
    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating ARM selection letter:", error);
    Swal.fire("Error", "Failed to generate ARM selection letter.", "error");
  }
};


const handleArmStageAction = async (armStageConfig, applicationFormId, schemeId, subSchemeId, categoryId) => {
  if (!armStageConfig || !applicationFormId) return;

  const openArmReportPdf = async (endpoint, errorTitle) => {
    try {
      const response = await api.post(
        baseURLReport + endpoint,
        { applicationFormId, schemeId, subSchemeId, categoryId },
        { responseType: "blob" }
      );
      const file = new Blob([response.data], { type: "application/pdf" });
      window.open(URL.createObjectURL(file));
    } catch (error) {
      console.error(`Error generating ${errorTitle}:`, error);
      Swal.fire("Error", `Failed to generate ${errorTitle}.`, "error");
    }
  };

  if (armStageConfig === "ESCROW_BANK") {
    const { value: fields, isConfirmed } = await SwalStyled.fire({
      title: "Escrow Bank Account Card",
      html: `
        <div style="text-align:left;font-size:13px;">
          <label style="display:block;margin-bottom:4px;font-weight:600;">Name of the Bank</label>
          <input id="swal-escrow-bank-name" type="text" class="swal2-input" style="margin:0 0 10px;width:100%;" placeholder="Enter Bank Name"/>
          <label style="display:block;margin-bottom:4px;font-weight:600;">Address of Branch</label>
          <input id="swal-escrow-bank-address" type="text" class="swal2-input" style="margin:0 0 10px;width:100%;" placeholder="Enter Branch Address"/>
          <label style="display:block;margin-bottom:4px;font-weight:600;">IFSC Code</label>
          <input id="swal-escrow-ifsc" type="text" class="swal2-input" style="margin:0 0 10px;width:100%;" placeholder="Enter IFSC Code"/>
          <label style="display:block;margin-bottom:4px;font-weight:600;">MICR Code</label>
          <input id="swal-escrow-micr" type="text" class="swal2-input" style="margin:0 0 10px;width:100%;" placeholder="Enter MICR Code"/>
          <label style="display:block;margin-bottom:4px;font-weight:600;">Bank Account Number</label>
          <input id="swal-escrow-acc-no" type="text" class="swal2-input" style="margin:0 0 10px;width:100%;" placeholder="Enter Account Number"/>
          <label style="display:block;margin-bottom:4px;font-weight:600;">Bank Letter Date</label>
          <input id="swal-escrow-letter-date" type="date" class="swal2-input" style="margin:0 0 10px;width:100%;"/>
          <label style="display:block;margin-bottom:4px;font-weight:600;">Designation of Bank Manager</label>
          <input id="swal-escrow-manager" type="text" class="swal2-input" style="margin:0;width:100%;" placeholder="Enter Bank Manager Designation"/>
        </div>`,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Save",
      cancelButtonText: "Cancel",
      preConfirm: () => ({
        escrowBankName:        document.getElementById("swal-escrow-bank-name").value,
        escrowBankAddress:     document.getElementById("swal-escrow-bank-address").value,
        escrowBankIfsc:        document.getElementById("swal-escrow-ifsc").value,
        escrowBankMicr:        document.getElementById("swal-escrow-micr").value,
        escrowAccountNumber:   document.getElementById("swal-escrow-acc-no").value,
        escrowBankLetterDate:  document.getElementById("swal-escrow-letter-date").value,
        escrowBankManagerName: document.getElementById("swal-escrow-manager").value,
      }),
    });
    if (!isConfirmed) return;
    try {
      const params = new URLSearchParams({ applicationFormId });
      Object.entries(fields).forEach(([k, v]) => { if (v) params.append(k, v); });
      await api.post(baseURLDBT + `service/updateEscrowBankDetails?${params.toString()}`);
      Swal.fire("Saved", "Escrow Bank details saved successfully.", "success");
    } catch (err) {
      console.error("Error saving escrow bank details:", err);
      Swal.fire("Error", "Failed to save Escrow Bank details.", "error");
    }

  } else if (armStageConfig === "CSTRI_1") {
    const { value: fields, isConfirmed } = await SwalStyled.fire({
      title: "CSTRI Letter Details (First Release)",
      html: `
        <div style="text-align:left;font-size:13px;">
          <label style="display:block;margin-bottom:4px;font-weight:600;">CSTRI Letter No.</label>
          <input id="swal-cstri1-no" type="text" class="swal2-input" style="margin:0 0 12px;width:100%;" placeholder="Enter CSTRI Letter No."/>
          <label style="display:block;margin-bottom:4px;font-weight:600;">CSTRI Letter Date</label>
          <input id="swal-cstri1-date" type="date" class="swal2-input" style="margin:0;width:100%;"/>
        </div>`,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Save",
      cancelButtonText: "Cancel",
      preConfirm: () => ({
        cstriLetterNo:   document.getElementById("swal-cstri1-no").value,
        cstriLetterDate: document.getElementById("swal-cstri1-date").value,
      }),
    });
    if (!isConfirmed) return;
    try {
      const params = new URLSearchParams({ applicationFormId, releaseType: "FIRST" });
      if (fields.cstriLetterNo)   params.append("cstriLetterNo",   fields.cstriLetterNo);
      if (fields.cstriLetterDate) params.append("cstriLetterDate", fields.cstriLetterDate);
      await api.post(baseURLDBT + `service/updateCstriDetails?${params.toString()}`);
      Swal.fire("Saved", "CSTRI details saved successfully.", "success");
    } catch (err) {
      console.error("Error saving CSTRI details:", err);
      Swal.fire("Error", "Failed to save CSTRI details.", "error");
    }

  } else if (armStageConfig === "CSTRI_2") {
    const { value: fields, isConfirmed } = await SwalStyled.fire({
      title: "CSTRI Letter Details (Final Release)",
      html: `
        <div style="text-align:left;font-size:13px;">
          <label style="display:block;margin-bottom:4px;font-weight:600;">CSTRI Letter No. 1</label>
          <input id="swal-cstri2-no" type="text" class="swal2-input" style="margin:0 0 12px;width:100%;" placeholder="Enter CSTRI Letter No. 1"/>
          <label style="display:block;margin-bottom:4px;font-weight:600;">CSTRI Letter Date 1</label>
          <input id="swal-cstri2-date" type="date" class="swal2-input" style="margin:0;width:100%;"/>
        </div>`,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Save",
      cancelButtonText: "Cancel",
      preConfirm: () => ({
        cstriLetterNo:   document.getElementById("swal-cstri2-no").value,
        cstriLetterDate: document.getElementById("swal-cstri2-date").value,
      }),
    });
    if (!isConfirmed) return;
    try {
      const params = new URLSearchParams({ applicationFormId, releaseType: "FINAL" });
      if (fields.cstriLetterNo)   params.append("cstriLetterNo",   fields.cstriLetterNo);
      if (fields.cstriLetterDate) params.append("cstriLetterDate", fields.cstriLetterDate);
      await api.post(baseURLDBT + `service/updateCstriDetails?${params.toString()}`);
      Swal.fire("Saved", "CSTRI details saved successfully.", "success");
    } catch (err) {
      console.error("Error saving CSTRI details:", err);
      Swal.fire("Error", "Failed to save CSTRI details.", "error");
    }

  } else if (armStageConfig === "PROFORMA_INVOICE") {
    Swal.fire({
      icon: "info",
      title: "Proforma Invoice Table",
      text: "Proforma Invoice data entry will open on the next screen.",
    });

  } else if (armStageConfig === "ADVANCE_PAYMENT") {
    await openArmReportPdf("arm-advance-payment", "ARM Advance Payment letter");

  } else if (armStageConfig === "FIRST_RELEASE") {
    await openArmReportPdf("arm-first-release", "ARM First Release letter");

  } else if (armStageConfig === "SECOND_RELEASE") {
    await openArmReportPdf("arm-final-release", "ARM Final Release letter");
  }
};

  // const handleGenerateSanctionOrder = (applicationFormId) => {
  //   SwalStyled.fire({
  //     title: "Generate Sanction Order",
  //     text: "Select the recipient:",
  //     showCancelButton: true,
  //     confirmButtonText: "Farmer",
  //     cancelButtonText: "Company",
  //     showCloseButton: true,
  //   }).then((result) => {
  //     if (result.isConfirmed || result.dismiss === Swal.DismissReason.cancel) {
  //       generateSanctionOrderAcknowledgment(applicationFormId);
  //     }
  //   });
  // };
  // const handleGenerateSanctionOrder = (applicationFormId,schemeId) => {
  //   SwalStyled.fire({
  //     title: "Generate Sanction Order",
  //     text: "Select the recipient:",
  //     showCancelButton: true,
  //     confirmButtonText: "Farmer",
  //     cancelButtonText: "Company",
  //     showCloseButton: true,
  //   }).then((result) => {
  //     if (result.isConfirmed) {
  //       // Call the Farmer endpoint
  //       generateSanctionOrderAcknowledgment(applicationFormId, schemeId, "farmer");
  //     } else if (result.dismiss === Swal.DismissReason.cancel) {
  //       // Call the Company endpoint
  //       generateSanctionOrderAcknowledgment(applicationFormId, schemeId, "company");
  //     }
  //   });
  // };

//   const handleGenerateSanctionOrderClick = () => {
//   const userId = localStorage.getItem("userMasterId");
//   handleGenerateSanctionOrder(
//     applicationId,
//     actionFarmerData[0]?.schemeId,
//     actionFarmerData[0]?.subSchemeId,
//     actionFarmerData[0]?.categoryId,
//     userId
//   );
// };

const handleGenerateSanctionOrderClick = async () => {
  const userId = localStorage.getItem("userMasterId");
  const scSubSchemeDetailsId = actionFarmerData[0]?.subSchemeId;

  const generateSanctionOrderRHSSConstruction = async (applicationFormId, schemeId) => {
  try {
    const response = await api.post(
      baseURLReport + `getSanctionOrderRHSSConstruction`, // ✅ your API
      {
        applicationFormId: applicationFormId,
        schemeId: schemeId,
        subSchemeId: subSchemeId,
        categoryId: categoryId,
      },
      {
        responseType: "blob",
      }
    );

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);

  } catch (error) {
    console.error("Error generating sanction order:", error);
  }
};

  // 🔴 Check from DB
  const isEnabled = await isSanctionEnabledFromDB(scSubSchemeDetailsId);

  if (!isEnabled) {
    SwalStyled.fire({
      icon: "warning",
      title: "Sanction Not Allowed",
      text: "Sanction Order and Work Order are not enabled for this scheme.",
    });
    return; // ❌ STOP HERE
  }

  // ✅ Allowed → continue
  // For ARM, getArmSanctionDetails queries sc_application_form_service by its PK (applicationFormId state).
  // applicationId holds sc_application_form.id (wrong for ARM) — always use applicationFormId for ARM.
  const effectiveAppId =
    actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit"
      ? applicationFormId
      : (applicationId ?? applicationFormId);
  handleGenerateSanctionOrder(
    effectiveAppId,
    actionFarmerData[0]?.schemeId,
    actionFarmerData[0]?.subSchemeId,
    actionFarmerData[0]?.categoryId,
    userId
  );
};
 

 const handleGenerateSanctionOrder = async (
  applicationFormId,
  schemeId,
  subSchemeId,
  categoryId,
  applicationFormIds = [] 
) => {
  // 🔴 HARD GUARD (centralized)
  const scSubSchemeDetailsId = actionFarmerData[0]?.subSchemeId;

  const isEnabled = await isSanctionEnabledFromDB(scSubSchemeDetailsId);

  if (!isEnabled) {
    SwalStyled.fire({
      icon: "warning",
      title: "Sanction Not Allowed",
      text: "Sanction Order and Work Order are not enabled for this scheme.",
    });
    return; // ❌ STOP — Swal will NOT open
  }
  const schemeType = actionFarmerData[0]?.sanctionOrderForScheme;

    SwalStyled.fire({
      title: "Generate Sanction Order",
      text: "Select the recipient:",
      showCancelButton: true,
      confirmButtonText: "Farmer/Reeler",
      cancelButtonText: "Company",
      showCloseButton: true,
    }).then((result) => {
      if (result.isConfirmed) {
        // Call the Farmer endpoint based on the scheme type
        if (schemeType === "PMKSY") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            "PMKSY"
          );
        } else if (schemeType === "PDMC") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            "PDMC"
          );
        } else if (
          schemeType === "Silk Samagra State" ||
          schemeType === "Silk Samagra Central"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }

        else if (
          schemeType === "SS Construction Of Low Cost Shed to Permanent Rearing House"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }


        

        else if (
          schemeType === "Rearing Equipment SS"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }

        

        else if (schemeType === "Adopting Boiler-PSF") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "ICB-PSF") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "IMCB-PSF") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "Adopting Heat Recovery Unit-PSF") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

         else if (schemeType === "Reeling Shed-PSF") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "Adopting Silent Generator") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

         else if (schemeType === "Adopting Solar power Generator") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "Adopting Solar Water Heater") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "MERM-PSF") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "Registered Private Bivoltine Chawki Rearing Center Subsidy") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }

        else if (schemeType === "SDP RH 225") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "SDP Construction Of  Low Cost Shed to  Permanent  Rearing House") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "SDP Low Cost Shed") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "farmer",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "Automatic Reeling Machine Unit") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "Reeler",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }

        else {
          console.error("Unknown scheme type for farmer sanction order.");
        }
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        // Call the Company endpoint based on the scheme type
        if (schemeType === "PMKSY") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            "PMKSY"
          );
        } else if (schemeType === "PDMC") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            "PDMC"
          );
        } else if (
          schemeType === "Silk Samagra State" ||
          schemeType === "Silk Samagra Central"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }


        else if (
          schemeType === "SS Construction Of Low Cost Shed to Permanent Rearing House"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }

        else if (
          schemeType === "SDP Construction Of  Low Cost Shed to  Permanent  Rearing House"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (
          schemeType === "Rearing Equipment SS"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }
        else if (
          schemeType === "Reeling Shed-PSF"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }
        else if (
          schemeType === "Adopting Heat Recovery Unit-PSF"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }
         else if (
          schemeType === "MERM-PSF"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }
         else if (
          schemeType === "Adopting Silent Generator"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }
         else if (
          schemeType === "Adopting Solar power Generator"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }
         else if (
          schemeType === "Adopting Solar Water Heater"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }
        else if (
          schemeType === "Registered Private Bivoltine Chawki Rearing Center Subsidy"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }

        else if (
          schemeType === "Adopting Boiler-PSF"
        ) {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "ICB-PSF") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "IMCB-PSF") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "SDP RH 225") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "SDP Low Cost Shed") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "company",
            schemeType,
            subSchemeId,
            categoryId
          );
        }

        else if (schemeType === "Automatic Reeling Machine Unit") {
          generateSanctionOrderAcknowledgment(
            applicationFormId,
            schemeId,
            "Reeler",
            schemeType,
            subSchemeId,
            categoryId,
            applicationFormIds
          );
        }

        else {
          console.error("Unknown Scheme type for company sanction order.");
        }
      }
    });
  };

 


  // const downloadSanctionOrderAcknowledgment = async (
  //   applicationId,
  //   schemeId,
  //   recipientType,
  //   schemeType
  // ) => {
  //   try {
  //     // Determine the appropriate endpoint based on the recipient type and scheme type
  //     let endpoint;
  //     // if (recipientType === "farmer") {
  //     //   endpoint =
  //     //     schemeType === "PMKSY"
  //     //       ? baseURLReport + `getSanctionOrderPmksy`
  //     //       : baseURLReport + `getSanctionOrderPDMC`;
  //     // } else if (recipientType === "company") {
  //     //   endpoint =
  //     //     schemeType === "PMKSY"
  //     //       ? baseURLReport + `getSanctionOrderPmksyCompany`
  //     //       : baseURLReport + `getSanctionOrderPDMCCompany`;
  //     // } else {
  //     //   throw new Error("Invalid recipient type.");
  //     // }
  //     if (
  //       schemeType === "Silk Samagra State" ||
  //       schemeType === "Silk Samagra Central"
  //     ) {
  //       endpoint = baseURLReport + `getSanctionOrderRH`; // Call the API for Silk Samagra RH
  //     } else {
  //       if (recipientType === "farmer") {
  //         endpoint =
  //           schemeType === "PMKSY"
  //             ? baseURLReport + `getSanctionOrderPmksy`
  //             : baseURLReport + `getSanctionOrderPDMC`;
  //       } else if (recipientType === "company") {
  //         endpoint =
  //           schemeType === "PMKSY"
  //             ? baseURLReport + `getSanctionOrderPmksyCompany`
  //             : baseURLReport + `getSanctionOrderPDMCCompany`;
  //       } else {
  //         throw new Error("Invalid recipient type.");
  //       }
  //     }

  //     const response = await api.post(
  //       endpoint,
  //       {
  //         applicationFormId: applicationId,
  //         schemeId: schemeId,
  //       },
  //       {
  //         responseType: "blob", // Force to receive data in a Blob Format
  //       }
  //     );

  //     const file = new Blob([response.data], { type: "application/pdf" });
  //     const fileURL = URL.createObjectURL(file);
  //     window.open(fileURL);
  //   } catch (error) {
  //     console.error("Error generating sanction order:", error);
  //   }
  // };

 

  const generateSanctionOrderAcknowledgment = async (
  applicationId,
  schemeId,
  recipientType,
  schemeType,
  subSchemeId,
  categoryId,
  applicationFormIds = [] 
) => {
  try {
    const userId = localStorage.getItem("userMasterId");
    let endpoint;

    // -------------------------------
    // 1️⃣ Silk Samagra Schemes
    // -------------------------------
    if (
  schemeType === "Silk Samagra State" ||
  schemeType === "Silk Samagra Central"
) {
  endpoint = baseURLReport + `getSanctionOrderRH`;

} else if (
  schemeType === "SS Construction Of Low Cost Shed to Permanent Rearing House"
) {
  endpoint = baseURLReport + `getSanctionOrderRHSSConstruction`;
}

else if (
  schemeType === "SDP Construction Of  Low Cost Shed to  Permanent  Rearing House"
) {
  endpoint = baseURLReport + `getSanctionOrderRHSDPConstruction`;
}

    else if (schemeType === "Rearing Equipment SS") {
  endpoint =
    recipientType === "company"
      ? baseURLReport + `RearingEquipmentSSCompany`
      : baseURLReport + `RearingEquipmentSSBeneficiary`;
    }

    // -------------------------------
    // 2️⃣ PSF Schemes
    // -------------------------------
    else if (schemeType === "Reeling Shed-PSF") {
      endpoint = baseURLReport + `sanction-psfa-reeling-shed`;  // ✅ NEW

    } 

    else if (schemeType === "MERM-PSF") {
      endpoint = baseURLReport + `getMERMSanction`;  // ✅ NEW

    } 
    // else if (schemeType === "Adopting Heat Recovery Unit-PSF") {
    //   endpoint = baseURLReport + `sanction-heat-unit`;          // ✅ NEW

    // }

    else if (schemeType === "Adopting Boiler-PSF") {
  endpoint =
    recipientType === "company"
      ? baseURLReport + `getBoilerSDPCompany`
      : baseURLReport + `getBoilerSDPBeneficiary`;
    }

    
    else if (schemeType === "IMCB-PSF") {
  endpoint =
    recipientType === "company"
      ? baseURLReport + `getIMCBCompany`
      : baseURLReport + `getIMCBBeneficiary`;
    }

    else if (schemeType === "ICB-PSF") {
  endpoint =
    recipientType === "company"
      ? baseURLReport + `getICBCompany`
      : baseURLReport + `getICBBeneficiary`;
    }

    else if (schemeType === "Adopting Heat Recovery Unit-PSF") {
  endpoint =
    recipientType === "company"
      ? baseURLReport + `getHRUCompany`
      : baseURLReport + `getHRUBeneficiary`;
    }

    else if (schemeType === "Adopting Silent Generator") {
  endpoint =
    recipientType === "company"
      ? baseURLReport + `getSilentGeneratorCompany`
      : baseURLReport + `getSilentGeneratorBeneficiary`;
    }


    else if (schemeType === "Adopting Solar power Generator") {
  endpoint =
    recipientType === "company"
      ? baseURLReport + `getSolarPowerGeneratorCompany`
      : baseURLReport + `getSolarPowerGeneratorBeneficiary`;
    }

    else if (schemeType === "Adopting Solar Water Heater") {
  endpoint =
    recipientType === "company"
      ? baseURLReport + `getSolarWaterHeaterCompany`
      : baseURLReport + `getSolarWaterHeaterBeneficiary`;
    }

  //   else if (schemeType === "MERM-PSF") {
  // endpoint =
  //   recipientType === "company"
  //     ? baseURLReport + `getHRUCompany`
  //     : baseURLReport + `getHRUBeneficiary`;
  //   }

    else if (schemeType === "Registered Private Bivoltine Chawki Rearing Center Subsidy") {
      endpoint = baseURLReport + `PrivateCRCSanction`;
    }

    else if (schemeType === "SDP RH 225") {
      endpoint = baseURLReport + `getSanctionOrderRHSDP225`;
    }

    else if (schemeType === "SDP Low Cost Shed") {
      endpoint = baseURLReport + `getSanctionOrderRHSDPLowCostShed`;
    }

    else if (schemeType === "Automatic Reeling Machine Unit") {
      endpoint = baseURLReport + `sanction-arm`;
    }
    // -------------------------------
    // 3️⃣ PMKSY / PDMC (farmer/company)
    // -------------------------------
    else {
      if (recipientType === "farmer") {
        endpoint =
          schemeType === "PMKSY"
            ? baseURLReport + `getSanctionOrderPmksy`
            : baseURLReport + `getSanctionOrderPDMC`;
      } else if (recipientType === "company") {
        endpoint =
          schemeType === "PMKSY"
            ? baseURLReport + `getSanctionOrderPmksyCompany`
            : baseURLReport + `getSanctionOrderPDMCCompany`;
      } else {
        throw new Error("Invalid recipient type.");
      }
    }

    

    // -------------------------------
    // Build Payload
    // -------------------------------
    // const payload =
    //   schemeType === "Silk Samagra State" ||
    //   schemeType === "Silk Samagra Central" ||
    //   schemeType === "Reeling Shed-PSF" ||
    //   schemeType === "Adopting Heat Recovery Unit-PSF" ||
    //   schemeType === "Adopting Boiler-PSF" ||
    //   schemeType === "ICB-PSF" ||
    //   schemeType === "Registered Private Bivoltine Chawki Rearing Center Subsidy" ||  // NEW
    //   schemeType === "Rearing Equipment SS"
    //     ? {
    //         applicationFormId: applicationId,
    //         schemeId,
    //         subSchemeId,
    //         categoryId,
    //         userId,
    //       }
    //     : {
    //         applicationFormId: applicationId,
    //         schemeId,
    //       };

    // -------------------------------
// Build Payload
// -------------------------------
          let payload;

          if (
            schemeType === "Silk Samagra State" ||
            schemeType === "Silk Samagra Central" ||
            schemeType === "Rearing Equipment SS" ||                        // ✅ was missing
            schemeType === "Registered Private Bivoltine Chawki Rearing Center Subsidy" ||
            schemeType === "SS Construction Of Low Cost Shed to Permanent Rearing House" ||
            schemeType === "Automatic Reeling Machine Unit"

          ) {
            payload = {
              applicationFormIds: applicationFormIds,   // ✅ ARRAY
              schemeId,
              subSchemeId,
              categoryId,
              userId,
            };
          }
          else if (
            schemeType === "Reeling Shed-PSF" ||
            schemeType === "Adopting Heat Recovery Unit-PSF" ||
            schemeType === "Adopting Boiler-PSF" ||
            schemeType === "ICB-PSF" ||
            schemeType === "IMCB-PSF" ||
            schemeType === "Adopting Silent Generator" ||
            schemeType === "Adopting Solar power Generator" ||
            schemeType === "Adopting Solar Water Heater" ||
            schemeType === "MERM-PSF" ||
            schemeType === "SDP RH 225" ||
            schemeType === "SDP Low Cost Shed" ||
            schemeType === "SDP Construction Of  Low Cost Shed to  Permanent  Rearing House"
          ) {
            payload = {
              applicationFormId: applicationId,
              schemeId,
              subSchemeId,
              categoryId,
              userId,
            };
          }
          else {
            payload = {
              applicationFormId: applicationId,
              schemeId,
            };
          }

    // -------------------------------
    // Call API & Open PDF
    // -------------------------------
    const response = await api.post(endpoint, payload, {
      responseType: "blob",
    });

    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);
    window.open(fileURL);
  } catch (error) {
    console.error("Error generating sanction order:", error);
  }
};

const allowedSchemes = [
  "IMCB-PSF",
  "ICB-PSF",
  "MERM-PSF",
  "Automatic Reeling Machine Unit",
  "Adopting Heat Recovery Unit-PSF",
  "Adopting Boiler-PSF",
  "Adopting Silent Generator",
  "Adopting Solar power Generator",
  "Adopting Solar Water Heater"
];




  // to get Financial Year
  const [rejectReasonListData, setRejectReasonListData] = useState([]);

  const getRejectReasonList = () => {
    api
      .get(baseURLMasterData + `rejectReasonWorkFlowMaster/get-all`)
      .then((response) => {
        setRejectReasonListData(
          response.data.content.rejectReasonWorkFlowMaster
        );
      })
      .catch((err) => {
        setRejectReasonListData([]);
      });
  };

  useEffect(() => {
    getRejectReasonList();
  }, []);

  // Add this at the beginning of your component to manage the disabled state
  const [fieldsDisabled, setFieldsDisabled] = useState(false);

  const [fieldsSanctionOrderDisabled, setFieldsSanctionOrderDisabled] =
    useState(false);

  const handleActionInputs = (e) => {
    let { name, value } = e.target;
    setActionData((prevData) => ({
      ...prevData,
      [name]: value,
    }));

    // if (name === "rejectType" && value === "Permanent") {
    //   setFieldsDisabled(true);
    // } else if (name === "rejectType" && value !== "Permanent") {
    //   setFieldsDisabled(false);
    // }
    if (name === "rejectType") {
      if (value === "Permanent") {
        setFieldsDisabled(true);
        setDisplaySubmit(false);
        getApprovalAfterStageNextStepList(subSchemeId, approvalStageId); // Calls after-next-step function for "Permanent"
      } else if (value === "Objection") {
        setFieldsDisabled(false);
        getApprovalRejectStageBeforeStepListDataList(
          subSchemeId,
          actionFarmerData[0]?.approvalStageId
        ); // Calls before-step function for "Objection"
      } else if (value === "") {
        setFieldsDisabled(true);
        setDisplaySubmit(true);
        setActionData((prevData) => ({
          ...prevData,
          comment: "",
          rejectReasonWorkflowMasterId: "",
        }));
      } else {
        setFieldsDisabled(false);
      }
    }

    // Update approvalStageId based on the selected approval stage
    if (name === "stepId") {
      setApprovalStageId(value);
      // If rejectType is "Objection", fetch users when the approval stage is selected
      if (actionData.rejectType === "Objection") {
        // const districtId = 16;
        // const talukId = 105;
        getUserFromDistrictList(subSchemeId, value, districtId, talukId); // Call to fetch users
      }
    }
  };

  // const rejectServiceApplication = (event) => {
  //   const form = event.currentTarget;
  //   if (form.checkValidity() === false) {
  //     event.preventDefault();
  //     event.stopPropagation();
  //     setValidated(true);
  //   } else {
  //     event.preventDefault();

  //     // const applicationFormId = assignData.applicationFormId || row?.applicationDocumentId;

  //     const sendPost = {
  //       applicationFormId: applicationFormId,
  //       rejectedReasonId: actionData.rejectReasonWorkflowMasterId,
  //       description: actionData.comment,
  //     };
  //     api
  //       .post(baseURLDBT + `service/rejectServiceApplication`, sendPost)
  //       .then((response) => {
  //         if (response.data.errorCode === -1) {
  //           saveError(response.data.errorMessages[0]);
  //         } else if (response.data && response.data.error) {
  //           saveError(response.data.error_description);
  //         } else {
  //           saveAssignSuccess();
  //           clear();
  //           setValidated(false);
  //         }
  //       })
  //       .catch((err) => {
  //         if (
  //           err.response &&
  //           err.response &&
  //           err.response.data &&
  //           err.response.data.validationErrors
  //         ) {
  //           if (Object.keys(err.response.data.validationErrors).length > 0) {
  //             saveError(err.response.data.validationErrors);
  //           }
  //         }
  //       });
  //     setValidated(true);
  //   }
  // };

  const rejectServiceApplication = () => {
    const sendPost = {
      applicationFormId: applicationFormId,
      rejectedReasonId: actionData.rejectReasonWorkflowMasterId,
      description: actionData.comment,
    };

    SwalStyled.fire({
      title: "Do you want to Reject the Application?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "No",
    }).then((result) => {
      if (result.value) {
        api
          .post(`${baseURLDBT}service/rejectServiceApplication`, sendPost)
          .then((response) => {
            if (response.data.errorCode === -1) {
              saveError(response.data.errorMessages[0]);
              setDisplaySubmit(false);
            } else if (response.data && response.data.error) {
              saveError(response.data.error_description);
              setDisplaySubmit(false);
            } else {
              saveRejectSuccess();
              clear();
              setDisplaySubmit(false);
              handleCloseModal();
              getList();
              setValidated(false);
            }
          })
          .catch((err) => {
            if (
              err.response &&
              err.response.data &&
              err.response.data.validationErrors
            ) {
              saveError(err.response.data.validationErrors);
            }
            setDisplaySubmit(false);
          });
      }
    });
  };

  const handlePushToDbtInputs = (e) => {
    let { name, value } = e.target;
    setPushToDbtData((prev) => ({ ...prev, [name]: value }));
  };

  const [assignData, setAssignData] = useState({
    applicationFormId: "",
    userId: "",
    stepId: "",
  });

  const handleAssignInputs = (e) => {
    let { name, value } = e.target;
    setAssignData({ ...assignData, [name]: value });
  };

  const [userFromDistrictForReassignData, setUserFromDistrictForReassignData] = useState([]);


  const getUserFromDistrictListForReassign = (
    subSchemeId,
    approvalStageId,
    districtId,
    talukId
  ) => {
    api
      .post(
        baseURLDBT +
          `service/getUserBySubSchemeIdAndScApprovalStageIdAndTalukIdAndDistrictId?subSchemeId=${subSchemeId}&approvalStageId=${approvalStageId}&districtId=${districtId}&talukId=${talukId}`
      )
      .then((response) => {
        if (response.data.content) {
          setUserFromDistrictForReassignData(response.data.content);
        }
      })
      .catch((err) => {
        setUserFromDistrictForReassignData([]);
        // alert(err.response.data.errorMessages[0].message[0].message);
      });
  };

 useEffect(() => {
    const subSchemeId = listData[0]?.subSchemeId; // ✅ Get from listData

    if (assignData.stepId && subSchemeId) {
      getUserFromDistrictListForReassign(
        subSchemeId,
        assignData.stepId,
        districtId,
        talukId
      );
    }
  }, [assignData.stepId]);

  //   const applicationDocumentId = data[0]?.applicationDocumentId; // Use data variable here
  // setApplicationFormId(applicationDocumentId);


  const postData = (event) => {
    const form = event.currentTarget;

    if (form.checkValidity() === false) {
      event.preventDefault();
      event.stopPropagation();
      setValidated(true);
    } else {
      event.preventDefault();

      SwalStyled.fire({
        title: "Are you sure?",
        text: "Do you want to re-assign this application?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        confirmButtonText: "Yes, Re-assign",
        cancelButtonText: "Cancel",
      }).then((result) => {
        if (result.isConfirmed) {
          // const applicationFormId = assignData.applicationFormId || row?.applicationDocumentId;

          const sendPost = {
            applicationFormId,
            userId: assignData.userId,
            stepId: assignData.stepId,
          };
          api
            .post(baseURLDBT + `service/reassignToUser`, sendPost)
            .then((response) => {
              if (response.data.errorCode === -1) {
                saveError(response.data.errorMessages[0]);
              } else if (response.data && response.data.error) {
                saveError(response.data.error_description);
              } else {
                saveAssignSuccess();
                clear();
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
      });
    }
  };

  // const { subSchemeId, approvalStageId } = actionData;

  const [pushToDbtData, setPushToDbtData] = useState({
    row: "",
    paymentTo: "",
    paymentMethod: "",
    dateOfPayment: "",
    referenceNo: "",
    schemeAmount: "",
  });

  const [dbtPushedList, setDbtPushedList] = useState([]);

  const addToList = (e) => {
    e.preventDefault();
    setDbtPushedList((prev) => [...prev, pushToDbtData]);
    setSendApplicationFormServiceData((prev) => {
      const updatedData = [...prev];
      updatedData[pushToDbtData.row] = {
        ...updatedData[pushToDbtData.row],
        ...pushToDbtData,
      };
      return updatedData;
    });
    setPushToDbtData({
      row: "",
      paymentTo: "",
      paymentMethod: "",
      dateOfPayment: "",
      referenceNo: "",
      schemeAmount: "",
    });
    handleCloseModal3();
  };

  // console.log("dbtPushedList",dbtPushedList);

  // const postActionData = (event) => {
  //   const form = event.currentTarget;
  //   if (form.checkValidity() === false) {
  //     event.preventDefault();
  //     event.stopPropagation();
  //     setValidated(true);
  //   } else {
  //     event.preventDefault();

  //     const sendResponse = sendApplicationFormServiceData.map((item) => {
  //       return {
  //         schemeQuotaId: item.schemeQuotaId,
  //         schemeAmount: item.schemeAmount,
  //         paymentTo: item.paymentTo,
  //         paymentMethod: item.paymentMethod,
  //         dateOfPayment: item.dateOfPayment,
  //         referenceNo: item.referenceNo,
  //       };
  //     });

  //     let sendPost;
  //     if (actionFarmerData[0].pushToDbt) {
  //       const sendData = sendApplicationFormServiceData.map((item) => {
  //         return {
  //           applicationFormId: item.scApplicationFormId,
  //           schemeAmount: item.schemeAmount,
  //           paymentTo: item.paymentTo,
  //           paymentMethod: item.paymentMethod,
  //           dateOfPayment: item.dateOfPayment,
  //           referenceNo: item.referenceNo,
  //         };
  //       });
  //       sendPost = sendData;
  //     } else {
  //       sendPost = {
  //         description: actionData.comment,
  //         rejectedReasonId: actionData.rejectReasonWorkflowMasterId,
  //         // applicationFormId: actionData.applicationFormId,
  //         applicationFormId: applicationFormId,
  //         workOrderNumber: actionData.workOrderNumber,
  //         sanctionOrderNumber: actionData.sanctionOrderNumber,
  //         userId: actionData.userId,
  //         stepId: actionData.stepId,
  //         pushToDBTRequestList: sendResponse,
  //         // pushToDBTRequestList: dbtPushedList,
  //         // paymentTo: actionData.paymentTo,
  //         // paymentMethod: actionData.paymentMethod,
  //         // dateOfPayment: actionData.dateOfPayment,
  //         // referenceNo: actionData.referenceNo,
  //       };
  //     }

  //     let apiCall;

  //     if (actionFarmerData.length > 0) {
  //       // const workFlowType = actionFarmerData[0].workFlowType;
  //       // Need to ask Sathish do we need to call multiple APIs based on work flow types

  //       if (actionFarmerData[0].workOrder) {
  //         apiCall = api.post(baseURLDBT + `service/workOrderUpdate`, sendPost);
  //       }
  //       if (actionFarmerData[0].sanctionOrder) {
  //         apiCall = api.post(
  //           baseURLDBT + `service/sanctionOrderUpdate`,
  //           sendPost
  //         );
  //       }
  //       if (actionFarmerData[0].pushToDbt) {
  //         apiCall = api.post(baseURLDBT + `service/pushToDBT`, sendPost);
  //       }
  //     }

  //     if (apiCall) {
  //       apiCall
  //         .then((response) => {
  //           if (response.data.errorCode === -1) {
  //             saveError(response.data.errorMessages[0]);
  //           } else if (response.data.error) {
  //             saveError(response.data.error_description);
  //           } else {
  //             // Generate the acknowledgment after a successful work order update
  //             if (actionFarmerData[0].workOrder) {
  //               generateWorkOrderAcknowledgment(applicationFormId);
  //             }

  //             saveSuccess();

  //             clear();
  //             setValidated(false);
  //           }
  //         })
  //         .catch((err) => {
  //           if (
  //             err.response &&
  //             err.response.data &&
  //             err.response.data.validationErrors
  //           ) {
  //             if (Object.keys(err.response.data.validationErrors).length > 0) {
  //               saveError(err.response.data.validationErrors);
  //             }
  //           }
  //         });
  //     }

  //     setValidated(true);
  //   }
  // };
  const [applicationId, setApplicationId] = useState(null);
  const [showModal6, setShowModal6] = useState(false);
  const handleShowModal6 = () => setShowModal6(true);
  const handleCloseModal6 = () => setShowModal6(false);

  const saveApplicationForm = (data, i) => {
    const updatedData = [...sendApplicationFormServiceData];
    if (i < updatedData.length) {
      updatedData[i] = { ...data };
    } else {
      updatedData.push({ ...data });
    }
    const sendResponse = updatedData.map((item) => {
      return {
        schemeQuotaId: item.schemeQuotaId,
        // schemeAmount: item.subsidyAmount,
        // schemeAmount: item.schemeAmount,
        schemeAmount: item.subsidyAmount,
        eligibleAmount: item.calculatedEligibleAmount,
        paymentTo: item.paymentTo,
        paymentMethod: item.paymentMethod,
        dateOfPayment: item.dateOfPayment,
        referenceNo: item.referenceNo,
      };
    });

    const sendData = {
      description: actionData.comment,
      rejectedReasonId: actionData.rejectReasonWorkflowMasterId,
      applicationFormId: applicationFormId,
      workOrderNumber: actionData.workOrderNumber,
      sanctionOrderNumber: actionData.sanctionOrderNumber,
      userId: actionData.userId,
      stepId: actionData.stepId,
      eligibleAmount: actionData.eligibleAmount,
      pushToDBTRequestList: sendResponse,
    };

    api
      .post(baseURLDBT + `service/pushToDBTDirectlyToFruits`, sendData)
      .then((response) => {
        getActionFarmerList(
          changeable.fid,
          changeable.schemeId,
          changeable.componentType
        );
      })
      .catch((err) => {
        saveError(
          err.response?.data?.error_description ||
            "Sanction Order Update Failed"
        );
      });
  };

  // const postActionData = (event) => {
  //   const form = event.currentTarget;
  //   if (form.checkValidity() === false) {
  //     event.preventDefault();
  //     event.stopPropagation();
  //     setValidated(true);
  //   } else {
  //     event.preventDefault();
  //     setDisplaySubmit(true);
  //     // Check if Reject Type is "Permanent", then call rejectServiceApplication
  //     if (actionData.rejectType === "Permanent") {
  //       rejectServiceApplication();
  //       return;
  //     }

  //     // const sendResponse = sendApplicationFormServiceData.map((item) => {
  //     //   return {
  //     //     schemeQuotaId: item.schemeQuotaId,
  //     //     componentType: item.schemeQuotaId,
  //     //     schemeAmount: item.subsidyAmount,
  //     //     eligibleAmount: item.calculatedEligibleAmount,
  //     //     paymentTo: item.paymentTo,
  //     //     paymentMethod: item.paymentMethod,
  //     //     dateOfPayment: item.dateOfPayment,
  //     //     referenceNo: item.referenceNo,
  //     //   };
  //     // });
  //     const sendResponse = sendApplicationFormServiceData
  //     .filter(item => item) // ensures no nulls
  //     .map((item) => {
  //       return {
  //         schemeQuotaId: item.schemeQuotaId,
  //         componentType: item.schemeQuotaId,
  //         schemeAmount: item.subsidyAmount,
  //         eligibleAmount: item.calculatedEligibleAmount,
  //         paymentTo: item.paymentTo,
  //         paymentMethod: item.paymentMethod,
  //         dateOfPayment: item.dateOfPayment,
  //         referenceNo: item.referenceNo,
  //       };
  //     });

  //     let sendPost;
  //     if (actionFarmerData[0].pushToDbt) {
  //       const sendData = sendApplicationFormServiceData.map((item) => {
  //         return {
  //           applicationFormId: item.applicationFormId,
  //           componentType: item.schemeQuotaId,
  //           schemeAmount: item.subsidyAmount,
  //           eligibleAmount: item.calculatedEligibleAmount,
  //           paymentTo: item.paymentTo,
  //           paymentMethod: item.paymentMethod,
  //           dateOfPayment: item.dateOfPayment,
  //           referenceNo: item.referenceNo,
  //           categoryId: item.categoryId,
  //           componentId: item.componentId,
  //           schemeId: item.schemeId,
  //         };
  //       });
  //       sendPost = sendData;
  //     } else if (actionFarmerData[0].directlyToFruits) {
  //       const paymentType = actionData.schemeQuotaPaymentType;
  //       const ddoCodeToSend =
  //       paymentType === "B"
  //         ? reportingOfficerDdoCode
  //         : paymentType === "K"
  //         ? reportingOfficerKhazaneRecipientId
  //         : null;

  //          if (!ddoCodeToSend) {
  //           warningAlert("Unable to determine DDO Code from payment type", "Alert!!!");
  //           return;
  //         }

  //       sendPost = {
  //         applicationList: [actionFarmerData[0]?.applicationFormId],
  //         userMasterId: localStorage.getItem("userMasterId"),
  //         paymentMode: "P",
  //         pushType: "P",
  //         // ddoCode: reportingOfficerDdoCode,
  //         ddoCode: ddoCodeToSend,
  //         sanctionNo: actionData.sanctionNo,
  //         categoryId: actionFarmerData[0]?.categoryId,
  //         componentId: actionFarmerData[0]?.componentId,
  //         schemeId: actionFarmerData[0]?.schemeId,
  //         componentType: actionFarmerData[0]?.componentType,
  //       };
  //     } else {
  //       sendPost = {
  //         description: actionData.comment,
  //         rejectedReasonId: actionData.rejectReasonWorkflowMasterId,
  //         applicationFormId: applicationFormId,
  //         workOrderNumber: actionData.workOrderNumber,
  //         sanctionOrderNumber: actionData.sanctionOrderNumber,
  //         userId: actionData.userId,
  //         stepId: actionData.stepId,
  //         eligibleAmount: actionData.eligibleAmount,
  //         pushToDBTRequestList: sendResponse,
  //       };
  //     }

  //     let apiCall;

  //     // Check if all conditions are null/false, if so, call inspection update API
  //     // if (
  //     //   !actionFarmerData[0].pushToDbt &&
  //     //   !actionFarmerData[0].sanctionOrder &&
  //     //   !actionFarmerData[0].workOrder
  //     // ) {
  //     //   apiCall = api.post(baseURLDBT + `service/inspectionUpdate`, sendPost);
  //     // } else {
  //     // First condition: If pushToDbt, sanctionOrder, and workOrder are not present, call inspectionUpdate
  //     if (
  //       !actionFarmerData[0].pushToDbt &&
  //       !actionFarmerData[0].sanctionOrder &&
  //       !actionFarmerData[0].workOrder &&
  //       !actionFarmerData[0].directlyToFruits
  //     ) {
  //       apiCall = api.post(baseURLDBT + `service/inspectionUpdate`, sendPost);
  //     } else {
  //       // Second condition: If sanctionOrder exists and approval failed, call inspectionUpdate instead of sanctionOrderUpdate
  //       if (
  //         actionFarmerData[0].sanctionOrder && // Check if sanctionOrder is true
  //         actionFarmerData[0].financialDelegation && // Check if financialDelegation is true
  //         !isSanctionOrderAllowed // Check if isSanctionOrderAllowed is false
  //         (!isSanctionOrderAllowed || actionFarmerData[0].sanctionOrderNumber)
  //       ) 
  //       {
  //         apiCall = api
  //           .post(baseURLDBT + `service/inspectionUpdate`, sendPost)
  //           .then((response) => {
  //             saveSuccess(
  //               "Please forward the request to the higher authority to initiate the generation of the sanction order and submit it to FRUITS."
  //             );
  //             clear();
  //             setValidated(false);
  //             getList();
  //           })
  //           .catch((err) => {
  //             saveError(
  //               err.response?.data?.error_description ||
  //                 "Inspection Update Failed"
  //             );
  //           });
  //       } else {
  //         if (actionFarmerData[0].workOrder) {
  //           apiCall = api.post(
  //             baseURLDBT + `service/workOrderUpdate`,
  //             sendPost
  //           );
  //         }
  //         // if (actionFarmerData[0].sanctionOrder) {
  //         //   apiCall = api.post(
  //         //     baseURLDBT + `service/sanctionOrderUpdate`,
  //         //     sendPost
  //         //   );
  //         // }
  //         if (actionFarmerData[0].sanctionOrder) {
  //           if (sendPost.pushToDBTRequestList.length === 0) {
  //             warningAlert("Please select the scheme", "Alert!!!");
  //             return;
  //           } else if (
  //             schemeQuotaListCount !== sendPost.pushToDBTRequestList.length
  //           ) {
  //             warningAlert("Select all schemes to proceed", "Alert!!!");
  //             return;
  //           }

  //           apiCall = api
  //             .post(baseURLDBT + `service/sanctionOrderUpdate`, sendPost)
  //             .then((response) => {
  //               if (response.data.applicationFormId) {
  //                 // Update state with the generated applicationId
  //                 setApplicationId(response.data.applicationFormId);
  //                 // Pass the applicationId to handleGenerateSanctionOrder
  //                 handleGenerateSanctionOrder(
  //                   response.data.applicationFormId,
  //                   schemeId
  //                 );
  //                 setDisplaySubmit(false);
  //                 getList();
  //               } else {
  //                 saveError(
  //                   "Failed to generate application ID for sanction order."
  //                 );
  //                 setDisplaySubmit(false);
  //               }
  //             })
  //             .catch((err) => {
  //               saveError(
  //                 err.response?.data?.error_description ||
  //                   "Sanction Order Update Failed"
  //               );
  //               setDisplaySubmit(false);
  //             });
  //         }

  //         if (actionFarmerData[0].directlyToFruits) {
  //           // if (sendPost.sanctionNo == 0 || !sendPost.sanctionNo) {
  //           //   warningAlert("Please Enter The Sanction Number", "Alert!!!");
  //           //   return;
  //           // }
  //           apiCall = api
  //             .post(
  //               baseURLDBT +
  //                 `applicationTransaction/saveApplicationTransaction`,
  //               sendPost
  //             )
  //             .then((response) => {
  //               if (response.data.content.errorCode) {
  //                 saveError(response.data.content.error_description);
  //                 setDisplaySubmit(false);
  //               } else {
  //                 pushedSuccess(
  //                   checkFileDetails.beneficiaryId,
  //                   checkFileDetails.farmerRegNo
  //                 );
  //                 setDisplaySubmit(false);
  //                 getList();
  //               }
  //             })
  //             .catch((err) => {
  //               // For testing purpose Uncomment saveError and delete pushedSuccess
  //               saveError(
  //                 err.response?.data?.error_description ||
  //                   "Sanction Order Update Failed"
  //               );
  //               setDisplaySubmit(false);
  //               // pushedSuccess(checkFileDetails.beneficiaryId,checkFileDetails.farmerRegNo);
  //             });
  //         }
  //       }
  //       if (actionFarmerData[0].pushToDbt) {
  //         apiCall = api.post(baseURLDBT + `service/pushToDBT`, sendPost);
  //       }
  //     }

  //     if (apiCall) {
  //       apiCall
  //         .then((response) => {
  //           if (response.data.errorCode === -1) {
  //             saveError(response.data.errorMessages[0]);
  //           } else if (response.data.error) {
  //             saveError(response.data.error_description);
  //           } else {
  //             // Generate the acknowledgment after a successful work order update
  //             // if (actionFarmerData[0].workOrder) {
  //             //   generateWorkOrderAcknowledgment(applicationFormId,schemeId);
  //             // }
  //             // if (
  //             //   actionFarmerData[0].workOrder &&
  //             //   actionFarmerData[0].workOrderForScheme === "PDMC"
  //             // ) {
  //             //   generateWorkOrderAcknowledgment(applicationFormId, schemeId); // Pass schemeId to API
  //             // }
  //             if (actionFarmerData[0].workOrder) {
  //               if (
  //                 actionFarmerData[0].workOrderForScheme === "PDMC" ||
  //                 actionFarmerData[0].workOrderForScheme === "PMKSY"
  //               ) {
  //                 generateWorkOrderAcknowledgment(
  //                   applicationFormId,
  //                   workOrderSchemeId
  //                 );
  //               } else if (
  //                 actionFarmerData[0].workOrderForScheme ===
  //                   "Silk Samagra State" ||
  //                 actionFarmerData[0].workOrderForScheme ===
  //                   "Silk Samagra Central"
  //               ) {
  //                 generateWorkOrderAcknowledgmentRH(
  //                   applicationFormId,
  //                   workOrderSchemeId
  //                 );
  //               }
  //             }

  //             saveSuccess();
  //             getList();
  //             clear();
  //             setValidated(false);
  //           }
  //         })
  //         .catch((err) => {
  //           if (
  //             err.response &&
  //             err.response.data &&
  //             err.response.data.validationErrors
  //           ) {
  //             if (Object.keys(err.response.data.validationErrors).length > 0) {
  //               saveError(err.response.data.validationErrors);
  //             }
  //           }
  //         });
  //     }

  //     setValidated(true);
  //   }
  // };
  const [canSubmit, setCanSubmit] = useState(true);

   const isUserValid = React.useMemo(() => {
  return actionData.userId !== "" && actionData.userId !== null && actionData.userId !== undefined;
}, [actionData.userId]);


  const showDefaultUserField = !allowAnyUser;

  const postActionData = (event) => {
  const form = event.currentTarget;


  if (form.checkValidity() === false) {
    event.preventDefault();
    event.stopPropagation();
    setValidated(true);
  } else {
    event.preventDefault();

    const localStorageUserId = localStorage.getItem("userMasterId");
    if (!localStorageUserId || localStorageUserId === "null") {
      Swal.fire({
        icon: "warning",
        title: "Please Select User Master",
        text: "Please Select User Master and save",
        confirmButtonColor: "#1e67a8",
      });
      return;
    }

    if (allowAnyUser && !isUserValid) {
      Swal.fire({
        icon: "warning",
        title: "Please Select User Master",
        text: "Please Select User Master and save",
        confirmButtonColor: "#1e67a8",
      });
      return;
    }

    setDisplaySubmit(true);

    const missingOfficer = pushToDBTListData.some((row, index) => {
    if (schemeDataListIds.includes(index)) {
      return !row.userId || row.userId === "";
    }
    return false;
  });

  if (missingOfficer) {
    SwalStyled.fire({
      icon: "warning",
      title: "Drawing Officer Required",
      text: "Please select Drawing Officer for all selected schemes before submitting!"
    });

    setDisplaySubmit(false);
    return; // Stop further execution
  }

    // Check if Reject Type is "Permanent", then call rejectServiceApplication
    if (actionData.rejectType === "Permanent") {
      rejectServiceApplication();
      return;
    }

    // Prepare common pushToDBTRequestList
    // const sendResponse = sendApplicationFormServiceData
    //   .filter(item => item) // ensures no nulls
    //   .map((item, index) => {
    //     return {
    //       schemeQuotaId: item.schemeQuotaId,
    //       componentType: item.schemeQuotaId,
    //       schemeAmount: item.subsidyAmount,
    //       eligibleAmount: item.calculatedEligibleAmount,
    //       paymentTo: item.paymentTo,
    //       paymentMethod: item.paymentMethod,
    //       dateOfPayment: item.dateOfPayment,
    //       referenceNo: item.referenceNo,
    //       userId: pushToDBTListData[index]?.userId || "",
    //       schemeQuotaType: item.schemeQuotaType,
    //       shareInPercentage: item.shareInPercentage,
    //     };
    //   });

    const selectedRows = pushToDBTListData.filter((_, index) =>
        schemeDataListIds.includes(index)
      );

      const sendResponse = selectedRows.map((item) => ({
        schemeQuotaId: item.schemeQuotaId,
        componentType: item.schemeQuotaId,
        schemeAmount: item.subsidyAmount,
        eligibleAmount: item.calculatedEligibleAmount,
        paymentTo: item.paymentTo,
        paymentMethod: item.paymentMethod,
        dateOfPayment: item.dateOfPayment,
        referenceNo: item.referenceNo,
        userId: item.userId || "",
        schemeQuotaType: item.schemeQuotaType,
        shareInPercentage: item.shareInPercentage,
      }));
    let sendPost;

    if (actionFarmerData[0].pushToDbt) {
      const sendData = sendApplicationFormServiceData.map((item) => {
        return {
          applicationFormId: item.applicationFormId,
          componentType: item.schemeQuotaId,
          schemeAmount: item.subsidyAmount,
          eligibleAmount: item.calculatedEligibleAmount,
          paymentTo: item.paymentTo,
          paymentMethod: item.paymentMethod,
          dateOfPayment: item.dateOfPayment,
          referenceNo: item.referenceNo,
          categoryId: item.categoryId,
          componentId: item.componentId,
          schemeId: item.schemeId,
        };
      });
      sendPost = sendData;
    } else if (actionFarmerData[0].directlyToFruits && !actionFarmerData[0].armFlow) {
      const paymentType = actionData.schemeQuotaPaymentType;
      const ddoCodeToSend =
        paymentType === "B"
          ? reportingOfficerDdoCode
          : paymentType === "K"
          ? reportingOfficerKhazaneRecipientId
          : null;

      if (!ddoCodeToSend) {
        warningAlert("Unable to determine DDO Code from payment type", "Alert!!!");
        return;
      }

      sendPost = {
        applicationList: [actionFarmerData[0]?.applicationFormId],
        userMasterId: localStorage.getItem("userMasterId"),
        paymentMode: "P",
        pushType: "P",
        ddoCode: ddoCodeToSend,
        sanctionNo: actionData.sanctionNo,
        proposalDate: actionData.proposalDate,
        userId: actionData.userId,
        // userId: selectedUserId,
        stepId: actionData.stepId,
        selectionLetterDate: actionData.selectionLetterDate,
        rejectedReasonId: actionData.rejectReasonWorkflowMasterId,
        description: actionData.comment,
        empanelledVendorApprovedBy: actionData.empanelledVendorApprovedBy,
        letterNo: actionData.letterNo,
        empanelledVendorDate: actionData.empanelledVendorDate,
        categoryId: actionFarmerData[0]?.categoryId,
        componentId: actionFarmerData[0]?.componentId,
        schemeId: actionFarmerData[0]?.schemeId,
        componentType: actionFarmerData[0]?.componentType,
      };
    } else {
      sendPost = {
        proposalDate: actionData.proposalDate,
        selectionLetterDate: actionData.selectionLetterDate,
        description: actionData.comment,
        rejectedReasonId: actionData.rejectReasonWorkflowMasterId,
        applicationFormId: applicationFormId,
        workOrderNumber: actionData.workOrderNumber,
        sanctionOrderNumber: actionData.sanctionOrderNumber,
        userId: actionData.userId,
        stepId: actionData.stepId,
        sanctionNo: actionData.sanctionNo,
        eligibleAmount: actionData.eligibleAmount,
        empanelledVendorApprovedBy: actionData.empanelledVendorApprovedBy,
        letterNo: actionData.letterNo,
        empanelledVendorDate: actionData.empanelledVendorDate,
        pushToDBTRequestList: sendResponse,
      };
    }

    let apiCall;

    // Case 1: inspectionUpdate (no pushToDbt, no sanctionOrder, no workOrder, no directlyToFruits)
    // ARM stages with arm_flow=true bypass the directlyToFruits block and use inspectionUpdate
    if (
      !actionFarmerData[0].pushToDbt &&
      !actionFarmerData[0].sanctionOrder &&
      !actionFarmerData[0].workOrder &&
      (!actionFarmerData[0].directlyToFruits || actionFarmerData[0].armFlow)
    ) {
      apiCall = api.post(baseURLDBT + `service/inspectionUpdate`, sendPost);
    } else {
      // Case 2: workOrder update
      // if (actionFarmerData[0].workOrder) {
      //   apiCall = api.post(baseURLDBT + `service/workOrderUpdate`, sendPost);
      // }
      if (actionFarmerData[0]?.workOrder) {

        if (!actionFarmerData[0]?.financialDelegation) {
          // financialDelegation false → always WorkOrder API
          apiCall = api.post(baseURLDBT + `service/workOrderUpdate`, sendPost);

        } else if (actionFarmerData[0]?.financialDelegation && isSanctionOrderAllowed) {
          // financialDelegation true and allowed
          apiCall = api.post(baseURLDBT + `service/workOrderUpdate`, sendPost);

        } else {
          // financialDelegation true but not allowed
          apiCall = api.post(baseURLDBT + `service/inspectionUpdate`, sendPost);
        }

      }

      // Case 3: sanctionOrder update 
      // if (actionFarmerData[0].sanctionOrder) {
      //   if (sendPost.pushToDBTRequestList.length === 0) {
      //     warningAlert("Please select the scheme", "Alert!!!");
      //     setDisplaySubmit(false);
      //     return;
      //   } else if (
      //     schemeQuotaListCount !== sendPost.pushToDBTRequestList.length
      //   ) {
      //     warningAlert("Select all schemes to proceed", "Alert!!!");
      //     setDisplaySubmit(false);
      //     return;
      //   }

      // if (
      //   actionFarmerData[0]?.sanctionOrder &&
      //   actionFarmerData[0]?.financialDelegation &&
      //   isSanctionOrderAllowed
      // ) {
      //   if (sendPost.pushToDBTRequestList.length === 0) {
      //     warningAlert("Please select the scheme", "Alert!!!");
      //     setDisplaySubmit(false);
      //     return;
      //   } else if (
      //     schemeQuotaListCount !== sendPost.pushToDBTRequestList.length
      //   ) {
      //     warningAlert("Select all schemes to proceed", "Alert!!!");
      //     setDisplaySubmit(false);
      //     return;
      //   // }
      //   }

        
      //   apiCall = api
      //     .post(baseURLDBT + `service/sanctionOrderUpdate`, sendPost)
      //     .then((response) => {
      //       if (response.data.applicationFormId) {
      //         setApplicationId(response.data.applicationFormId);
      //         handleGenerateSanctionOrder(
      //           response.data.applicationFormId,
      //           schemeId
      //         );
      //         setDisplaySubmit(false);
      //         getList();
      //         handleCloseModal();
      //       } else {
      //         saveError("Failed to generate application ID for sanction order.");
      //         setDisplaySubmit(false);
      //       }
      //     })
      //     .catch((err) => {
      //       saveError(
      //         err.response?.data?.error_description ||
      //           "Sanction Order Update Failed"
      //       );
      //       setDisplaySubmit(false);
      //     });
      // }

      // Case 3: sanctionOrder update
    if (actionFarmerData[0]?.sanctionOrder) {
      if (actionFarmerData[0]?.financialDelegation && isSanctionOrderAllowed) {
        // Only call sanctionOrderUpdate if financialDelegation && isSanctionOrderAllowed
        if (sendPost.pushToDBTRequestList.length === 0) {
          warningAlert("Please select the scheme", "Alert!!!");
          setDisplaySubmit(false);
          return;
        } else if (schemeQuotaListCount !== sendPost.pushToDBTRequestList.length) {
          warningAlert("Select all schemes to proceed", "Alert!!!");
          setDisplaySubmit(false);
          return;
        }

        apiCall = api
          .post(baseURLDBT + `service/sanctionOrderUpdate`, sendPost)
          .then((response) => {
            if (response.data.applicationFormId) {
              const applicationFormIds =
              response.data.applicationFormResponseList?.map(
                (item) => item.applicationFormId
              ) || [];
              setApplicationId(response.data.applicationFormId);
              // For ARM: getArmSanctionDetails queries sc_application_form_service by its PK.
              // response.data.applicationFormId is the sc_application_form row PK (wrong for ARM).
              // Use applicationFormId state (sc_application_form_service PK) for ARM instead.
              const sanctionFormId =
                actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit"
                  ? applicationFormId
                  : response.data.applicationFormId;
              handleGenerateSanctionOrder(
                sanctionFormId,
                schemeId,
                actionFarmerData[0]?.subSchemeId,
                actionFarmerData[0]?.categoryId,
                applicationFormIds
              );
              setDisplaySubmit(false);
              getList();
              handleCloseModal();
            } else {
              saveError("Failed to generate application ID for sanction order.");
              setDisplaySubmit(false);
            }
          })
          .catch((err) => {
            saveError(
              err.response?.data?.error_description || "Sanction Order Update Failed"
            );
            setDisplaySubmit(false);
          });
      } else {
        // financialDelegation false or isSanctionOrderAllowed false → fallback to inspectionUpdate
        apiCall = api.post(baseURLDBT + `service/inspectionUpdate`, sendPost);
      }
    }


      // Case 4: directly to fruits (skip for ARM — sanction order is Case 3)
      if (actionFarmerData[0].directlyToFruits &&
          actionFarmerData[0].workOrderForScheme !== "Automatic Reeling Machine Unit") {
        apiCall = api
          .post(
            baseURLDBT + `applicationTransaction/saveApplicationTransactionForRH`,
            sendPost
          )
          .then((response) => {
            if (response.data.content.errorCode) {
              saveError(response.data.content.error_description);
              setDisplaySubmit(false);
            } else {
              // pushedSuccess(
              //   checkFileDetails.beneficiaryId,
              //   checkFileDetails.farmerRegNo
              // );
              const firstRecord = Array.isArray(checkFileDetails) 
                  ? checkFileDetails[0] 
                  : checkFileDetails;

                pushedSuccess(
                  firstRecord?.beneficiaryId,
                  firstRecord?.farmerRegNo
                );
              setDisplaySubmit(false);
              getList();
              handleCloseModal();
            }
          })
          .catch((err) => {
            saveError(
              err.response?.data?.error_description ||
                "Sanction Order Update Failed"
            );
            setDisplaySubmit(false);
          });
      }

      // Case 5: pushToDbt (skip for ARM)
      if (actionFarmerData[0].pushToDbt &&
          actionFarmerData[0].workOrderForScheme !== "Automatic Reeling Machine Unit") {
        apiCall = api.post(baseURLDBT + `service/pushToDBT`, sendPost);
      }
    }

    if (apiCall) {
      apiCall
        .then((response) => {
          if (response.data.errorCode === -1) {
            saveError(response.data.errorMessages[0]);
          } else if (response.data.error) {
            saveError(response.data.error_description);
          } else {
            // Work order acknowledgment
          //  if (actionFarmerData[0].workOrder) {
          //     callWorkOrderAcknowledgment(
          //       actionFarmerData[0].workOrderForScheme,
          //       applicationFormId,
          //       workOrderSchemeId,
          //       actionFarmerData[0]?.subSchemeId,
          //       actionFarmerData[0]?.categoryId
          //     );
          //   }
          if (actionFarmerData[0]?.workOrder) {

              if (!actionFarmerData[0]?.financialDelegation || isSanctionOrderAllowed) {

                callWorkOrderAcknowledgment(
                  actionFarmerData[0].workOrderForScheme,
                  applicationFormId,
                  workOrderSchemeId,
                  actionFarmerData[0]?.subSchemeId,
                  actionFarmerData[0]?.categoryId
                );

              }

            }

            // ARM stage-specific data entry (only for Automatic Reeling Machine Unit)
            if (
              actionFarmerData[0]?.armStageConfig &&
              actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit"
            ) {
              if (actionFarmerData[0].armStageConfig === "ESCROW_BANK") {
                // Save inline escrow bank fields
                const params = new URLSearchParams({ applicationFormId });
                Object.entries(escrowBankData).forEach(([k, v]) => { if (v) params.append(k, v); });
                api.post(baseURLDBT + `service/updateEscrowBankDetails?${params.toString()}`)
                  .catch((err) => console.error("Escrow bank save failed:", err));
              } else if (actionFarmerData[0].armStageConfig === "PROFORMA_INVOICE") {
                // Save proforma invoice vendor details + per-component rows
                const _missingQtyComponent = proformaComponents.find(
                  (c) => c.invoiceQty === "" || c.invoiceQty === null || c.invoiceQty === undefined || isNaN(parseFloat(c.invoiceQty)) || parseFloat(c.invoiceQty) <= 0
                );
                if (_missingQtyComponent) {
                  Swal.fire({
                    icon: "warning",
                    title: "Quantity Required",
                    text: `Please enter the tax invoice Qty for "${_missingQtyComponent.componentName}" (and any other blank rows) before saving.`,
                    confirmButtonColor: "#1e67a8",
                  });
                  return;
                }
                const _isIbr = (name) => (name || "").toLowerCase().includes("ibr boiler");
                const _totalEligible = proformaComponents.reduce(
                  (s, r) => s + (parseFloat(r.eligibleAmount) || 0), 0
                );
                api.post(
                  baseURLDBT + `armProformaInvoice/save`,
                  {
                    scApplicationFormId: applicationFormId,
                    totalEligibleAmount: _totalEligible,
                    vendor1Name:        proformaVendor1.vendorName,
                    vendor1Address:     proformaVendor1.vendorAddress,
                    vendor1MfrAddress:  proformaVendor1.mfrAddress,
                    vendor1BankName:    proformaVendor1.bankName,
                    vendor1BankAddress: proformaVendor1.bankAddress,
                    vendor1AccountNo:   proformaVendor1.accountNo,
                    vendor1MicrCode:    proformaVendor1.micrCode,
                    vendor1InvoiceNo:   proformaVendor1.invoiceNo,
                    vendor1InvoiceDate: proformaVendor1.invoiceDate || null,
                    vendor2Name:        proformaVendor2.vendorName,
                    vendor2Address:     proformaVendor2.vendorAddress,
                    vendor2MfrAddress:  proformaVendor2.mfrAddress,
                    vendor2BankName:    proformaVendor2.bankName,
                    vendor2BankAddress: proformaVendor2.bankAddress,
                    vendor2AccountNo:   proformaVendor2.accountNo,
                    vendor2MicrCode:    proformaVendor2.micrCode,
                    vendor2InvoiceNo:   proformaVendor2.invoiceNo,
                    vendor2InvoiceDate: proformaVendor2.invoiceDate || null,
                    components: proformaComponents.map((c) => ({
                      armCalculationId:  c.armCalculationId,
                      componentName:     c.componentName,
                      isIbrBoiler:       _isIbr(c.componentName),
                      guidelineQty:      parseFloat(c.guidelineQty)      || 0,
                      guidelineUnitRate: parseFloat(c.guidelineUnitRate) || 0,
                      guidelineTotal:    parseFloat(c.guidelineTotal)    || 0,
                      invoiceQty:        parseFloat(c.invoiceQty)        || 0,
                      invoiceUnitRate:   parseFloat(c.invoiceUnitRate)   || 0,
                      invoiceTotal:      parseFloat(c.invoiceTotal)      || 0,
                      eligibleAmount:    parseFloat(c.eligibleAmount)    || 0,
                    })),
                  }
                ).catch((err) => console.error("Proforma invoice save failed:", err));
              } else if (actionFarmerData[0].armStageConfig === "ARM User Master") {
                if (actionData.userId && actionData.stepId) {
                  const params = new URLSearchParams({
                    applicationFormId,
                    userMasterId: actionData.userId,
                    approvalStageId: actionData.stepId,
                  });
                  api.post(baseURLDBT + `service/saveArmUserMasterForApplication?${params.toString()}`)
                    .catch((err) => console.error("ARM User Master save failed:", err));
                }
              } else {
                handleArmStageAction(
                  actionFarmerData[0].armStageConfig,
                  applicationFormId,
                  workOrderSchemeId,
                  actionFarmerData[0]?.subSchemeId,
                  actionFarmerData[0]?.categoryId
                );
              }
            }

            // Auto-generate Advance Payment Letter on submit if flag is set
            if (
              actionFarmerData[0]?.advancePaymentLetter === true &&
              actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit"
            ) {
              api.post(
                baseURLReport + "arm-advance-payment",
                {
                  applicationFormId,
                  schemeId: workOrderSchemeId,
                  subSchemeId: actionFarmerData[0]?.subSchemeId,
                  categoryId: actionFarmerData[0]?.categoryId,
                },
                { responseType: "blob" }
              )
                .then((res) => {
                  const file = new Blob([res.data], { type: "application/pdf" });
                  window.open(URL.createObjectURL(file));
                })
                .catch((err) => console.error("ARM Advance Payment letter generation failed:", err));
            }

            // Save CSTRI details + auto-generate First Release Letter on submit if flag is set
            if (
              actionFarmerData[0]?.firstReleaseLetter === true &&
              actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit"
            ) {
              const firstParams = new URLSearchParams({ applicationFormId, releaseType: "FIRST" });
              if (cstriFirstLetterNo)   firstParams.append("cstriLetterNo",   cstriFirstLetterNo);
              if (cstriFirstLetterDate) firstParams.append("cstriLetterDate", cstriFirstLetterDate);
              api.post(baseURLDBT + `service/updateCstriDetails?${firstParams.toString()}`)
                .then(() => {
                  api.post(
                    baseURLReport + "arm-first-release",
                    {
                      applicationFormId,
                      schemeId: workOrderSchemeId,
                      subSchemeId: actionFarmerData[0]?.subSchemeId,
                      categoryId: actionFarmerData[0]?.categoryId,
                    },
                    { responseType: "blob" }
                  ).then((res) => {
                    const file = new Blob([res.data], { type: "application/pdf" });
                    window.open(URL.createObjectURL(file));
                  }).catch((err) => console.error("ARM First Release letter generation failed:", err));
                })
                .catch((err) => console.error("CSTRI First Release save failed:", err));
            }

            // Save CSTRI details + auto-generate Final Release Letter on submit if flag is set
            if (
              actionFarmerData[0]?.finalReleaseLetter === true &&
              actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit"
            ) {
              const finalParams = new URLSearchParams({ applicationFormId, releaseType: "FINAL" });
              if (cstriFinalLetterNo)   finalParams.append("cstriLetterNo",   cstriFinalLetterNo);
              if (cstriFinalLetterDate) finalParams.append("cstriLetterDate", cstriFinalLetterDate);
              api.post(baseURLDBT + `service/updateCstriDetails?${finalParams.toString()}`)
                .then(() => {
                  api.post(
                    baseURLReport + "arm-final-release",
                    {
                      applicationFormId,
                      schemeId: workOrderSchemeId,
                      subSchemeId: actionFarmerData[0]?.subSchemeId,
                      categoryId: actionFarmerData[0]?.categoryId,
                    },
                    { responseType: "blob" }
                  ).then((res) => {
                    const file = new Blob([res.data], { type: "application/pdf" });
                    window.open(URL.createObjectURL(file));
                  }).catch((err) => console.error("ARM Final Release letter generation failed:", err));
                })
                .catch((err) => console.error("CSTRI Final Release save failed:", err));
            }

            saveSuccess();
            getList();
            handleCloseModal();
            clear();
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
    }

    setValidated(true);
  }
};


  // const viewModal = async (e) => {
  //   if (!!actionFarmerData[0]?.applicationFormId) {
  //     await getCheckFileDetails(
  //       actionFarmerData[0]?.applicationFormId,
  //       reportingOfficerDdoCode
  //     );
  //   } else {
  //     SwalStyled.fire({
  //       title: "Action Required!",
  //       text: `Please Save the Data from "Push to DBT" Block and then try to view the details.`,
  //       icon: "warning",
  //       confirmButtonText: "OK",
  //     });
  //   }
  // };
  const viewModal = async (e) => {
  if (!!actionFarmerData[0]?.applicationFormId) {
    // Determine ddoCode based on schemeQuotaPaymentType
    const paymentType = actionData.schemeQuotaPaymentType;

    const ddoCodeToSend =
      paymentType === "B"
        ? reportingOfficerDdoCode
        : paymentType === "K"
        ? reportingOfficerKhazaneRecipientId
        : null;

    if (!ddoCodeToSend) {
      SwalStyled.fire({
        title: "Missing DDO Code",
        text: "Unable to determine the DDO Code based on Scheme Quota Payment Type.",
        icon: "warning",
        confirmButtonText: "OK",
      });
      return;
    }

    await getCheckFileDetails(
      actionFarmerData[0]?.applicationFormId,
      ddoCodeToSend
    );
  } else {
    SwalStyled.fire({
      title: "Action Required!",
      text: `Please Save the Data from "Push to DBT" Block and then try to view the details.`,
      icon: "warning",
      confirmButtonText: "OK",
    });
  }
};


  const getUserMastersList = (_id) => {
    api
      .get(baseURL + `userMaster/get-join/${_id}`)
      .then((response) => {
        if (response.data) {
          setReportingOfficerDdoCode(response.data.content.ddoCode);
          setReportingOfficerKhazaneRecipientId(response.data.content.khazaneRecipientId);
          // setData(prev=>({...prev,
          //   reportFirstName:response.data.content.firstName
          // }));
          setValidated(false);
        }
      })
      .catch((err) => {
        setValidated(false);
      });
  };

  const startThirtySecondHold = () => {
  clearTimeout(timeoutIdRef.current);

  timeoutIdRef.current = setTimeout(() => {
    setDisplaySubmit(false);   // ENABLE Submit
  }, 30000); // 30 seconds
};


  const [checkFileDetails, setCheckFileDetails] = useState({});
  const getCheckFileDetails = (appId, ddoCode) => {
    if (
      !actionData.sanctionNo ||
      actionData.sanctionNo === "0" ||
      actionData.sanctionNo === 0
    ) {
      warningAlert("Please Enter The Sanction Number", "Alert!!!");
      return;
    }

    const recordData = actionFarmerData[0];

    api
      .post(baseURLDBT + `service/checkXmlFileDetails`, {
        applicationFormId: appId,
        userMasterId: localStorage.getItem("userMasterId"),
        paymentMode: "P",
        pushType: "P",
        ddoCode,
        categoryId: recordData.categoryId,
        componentId: recordData.componentId,
        schemeId: recordData.schemeId,
        componentType: recordData.componentType,
      })
      .then((response) => {
        if (response.data) {
          setCheckFileDetails(response.data);
        }
        setShowModal6(true);
        if (directlyToFruits && allowDbtPush) {
          thirtyMinHold();
        }
      })
      .catch((err) => {
        // setApprovalStageAfterNextStepListData([]);
        setCheckFileDetails([]);
        // alert(err.response.data.errorMessages[0].message[0].message);
      });
  };

  const saveRejectSuccess = (message) => {
    SwalStyled.fire({
      icon: "success",
      title: "Rejected successfully",
      text: message,
    }).then(() => {
    // Refresh entire page AFTER clicking OK
    window.location.reload();
  });
  };
  const saveAssignSuccess = (message) => {
    SwalStyled.fire({
      icon: "success",
      title: "Assigned successfully",
      text: message,
    }).then(() => {
    // Refresh entire page AFTER clicking OK
    window.location.reload();
  });
  };

  const saveSuccess = (message) => {
    SwalStyled.fire({
      icon: "success",
      title: "Saved successfully",
      text: message,
    }).then(() => {
    // Refresh entire page AFTER clicking OK
    window.location.reload();
  });
  };
  const saveError = (message) => {
    let errorMessage;
    if (typeof message === "object") {
      errorMessage = Object.values(message).join("<br>");
    } else {
      errorMessage = message;
    }
    SwalStyled.fire({
      icon: "error",
      // title: "Save attempt was not successful",
      html: errorMessage,
    });
  };

  // const pushedSuccess = (b, f) => {
  //   SwalStyled.fire({
  //     icon: "success",
  //     title: "Pushed successfully",
  //     text: `Beneficiary Id is ${b} and Fruits Id is ${f}`,
  //   });
  //   handleCloseModal();
  //   getList();
  //   window.location.reload(); 
  // };
  const pushedSuccess = (b, f) => {
    SwalStyled.fire({
      icon: "success",
      title: "Pushed successfully",
      text: `Beneficiary Id is ${b} and Fruits Id is ${f}`,
    }).then((result) => {
      if (result.isConfirmed) {
        handleCloseModal();
        getList();
        window.location.reload();
      }
    });
  };

  const warningAlert = (message, title) => {
    SwalStyled.fire({
      icon: "warning",
      title: title,
      text: message,
    });
  };

  const clear = () => {
    setActionData({
      applicationFormId: "",
      workOrderNumber: "",
      sanctionOrderNumber: "",
      lat: "",
      lon: "",
      description: "",
      rejectedReasonId: "",
      rejectedReasonWorkFlowMasterId: "",
      rejectType: "",
      comment: "",
      userId: "",
      stepId: "",
      paymentTo: "",
      paymentMethod: "",
      dateOfPayment: "",
      referenceNo: "",
      subsidyAmount: "",
    });
    setApplicationFormId(null);
    // Add other states that need to be reset
  };

  const [viewDetailsData, setViewDetailsData] = useState({
    applicationDetails: [],
    landDetails: [],
    applicationTransactionDetails: [],
    documents: [],
    workflowDetails: [],
  });

  const handleView = (_id) => {
    api
      .post(baseURLDBT + `service/viewServiceApplicationDetails`, {
        applicationFormId: _id,
      })
      .then((response) => {
        const content = response.data.content[0];

        if (content.applicationDetailsResponses.length <= 0) {
          saveError("No Details Found!!!");
        } else {
          handleShowModal2();
          const appDetails = content.applicationDetailsResponses[0];
          setViewDetailsData({
            applicationDetails: content.applicationDetailsResponses,
            landDetails: content.landDetailsResponses,
            applicationTransactionDetails:content.applicationTransactionResponses,
            // documents: content.documentsResponses,
            documents: content.documentsResponses || [],
            workflowDetails: content.workFlowDetailsResponses,

          applicationFormId: _id, // coming from state set earlier
          workOrderSchemeId: appDetails.schemeId,
          workOrderNumber: appDetails.workOrderNumber || "",
          workOrderForScheme: appDetails.workOrderForScheme,
          // sanctionOrderNumber: sanctionOrderNumber,
          // sanctionOrderForScheme: sanctionOrderForScheme,
          subSchemeId: subSchemeId,  // ✅ add this
          categoryId: categoryId,
          });
        }
      })
      .catch((err) => {
        // saveError(err.response.data.validationErrors);
      });
  };

  // useEffect(() => {
  //   getList();
  // }, []);

  const _btnBase = { border: "none", borderRadius: "5px", padding: "5px 11px", fontWeight: "600", fontSize: "11.5px", cursor: "pointer", whiteSpace: "nowrap" };

  const thStyle = { padding: "8px 10px", border: "none", borderBottom: "2px solid #b8d4ee", fontWeight: 700, fontSize: "11px", whiteSpace: "nowrap", letterSpacing: "0.4px", textTransform: "uppercase" };
  const tdStyle = { padding: "8px 10px", border: "none", borderBottom: "1px solid #eef2f8", fontSize: "12.5px", verticalAlign: "middle" };
  const vendorSectionHeader = (label, icon) => (
    <div style={{
      display: "flex", alignItems: "center", gap: "10px",
      background: "linear-gradient(90deg, #dbeafe 0%, #f0f6ff 100%)",
      borderLeft: "4px solid #2563eb", borderRadius: "0 8px 8px 0",
      padding: "9px 16px", marginBottom: "16px", marginTop: "4px",
      fontWeight: 700, color: "#1e3a6e", fontSize: "13px", letterSpacing: "0.3px",
    }}>{icon} {label}</div>
  );

  const ApplicationDataColumns = [
    {
      name: "Fruits Id",
      selector: (row) => row.fruitsId,
      cell: (row) => <span style={{ fontSize: "12px", color: "#374151", fontFamily: "monospace" }}>{row.fruitsId}</span>,
      sortable: true,
      hide: "md",
      width: "140px",
    },
    {
      name: "Name",
      selector: (row) => row.farmerFirstName,
      cell: (row) => <span style={{ fontWeight: "600", color: "#1a3c6e" }}>{row.farmerFirstName}</span>,
      sortable: true,
      hide: "md",
      wrap: true,
    },
    {
      name: "Mobile",
      selector: (row) => row.mobileNumber,
      cell: (row) => <span style={{ color: "#374151" }}>{row.mobileNumber}</span>,
      sortable: true,
      hide: "md",
      width: "118px",
    },
    {
      name: "Scheme Amt",
      selector: (row) => row.schemeAmount,
      cell: (row) => (
        <span style={{ color: "#0d7a4f", fontWeight: "600" }}>
          ₹ {row.schemeAmount ? Number(row.schemeAmount).toLocaleString("en-IN") : "—"}
        </span>
      ),
      sortable: true,
      hide: "md",
      width: "110px",
    },
    {
      name: "Eligible Amt",
      selector: (row) => row.eligibleAmount,
      cell: (row) => (
        <span style={{ color: "#1a5fa8", fontWeight: "600" }}>
          ₹ {row.eligibleAmount ? Number(row.eligibleAmount).toLocaleString("en-IN") : "—"}
        </span>
      ),
      sortable: true,
      hide: "md",
      width: "110px",
    },
    {
      name: "Scheme",
      selector: (row) => row.schemeName,
      cell: (row) => (
        <span style={{
          background: "#eef3fb", color: "#1a3c6e", borderRadius: "4px",
          padding: "3px 7px", fontSize: "11.5px", fontWeight: "600",
        }}>
          {row.schemeName}
        </span>
      ),
      sortable: true,
      hide: "md",
      wrap: true,
    },
    {
      name: "Sub Scheme",
      selector: (row) => row.subSchemeName,
      cell: (row) => <span style={{ fontSize: "12px", color: "#374151" }}>{row.subSchemeName}</span>,
      sortable: true,
      hide: "md",
      wrap: true,
    },
    reconciliationColumn(reconciliationFlags, t),
    {
      name: "Component",
      selector: (row) => row.componentName,
      cell: (row) => <span style={{ fontSize: "12px", color: "#374151" }}>{row.componentName}</span>,
      sortable: true,
      hide: "md",
      wrap: true,
    },
    {
      name: "Component Type",
      selector: (row) => row.componentTypeName,
      cell: (row) => <span style={{ fontSize: "12px", color: "#374151" }}>{row.componentTypeName}</span>,
      sortable: true,
      hide: "md",
      wrap: true,
    },
    {
      name: "Action",
      cell: (row) => (
        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", padding: "4px 0" }}>
          <button
            style={{ ..._btnBase, background: "#6366f1", color: "#fff" }}
            onClick={() => handleShowModal4(row)}
          >
            Re-Assign
          </button>
          <button
            style={{ ..._btnBase, background: "#1a5fa8", color: "#fff" }}
            onClick={() => checkToShowModal(row.fruitsId, row.schemeId, row.applicationFormId, row.componentType)}
          >
            Action
          </button>
          <button
            style={{ ..._btnBase, background: "#0d7a4f", color: "#fff" }}
            onClick={() => handleView(row.applicationDocumentId)}
          >
            View
          </button>
          {row.inspection && (
            <button
              style={{
                ..._btnBase,
                background: ksrsacFlags[row.applicationDocumentId]?.ksrsacStatus === "MISMATCH"
                  || ksrsacFlags[row.applicationDocumentId]?.geoOpenFlags > 0 ? "#c43257" : "#b45309",
                color: "#fff",
              }}
              onClick={() => navigateTo(`/seriui/pre-inspection-photos/${row.applicationDocumentId}`)}
              title={
                ksrsacFlags[row.applicationDocumentId]?.geoOpenFlags > 0
                  ? t("Post-inspection location is outside the survey boundary - awaiting senior review")
                  : ksrsacFlags[row.applicationDocumentId]?.ksrsacStatus === "MISMATCH"
                    ? t("KSRSAC: a photo location does not match the survey parcel")
                    : t("Inspection corner, centre and location photos")
              }
            >
              📷 {t("Photos")}
              {ksrsacFlags[row.applicationDocumentId]?.ksrsacStatus === "MISMATCH" ? " · KSRSAC ⚠" : ""}
              {ksrsacFlags[row.applicationDocumentId]?.geoOpenFlags > 0 ? ` · ${t("Location")} ⚠` : ""}
            </button>
          )}
        </div>
      ),
      sortable: false,
      hide: "md",
      width: "210px",
    },
  ];

  const customStyles = {
    table: {
      style: {
        borderRadius: "0 0 10px 10px",
        overflow: "hidden",
      },
    },
    rows: {
      style: {
        minHeight: "48px",
        fontSize: "13px",
        color: "#374151",
        borderBottomColor: "#e5eef8",
        "&:nth-of-type(odd)": { backgroundColor: "#f7faff" },
        "&:hover": { backgroundColor: "#e8f2ff !important", transition: "background 0.15s" },
      },
    },
    headCells: {
      style: {
        background: "linear-gradient(135deg, #1a5fa8 0%, #0d4f8a 100%)",
        color: "#fff",
        fontSize: "12.5px",
        fontWeight: "700",
        letterSpacing: "0.4px",
        textTransform: "uppercase",
        paddingLeft: "12px",
        paddingRight: "8px",
        paddingTop: "12px",
        paddingBottom: "12px",
        whiteSpace: "nowrap",
      },
    },
    cells: {
      style: {
        paddingLeft: "12px",
        paddingRight: "8px",
        fontSize: "13px",
      },
    },
    pagination: {
      style: {
        borderTop: "1px solid #dce8f5",
        fontSize: "13px",
        color: "#374151",
      },
    },
  };

  const styles = {
    ctstyle: {
      backgroundColor: "#eef3fc",
      color: "#1a2a4a",
      width: "50%",
      fontWeight: 600,
      fontSize: "0.85rem",
      borderLeft: "3px solid #1e67a8",
      paddingLeft: "10px",
    },
    headerStyle: {
      background: "linear-gradient(135deg, #1e67a8 0%, #0d4f8a 100%)",
      color: "white",
      borderTopLeftRadius: "10px",
      borderTopRightRadius: "10px",
      fontWeight: 700,
    },
  };

  const modalCustomStyles = {
    rows: {
      style: {
        minHeight: "45px",
      },
    },
    headCells: {
      style: {
        backgroundColor: "#1e67a8",
        color: "#fff",
        fontSize: "14px",
        paddingLeft: "8px",
        paddingRight: "8px",
        fontWeight: "bold", // Make header font bold
      },
    },
    cells: {
      style: {
        paddingLeft: "8px",
        paddingRight: "8px",
        fontWeight: "bold", // Make cell font bold
      },
    },
  };

  const modalStyles = {
    modalHeader: {
      background: "linear-gradient(135deg, #1e67a8 0%, #0d4f8a 100%)",
      color: "white",
      padding: "14px 22px",
      border: "none",
    },
    modalBody: {
      backgroundColor: "#f8faff",
      color: "#222",
      padding: "20px",
    },
    formGroupLabel: {
      fontWeight: "600",
      fontSize: "13px",
      color: "#374151",
    },
    selectInput: {
      fontSize: "13px",
      padding: "8px 12px",
    },
    formControl: {
      fontSize: "13px",
      padding: "8px 12px",
    },
    modalTitle: {
      fontSize: "1.05rem",
      fontWeight: "700",
      color: "white",
    },
  };

  const _accordionHeaderStyle = {
    background: "linear-gradient(135deg, #1e67a8 0%, #0d4f8a 100%)",
    color: "white",
    fontWeight: "700",
    fontSize: "13.5px",
    padding: "10px 16px",
    borderRadius: "6px",
  };

  const [currentDocumentPath, setCurrentDocumentPath] = useState(null);

  const handleDocumentClick = async (documentPath) => {
    setCurrentDocumentPath(documentPath);
    await getDocumentFile(documentPath);
  };

  const [selectedDocumentFile, setSelectedDocumentFile] = useState(null);

  const getDocumentFile = async (file) => {
    const parameters = `fileName=${file}`;
    try {
      const response = await api.get(
        baseURLDBT + `service/downLoadFile?${parameters}`,
        {
          responseType: "arraybuffer",
        }
      );
      const blob = new Blob([response.data]);
      const url = URL.createObjectURL(blob);
      setSelectedDocumentFile(url);
    } catch (error) {
      console.error("Error fetching file:", error);
    }
  };

  const downloadFile = async (file) => {
    const parameters = `fileName=${file}`;
    try {
      const response = await api.get(
        baseURLDBT + `service/downLoadFile?${parameters}`,
        {
          responseType: "arraybuffer",
        }
      );
      const blob = new Blob([response.data]);
      const url = URL.createObjectURL(blob);

      const fileExtension = file.split(".").pop();

      const link = document.createElement("a");
      link.href = url;

      const modifiedFileName = file.replace(/_([^_]*)$/, ".$1");

      link.download = modifiedFileName;

      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
    } catch (error) {
      console.error("Error fetching file:", error);
    }
  };

  const handleDocumentInputs = (e) => {
    let { name, value } = e.target;
    setUploadDocuments({ ...uploadDocuments, [name]: value });
  };

  const handleSanctionOrderInputs = (e) => {
    let { name, value } = e.target;
    setSanctionOrderData({ ...sanctionOrderData, [name]: value });
  };

  const [uploadStatus, setUploadStatus] = useState({});

  const handleAttachFileUpload = async (documentId) => {
    const param = {
      applicationFormId: uploadDocuments.applicationFormId,
      documentTypeId: documentId,
    };

    try {
      const formData = new FormData();
      formData.append("multipartFile", documentDetails);

      const response = await api.post(
        baseURLDBT + `service/uploadDocument`,
        formData,
        {
          params: param,
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      SwalStyled.fire({
        icon: "success",
        title: "File Uploaded successfully",
      });

      setUploadStatus((prevStatus) => ({
        ...prevStatus,
        [documentId]: true, // Mark this document as uploaded
      }));

      setUploadedDocuments((prevDocs) => [
        ...prevDocs,
        {
          documentId,
          // documentName: document.name,
          documentName: documentDetails?.name || "Unknown Document",
          documentMasterName: filteredDocList.find(
            (list) => list.documentMasterId === documentId
          )?.documentMasterName, // Find and store the documentMasterName
          documentFile: documentDetails, // Store the file itself for image preview
        },
      ]);
    } catch (error) {
      console.error("Error uploading file:", error);
      SwalStyled.fire({
        icon: "error",
        title: "Error",
        text: "Error uploading file. Please try again.",
      });
    }
  };

  const [uploadDocuments, setUploadDocuments] = useState({
    applicationFormId: "",
    documentTypeId: "",
    documentPath: "",
  });

  const [uploadedDocuments, setUploadedDocuments] = useState([]);

  //Display Document
  const [documentDetails, setDocumentDetails] = useState("");

  const handleDocumentChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Added null check
      setDocumentDetails(file);
      setUploadDocuments((prev) => ({ ...prev, documentPath: file.name }));
    }
  };

  const [sanctionOrderData, setSanctionOrderData] = useState({
    applicationFormId: "",
    documentTypeId: "",
  });

  const [sanctionOrderUploadedDocuments, setSanctionOrderUploadedDocuments] =
    useState([]);

  //Display Document
  const [sanctionOrderDocument, setSanctionOrderDocument] = useState("");

  const handleSanctionOrderChange = (e) => {
    const file = e.target.files[0];
    setSanctionOrderDocument(file);
    setSanctionOrderData((prev) => ({ ...prev, documentPath: file.name }));
    //  setPhotoFile(file);
  };

  const [uploadSanctionOrderStatus, setSanctionOrderStatus] = useState({});

  const handleSanctionOrderUpload = async (documentId) => {
    const param = {
      applicationFormId: sanctionOrderData.applicationFormId,
      documentTypeId: documentId,
    };

    try {
      const formData = new FormData();
      formData.append("multipartFile", sanctionOrderDocument);

      const response = await api.post(
        baseURLDBT + `service/uploadDocument`,
        formData,
        {
          params: param,
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      SwalStyled.fire({
        icon: "success",
        title: "File uploaded successfully",
      });

      setSanctionOrderStatus((prevStatus) => ({
        ...prevStatus,
        [documentId]: true, // Mark this document as uploaded
      }));

      setSanctionOrderUploadedDocuments((prevDocs) => [
        ...prevDocs,
        {
          documentId,
          documentName: sanctionOrderDocument.name,
          documentMasterName: filteredDocList.find(
            (list) => list.documentMasterId === documentId
          )?.documentMasterName, // Find and store the documentMasterName
          documentFile: sanctionOrderDocument, // Store the file itself for image preview
        },
      ]);
    } catch (error) {
      console.error("Error uploading file:", error);
      SwalStyled.fire({
        icon: "error",
        title: "Error",
        text: "Error uploading file. Please try again.",
      });
    }
  };

  return (
    <Layout title="List Of Application">
      {/* ── Hero Banner ── */}
      <Block.Head>
        <div style={{
          background: "linear-gradient(120deg, #0f4c8a 0%, #1a6cbf 60%, #1e7fc2 100%)",
          padding: "12px 20px",
          borderRadius: "10px",
          marginBottom: "4px",
          position: "relative",
          overflow: "hidden",
        }}>
          <div style={{ position: "absolute", top: "-30px", right: "80px", width: "120px", height: "120px", borderRadius: "50%", background: "rgba(255,255,255,0.06)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", bottom: "-20px", right: "220px", width: "80px", height: "80px", borderRadius: "50%", background: "rgba(255,255,255,0.05)", pointerEvents: "none" }} />
          <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ color: "#fff", fontWeight: "700", fontSize: "20px", margin: 0, letterSpacing: "0.3px" }}>
              Application List
            </h2>
            <Link
              to="/seriui/application-dashboard"
              style={{
                display: "inline-flex", alignItems: "center", gap: "6px",
                background: "rgba(255,255,255,0.18)", color: "#fff", borderRadius: "7px",
                padding: "8px 18px", fontWeight: "500", fontSize: "13px",
                textDecoration: "none", border: "1px solid rgba(255,255,255,0.3)",
              }}
            >
              <Icon name="arrow-long-left" />
              <span>Dashboard</span>
            </Link>
          </div>
        </div>
      </Block.Head>

      <Modal show={showModal} onHide={handleCloseModal} size="xl">
        <Modal.Header closeButton style={{ background: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)", padding: "16px 24px", borderBottom: "none" }}>
          <Modal.Title style={{ color: "white", fontWeight: 700, fontSize: "1.1rem", letterSpacing: "0.4px", display: "flex", alignItems: "center", gap: "8px" }}>
            📋 Application Action Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ background: "#f1f5f9", padding: "20px" }}>
          {loading ? (
            <div className="d-flex justify-content-center align-items-center py-5">
              <div className="spinner-border text-primary me-2" role="status" style={{ width: "2rem", height: "2rem" }} />
              <span style={{ fontSize: "1.1rem", color: "#1e67a8", fontWeight: 600 }}>Loading...</span>
            </div>
          ) : (
            <>
              <Form noValidate validated={validated} onSubmit={postActionData}>
                <Accordion defaultActiveKey="0">
                  <Accordion.Item eventKey="0">
                    <Accordion.Header style={_accordionHeaderStyle} className="mb-3">
                      Application Details
                    </Accordion.Header>
                    <Accordion.Body>
                      <Block className="mt-n3">
                        {/* <Card
                          className="mt-3"
                          style={{
                            border: "none",
                            boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)",
                          }}
                        > */}
                        <Card.Body style={{ padding: "12px 16px" }}>
                          <div style={{
                            display: "inline-flex", alignItems: "center", gap: "8px",
                            background: "linear-gradient(135deg, #fff1f2, #ffe4e6)",
                            border: "1px solid #fca5a5", borderRadius: "10px",
                            padding: "8px 18px", fontWeight: 700, fontSize: "14px",
                            color: "#b91c1c", letterSpacing: "0.2px",
                          }}>
                            ℹ️ {(actionFarmerData.length > 0 && actionFarmerData[0].schemeWiseAction) || "N/A"}
                          </div>
                        </Card.Body>
                        {/* </Card> */}
                      </Block>

                      <Block className="mt-3">
                        <Card
                          className="mt-3"
                          style={{
                            border: "none",
                            boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)",
                          }}
                        >
                          {/* <Card.Header
                  style={{
                    backgroundColor: "#0a2463",
                    fontWeight: "bold",
                    fontSize: "1.2rem",
                    padding: "10px 15px",
                  }}
                >
                  Farmers Details
                </Card.Header> */}
                          <Card.Header
                            style={{
                              background: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
                              fontWeight: 700,
                              fontSize: "13.5px",
                              padding: "11px 18px",
                              color: "white",
                              letterSpacing: "0.5px",
                              textTransform: "uppercase",
                              borderBottom: "none",
                            }}
                          >
                            👤 Beneficiary Details
                          </Card.Header>

                          <Card.Body style={{ padding: "16px" }}>
                            <div style={{ overflowX: "auto", borderRadius: "10px", border: "1px solid #dbeafe", overflow: "hidden" }}>
                              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                                <thead>
                                  <tr style={{ background: "linear-gradient(135deg, #1e3c72 0%, #2563eb 100%)" }}>
                                    {["Fruits Id","Name","Middle Name","Mobile Number","District","Taluk"].map((h) => (
                                      <th key={h} style={{ padding: "10px 14px", color: "white", fontWeight: 600, fontSize: "12px", letterSpacing: "0.5px", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {actionFarmerData?.length > 0 ? (
                                    actionFarmerData.map((action, index) => (
                                      <tr key={index} style={{ background: index % 2 === 0 ? "#f8faff" : "#ffffff" }}>
                                        {["fruitsId","farmerFirstName","farmerMiddleName","mobileNumber","districtName","talukName"].map((key) => (
                                          <td key={key} style={{ padding: "9px 14px", borderBottom: "1px solid #e8f0fb", color: "#1e293b", fontWeight: key === "fruitsId" ? 600 : 400 }}>
                                            {action[key] || <span style={{ color: "#94a3b8", fontStyle: "italic" }}>N/A</span>}
                                          </td>
                                        ))}
                                      </tr>
                                    ))
                                  ) : (
                                    <tr><td colSpan="6" style={{ padding: "20px", textAlign: "center", color: "#94a3b8" }}>No Details Available</td></tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </Card.Body>
                        </Card>
                      </Block>

                      <Block className="mt-3">
                        <Card
                          className="mt-3"
                          style={{
                            border: "none",
                            boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)",
                          }}
                        >
                          {/* <Card.Body>
                            <Button
                              variant="secondary"
                              size="sm"
                              className="ms-2"
                              onClick={handleShowModal1}
                              style={{ padding: "10px 20px", fontSize: "16px" }}
                            >
                              Upload Documents
                            </Button>
                          </Card.Body> */}
                          <Card.Body>
                            <div className="d-flex justify-content-between align-items-center mb-3">
                              <Button
                                size="sm"
                                onClick={handleShowModal1}
                                style={{ padding: "9px 20px", fontSize: "14px", fontWeight: 600, background: "linear-gradient(135deg, #1e67a8, #0d4f8a)", border: "none", borderRadius: "8px", boxShadow: "0 3px 10px rgba(30,103,168,0.3)", color: "white" }}
                              >
                                &#128196; Upload Documents
                              </Button>
                            </div>

                            {viewDetailsData?.documents?.length > 0 ? (
                              <table className="table small table-bordered">
                                <thead style={{ backgroundColor: "#27488A" }}>
                                  <tr>
                                    <th style={{ color: "white" }}>Document Name</th>
                                    <th style={{ color: "white" }}>Action</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {viewDetailsData.documents.map((fileDocuments, index) => (
                                    <tr key={index}>
                                      <td>{fileDocuments.documentName || "N/A"}</td>
                                      <td>
                                        <Button
                                          variant="primary"
                                          size="sm"
                                          onClick={() =>
                                            handleDocumentClick(fileDocuments.documentPath)
                                          }
                                        >
                                          View Document
                                        </Button>
                                        {currentDocumentPath === fileDocuments.documentPath &&
                                          selectedDocumentFile && (
                                            <>
                                              <img
                                                style={{
                                                  height: "100px",
                                                  width: "100px",
                                                  marginLeft: "10px",
                                                }}
                                                src={selectedDocumentFile}
                                                alt="Selected File"
                                              />
                                              <Button
                                                variant="primary"
                                                size="sm"
                                                className="ms-2"
                                                onClick={() => downloadFile(fileDocuments.documentPath)}
                                              >
                                                Download Selected File
                                              </Button>
                                            </>
                                          )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            ) : (
                              <p>No Documents Available</p>
                            )}
                          </Card.Body>
                        </Card>
                      </Block>

                      {/* ── Rejection Details Section ── */}
                      <Block className="mt-3">
                        <Card
                          className="mt-3"
                          style={{
                            border: "1px solid #f5c6cb",
                            borderRadius: "10px",
                            boxShadow: "0 4px 12px rgba(220, 53, 69, 0.15)",
                            overflow: "hidden",
                          }}
                        >
                          <Card.Header
                            style={{
                              background: "linear-gradient(135deg, #dc3545, #c82333)",
                              color: "#fff",
                              padding: "12px 20px",
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              fontWeight: "600",
                              fontSize: "15px",
                              letterSpacing: "0.4px",
                            }}
                          >
                            🚫 Rejection Details
                          </Card.Header>
                          <Card.Body style={{ background: "#fff5f5", padding: "20px" }}>
                            <Row>
                              <Col lg="6">
                                <Form.Group className="form-group">
                                  <Form.Label>
                                    <strong>Reject Type</strong>
                                  </Form.Label>
                                  <Form.Select
                                    name="rejectType"
                                    value={actionData.rejectType}
                                    onChange={handleActionInputs}
                                    style={{ borderColor: "#f5c6cb" }}
                                  >
                                    <option value="">Select Reject Type</option>
                                    <option value="Permanent">Permanent</option>
                                    {!directlyToFruits && (
                                      <option value="Objection">
                                        Objection
                                      </option>
                                    )}
                                  </Form.Select>
                                </Form.Group>
                              </Col>

                              <Col lg="6">
                                <Form.Group className="form-group">
                                  <Form.Label>
                                    <strong>Reject Reason</strong>
                                  </Form.Label>
                                  <Form.Select
                                    name="rejectReasonWorkflowMasterId"
                                    value={
                                      actionData.rejectReasonWorkflowMasterId
                                    }
                                    onChange={handleActionInputs}
                                    style={{ borderColor: "#f5c6cb" }}
                                  >
                                    <option value="">
                                      Select Reject Reason
                                    </option>
                                    {rejectReasonListData.map((list) => (
                                      <option
                                        key={list.rejectReasonWorkFlowMasterId}
                                        value={
                                          list.rejectReasonWorkFlowMasterId
                                        }
                                      >
                                        {list.reason}
                                      </option>
                                    ))}
                                  </Form.Select>
                                </Form.Group>
                              </Col>
                            </Row>
                          </Card.Body>
                        </Card>
                      </Block>

                      {/* ── Action Details Section ── */}
                      <Block className="mt-3">
                        <Card
                          className="mt-3"
                          style={{
                            border: "1px solid #b8d4f0",
                            borderRadius: "10px",
                            boxShadow: "0 4px 12px rgba(15, 108, 190, 0.15)",
                            overflow: "visible",
                          }}
                        >
                          <Card.Header
                            style={{
                              background: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
                              color: "#fff",
                              padding: "11px 18px",
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              fontWeight: 700,
                              fontSize: "13.5px",
                              letterSpacing: "0.5px",
                              textTransform: "uppercase",
                              borderBottom: "none",
                            }}
                          >
                            📋 Action Details
                          </Card.Header>
                          <Card.Body style={{ background: "#f8faff", padding: "20px", overflow: "visible" }}>
                            <Row>
                              <Col lg="6">
                                <Form.Group className="form-group">
                                  <Form.Label>
                                    <strong>Remarks/Description</strong>
                                  </Form.Label>
                                  <Form.Control
                                    id="comment"
                                    type="text"
                                    name="comment"
                                    value={actionData.comment}
                                    onChange={handleActionInputs}
                                    placeholder="Enter Description"
                                  />
                                </Form.Group>
                              </Col>

                                {(
                                (actionFarmerData[0]?.sanctionOrder &&
                                actionFarmerData[0]?.financialDelegation &&
                                isSanctionOrderAllowed
                                ) || actionFarmerData[0]?.directlyToFruits
                              ) && !(actionFarmerData[0]?.armFlow && actionFarmerData[0]?.armStageConfig && actionFarmerData[0]?.armStageConfig !== "ARM User Master") && (
                              <Col lg="4">
                                <Form.Group className="form-group">
                                  <Form.Label htmlFor="sordfl">
                                    Proposal Date  <span className="text-danger">*</span>
                                  </Form.Label>
                                  <div className="form-control-wrap">
                                    <DatePicker
                                      selected={actionData.proposalDate ? new Date(actionData.proposalDate) : null}
                                      onChange={(date) =>
                                        handleDateForPropasalChange(date, "proposalDate")
                                      }
                                      // minDate={new Date("01/04/2023")}
                                      // maxDate={new Date("31/03/2024")}
                                      peekNextMonth
                                      showMonthDropdown
                                      showYearDropdown
                                      dropdownMode="select"
                                      dateFormat="dd/MM/yyyy"
                                      className="form-control"
                                      maxDate={new Date()}
                                      required
                                     
                                    />
                                  </div>
                                </Form.Group>
                              </Col>

                            )}

                              {(
                                (
                                  (actionFarmerData[0]?.sanctionOrder &&
                                    actionFarmerData[0]?.financialDelegation &&
                                    isSanctionOrderAllowed) ||
                                  actionFarmerData[0]?.directlyToFruits
                                ) &&
                                allowedSchemes.includes(actionFarmerData[0]?.sanctionOrderForScheme)
                              ) && !(actionFarmerData[0]?.armFlow && actionFarmerData[0]?.armStageConfig && actionFarmerData[0]?.armStageConfig !== "ARM User Master") && (
                                <>
                              <Col lg="6">
                                    <Form.Group className="form-group">
                                      <Form.Label>
                                      {t("Empanelled Vendor Approved By")}<span className="text-danger">*</span>
                                      </Form.Label>
                                      <div className="form-control-wrap">
                                        <Form.Select
                                          name="empanelledVendorApprovedBy"
                                          value={actionData.empanelledVendorApprovedBy}
                                          onChange={handleActionInputs}
                                          onBlur={() => handleActionInputs}
                                          required
                                          // isInvalid={
                                          //   data.subSchemeType === undefined || data.subSchemeType === "0"
                                          // }
                                        >
                                          <option value="0">{t("Select Empanelled Vendor Approved By")}</option>
                                          <option value="ಕೇಂದ್ರ  ರೇಷ್ಮೆ ಮಂಡ̧ಳಿ  ಬೆಂಗಳೂರು">ಕೇಂದ್ರ  ರೇಷ್ಮೆ ಮಂಡ̧ಳಿ  ಬೆಂಗಳೂರು</option>
                                          <option value="ರೇಷ್ಮೆ ಕೃಷಿ ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರು ಹಾಗೂ ರೇಷ್ಮೆ ನಿರ್ದೇಶಕರು, ಬೆಂಗಳೂರು ">ರೇಷ್ಮೆ ಕೃಷಿ ಅಭಿವೃದ್ಧಿ ಆಯುಕ್ತರು ಹಾಗೂ ರೇಷ್ಮೆ ನಿರ್ದೇಶಕರು, ಬೆಂಗಳೂರು </option>
                                          
                                        </Form.Select>
                                      </div>
                                      <Form.Control.Feedback type="invalid">
                                        Empanelled Vendor Approved By is required
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                  </Col>

                                  <Col lg="6">
                                      <Form.Group className="form-group">
                                        <Form.Label htmlFor="subSchemeNameInKannada">
                                        {t("Letter No")}<span className="text-danger">*</span>
                                        </Form.Label>
                                        <div className="form-control-wrap">
                                          <Form.Control
                                            id="letterNo"
                                            type="text"
                                            name="letterNo"
                                            value={data.letterNo}
                                            onChange={handleActionInputs}
                                            placeholder={t("Enter Letter No")}
                                            required
                                          />
                                          <Form.Control.Feedback type="invalid">
                                          {t("Letter No is required")}
                                          </Form.Control.Feedback>
                                        </div>
                                      </Form.Group>
                                    </Col>

                                  <Col lg="6">
                                <Form.Group className="form-group">
                                  <Form.Label htmlFor="sordfl">
                                    Letter Date  <span className="text-danger">*</span>
                                  </Form.Label>
                                  <div className="form-control-wrap">
                                    <DatePicker
                                      selected={actionData.empanelledVendorDate ? new Date(actionData.empanelledVendorDate) : null}
                                      onChange={(date) =>
                                        handleDateForPropasalChange(date, "empanelledVendorDate")
                                      }
                                      // minDate={new Date("01/04/2023")}
                                      // maxDate={new Date("31/03/2024")}
                                      peekNextMonth
                                      showMonthDropdown
                                      showYearDropdown
                                      dropdownMode="select"
                                      dateFormat="dd/MM/yyyy"
                                      className="form-control"
                                      maxDate={new Date()}
                                      required
                                     
                                    />
                                  </div>
                                </Form.Group>
                              </Col>
                                  </>

                            )}


                            
                              {/* {(actionFarmerData[0]?.sanctionOrder || actionFarmerData[0]?.directlyToFruits) && (
                                <Col lg="6">
                                  <Form.Group className="form-group">
                                    <Form.Label>
                                      <strong>Sanction Number</strong>
                                      <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control
                                      id="sanctionNo"
                                      type="text"
                                      name="sanctionNo"
                                      value={actionData.sanctionNo}
                                      onChange={handleActionInputs}
                                      placeholder="Enter Sanction Number"
                                      required
                                      disabled={
                                        actionData.rejectType === "Permanent"
                                      }
                                    />
                                  </Form.Group>
                                </Col>
                              )} */}
                              {(
                                (actionFarmerData[0]?.sanctionOrder &&
                                actionFarmerData[0]?.financialDelegation &&
                                isSanctionOrderAllowed
                                ) || actionFarmerData[0]?.directlyToFruits
                              ) && !(actionFarmerData[0]?.armFlow && actionFarmerData[0]?.armStageConfig && actionFarmerData[0]?.armStageConfig !== "ARM User Master") && (
                                <Col lg="6">
                                  <Form.Group className="form-group">
                                    <Form.Label>
                                      <strong>Sanction Number</strong>
                                      <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Control
                                      id="sanctionNo"
                                      type="text"
                                      name="sanctionNo"
                                      value={actionData.sanctionNo}
                                      onChange={handleActionInputs}
                                      placeholder="Enter Sanction Number"
                                      required
                                      disabled={actionData.rejectType === "Permanent"}
                                    />
                                  </Form.Group>
                                </Col>
                              )}

                              



                              

                              {actionFarmerData[0]?.financialDelegation ? (
                                isSanctionOrderAllowed ? (
                                  // When financialDelegation is true and isSanctionOrderAllowed is true
                                  <>
                                    <Col lg="6">
                                      <Form.Group className="form-group">
                                        <Form.Label>
                                          Approval Stage{" "}
                                          <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                          name="stepId"
                                          value={actionData.stepId}
                                          onChange={handleActionInputs}
                                          required
                                          // isInvalid={!actionData.stepId || actionData.stepId === "0"}
                                          // disabled={fieldsDisabled}
                                          disabled={
                                            fieldsDisabled ||
                                            fieldsSanctionOrderDisabled ||
                                            pushToDbtStatus ||
                                            actionFarmerData[0]?.finalReleaseLetter === true
                                          }
                                        >
                                          <option value="">
                                            Select Approval Stage
                                          </option>
                                          {(actionData.rejectType ===
                                          "Objection"
                                            ? approvalRejectStageBeforeStepListData
                                            : approvalStageAfterNextStepListData
                                          ).map((list) => (
                                            <option
                                              key={list.approvalStageId}
                                              value={list.approvalStageId}
                                            >
                                              {list.approvalStageName}
                                            </option>
                                          ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                          Approval Stage Name is required
                                        </Form.Control.Feedback>
                                      </Form.Group>
                                    </Col>

                                    {showDefaultUserField && actionFarmerData[0]?.armStageConfig !== "ARM User Master" && !actionFarmerData[0]?.finalReleaseLetter && (
                                    <Col lg="6">
                                      <Form.Group className="form-group">
                                        <Form.Label>
                                          User
                                          <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Col>
                                          <div className="form-control-wrap">
                                            <Form.Select
                                              name="userId"
                                              value={actionData.userId}
                                              onChange={handleActionInputs}
                                              onBlur={() => handleActionInputs}
                                              required
                                              isInvalid={
                                                actionData.userId ===
                                                  undefined ||
                                                actionData.userId === "0"
                                              }
                                              // disabled={fieldsDisabled}
                                              // disabled={
                                              //   true || 
                                              //   fieldsDisabled ||
                                              //   fieldsSanctionOrderDisabled ||
                                              //   pushToDbtStatus
                                              // }
                                               // disabled={fieldsDisabled}
                                              // disabled={
                                              //   true || 
                                              //   fieldsDisabled ||
                                              //   fieldsSanctionOrderDisabled ||
                                              //   pushToDbtStatus
                                              // }
                                              // disabled={
                                              //     !actionFarmerData[0]?.workOrder &&
                                              //     (
                                              //       fieldsDisabled ||
                                              //       fieldsSanctionOrderDisabled ||
                                              //       pushToDbtStatus
                                              //     )
                                              //   }
                                              disabled={
                                                actionFarmerData?.[0]?.workOrder
                                                  ? false
                                                  : (true || fieldsDisabled || fieldsSanctionOrderDisabled || pushToDbtStatus)
                                              }
                                              // isInvalid={
                                              //   actionData.userId === undefined ||
                                              //   actionData.userId === "0"
                                              // }
                                            >
                                              <option value="">
                                                Select User
                                              </option>
                                              {userFromDistrictData.map(
                                                (list) => (
                                                  <option
                                                    key={list.userId}
                                                    value={list.userId}
                                                  >
                                                    {list.userName}
                                                  </option>
                                                )
                                              )}
                                            </Form.Select>
                                            <Form.Control.Feedback type="invalid">
                                              User is required
                                            </Form.Control.Feedback>
                                          </div>
                                        </Col>
                                      </Form.Group>
                                    </Col>
                                    )}
                                  </>
                                ) : (
                                  // When financialDelegation is true and isSanctionOrderAllowed is false
                                  <>
                                  
                                    <Col lg="6">
                                      <Form.Group className="form-group">
                                        <Form.Label>
                                          Approval Stage{" "}
                                          <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                          name="stepId"
                                          value={actionData.stepId}
                                          onChange={handleActionInputs}
                                          required
                                          disabled={fieldsDisabled || actionFarmerData[0]?.finalReleaseLetter === true}
                                        >
                                          <option value="">
                                            Select Approval Stage
                                          </option>
                                          {(actionData.rejectType ===
                                          "Objection"
                                            ? approvalRejectStageBeforeStepListData
                                            : approvalStageSameStepListData
                                          ).map((list) => (
                                            <option
                                              key={list.approvalStageId}
                                              value={list.approvalStageId}
                                            >
                                              {list.approvalStageName}
                                            </option>
                                          ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                          Approval Stage Name is required
                                        </Form.Control.Feedback>
                                      </Form.Group>
                                    </Col>

                                  {showDefaultUserField && actionFarmerData[0]?.armStageConfig !== "ARM User Master" && !actionFarmerData[0]?.finalReleaseLetter && (
                                    <Col lg="6">
                                      <Form.Group className="form-group">
                                        <Form.Label>
                                          User{" "}
                                          <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                          name="userId"
                                          value={actionData.userId}
                                          onChange={handleActionInputs}
                                          required
                                          isInvalid={
                                            actionData.userId === undefined ||
                                            actionData.userId === "0"
                                          }
                                          disabled={fieldsDisabled}
                                        >
                                          <option value="">Select User</option>
                                          {userOfStepsToApproveData.map(
                                            (list) => (
                                              <option
                                                key={list.userId}
                                                value={list.userId}
                                              >
                                                {list.userName}
                                              </option>
                                            )
                                          )}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                          User is required
                                        </Form.Control.Feedback>
                                      </Form.Group>
                                    </Col>
                                    )}
                                  </>
                                )
                              ) : (
                                // When financialDelegation is false
                                <>
                                  <Col lg="6">
                                    <Form.Group className="form-group">
                                      <Form.Label>
                                        Approval Stage{" "}
                                        <span className="text-danger">*</span>
                                      </Form.Label>
                                      <Form.Select
                                        name="stepId"
                                        value={actionData.stepId}
                                        onChange={handleActionInputs}
                                        required
                                        disabled={
                                          fieldsDisabled ||
                                          pushToDbtStatus ||
                                          actionFarmerData[0]?.finalReleaseLetter === true
                                          // ||directlyToFruits
                                        }
                                      >
                                        <option value="">
                                          Select Approval Stage
                                        </option>
                                        {(actionData.rejectType === "Objection"
                                          ? approvalRejectStageBeforeStepListData
                                          : approvalStageAfterNextStepListData
                                        ).map((list) => (
                                          <option
                                            key={list.approvalStageId}
                                            value={list.approvalStageId}
                                          >
                                            {list.approvalStageName}
                                          </option>
                                        ))}
                                      </Form.Select>
                                      <Form.Control.Feedback type="invalid">
                                        Approval Stage Name is required
                                      </Form.Control.Feedback>
                                    </Form.Group>
                                  </Col>

                              {showDefaultUserField && actionFarmerData[0]?.armStageConfig !== "ARM User Master" && !actionFarmerData[0]?.finalReleaseLetter && (
                                  <Col lg="6">
                                    <Form.Group className="form-group">
                                      <Form.Label>
                                        User{" "}
                                        <span className="text-danger">*</span>
                                      </Form.Label>
                                      <Form.Select
                                        name="userId"
                                        value={actionData.userId}
                                        onChange={handleActionInputs}
                                        required
                                        isInvalid={
                                          actionData.userId === undefined ||
                                          actionData.userId === "0"
                                        }
                                        disabled={
                                          fieldsDisabled || pushToDbtStatus
                                          // ||directlyToFruits
                                        }
                                      >
                                        <option value="">Select User</option>
                                        {userFromDistrictData.map((list) => (
                                          <option
                                            key={list.userId}
                                            value={list.userId}
                                          >
                                            {list.userName}
                                          </option>
                                        ))}
                                      </Form.Select>
                                      <Form.Control.Feedback type="invalid">
                                        User is required
                                      </Form.Control.Feedback>
                                    </Form.Group>
                                  </Col>
                                  )}
                                </>
                              )}

                              {allowAnyUser && (
                                <Col lg="6">
                                  <Form.Group className="form-group">
                                    <Form.Label>
                                      User <span className="text-danger">*</span>
                                    </Form.Label>

                                    <ReactSelect
                                      options={userListData.map((u) => ({
                                        value: u.userMasterId,
                                        label: `${u.username} (${u.userMasterId})`,
                                      }))}
                                      isSearchable
                                      placeholder={t("Select User")}
                                      value={userListData
                                        .map((u) => ({
                                          value: u.userMasterId,
                                          label: `${u.username} (${u.userMasterId})`,
                                        }))
                                        .find((opt) => opt.value === actionData.userId)}
                                      onChange={(selectedOption) => {
                                        setActionData((prev) => ({
                                          ...prev,
                                          userId: selectedOption?.value || "",
                                        }));
                                        if (validated) setValidated(false);
                                      }}
                                      className={validated && !isUserValid ? "is-invalid" : ""}
                                      menuPortalTarget={document.body}
                                      menuPosition="fixed"
                                      styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
                                    />

                                    {validated && !isUserValid && (
                                      <div className="invalid-feedback d-block">
                                        User is required
                                      </div>
                                    )}
                                  </Form.Group>
                                </Col>
                              )}

                              {actionFarmerData[0]?.armStageConfig === "ARM User Master" && (
                                <Col lg="6">
                                  <Form.Group className="form-group">
                                    <Form.Label>ARM User Master</Form.Label>
                                    <ReactSelect
                                      options={userFromDistrictData.map((u) => ({
                                        value: u.userId,
                                        label: u.userName,
                                      }))}
                                      isSearchable
                                      placeholder={t("Select ARM User")}
                                      value={
                                        userFromDistrictData
                                          .map((u) => ({
                                            value: u.userId,
                                            label: u.userName,
                                          }))
                                          .find((opt) => opt.value === actionData.userId) || null
                                      }
                                      onChange={(selectedOption) => {
                                        setActionData((prev) => ({
                                          ...prev,
                                          userId: selectedOption?.value || "",
                                        }));
                                      }}
                                      menuPortalTarget={document.body}
                                      menuPosition="fixed"
                                      styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
                                    />
                                  </Form.Group>
                                </Col>
                              )}

                              <Col lg="6">
                                <Form.Group className="form-group">
                                  <Form.Label>
                                    Eligible Subsidy
                                    {/* <span className="text-danger">*</span> */}
                                  </Form.Label>
                                  <div className="form-control-wrap">
                                    <Form.Control
                                      id="eligibleAmount"
                                      name="eligibleAmount"
                                      value={actionData.eligibleAmount}
                                      onChange={handleActionInputs}
                                      type="text"
                                      placeholder="Enter Eligible Subsidy Amount "
                                      style={modalStyles.formControl}
                                      disabled
                                      // required
                                    />
                                    {/* <Form.Control.Feedback type="invalid">
                                                  Cocoon's Purchased (in Kg's / Nos) is required
                                                  </Form.Control.Feedback> */}
                                  </div>
                                </Form.Group>
                              </Col>
                            </Row>
                          </Card.Body>
                        </Card>
                      </Block>

                    </Accordion.Body>
                  </Accordion.Item>

                  {/* ARM Beneficiary Selection Letter — 3 fields (always visible for ARM scheme) */}
                  {actionFarmerData.length > 0 &&
                    actionFarmerData[0]?.armStageConfig === "SELECTION_LETTER" && (
                    <div style={{ background: "#f0f6ff", border: "1px solid #b8d4f0", borderRadius: "8px", padding: "16px", marginBottom: "12px" }}>
                      <div style={{ fontWeight: "700", fontSize: "13px", color: "#0F6CBE", marginBottom: "14px", borderBottom: "1px solid #cde", paddingBottom: "6px" }}>
                        ARM Beneficiary Selection Letter Details
                      </div>
                      <Row className="g-3">
                        <Col lg="4">
                          <Form.Group className="form-group">
                            <Form.Label style={{ fontWeight: "bold", fontSize: "12px" }}>
                              Date of Govt. Approval of Beneficiary Selection
                            </Form.Label>
                            <Form.Control
                              type="date"
                              value={armGovtApprovalDate}
                              onChange={(e) => setArmGovtApprovalDate(e.target.value)}
                            />
                          </Form.Group>
                        </Col>
                        <Col lg="4">
                          <Form.Group className="form-group">
                            <Form.Label style={{ fontWeight: "bold", fontSize: "12px" }}>
                              E-Office File No.
                            </Form.Label>
                            <Form.Control
                              type="text"
                              placeholder="Enter E-Office File No."
                              value={armEOfficeFileNo}
                              onChange={(e) => setArmEOfficeFileNo(e.target.value)}
                            />
                          </Form.Group>
                        </Col>
                        <Col lg="4">
                          <Form.Group className="form-group">
                            <Form.Label style={{ fontWeight: "bold", fontSize: "12px" }}>
                              Date of ARM Beneficiary Selection Proceedings
                            </Form.Label>
                            <Form.Control
                              type="date"
                              value={armSelectionProceedingsDate}
                              onChange={(e) => setArmSelectionProceedingsDate(e.target.value)}
                            />
                          </Form.Group>
                        </Col>
                      </Row>
                    </div>
                  )}

                  {/* Work Order Details Accordion */}
                  {actionFarmerData.length > 0 &&
  !actionFarmerData[0].workOrderNumber &&
  actionFarmerData[0].workOrder &&
  (
    !actionFarmerData[0].financialDelegation || 
    (actionFarmerData[0].financialDelegation && isSanctionOrderAllowed)
  ) && (
                      <Accordion.Item eventKey="transaction">
                        <Accordion.Header style={_accordionHeaderStyle} className="mb-3">
                          Generate Work Order/Selection Letter
                        </Accordion.Header>
                        <Accordion.Body>

                        <Col lg="3">
                          <Form.Group className="form-group">
                            <Form.Label style={{ fontWeight: "bold" }}>
                              Selection Letter/Work Order Date <span className="text-danger">*</span>
                            </Form.Label>

                            <DatePicker
                              selected={parseDate(actionData.selectionLetterDate)}
                              onChange={(date) => handleDateForPropasalChange(date, "selectionLetterDate")}
                              dateFormat="dd/MM/yyyy"
                              className="form-control"
                              maxDate={new Date()}
                              peekNextMonth
                              showMonthDropdown
                              showYearDropdown
                              dropdownMode="select"
                              required
                            />
                          </Form.Group>
                        </Col>

                        </Accordion.Body>
                      </Accordion.Item>
                    )}
                 
                  {actionFarmerData.length > 0 &&
                    !actionFarmerData[0].sanctionOrderNumber &&
                    (actionFarmerData[0].financialDelegation
                      ? // When financialDelegation is true, check isSanctionOrderAllowed
                        actionFarmerData[0].sanctionOrder &&
                        isSanctionOrderAllowed
                      : // When financialDelegation is false, check only sanctionOrder
                        actionFarmerData[0].sanctionOrder) && (
                      <Accordion.Item eventKey="sanction">
                        <Accordion.Header style={_accordionHeaderStyle} className="mb-3">
                          Sanction Order Details
                        </Accordion.Header>
                        <Accordion.Body style={{ background: "#f8fbff", padding: "20px" }}>

                          {/* Scheme Details Table */}
                          <Card
                            className="mb-4"
                            style={{
                              border: "1px solid #b8d4f0",
                              borderRadius: "10px",
                              overflow: "hidden",
                              boxShadow: "0 2px 8px rgba(15,108,190,0.10)",
                            }}
                          >
                            <Card.Header
                              style={{
                                background: "linear-gradient(135deg, #0F6CBE, #0a4f8e)",
                                color: "#fff",
                                fontWeight: "600",
                                fontSize: "14px",
                                padding: "10px 16px",
                                letterSpacing: "0.3px",
                              }}
                            >
                              📊 Scheme Details
                            </Card.Header>
                            <Card.Body style={{ padding: "0" }}>
                              <DataTable
                                tableClassName="data-table-head-light table-responsive"
                                columns={schemeDetailsListColumn}
                                data={pushToDBTListData}
                                highlightOnHover
                                progressPending={loading}
                                theme="solarized"
                                customStyles={customStyles}
                              />
                            </Card.Body>
                          </Card>

                          {/* Document Upload Section */}
                          <Card
                            className="mb-4"
                            style={{
                              border: "1px solid #b8d4f0",
                              borderRadius: "10px",
                              overflow: "hidden",
                              boxShadow: "0 2px 8px rgba(15,108,190,0.10)",
                            }}
                          >
                            <Card.Header
                              style={{
                                background: "linear-gradient(135deg, #0F6CBE, #0a4f8e)",
                                color: "#fff",
                                fontWeight: "600",
                                fontSize: "14px",
                                padding: "10px 16px",
                                letterSpacing: "0.3px",
                              }}
                            >
                              📎 Upload Sanction Order Document
                            </Card.Header>
                            <Card.Body style={{ background: "#f0f6ff", padding: "20px" }}>
                              <Row className="align-items-end">
                                <Col lg="6">
                                  <Form.Group className="form-group">
                                    <Form.Label>
                                      <strong>Document Type</strong>
                                    </Form.Label>
                                    <Form.Select
                                      name="documentTypeId"
                                      value={sanctionOrderData.documentTypeId}
                                      onChange={handleSanctionOrderInputs}
                                      style={{ borderColor: "#b8d4f0" }}
                                    >
                                      <option value="">
                                        Select Document Type
                                      </option>
                                      {filteredDocList.map((list) => (
                                        <option
                                          key={list.documentMasterId}
                                          value={list.documentMasterId}
                                        >
                                          {list.documentMasterName}
                                        </option>
                                      ))}
                                    </Form.Select>
                                  </Form.Group>
                                </Col>

                                <Col lg="6">
                                  <Form.Group className="form-group">
                                    <Form.Label>
                                      <strong>Upload File</strong>{" "}
                                      <small className="text-muted">(PDF / JPG / PNG, Max: 5MB)</small>
                                    </Form.Label>
                                    <div className="form-control-wrap">
                                      <Form.Control
                                        type="file"
                                        id="documentPath"
                                        name="documentPath"
                                        onChange={handleSanctionOrderChange}
                                        style={{ borderColor: "#b8d4f0" }}
                                      />
                                    </div>
                                  </Form.Group>
                                  {sanctionOrderDocument && (
                                    <div className="mt-2 d-flex justify-content-center">
                                      <img
                                        style={{
                                          height: "100px",
                                          width: "100px",
                                          borderRadius: "8px",
                                          border: "2px solid #b8d4f0",
                                          objectFit: "cover",
                                        }}
                                        src={URL.createObjectURL(sanctionOrderDocument)}
                                        alt="Preview"
                                      />
                                    </div>
                                  )}
                                </Col>

                                <Col lg="12" className="mt-3 d-flex justify-content-center">
                                  <Button
                                    type="button"
                                    variant={uploadSanctionOrderStatus[sanctionOrderData.documentTypeId] ? "success" : "primary"}
                                    style={{ minWidth: "130px", borderRadius: "6px" }}
                                    onClick={() => handleSanctionOrderUpload(sanctionOrderData.documentTypeId)}
                                    disabled={uploadSanctionOrderStatus[sanctionOrderData.documentTypeId]}
                                  >
                                    {uploadSanctionOrderStatus[sanctionOrderData.documentTypeId]
                                      ? "✔ Uploaded"
                                      : "⬆ Upload"}
                                  </Button>
                                </Col>
                              </Row>
                            </Card.Body>
                          </Card>

                          {/* Uploaded Documents List */}
                          {sanctionOrderUploadedDocuments.length > 0 && (
                            <Card
                              style={{
                                border: "1px solid #b8d4f0",
                                borderRadius: "10px",
                                overflow: "hidden",
                                boxShadow: "0 2px 8px rgba(15,108,190,0.10)",
                              }}
                            >
                              <Card.Header
                                style={{
                                  background: "linear-gradient(135deg, #0F6CBE, #0a4f8e)",
                                  color: "#fff",
                                  fontWeight: "600",
                                  fontSize: "14px",
                                  padding: "10px 16px",
                                  letterSpacing: "0.3px",
                                }}
                              >
                                🗂 Uploaded Documents ({sanctionOrderUploadedDocuments.length})
                              </Card.Header>
                              <Card.Body style={{ background: "#f0f6ff", padding: "16px" }}>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
                                  {sanctionOrderUploadedDocuments.map((doc, index) => (
                                    <div
                                      key={index}
                                      style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: "center",
                                        background: "#fff",
                                        border: "1px solid #b8d4f0",
                                        borderRadius: "8px",
                                        padding: "10px",
                                        minWidth: "120px",
                                        boxShadow: "0 1px 4px rgba(15,108,190,0.08)",
                                      }}
                                    >
                                      {doc.documentFile && (
                                        <img
                                          src={URL.createObjectURL(doc.documentFile)}
                                          alt={doc.documentName}
                                          style={{
                                            height: "80px",
                                            width: "80px",
                                            borderRadius: "6px",
                                            objectFit: "cover",
                                            border: "1px solid #dee2e6",
                                          }}
                                        />
                                      )}
                                      <span
                                        style={{
                                          marginTop: "6px",
                                          fontSize: "12px",
                                          color: "#0F6CBE",
                                          fontWeight: "600",
                                          textAlign: "center",
                                        }}
                                      >
                                        Doc {index + 1}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </Card.Body>
                            </Card>
                          )}

                        </Accordion.Body>
                      </Accordion.Item>
                    )}

                  {actionFarmerData.length > 0 &&
                    actionFarmerData[0].pushToDbt &&
                    actionFarmerData[0].workOrderForScheme !== "Automatic Reeling Machine Unit" && (
                      <Accordion.Item eventKey="transaction">
                        <Accordion.Header style={_accordionHeaderStyle} className="mb-3">
                          Push To DBT
                        </Accordion.Header>
                        <Accordion.Body>
                          <Block className="mt-n5">
                            <Card
                              className="mt-4"
                              style={{
                                border: "none",
                                boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)",
                              }}
                            >
                              <Card.Body>
                               
                                <Row>
                                  <DataTable
                                    tableClassName="data-table-head-light table-responsive"
                                    columns={schemeDetailsPushToDbtListColumn}
                                    data={recordFromAppForm}
                                    highlightOnHover
                                    progressPending={loading}
                                    theme="solarized"
                                    customStyles={customStyles}
                                  />
                                </Row>
                              </Card.Body>
                            </Card>
                          </Block>
                        </Accordion.Body>
                      </Accordion.Item>
                    )}

                  {actionFarmerData.length > 0 &&
                    actionFarmerData[0].directlyToFruits &&
                    actionFarmerData[0].workOrderForScheme !== "Automatic Reeling Machine Unit" && (
                      <Accordion.Item eventKey="transaction">
                        <Accordion.Header
                          style={{
                            backgroundColor: "#0F6CBE",
                            color: "white",
                            fontWeight: "bold",
                            padding: "3px",
                            borderRadius: "5px",
                          }}
                          className="mb-3"
                        >
                          Push To DBT
                        </Accordion.Header>
                        <Accordion.Body>
                          <Block className="mt-n5">
                            <Card
                              className="mt-4"
                              style={{
                                border: "none",
                                boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)",
                              }}
                            >
                              <Card.Body>
                                
                                <Row>
                                  <DataTable
                                    tableClassName="data-table-head-light table-responsive"
                                    columns={schemeDetailsPushToDbtListColumn}
                                    data={recordFromAppForm}
                                    highlightOnHover
                                    progressPending={loading}
                                    theme="solarized"
                                    customStyles={customStyles}
                                  />
                                </Row>
                              </Card.Body>
                            </Card>
                          </Block>
                        </Accordion.Body>
                      </Accordion.Item>
                    )}
                </Accordion>

                {/* ── ARM: Escrow Bank Account Card (ESCROW_BANK stage, ARM only) ── */}
                {actionFarmerData[0]?.armStageConfig === "ESCROW_BANK" &&
                  actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit" && (
                  <Block className="mt-3">
                    <Card className="mb-3">
                      <Card.Header style={{
                        background: "linear-gradient(135deg, #1e67a8, #0d4f8a)",
                        color: "#fff", fontWeight: 700, padding: "10px 16px",
                        fontSize: "14px",
                      }}>
                        🏦 Escrow Bank Account Card
                      </Card.Header>
                      <Card.Body>
                        <Row className="g-gs">
                          <Col lg="4">
                            <Form.Group className="form-group">
                              <Form.Label><strong>Name of the Bank</strong></Form.Label>
                              <Form.Control
                                type="text"
                                name="escrowBankName"
                                value={escrowBankData.escrowBankName}
                                onChange={handleEscrowBankInput}
                                placeholder="Enter Bank Name"
                              />
                            </Form.Group>
                          </Col>
                          <Col lg="4">
                            <Form.Group className="form-group">
                              <Form.Label><strong>Address of Branch</strong></Form.Label>
                              <Form.Control
                                type="text"
                                name="escrowBankAddress"
                                value={escrowBankData.escrowBankAddress}
                                onChange={handleEscrowBankInput}
                                placeholder="Enter Branch Address"
                              />
                            </Form.Group>
                          </Col>
                          <Col lg="4">
                            <Form.Group className="form-group">
                              <Form.Label><strong>IFSC Code</strong></Form.Label>
                              <Form.Control
                                type="text"
                                name="escrowBankIfsc"
                                value={escrowBankData.escrowBankIfsc}
                                onChange={handleEscrowBankInput}
                                placeholder="Enter IFSC Code"
                              />
                            </Form.Group>
                          </Col>
                          <Col lg="4">
                            <Form.Group className="form-group">
                              <Form.Label><strong>MICR Code</strong></Form.Label>
                              <Form.Control
                                type="text"
                                name="escrowBankMicr"
                                value={escrowBankData.escrowBankMicr}
                                onChange={handleEscrowBankInput}
                                placeholder="Enter MICR Code"
                              />
                            </Form.Group>
                          </Col>
                          <Col lg="4">
                            <Form.Group className="form-group">
                              <Form.Label><strong>Bank Account Number</strong></Form.Label>
                              <Form.Control
                                type="text"
                                name="escrowAccountNumber"
                                value={escrowBankData.escrowAccountNumber}
                                onChange={handleEscrowBankInput}
                                placeholder="Enter Account Number"
                              />
                            </Form.Group>
                          </Col>
                          <Col lg="4">
                            <Form.Group className="form-group">
                              <Form.Label><strong>Bank Letter Date</strong></Form.Label>
                              <Form.Control
                                type="date"
                                name="escrowBankLetterDate"
                                value={escrowBankData.escrowBankLetterDate}
                                onChange={handleEscrowBankInput}
                              />
                            </Form.Group>
                          </Col>
                          <Col lg="4">
                            <Form.Group className="form-group">
                              <Form.Label><strong>Designation of Bank Manager</strong></Form.Label>
                              <Form.Control
                                type="text"
                                name="escrowBankManagerName"
                                value={escrowBankData.escrowBankManagerName}
                                onChange={handleEscrowBankInput}
                                placeholder="Enter Bank Manager Designation"
                              />
                            </Form.Group>
                          </Col>
                        </Row>
                      </Card.Body>
                    </Card>
                  </Block>
                )}

                {/* ── ARM: Proforma Invoice Table (PROFORMA_INVOICE stage, ARM only) ── */}
                {actionFarmerData[0]?.armStageConfig === "PROFORMA_INVOICE" &&
                  actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit" && (
                  <Block className="mt-3">
                    <Card className="mb-3" style={{ border: "1px solid #bfdbfe", borderRadius: "12px", overflow: "hidden", boxShadow: "0 4px 20px rgba(30,103,168,0.10)" }}>
                      <Card.Header style={{ background: "linear-gradient(135deg, #1e40af, #2563eb)", color: "#fff", fontWeight: 700, padding: "12px 20px", fontSize: "14px", letterSpacing: "0.4px" }}>
                        📋 Proforma Invoice Table
                      </Card.Header>
                      <Card.Body style={{ padding: "20px" }}>
                        {/* ── Vendor 1 (collapsible) ── */}
                        <div
                          onClick={() => setVendor1Open((o) => !o)}
                          style={{
                            display: "flex", alignItems: "center", justifyContent: "space-between",
                            background: "linear-gradient(90deg, #dbeafe 0%, #f0f6ff 100%)",
                            borderLeft: "4px solid #2563eb", borderRadius: "0 8px 8px 0",
                            padding: "9px 16px", marginBottom: vendor1Open ? "0" : "16px", marginTop: "4px",
                            fontWeight: 700, color: "#1e3a6e", fontSize: "13px", letterSpacing: "0.3px",
                            cursor: "pointer", userSelect: "none",
                          }}
                        >
                          <span>🏪 Vendor 1</span>
                          <span style={{ fontSize: "16px", color: "#2563eb", transition: "transform 0.2s", display: "inline-block", transform: vendor1Open ? "rotate(180deg)" : "rotate(0deg)" }}>▾</span>
                        </div>
                        {vendor1Open && (
                          <div style={{ border: "1px solid #dbeafe", borderTop: "none", borderRadius: "0 0 8px 8px", padding: "16px", marginBottom: "16px", background: "#fafcff" }}>
                            <Row className="g-gs">
                              {[
                                ["vendorName","Vendor Name","text"],["vendorAddress","Vendor Address","text"],
                                ["mfrAddress","Manufacturer Address","text"],["bankName","Bank Name","text"],
                                ["bankAddress","Bank Address","text"],["accountNo","Bank Account Number","text"],
                                ["micrCode","MICR Code","text"],["invoiceNo","Tax Invoice No","text"],
                                ["invoiceDate","Tax Invoice Date","date"],
                              ].map(([field, label, type]) => (
                                <Col lg="4" key={`v1-${field}`}>
                                  <Form.Group className="form-group">
                                    <Form.Label><strong>{label}</strong></Form.Label>
                                    <Form.Control type={type} name={field} value={proformaVendor1[field]} onChange={handleVendorInput(setProformaVendor1)} placeholder={type === "date" ? undefined : `Enter ${label}`} />
                                  </Form.Group>
                                </Col>
                              ))}
                            </Row>
                          </div>
                        )}

                        {/* ── Vendor 2 (collapsible) ── */}
                        <div
                          onClick={() => setVendor2Open((o) => !o)}
                          style={{
                            display: "flex", alignItems: "center", justifyContent: "space-between",
                            background: "linear-gradient(90deg, #dbeafe 0%, #f0f6ff 100%)",
                            borderLeft: "4px solid #2563eb", borderRadius: "0 8px 8px 0",
                            padding: "9px 16px", marginBottom: vendor2Open ? "0" : "16px", marginTop: "4px",
                            fontWeight: 700, color: "#1e3a6e", fontSize: "13px", letterSpacing: "0.3px",
                            cursor: "pointer", userSelect: "none",
                          }}
                        >
                          <span>🏬 Vendor 2</span>
                          <span style={{ fontSize: "16px", color: "#2563eb", transition: "transform 0.2s", display: "inline-block", transform: vendor2Open ? "rotate(180deg)" : "rotate(0deg)" }}>▾</span>
                        </div>
                        {vendor2Open && (
                          <div style={{ border: "1px solid #dbeafe", borderTop: "none", borderRadius: "0 0 8px 8px", padding: "16px", marginBottom: "16px", background: "#fafcff" }}>
                            <Row className="g-gs">
                              {[
                                ["vendorName","Vendor Name","text"],["vendorAddress","Vendor Address","text"],
                                ["mfrAddress","Manufacturer Address","text"],["bankName","Bank Name","text"],
                                ["bankAddress","Bank Address","text"],["accountNo","Bank Account Number","text"],
                                ["micrCode","MICR Code","text"],["invoiceNo","Tax Invoice No","text"],
                                ["invoiceDate","Tax Invoice Date","date"],
                              ].map(([field, label, type]) => (
                                <Col lg="4" key={`v2-${field}`}>
                                  <Form.Group className="form-group">
                                    <Form.Label><strong>{label}</strong></Form.Label>
                                    <Form.Control type={type} name={field} value={proformaVendor2[field]} onChange={handleVendorInput(setProformaVendor2)} placeholder={type === "date" ? undefined : `Enter ${label}`} />
                                  </Form.Group>
                                </Col>
                              ))}
                            </Row>
                          </div>
                        )}

                        {/* ── Component Details (collapsible) ── */}
                        <div
                          onClick={() => setComponentDetailsOpen((o) => !o)}
                          style={{
                            display: "flex", alignItems: "center", justifyContent: "space-between",
                            background: "linear-gradient(90deg, #dbeafe 0%, #f0f6ff 100%)",
                            borderLeft: "4px solid #2563eb", borderRadius: "0 8px 8px 0",
                            padding: "9px 16px", marginBottom: componentDetailsOpen ? "0" : "4px", marginTop: "4px",
                            fontWeight: 700, color: "#1e3a6e", fontSize: "13px", letterSpacing: "0.3px",
                            cursor: "pointer", userSelect: "none",
                          }}
                        >
                          <span>📦 Component Details</span>
                          <span style={{ fontSize: "16px", color: "#2563eb", transition: "transform 0.2s", display: "inline-block", transform: componentDetailsOpen ? "rotate(180deg)" : "rotate(0deg)" }}>▾</span>
                        </div>
                        {componentDetailsOpen && <div style={{ border: "1px solid #dbeafe", borderTop: "none", borderRadius: "0 0 8px 8px", padding: "12px 0 4px", marginBottom: "8px" }}>
                        {proformaLoading ? (
                          <div style={{ textAlign: "center", padding: "30px", color: "#2563eb", fontWeight: 600 }}>
                            <div className="spinner-border spinner-border-sm me-2" role="status" />
                            Loading components...
                          </div>
                        ) : (() => {
                          const isIbr = (name) => (name || "").toLowerCase().includes("ibr boiler");
                          const mainEntries = proformaComponents.map((r, i) => ({ r, i })).filter(({ r }) => !isIbr(r.componentName));
                          const ibrEntries  = proformaComponents.map((r, i) => ({ r, i })).filter(({ r }) =>  isIbr(r.componentName));

                          const sumField = (entries, field) => entries.reduce((s, { r }) => s + (parseFloat(r[field]) || 0), 0);

                          const renderProformaTable = (entries, sectionLabel) => (
                            <div style={{ marginBottom: "14px" }}>
                              {sectionLabel && (
                                <div style={{
                                  background: "linear-gradient(90deg, #e0e7ff 0%, #f5f3ff 100%)",
                                  borderLeft: "4px solid #4f46e5", borderRadius: "0 6px 6px 0",
                                  padding: "6px 14px", marginBottom: "8px",
                                  fontWeight: 700, color: "#3730a3", fontSize: "12.5px",
                                }}>{sectionLabel}</div>
                              )}
                              <div style={{ overflowX: "auto", borderRadius: "10px", border: "1px solid #dbeafe", overflow: "hidden" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}>
                                  <thead>
                                    <tr>
                                      <th rowSpan={2} style={{ ...thStyle, background: "#1e40af", color: "#fff", padding: "10px 12px", width: "28%" }}>Name of Component</th>
                                      <th colSpan={3} style={{ ...thStyle, textAlign: "center", background: "#2563eb", color: "#fff", borderBottom: "none" }}>As per Guidelines (excl. GST)</th>
                                      <th colSpan={3} style={{ ...thStyle, textAlign: "center", background: "#059669", color: "#fff", borderBottom: "none" }}>As per Tax Invoice (excl. GST)</th>
                                      <th rowSpan={2} style={{ ...thStyle, background: "#d97706", color: "#fff", textAlign: "center", padding: "10px 12px" }}>Eligible Amount (₹)</th>
                                    </tr>
                                    <tr>
                                      <th style={{ ...thStyle, background: "#dbeafe", color: "#1e40af" }}>Qty</th>
                                      <th style={{ ...thStyle, background: "#dbeafe", color: "#1e40af" }}>Unit Rate (₹)</th>
                                      <th style={{ ...thStyle, background: "#dbeafe", color: "#1e40af" }}>Total (₹)</th>
                                      <th style={{ ...thStyle, background: "#d1fae5", color: "#065f46" }}>Qty</th>
                                      <th style={{ ...thStyle, background: "#d1fae5", color: "#065f46" }}>Unit Rate (₹)</th>
                                      <th style={{ ...thStyle, background: "#d1fae5", color: "#065f46" }}>Total (₹)</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {entries.length === 0 ? (
                                      <tr><td colSpan={8} style={{ textAlign: "center", padding: "24px", color: "#94a3b8", fontStyle: "italic" }}>No components found</td></tr>
                                    ) : entries.map(({ r: row, i: idx }, localIdx) => (
                                      <tr key={idx} style={{ background: localIdx % 2 === 0 ? "#f8faff" : "#ffffff" }}>
                                        <td style={{ ...tdStyle, fontWeight: 600, color: "#1e293b" }}>{row.componentName}</td>
                                        <td style={{ ...tdStyle, textAlign: "center", background: localIdx % 2 === 0 ? "#eff6ff" : "#f0f9ff" }}>{row.guidelineQty}</td>
                                        <td style={{ ...tdStyle, textAlign: "right", background: localIdx % 2 === 0 ? "#eff6ff" : "#f0f9ff", fontVariantNumeric: "tabular-nums" }}>{Number(row.guidelineUnitRate).toLocaleString("en-IN")}</td>
                                        <td style={{ ...tdStyle, textAlign: "right", fontWeight: 600, background: localIdx % 2 === 0 ? "#eff6ff" : "#f0f9ff", color: "#1e40af", fontVariantNumeric: "tabular-nums" }}>{Number(row.guidelineTotal).toLocaleString("en-IN")}</td>
                                        <td style={{ ...tdStyle, background: localIdx % 2 === 0 ? "#f0fdf4" : "#f7fdf9" }}>
                                          <Form.Control size="sm" type="number" min="0" required value={row.invoiceQty} onChange={(e) => handleInvoiceRowChange(idx, "invoiceQty", e.target.value)} style={{ width: "70px", borderColor: row.invoiceQty ? "#6ee7b7" : "#f87171", borderRadius: "6px", textAlign: "center" }} />
                                        </td>
                                        <td style={{ ...tdStyle, background: localIdx % 2 === 0 ? "#f0fdf4" : "#f7fdf9" }}>
                                          <Form.Control size="sm" type="number" min="0" value={row.invoiceUnitRate} disabled style={{ width: "110px", background: "#ecfdf5", borderColor: "#a7f3d0", color: "#065f46", fontWeight: 600, cursor: "not-allowed", borderRadius: "6px" }} />
                                        </td>
                                        <td style={{ ...tdStyle, textAlign: "right", fontWeight: 600, background: localIdx % 2 === 0 ? "#f0fdf4" : "#f7fdf9", color: "#065f46", fontVariantNumeric: "tabular-nums" }}>{row.invoiceTotal ? Number(row.invoiceTotal).toLocaleString("en-IN") : <span style={{ color: "#cbd5e1" }}>—</span>}</td>
                                        <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700, color: "#ffffff", background: row.eligibleAmount ? "linear-gradient(135deg, #059669, #047857)" : "#f1f5f9", borderRadius: "6px", padding: "6px 10px", fontVariantNumeric: "tabular-nums" }}>
                                          {row.eligibleAmount ? `₹ ${Number(row.eligibleAmount).toLocaleString("en-IN")}` : <span style={{ color: "#94a3b8" }}>—</span>}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                  <tfoot>
                                    <tr style={{ background: "#e8f0fe", borderTop: "2px solid #bfdbfe" }}>
                                      <td colSpan={3} style={{ ...tdStyle, fontWeight: 700, color: "#1e40af", textAlign: "right" }}>Sub Total</td>
                                      <td style={{ ...tdStyle, textAlign: "right", fontWeight: 800, color: "#1e40af", fontVariantNumeric: "tabular-nums" }}>{Number(sumField(entries, "guidelineTotal")).toLocaleString("en-IN")}</td>
                                      <td colSpan={2} />
                                      <td style={{ ...tdStyle, textAlign: "right", fontWeight: 800, color: "#065f46", fontVariantNumeric: "tabular-nums" }}>{sumField(entries, "invoiceTotal") ? Number(sumField(entries, "invoiceTotal")).toLocaleString("en-IN") : "—"}</td>
                                      <td style={{ ...tdStyle, textAlign: "right", fontWeight: 800, color: "#065f46", background: "#d1fae5", fontVariantNumeric: "tabular-nums" }}>{sumField(entries, "eligibleAmount") ? `₹ ${Number(sumField(entries, "eligibleAmount")).toLocaleString("en-IN")}` : "—"}</td>
                                    </tr>
                                  </tfoot>
                                </table>
                              </div>
                            </div>
                          );

                          const grandGuidTotal     = sumField(mainEntries, "guidelineTotal") + sumField(ibrEntries, "guidelineTotal");
                          const grandInvoiceTotal  = sumField(mainEntries, "invoiceTotal")   + sumField(ibrEntries, "invoiceTotal");
                          const grandEligibleTotal = sumField(mainEntries, "eligibleAmount") + sumField(ibrEntries, "eligibleAmount");

                          return (
                            <div>
                              {renderProformaTable(mainEntries, mainEntries.length > 0 ? "1. Component Details" : null)}
                              {ibrEntries.length > 0 && renderProformaTable(ibrEntries, "2. IBR Boiler")}
                              {ibrEntries.length > 0 && mainEntries.length > 0 && (
                                <div style={{ background: "linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)", borderRadius: "8px", padding: "10px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
                                  <span style={{ color: "#fff", fontWeight: 700, fontSize: "13px" }}>Grand Total</span>
                                  <div style={{ display: "flex", gap: "36px" }}>
                                    <div style={{ textAlign: "right" }}>
                                      <div style={{ color: "rgba(255,255,255,0.65)", fontSize: "10px" }}>Guidelines Total</div>
                                      <div style={{ color: "#93c5fd", fontWeight: 800, fontSize: "14px", fontVariantNumeric: "tabular-nums" }}>₹ {Number(grandGuidTotal).toLocaleString("en-IN")}</div>
                                    </div>
                                    <div style={{ textAlign: "right" }}>
                                      <div style={{ color: "rgba(255,255,255,0.65)", fontSize: "10px" }}>Invoice Total</div>
                                      <div style={{ color: "#6ee7b7", fontWeight: 800, fontSize: "14px", fontVariantNumeric: "tabular-nums" }}>₹ {Number(grandInvoiceTotal).toLocaleString("en-IN")}</div>
                                    </div>
                                    <div style={{ textAlign: "right" }}>
                                      <div style={{ color: "rgba(255,255,255,0.65)", fontSize: "10px" }}>Eligible Total</div>
                                      <div style={{ color: "#fbbf24", fontWeight: 800, fontSize: "14px", fontVariantNumeric: "tabular-nums" }}>₹ {Number(grandEligibleTotal).toLocaleString("en-IN")}</div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                        </div>}

                      </Card.Body>
                    </Card>
                  </Block>
                )}

                {/* ── ARM: Advance Payment Letter indicator (auto-generated on Submit) ── */}
                {actionFarmerData[0]?.advancePaymentLetter === true &&
                  actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit" && (
                  <Block className="mt-3">
                    <Card className="mb-3" style={{ border: "1px solid #b8d4f0", borderRadius: "10px", overflow: "hidden", boxShadow: "0 2px 8px rgba(15,108,190,0.10)" }}>
                      <Card.Header style={{ background: "linear-gradient(135deg, #1e67a8, #0d4f8a)", color: "#fff", fontWeight: "600", fontSize: "13px", padding: "10px 16px", letterSpacing: "0.3px" }}>
                        ARM Advance Payment Letter
                      </Card.Header>
                      <Card.Body style={{ padding: "12px 16px" }}>
                        <span style={{ fontSize: "13px", color: "#374151" }}>ARM Advance Payment Letter will be automatically generated on Submit.</span>
                      </Card.Body>
                    </Card>
                  </Block>
                )}

                {/* ── ARM: First Release Letter — CSTRI fields + auto-generated on Submit ── */}
                {actionFarmerData[0]?.firstReleaseLetter === true &&
                  actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit" && (
                  <Block className="mt-3">
                    <Card className="mb-3" style={{ border: "1px solid #b8d4f0", borderRadius: "10px", overflow: "hidden", boxShadow: "0 2px 8px rgba(15,108,190,0.10)" }}>
                      <Card.Header style={{ background: "linear-gradient(135deg, #1e67a8, #0d4f8a)", color: "#fff", fontWeight: "600", fontSize: "13px", padding: "10px 16px", letterSpacing: "0.3px" }}>
                        ARM First Release Letter
                      </Card.Header>
                      <Card.Body style={{ padding: "16px" }}>
                        <Row className="g-3">
                          <Col lg="6">
                            <Form.Group className="form-group">
                              <Form.Label style={{ fontWeight: "600", fontSize: "12px" }}>CSTRI Letter No.</Form.Label>
                              <Form.Control
                                type="text"
                                placeholder="Enter CSTRI Letter No."
                                value={cstriFirstLetterNo}
                                onChange={(e) => setCstriFirstLetterNo(e.target.value)}
                              />
                            </Form.Group>
                          </Col>
                          <Col lg="6">
                            <Form.Group className="form-group">
                              <Form.Label style={{ fontWeight: "600", fontSize: "12px" }}>CSTRI Letter Date</Form.Label>
                              <Form.Control
                                type="date"
                                value={cstriFirstLetterDate}
                                onChange={(e) => setCstriFirstLetterDate(e.target.value)}
                              />
                            </Form.Group>
                          </Col>
                        </Row>
                        <div style={{ marginTop: "10px", fontSize: "12px", color: "#6b7280" }}>
                          ARM First Release Letter will be automatically generated on Submit.
                        </div>
                      </Card.Body>
                    </Card>
                  </Block>
                )}

                {/* ── ARM: Final Release Letter — CSTRI fields + auto-generated on Submit ── */}
                {actionFarmerData[0]?.finalReleaseLetter === true &&
                  actionFarmerData[0]?.workOrderForScheme === "Automatic Reeling Machine Unit" && (
                  <Block className="mt-3">
                    <Card className="mb-3" style={{ border: "1px solid #b8d4f0", borderRadius: "10px", overflow: "hidden", boxShadow: "0 2px 8px rgba(15,108,190,0.10)" }}>
                      <Card.Header style={{ background: "linear-gradient(135deg, #1e67a8, #0d4f8a)", color: "#fff", fontWeight: "600", fontSize: "13px", padding: "10px 16px", letterSpacing: "0.3px" }}>
                        ARM Final Release Letter
                      </Card.Header>
                      <Card.Body style={{ padding: "16px" }}>
                        <Row className="g-3">
                          <Col lg="6">
                            <Form.Group className="form-group">
                              <Form.Label style={{ fontWeight: "600", fontSize: "12px" }}>CSTRI Letter No.</Form.Label>
                              <Form.Control
                                type="text"
                                placeholder="Enter CSTRI Letter No."
                                value={cstriFinalLetterNo}
                                onChange={(e) => setCstriFinalLetterNo(e.target.value)}
                              />
                            </Form.Group>
                          </Col>
                          <Col lg="6">
                            <Form.Group className="form-group">
                              <Form.Label style={{ fontWeight: "600", fontSize: "12px" }}>CSTRI Letter Date</Form.Label>
                              <Form.Control
                                type="date"
                                value={cstriFinalLetterDate}
                                onChange={(e) => setCstriFinalLetterDate(e.target.value)}
                              />
                            </Form.Group>
                          </Col>
                        </Row>
                        <div style={{ marginTop: "10px", fontSize: "12px", color: "#6b7280" }}>
                          ARM Final Release Letter will be automatically generated on Submit.
                        </div>
                      </Card.Body>
                    </Card>
                  </Block>
                )}

                <Col lg="12">
                  <div style={{
                    display: "flex", justifyContent: "center", gap: "10px",
                    marginTop: "20px", padding: "14px 0 4px",
                    borderTop: "1px solid #dce8f5", flexWrap: "wrap",
                  }}>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => viewModal()}
                      hidden={!directlyToFruits || !!actionFarmerData[0]?.armFlow}
                      disabled={actionData.rejectType === "Permanent"}
                      style={{ borderRadius: "6px", padding: "8px 20px", fontWeight: "500", fontSize: "13px" }}
                    >
                      View
                    </Button>

                    <Button
                      type="submit"
                      disabled={displaySubmit}
                      style={{
                        background: "linear-gradient(135deg, #0d7a4f 0%, #0a6040 100%)",
                        border: "none", borderRadius: "7px",
                        padding: "9px 28px", fontWeight: "600", fontSize: "13.5px",
                        color: "#fff", boxShadow: "0 2px 8px rgba(13,122,79,0.25)",
                        opacity: displaySubmit ? 0.6 : 1,
                      }}
                    >
                      Submit
                    </Button>

                    <Button
                      type="button"
                      onClick={handleCloseModal}
                      style={{
                        background: "#f1f5f9", border: "1px solid #dce8f5",
                        borderRadius: "7px", padding: "9px 22px",
                        fontWeight: "500", fontSize: "13px", color: "#374151",
                      }}
                    >
                      Cancel
                    </Button>

                    {actionFarmerData.length > 0 &&
                      actionFarmerData[0].sanctionOrder &&
                      applicationId && (
                        <Button
                          type="button"
                          onClick={handleGenerateSanctionOrderClick}
                          style={{
                            background: "linear-gradient(135deg, #1a5fa8 0%, #0d4f8a 100%)",
                            border: "none", borderRadius: "7px",
                            padding: "9px 20px", fontWeight: "600", fontSize: "13px",
                            color: "#fff", boxShadow: "0 2px 8px rgba(26,95,168,0.25)",
                          }}
                        >
                          Generate Sanction Order
                        </Button>
                      )}
                  </div>
                </Col>
              </Form>
            </>
          )}
        </Modal.Body>

      </Modal>

      <Block className="mt-n4">
        <Card style={{ border: "1px solid #dce8f5", borderRadius: "12px", boxShadow: "0 2px 12px rgba(26,95,168,0.08)", overflow: "hidden" }}>
          <div style={{ background: "#fff", borderBottom: "1px solid #e5eef8", padding: "10px 18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ width: "4px", height: "18px", background: "#1a5fa8", borderRadius: "2px", display: "inline-block" }} />
              <span style={{ color: "#1a3c6e", fontWeight: "700", fontSize: "14px", letterSpacing: "0.2px" }}>Application List</span>
            </div>
            {Array.isArray(listData) && listData.length > 0 && (
              <span style={{ background: "#eef3fb", color: "#1a5fa8", fontSize: "12px", fontWeight: "600", borderRadius: "20px", padding: "3px 12px", border: "1px solid #c9d8ec" }}>
                {listData.length} Records
              </span>
            )}
          </div>
          <DataTable
            tableClassName="data-table-head-light table-responsive"
            columns={ApplicationDataColumns}
            data={Array.isArray(listData) ? listData : []}
            highlightOnHover
            progressPending={loading}
            theme="solarized"
            customStyles={customStyles}
          />
        </Card>
      </Block>

      <Modal show={showModal1} onHide={handleCloseModal1} size="lg">
        <Modal.Header closeButton style={{ background: "linear-gradient(135deg, #1e67a8 0%, #0d4f8a 100%)", padding: "14px 22px" }}>
          <Modal.Title style={{ color: "white", fontWeight: 700, fontSize: "1.05rem" }}>&#128196; Upload Documents</Modal.Title>
        </Modal.Header>
        <Modal.Body style={modalStyles.modalBody}>
          {/* {docListData.map(({ documentMasterId, documentMasterName }) => ( */}
          <div>
            <Row>
              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label>
                    <strong>Documents</strong>
                  </Form.Label>
                  <Form.Select
                    name="documentTypeId"
                    value={uploadDocuments.documentTypeId}
                    onChange={handleDocumentInputs}
                  >
                    <option value="">Select Document Type</option>
                    {filteredDocList.map((list) => (
                      <option
                        key={list.documentMasterId}
                        value={list.documentMasterId}
                      >
                        {list.documentMasterName}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="accountImagePath">
                    Upload Documents(PDF/jpg/png)(Max:5MB)
                  </Form.Label>
                  <div className="form-control-wrap">
                    <Form.Control
                      type="file"
                      id="documentPath"
                      name="documentPath"
                      // value={data.photoPath}
                      onChange={handleDocumentChange}
                    />
                  </div>
                </Form.Group>

                <Form.Group className="form-group mt-3 d-flex justify-content-center">
                  {documentDetails ? (
                    <img
                      style={{ height: "100px", width: "100px" }}
                      src={URL.createObjectURL(documentDetails)}
                    />
                  ) : (
                    ""
                  )}
                </Form.Group>
              </Col>
            </Row>

            {uploadedDocuments.length > 0 && (
              <div className="mt-3">
                <div style={{ fontWeight: "600", color: "#1a3c6e", fontSize: "13px", marginBottom: "8px" }}>Uploaded Documents</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                  {uploadedDocuments.map((doc, index) => (
                    <div key={index} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "#fff", border: "1px solid #b8d4f0", borderRadius: "8px", padding: "8px", minWidth: "100px", boxShadow: "0 1px 4px rgba(15,108,190,0.08)" }}>
                      {doc.documentFile && (
                        <img src={URL.createObjectURL(doc.documentFile)} alt={doc.documentName} style={{ height: "70px", width: "70px", borderRadius: "5px", objectFit: "cover" }} />
                      )}
                      <span style={{ marginTop: "5px", fontSize: "11px", color: "#1e67a8", fontWeight: "600" }}>Doc {index + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-3 d-flex justify-content-center">
              <Button
                type="button"
                onClick={() => handleAttachFileUpload(uploadDocuments.documentTypeId)}
                disabled={uploadStatus[uploadDocuments.documentTypeId]}
                style={{
                  background: uploadStatus[uploadDocuments.documentTypeId] ? "linear-gradient(135deg, #0d7a4f, #0a6040)" : "linear-gradient(135deg, #1e67a8, #0d4f8a)",
                  border: "none", borderRadius: "7px", padding: "9px 28px",
                  fontWeight: "600", fontSize: "13px", color: "#fff",
                  boxShadow: "0 2px 8px rgba(30,103,168,0.25)",
                }}
              >
                {uploadStatus[uploadDocuments.documentTypeId] ? "✔ Uploaded" : "⬆ Upload"}
              </Button>
            </div>
          </div>
          {/* ))} */}
        </Modal.Body>
      </Modal>

      <Modal show={showModal3} onHide={handleCloseModal3} size="lg">
        <Modal.Header style={modalStyles.modalHeader} closeButton>
          <Modal.Title style={modalStyles.modalTitle}>
            Add Payment Detail
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={modalStyles.modalBody}>
          {/* {docListData.map(({ documentMasterId, documentMasterName }) => ( */}
          <Row>
            <Col lg="6">
              <Form.Group className="form-group mt-n3">
                <Form.Label style={modalStyles.formGroupLabel}>
                  Payment To
                  {/* <span className="text-danger">*</span> */}
                </Form.Label>
                <div className="form-control-wrap">
                  <Form.Select
                    name="paymentTo"
                    value={pushToDbtData.paymentTo}
                    onChange={handlePushToDbtInputs}
                    style={modalStyles.selectInput}
                    // required
                    // isInvalid={
                    //   data.testResults === undefined ||
                    //   data.testResults === "0"
                    // }
                  >
                    <option value="">Select Payment To</option>
                    <option value="Farmer">Farmer</option>
                    <option value="Vendor">Vendor</option>
                  </Form.Select>
                  {/* <Form.Control.Feedback type="invalid">
                                Test Results is required
                                </Form.Control.Feedback> */}
                </div>
              </Form.Group>
            </Col>

            <Col lg="6">
              <Form.Group className="form-group mt-n3">
                <Form.Label style={modalStyles.formGroupLabel}>
                  Payment Method
                  {/* <span className="text-danger">*</span> */}
                </Form.Label>
                <div className="form-control-wrap">
                  <Form.Select
                    name="paymentMethod"
                    value={pushToDbtData.paymentMethod}
                    onChange={handlePushToDbtInputs}
                    style={modalStyles.selectInput}
                    // required
                    // isInvalid={
                    //   data.testResults === undefined ||
                    //   data.testResults === "0"
                    // }
                  >
                    <option value="">Select Payment Method</option>
                    <option value="CASH">CASH</option>
                    <option value="DBT">DBT</option>
                    <option value="K2">K2</option>
                    {/* <option value="CASH">CASH</option> */}
                    <option value="CHEQUE">CHEQUE</option>
                    <option value="ONLINE">ONLINE</option>
                  </Form.Select>
                  {/* <Form.Control.Feedback type="invalid">
                                Test Results is required
                                </Form.Control.Feedback> */}
                </div>
              </Form.Group>
            </Col>

            <Col lg="6">
              <Form.Group className="form-group">
                <Form.Label style={modalStyles.formGroupLabel}>
                  Subsidy Amount
                  {/* <span className="text-danger">*</span> */}
                </Form.Label>
                <div className="form-control-wrap">
                  <Form.Control
                    id="schemeAmount"
                    name="schemeAmount"
                    value={pushToDbtData.schemeAmount}
                    onChange={handlePushToDbtInputs}
                    type="text"
                    placeholder="Enter Scheme Amount "
                    style={modalStyles.formControl}
                    // required
                  />
                  {/* <Form.Control.Feedback type="invalid">
                                Cocoon's Purchased (in Kg's / Nos) is required
                                </Form.Control.Feedback> */}
                </div>
              </Form.Group>
            </Col>

            {["CASH", "CHEQUE", "ONLINE"].includes(
              pushToDbtData.paymentMethod
            ) && (
              <>
                <Col lg="6">
                  <Form.Group className="form-group">
                    <Form.Label style={modalStyles.formGroupLabel}>
                      Reference No
                      {/* <span className="text-danger">*</span> */}
                    </Form.Label>
                    <div className="form-control-wrap">
                      <Form.Control
                        id="referenceNo"
                        name="referenceNo"
                        value={pushToDbtData.referenceNo}
                        onChange={handlePushToDbtInputs}
                        type="text"
                        placeholder="Enter Reference No "
                        style={modalStyles.formControl}
                        // required
                      />
                      {/* <Form.Control.Feedback type="invalid">
                                Cocoon's Purchased (in Kg's / Nos) is required
                                </Form.Control.Feedback> */}
                    </div>
                  </Form.Group>
                </Col>

                <Col lg="6">
                  <Form.Group className="form-group">
                    <Form.Label style={modalStyles.formGroupLabel}>
                      Date Of Payment
                      {/* <span className="text-danger">*</span> */}
                    </Form.Label>
                    <div className="form-control-wrap">
                      <DatePicker
                        selected={
                          pushToDbtData.dateOfPayment
                            ? new Date(pushToDbtData.dateOfPayment)
                            : null
                        }
                        onChange={(date) =>
                          handleDateChange(date, "dateOfPayment")
                        }
                        peekNextMonth
                        showMonthDropdown
                        showYearDropdown
                        dropdownMode="select"
                        // minDate={new Date()}
                        dateFormat="dd/MM/yyyy"
                        className="form-control"
                        // required
                      />
                      {/* <Form.Control.Feedback type="invalid">
                                  Date of moth emergence is required
                                </Form.Control.Feedback> */}
                    </div>
                  </Form.Group>
                </Col>
              </>
            )}
            <Col lg="12">
              <div className="d-flex justify-content-center gap-3 mt-3 pt-3" style={{ borderTop: "1px solid #dce8f5" }}>
                <Button
                  onClick={handleCloseModal3}
                  style={{ background: "#f1f5f9", border: "1px solid #dce8f5", borderRadius: "7px", padding: "9px 24px", fontWeight: "500", fontSize: "13px", color: "#374151" }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  onClick={addToList}
                  style={{ background: "linear-gradient(135deg, #0d7a4f, #0a6040)", border: "none", borderRadius: "7px", padding: "9px 28px", fontWeight: "600", fontSize: "13px", color: "#fff", boxShadow: "0 2px 8px rgba(13,122,79,0.25)" }}
                >
                  Submit
                </Button>
              </div>
            </Col>
          </Row>
        </Modal.Body>
      </Modal>

      <Modal show={showModal4} onHide={handleCloseModal4} size="lg" centered>
        <Modal.Header
          closeButton
          style={{
            background: "linear-gradient(135deg, #1a3c6e 0%, #0f6cbf 100%)",
            color: "white",
            padding: "18px 24px",
            borderBottom: "none",
            borderTopLeftRadius: "12px",
            borderTopRightRadius: "12px",
          }}
        >
          <Modal.Title style={{ fontWeight: "700", fontSize: "18px", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{
              background: "rgba(255,255,255,0.2)",
              borderRadius: "50%",
              width: "36px",
              height: "36px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "18px",
            }}>
              &#8646;
            </span>
            Re-Assign Application
          </Modal.Title>
        </Modal.Header>

        <Modal.Body style={{ background: "#f4f7fb", padding: "28px 28px 10px 28px" }}>
          <Form id="reassignForm" noValidate validated={validated} onSubmit={postData}>
            <div style={{
              background: "white",
              borderRadius: "10px",
              padding: "24px",
              boxShadow: "0 2px 12px rgba(15, 108, 191, 0.08)",
              border: "1px solid #e3eaf4",
            }}>
              <Row className="g-4">
                <Col lg="12">
                  <Form.Group>
                    <Form.Label style={{
                      fontWeight: "600",
                      fontSize: "13px",
                      color: "#4a5568",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      marginBottom: "8px",
                    }}>
                      Approval Stage <span style={{ color: "#e53e3e" }}>*</span>
                    </Form.Label>
                    <Form.Select
                      name="stepId"
                      value={assignData.stepId}
                      onChange={handleAssignInputs}
                      required
                      style={{
                        borderRadius: "8px",
                        border: "1.5px solid #d1dded",
                        padding: "10px 14px",
                        fontSize: "14px",
                        color: "#2d3748",
                        background: "#f9fbfe",
                        boxShadow: "none",
                        transition: "border-color 0.2s",
                      }}
                    >
                      <option value="">— Select Approval Stage —</option>
                      {approvalStageBeforeStepListData.map((list) => (
                        <option key={list.approvalStageId} value={list.approvalStageId}>
                          {list.approvalStageName}
                        </option>
                      ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">
                      Please select an Approval Stage.
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>

                <Col lg="12">
                  <Form.Group>
                    <Form.Label style={{
                      fontWeight: "600",
                      fontSize: "13px",
                      color: "#4a5568",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      marginBottom: "8px",
                    }}>
                      Assign To User <span style={{ color: "#e53e3e" }}>*</span>
                    </Form.Label>
                    <Form.Select
                      name="userId"
                      value={assignData.userId}
                      onChange={handleAssignInputs}
                      required
                      style={{
                        borderRadius: "8px",
                        border: "1.5px solid #d1dded",
                        padding: "10px 14px",
                        fontSize: "14px",
                        color: "#2d3748",
                        background: "#f9fbfe",
                        boxShadow: "none",
                        transition: "border-color 0.2s",
                      }}
                    >
                      <option value="">— Select User —</option>
                      {userFromDistrictForReassignData.map((list) => (
                        <option key={list.userId} value={list.userId}>
                          {list.userName}
                        </option>
                      ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">
                      Please select a User.
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
              </Row>
            </div>
          </Form>
        </Modal.Body>

        <Modal.Footer style={{
          background: "#f4f7fb",
          borderTop: "1px solid #e3eaf4",
          padding: "16px 28px 24px 28px",
          borderBottomLeftRadius: "12px",
          borderBottomRightRadius: "12px",
          display: "flex",
          justifyContent: "flex-end",
          gap: "12px",
        }}>
          <Button
            variant="outline-secondary"
            onClick={handleCloseModal4}
            style={{
              borderRadius: "8px",
              padding: "9px 24px",
              fontWeight: "600",
              fontSize: "14px",
              border: "1.5px solid #cbd5e0",
              color: "#4a5568",
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="reassignForm"
            style={{
              background: "linear-gradient(135deg, #1a3c6e 0%, #0f6cbf 100%)",
              border: "none",
              borderRadius: "8px",
              padding: "9px 28px",
              fontWeight: "700",
              fontSize: "14px",
              color: "white",
              boxShadow: "0 4px 12px rgba(15, 108, 191, 0.35)",
              letterSpacing: "0.3px",
            }}
          >
            &#8646; Re-Assign
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showModal2} onHide={handleCloseModal2} size="xl">
        <Modal.Header closeButton style={modalStyles.modalHeader}>
          <Modal.Title style={modalStyles.modalTitle}>&#128196; Application View Details</Modal.Title>
        </Modal.Header>
        <Modal.Body style={modalStyles.modalBody}>
          {loading ? (
            <div className="d-flex justify-content-center align-items-center py-5">
              <div className="spinner-border text-primary me-2" role="status" style={{ width: "2rem", height: "2rem" }} />
              <span style={{ fontSize: "1.05rem", color: "#1e67a8", fontWeight: 600 }}>Loading...</span>
            </div>
          ) : (
            <Accordion defaultActiveKey="0">
              {/* Application Details Accordion */}
              <Accordion.Item eventKey="0">
                <Accordion.Header
                  style={_accordionHeaderStyle}
                  className="mb-2"
                >
                  Application Details
                </Accordion.Header>
                <Accordion.Body>
                  <table className="table small table-bordered">
                    <tbody>
                      <tr>
                        <td style={styles.ctstyle}>Fruits Id:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]?.fruitsId ||
                            "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Name:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.farmerFirstName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Sanction No:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.sanctionNo || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Sub Scheme Name:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.subSchemeName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Component:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.scComponentName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Scheme Name:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.schemeName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Sub Component:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.categoryName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Spacing:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.spacingName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Hectare:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.hectareName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Scheme Amount:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.schemeAmount || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Eligible Amount:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.eligibleAmount || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Period From:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.periodFrom || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Period To:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]?.periodTo ||
                            "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>District Name:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.districtName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Taluk Name:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.talukName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Village Name:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.villageName || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Application Status:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.applicationStatus || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Month(Silk Incentive):</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.month || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Machine Quantity(Silk Incentive):</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.machineQuantity || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Machine Type(Silk Incentive):</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.machineTypeName || 'N/A'}</td>
                      </tr>
                      
                      <tr>
                        <td style={styles.ctstyle}>Remarks:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]?.remarks ||
                            "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Work Order No:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.workOrderNumber || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Sanction Order No:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.sanctionOrderNumber || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Proposal Date</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.proposalDate || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Created Date:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.createdDate || "N/A"}
                        </td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Modified Date:</td>
                        <td>
                          {viewDetailsData?.applicationDetails?.[0]
                            ?.modifiedDate || "N/A"}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <Card className="shadow-sm border-0 rounded-3 mt-4">
                <Card.Header 
                  style={{ background: "linear-gradient(135deg, #1e67a8 0%, #0d4f8a 100%)", color: "#fff", fontWeight: "700", fontSize: "13.5px", padding: "10px 16px", letterSpacing: "0.3px" }}
                >
                  Kanesh Land Details
                </Card.Header>
                <Card.Body>
                  <table className="table table-bordered table-striped small">
                    <tbody>
                      <tr>
                        <td style={styles.ctstyle}>District Name</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.kaneshDistrictName || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Taluk Name</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.kaneshTalukName || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Village Name</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.kaneshVillageName || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Kanesh No</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.kaneshNo || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Panchayat Name</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.panchaytName || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>Square Feet</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.sqft || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>East</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.east || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>West</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.west || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>North</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.north || "N/A"}</td>
                      </tr>
                      <tr>
                        <td style={styles.ctstyle}>South</td>
                        <td>{viewDetailsData?.applicationDetails?.[0]?.south || "N/A"}</td>
                      </tr>
                    </tbody>
                  </table>
                </Card.Body>
              </Card>

              <Card className="shadow-sm border-0 rounded-3 mt-4">
                              <Card.Header 
                                className="fw-bold text-white" 
                                style={{ backgroundColor: "#0F6CBE" }}
                              >
                                Constructed Area
                              </Card.Header>
                              <Card.Body>
                                <table className="table table-bordered table-striped small">
                                  <tbody>
                                    <tr>
                                      <td style={styles.ctstyle}>Extent Of Mulberry</td>
                                      <td>{viewDetailsData?.applicationDetails?.[0]?.extentOfMulberry || "N/A"}</td>
                                    </tr>
                                    <tr>
                                      <td style={styles.ctstyle}>RH Sqft</td>
                                      <td>{viewDetailsData?.applicationDetails?.[0]?.rhSqft || "N/A"}</td>
                                    </tr>
                                    <tr>
                                      <td style={styles.ctstyle}>Estimated Cost</td>
                                      <td>{viewDetailsData?.applicationDetails?.[0]?.estimatedCost || "N/A"}</td>
                                    </tr>
                                    <tr>
                                      <td style={styles.ctstyle}>Roof Type</td>
                                      <td>{viewDetailsData?.applicationDetails?.[0]?.roofTypeName || "N/A"}</td>
                                    </tr>
                                    
                                  </tbody>
                                </table>
                              </Card.Body>
                            </Card>
                {/* )} */}
                </Accordion.Body>
              </Accordion.Item>

              {/* Land Details Accordion */}
              {/* {viewDetailsData?.landDetails?.length > 0 ? (
                viewDetailsData.landDetails.map((landDetail, index) => (
                  <Accordion.Item eventKey={index + 1} key={index}>
                    <Accordion.Header
                      style={{
                        backgroundColor: "#0F6CBE",
                        color: "white",
                        fontWeight: "bold",
                      }}
                      className="mb-2"
                    >
                      Land Details
                    </Accordion.Header>
                    <Accordion.Body>
                      <table className="table small table-bordered">
                        <tbody>
                          <tr>
                            <td style={styles.ctstyle}>Survey Number:</td>
                            <td>{landDetail.surveyNumber || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>District Name:</td>
                            <td>{landDetail.districtName || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Taluk Name:</td>
                            <td>{landDetail.talukName || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Village Name:</td>
                            <td>{landDetail.villageName || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Acre:</td>
                            <td>{landDetail.acre || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>F Gunta:</td>
                            <td>{landDetail.fGunta || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Gunta:</td>
                            <td>{landDetail.gunta || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Developed Area Acre:</td>
                            <td>{landDetail.devAcre || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>
                              Developed Area F Gunta:
                            </td>
                            <td>{landDetail.devFGunta || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>
                              Developed Area Gunta:
                            </td>
                            <td>{landDetail.devGunta || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Hissa:</td>
                            <td>{landDetail.hissa || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Land Code:</td>
                            <td>{landDetail.landCode || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Main Owner No:</td>
                            <td>{landDetail.mainOwnerNo || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Owner Name:</td>
                            <td>{landDetail.ownerName || "N/A"}</td>
                          </tr>
                        </tbody>
                      </table>
                    </Accordion.Body>
                  </Accordion.Item>
                ))
              ) : (
                <Accordion.Item eventKey="land">
                  <Accordion.Header
                    style={{
                      backgroundColor: "#0F6CBE",
                      color: "white",
                      fontWeight: "bold",
                    }}
                    className="mb-2"
                  >
                    Land Details
                  </Accordion.Header>
                  <Accordion.Body>No Land Details Available</Accordion.Body>
                </Accordion.Item>
              )} */}

          {viewDetailsData?.landDetails?.length > 0 ? (
          <Accordion.Item eventKey="landDetails">
            <Accordion.Header
              style={_accordionHeaderStyle}
              className="mb-2"
            >
              Land Details
            </Accordion.Header>
            <Accordion.Body>
              {viewDetailsData.landDetails.map((landDetail, index) => (
                <table className="table small table-bordered mb-3" key={index}>
                  <tbody>
                    <tr>
                      <td style={styles.ctstyle}>Survey Number:</td>
                      <td>{landDetail.surveyNumber || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>District Name:</td>
                      <td>{landDetail.districtName || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Taluk Name:</td>
                      <td>{landDetail.talukName || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Village Name:</td>
                      <td>{landDetail.villageName || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Acre:</td>
                      <td>{landDetail.acre || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>F Gunta:</td>
                      <td>{landDetail.fGunta || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Gunta:</td>
                      <td>{landDetail.gunta || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Developed Area Acre:</td>
                      <td>{landDetail.devAcre || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Developed Area F Gunta:</td>
                      <td>{landDetail.devFGunta || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Developed Area Gunta:</td>
                      <td>{landDetail.devGunta || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Hissa:</td>
                      <td>{landDetail.hissa || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Land Code:</td>
                      <td>{landDetail.landCode || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Main Owner No:</td>
                      <td>{landDetail.mainOwnerNo || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Owner Name:</td>
                      <td>{landDetail.ownerName || "N/A"}</td>
                    </tr>
                  </tbody>
                </table>
              ))}
            </Accordion.Body>
          </Accordion.Item>
        ) : (
          <Accordion.Item eventKey="land">
            <Accordion.Header
              style={_accordionHeaderStyle}
              className="mb-2"
            >
              Land Details
            </Accordion.Header>
            <Accordion.Body>No Land Details Available</Accordion.Body>
          </Accordion.Item>
        )}

              <Accordion.Item eventKey="documents">
                <Accordion.Header
                  style={_accordionHeaderStyle}
                  className="mb-2"
                >
                  Documents
                </Accordion.Header>
                <Accordion.Body>
                  {viewDetailsData?.documents?.length > 0 ? (
                    <table className="table small table-bordered">
                      <thead>
                        <tr>
                          <th>Document Name</th>
                          {/* <th>Document Path</th> */}
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewDetailsData.documents.map(
                          (fileDocuments, index) => (
                            <tr key={index}>
                              <td>{fileDocuments.documentName || "N/A"}</td>
                              {/* <td>{fileDocuments.documentPath || 'N/A'}</td> */}
                              <td>
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() =>
                                    handleDocumentClick(
                                      fileDocuments.documentPath
                                    )
                                  }
                                >
                                  View Document
                                </Button>
                                {currentDocumentPath ===
                                  fileDocuments.documentPath &&
                                  selectedDocumentFile && (
                                    <>
                                      <img
                                        style={{
                                          height: "100px",
                                          width: "100px",
                                        }}
                                        src={selectedDocumentFile}
                                        alt="Selected File"
                                      />
                                      <Button
                                        variant="primary"
                                        size="sm"
                                        className="ms-2"
                                        onClick={() =>
                                          downloadFile(
                                            fileDocuments.documentPath
                                          )
                                        }
                                      >
                                        Download Selected File
                                      </Button>
                                    </>
                                  )}

                                
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  ) : (
                    <p>No Documents Available</p>
                  )}


                            <div className="mt-2">
                                  {/* {viewDetailsData?.workOrderNumber !== undefined &&
                                    viewDetailsData?.applicationFormId !== undefined && (
                                      <Button
                                        variant="primary"
                                        size="sm"
                                        className="me-2"
                                        onClick={() => {
                                          if (
                                            viewDetailsData.workOrderForScheme === "PDMC" ||
                                            viewDetailsData.workOrderForScheme === "PMKSY"
                                          ) {
                                            generateWorkOrderAcknowledgment(
                                              viewDetailsData.applicationFormId,
                                              viewDetailsData.workOrderSchemeId
                                            );
                                          } else if (
                                            viewDetailsData.workOrderForScheme === "Silk Samagra State" ||
                                            viewDetailsData.workOrderForScheme === "Silk Samagra Central"
                                          ) {
                                            generateWorkOrderAcknowledgmentRH(
                                              viewDetailsData.applicationFormId,
                                              viewDetailsData.workOrderSchemeId
                                            );
                                          }
                                        }}
                                      >
                                        Download Work Order
                                      </Button>
                                    )} */}

                                    {/* {viewDetailsData?.workOrderNumber !== undefined &&
                                    viewDetailsData?.applicationFormId !== undefined && (
                                       <Button
                                        variant="primary"
                                        size="sm"
                                        className="me-2"
                                        onClick={() => handleDownloadWorkOrder(viewDetailsData)}
                                      >
                                        Download Work Order
                                      </Button>
                                    )} */}


                                  {/* {viewDetailsData?.sanctionOrderNumber && viewDetailsData?.applicationFormId && (
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      onClick={() =>
                                        handleDownloadSanctionOrder(
                                          viewDetailsData.applicationFormId,
                                          viewDetailsData.workOrderSchemeId,
                                          viewDetailsData.sanctionOrderForScheme,
                                          viewDetailsData.subSchemeId,     // ✅ new
                                          viewDetailsData.categoryId
                                        )
                                      }
                                    >
                                      Download Sanction Order
                                    </Button>
                                  )} */}
                                </div>
                </Accordion.Body>
              </Accordion.Item>

              {viewDetailsData?.workflowDetails?.length > 0 ? (
                <Accordion.Item eventKey="workflow-details">
                  <Accordion.Header
                    style={{
                      backgroundColor: "#0F6CBE",
                      color: "white",
                      fontWeight: "bold",
                    }}
                    className="mb-2"
                  >
                    Work Flow Details
                  </Accordion.Header>
                  <Accordion.Body>
                    {viewDetailsData.workflowDetails.map((workFlow, index) => (
                      <table className="table small table-bordered" key={index}>
                        <tbody>
                          <tr>
                            <td style={styles.ctstyle}>Step Name:</td>
                            <td>{workFlow.stepName || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Status:</td>
                            <td>{workFlow.status || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Assigned By:</td>
                            <td>{workFlow.assignedBy || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Reject Reason:</td>
                            <td>{workFlow.rejectReason || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Rejected By:</td>
                            <td>{workFlow.rejectReason || "N/A"}</td>
                          </tr>
                          <tr>
                            <td
                              style={{
                                ...styles.ctstyle,
                                fontWeight: "bold",
                                color: "green",
                              }}
                            >
                              Comment:
                            </td>
                            <td style={{ fontWeight: "bold", color: "green" }}>
                              {workFlow.comment || "N/A"}
                            </td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Reason:</td>
                            <td>{workFlow.reason || "N/A"}</td>
                          </tr>
                          <tr>
                            <td style={styles.ctstyle}>Assigned To:</td>
                            <td>{workFlow.assignedTo || "N/A"}</td>
                          </tr>
                        </tbody>
                      </table>
                    ))}
                  </Accordion.Body>
                </Accordion.Item>
              ) : (
                <Accordion.Item eventKey="land">
                  <Accordion.Header
                    style={{
                      backgroundColor: "#0F6CBE",
                      color: "white",
                      fontWeight: "bold",
                    }}
                    className="mb-2"
                  >
                    Work Flow Details
                  </Accordion.Header>
                  <Accordion.Body>
                    No Work Flow Details Available
                  </Accordion.Body>
                </Accordion.Item>
              )}

              <Accordion.Item eventKey="transaction">
                <Accordion.Header
                  style={_accordionHeaderStyle}
                  className="mb-2"
                >
                  Application Transaction Details
                </Accordion.Header>
                <Accordion.Body>
                  <div style={{ overflowX: "auto" }}>
                    <table
                      className="table small table-bordered"
                      style={{ maxWidth: "100%", tableLayout: "fixed" }}
                    >
                      <thead style={styles.headerStyle}>
                        <tr>
                          <th style={{ width: "10%" }}>Fruits Id</th>
                          <th style={{ width: "10%" }}>Beneficiary Id</th>
                          <th style={{ width: "10%" }}>Scheme Amount</th>
                          <th style={{ width: "10%" }}>Sanction No</th>
                          <th style={{ width: "10%" }}>Financial Year</th>
                          <th style={{ width: "10%" }}>Payment Mode</th>
                          <th style={{ width: "10%" }}>File Name</th>
                          <th style={{ width: "10%" }}>DBT Push Type</th>
                          <th style={{ width: "10%" }}>Status</th>
                          <th style={{ width: "10%" }}>Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewDetailsData?.applicationTransactionDetails
                          ?.length > 0 ? (
                          viewDetailsData.applicationTransactionDetails.map(
                            (transaction, index) => (
                              <tr key={index}>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.fruitsId || "N/A"}
                                </td>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.beneficiaryId || "N/A"}
                                </td>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.schemeAmount || "N/A"}
                                </td>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.sanctionNo || "N/A"}
                                </td>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.financialYear || "N/A"}
                                </td>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.paymentMode || "N/A"}
                                </td>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.fileName || "N/A"}
                                </td>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.dbtPushType || "N/A"}
                                </td>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.status || "N/A"}
                                </td>
                                <td style={{ wordBreak: "break-word" }}>
                                  {transaction.remarks || "N/A"}
                                </td>
                              </tr>
                            )
                          )
                        ) : (
                          <tr>
                            <td colSpan="10" className="text-center">
                              No Transaction Details Available
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Accordion.Body>
              </Accordion.Item>
            </Accordion>
          )}
        </Modal.Body>
        <Modal.Footer style={{ background: "#f4f7fb", borderTop: "1px solid #e3eaf4", padding: "14px 22px" }}>
          <Button
            onClick={handleCloseModal2}
            style={{ background: "#f1f5f9", border: "1px solid #dce8f5", borderRadius: "7px", padding: "8px 22px", fontWeight: "500", fontSize: "13px", color: "#374151" }}
          >
            Close
          </Button>
        </Modal.Footer>
      </Modal>
      {/* <Modal show={showModal6} onHide={handleCloseModal6} size="xl">
        <Modal.Header closeButton>
          <Modal.Title>Check Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <table className="table small table-bordered">
            <tbody>
              <tr>
                <td style={styles.ctstyle}>DeptCode:</td>
                <td>{checkFileDetails.deptCode}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>SchemeID:</td>
                <td>{checkFileDetails.schemeId}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>ComponentTypeID:</td>
                <td>{checkFileDetails.componentTypeId}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>ComponentID:</td>
                <td>{checkFileDetails.componentId}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>SubComponentID:</td>
                <td>{checkFileDetails.subComponentId}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>PaymentMode:</td>
                <td>{checkFileDetails.paymentMode}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>PaymentType:</td>
                <td>{checkFileDetails.paymentType}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>BenRecordCount:</td>
                <td>{checkFileDetails.benRecordCount}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>BeneficiaryID:</td>
                <td>{checkFileDetails.beneficiaryId}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>RegNo:</td>
                <td>{checkFileDetails.farmerRegNo}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>PeriodFrom:</td>
                <td>{checkFileDetails.periodFrom}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>PeriodTo:</td>
                <td>{checkFileDetails.periodTo}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>MobileNo:</td>
                <td>{checkFileDetails.mobileNumber}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>SanctionAmount:</td>
                <td>{checkFileDetails.sanctionAmount}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>LGDistrict:</td>
                <td>{checkFileDetails.lgDistrict}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>LGTaluk:</td>
                <td>{checkFileDetails.lgTaluk}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>SanctionNo:</td>
                <td>{actionData.sanctionNo}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>Finyear:</td>
                <td>{checkFileDetails.finYear}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>DDOCode:</td>
                <td>{checkFileDetails.ddoCode}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>DistrictCode:</td>
                <td>{checkFileDetails.districtCode}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>TalukCode:</td>
                <td>{checkFileDetails.talukCode}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>HobliCode:</td>
                <td>{checkFileDetails.hobliCode}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>VillageCode:</td>
                <td>{checkFileDetails.villageCode}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>SurveyNo:</td>
                <td>{checkFileDetails.surveyNumber}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>Surnoc:</td>
                <td>{checkFileDetails.surNoc}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>Hissano:</td>
                <td>{checkFileDetails.hissaNumber}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>LandCode:</td>
                <td>{checkFileDetails.landCode}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>OwnerNo:</td>
                <td>{checkFileDetails.ownerNumber}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>MainOwnerNo:</td>
                <td>{checkFileDetails.mainOwnerNumber}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>OwnerName:</td>
                <td>{checkFileDetails.ownerName}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>ExtAcre:</td>
                <td>{checkFileDetails.extAcre}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>ExtGunta:</td>
                <td>{checkFileDetails.extGunta}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>ExtfGunta:</td>
                <td>{checkFileDetails.extFGunta}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>DevAcre:</td>
                <td>{checkFileDetails.devAcre}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>DevGunta:</td>
                <td>{checkFileDetails.devGunta}</td>
              </tr>
              <tr>
                <td style={styles.ctstyle}>DevfGunta:</td>
                <td>{checkFileDetails.devFGunta}</td>
              </tr>
            </tbody>
          </table>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal6}>
            Close
          </Button>
        </Modal.Footer>
      </Modal> */}
      <Modal show={showModal6} onHide={handleCloseModal6} size="xl">
        <Modal.Header closeButton>
          <Modal.Title>Check Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {checkFileDetails.length > 0 ? (
            checkFileDetails.map((detail, index) => (
              <div key={index} className="mb-4">
                <h6 className="mt-3 text-primary">Application #{index + 1}</h6>
                <table className="table small table-bordered">
                  <tbody>
                    <tr>
                      <td style={styles.ctstyle}>DeptCode:</td>
                      <td>{detail.deptCode}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>SchemeID:</td>
                      <td>{detail.schemeId}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>ComponentTypeID:</td>
                      <td>{detail.componentTypeId}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>ComponentID:</td>
                      <td>{detail.componentId}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>SubComponentID:</td>
                      <td>{detail.subComponentId}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>PaymentMode:</td>
                      <td>{detail.paymentMode}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>PaymentType:</td>
                      <td>{detail.paymentType}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>BenRecordCount:</td>
                      <td>{detail.benRecordCount}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>BeneficiaryID:</td>
                      <td>{detail.beneficiaryId}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>RegNo:</td>
                      <td>{detail.farmerRegNo}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>PeriodFrom:</td>
                      <td>{detail.periodFrom}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>PeriodTo:</td>
                      <td>{detail.periodTo}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>MobileNo:</td>
                      <td>{detail.mobileNumber}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>SanctionAmount:</td>
                      <td>{detail.sanctionAmount}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>LGDistrict:</td>
                      <td>{detail.lgDistrict}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>LGTaluk:</td>
                      <td>{detail.lgTaluk}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>SanctionNo:</td>
                      <td>{actionData.sanctionNo}</td> {/* ✅ correct field */}
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Finyear:</td>
                      <td>{detail.finYear}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>DDOCode:</td>
                      <td>{detail.ddoCode}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>DistrictCode:</td>
                      <td>{detail.districtCode}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>TalukCode:</td>
                      <td>{detail.talukCode}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>HobliCode:</td>
                      <td>{detail.hobliCode}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>VillageCode:</td>
                      <td>{detail.villageCode}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>SurveyNo:</td>
                      <td>{detail.surveyNumber}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Surnoc:</td>
                      <td>{detail.surNoc}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>Hissano:</td>
                      <td>{detail.hissaNumber}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>LandCode:</td>
                      <td>{detail.landCode}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>OwnerNo:</td>
                      <td>{detail.ownerNumber}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>MainOwnerNo:</td>
                      <td>{detail.mainOwnerNumber}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>OwnerName:</td>
                      <td>{detail.ownerName}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>ExtAcre:</td>
                      <td>{detail.extAcre}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>ExtGunta:</td>
                      <td>{detail.extGunta}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>ExtfGunta:</td>
                      <td>{detail.extFGunta}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>DevAcre:</td>
                      <td>{detail.devAcre}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>DevGunta:</td>
                      <td>{detail.devGunta}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>DevfGunta:</td>
                      <td>{detail.devFGunta}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ))
          ) : (
            <p>No details found.</p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal6}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Layout>
  );
}

export default DashboardReportList;
