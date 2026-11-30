import { Card, Row, Col } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import api from "../../../src/services/auth/api";
import TrainingOutcomeSection from "./TrainingOutcomeSection";

const baseURL = process.env.REACT_APP_API_BASE_URL_TRAINING;

const displayDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

// Attach key events and assessment to a completed training schedule
function TrainingEventsAssessment() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [training, setTraining] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(baseURL + `trSchedule/get-join/${id}`)
      .then((response) => {
        setTraining(response.data.content || {});
        setLoading(false);
      })
      .catch(() => {
        setTraining({});
        setLoading(false);
      });
  }, [id]);

  const cell = { backgroundColor: "rgb(248, 248, 249, 1)", color: "rgb(0, 0, 0)", width: "25%" };

  return (
    <Layout title={t("Training Events & Assessment")}>
      <style>{pageStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
          <Block.HeadBetween>
            <Block.HeadContent>
              <Block.Title tag="h2" className="sh-page-title">
                {t("Training Events & Assessment")}
              </Block.Title>
            </Block.HeadContent>
            <Block.HeadContent>
              <Link to="/seriui/training-schedule-list" className="btn btn-primary sh-cta-btn">
                <Icon name="arrow-long-left" />
                <span>{t("Go To List")}</span>
              </Link>
            </Block.HeadContent>
          </Block.HeadBetween>
        </div>
      </Block.Head>

      <Block className="mt-n4">
        <Card>
          <Card.Header className="sh-section-header">
            <Icon name="eye" />
            <span>{t("Training Details")}</span>
          </Card.Header>
          <Card.Body>
            {loading ? (
              <div className="text-center">{t("Loading...")}</div>
            ) : (
              <Row>
                <Col lg="12">
                  <table className="table small table-bordered mb-0">
                    <tbody>
                      <tr>
                        <td style={cell}>{t("ID")}:</td>
                        <td>{training.trScheduleId}</td>
                        <td style={cell}>{t("Training Group")}:</td>
                        <td>{training.trGroupMasterName}</td>
                      </tr>
                      <tr>
                        <td style={cell}>{t("Training Program")}:</td>
                        <td>{training.trProgramMasterName}</td>
                        <td style={cell}>{t("Training Course")}:</td>
                        <td>{training.trCourseMasterName}</td>
                      </tr>
                      <tr>
                        <td style={cell}>{t("Training Start Date")}:</td>
                        <td>{displayDate(training.trStartDate)}</td>
                        <td style={cell}>{t("Date Of Completion")}:</td>
                        <td>{displayDate(training.trDateOfCompletion)}</td>
                      </tr>
                      <tr>
                        <td style={cell}>{t("No Of Participant")}:</td>
                        <td>{training.trNoOfParticipant}</td>
                        <td style={cell}>{t("Place")}:</td>
                        <td>{training.place}</td>
                      </tr>
                    </tbody>
                  </table>
                </Col>
              </Row>
            )}
          </Card.Body>
        </Card>

        <TrainingOutcomeSection trScheduleId={id} startDate={training.trStartDate} editable />
      </Block>
    </Layout>
  );
}

const pageStyles = `
  .sh-page-header {
    padding: 20px 24px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border-radius: 12px;
    box-shadow: 0 6px 18px rgba(30, 103, 168, 0.22);
    margin-bottom: 22px;
  }
  .sh-page-title { color: #ffffff !important; font-weight: 700; margin: 0; }
  .sh-cta-btn {
    background: #ffffff !important;
    color: #1e67a8 !important;
    border: none !important;
    font-weight: 600;
  }
  .sh-section-header {
    font-weight: 700 !important;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important;
    color: #ffffff !important;
    padding: 12px 20px !important;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sh-section-header .icon { color: #ffffff !important; }
  .table thead th { background-color: #eef4fc; color: #2b3a55; white-space: nowrap; }
`;

export default TrainingEventsAssessment;
