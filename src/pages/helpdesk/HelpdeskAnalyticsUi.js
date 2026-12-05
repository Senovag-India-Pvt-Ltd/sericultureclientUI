import React from "react";
import { Card, Col } from "react-bootstrap";
import { Icon } from "../../components";

/**
 * Shared look of the Helpdesk Analytics page (Trends, SLA Performance, Corrective Action Register), matching the
 * Helpdesk Dashboard: tinted stat tiles with an icon, and white cards with a blue gradient section header.
 * Styles: HELPDESK_ANALYTICS_STYLES (rendered once by HelpdeskAnalytics).
 */

/** Stat tile: label, big value, optional hint; colour is a #rrggbb accent. */
export function KpiTile({ label, value, color, hint, icon = "growth" }) {
  return (
    <Col xs={6} md={4} xl>
      <Card
        className="ha-kpi h-100"
        style={{
          // Light tint of the accent colour on a solid white base, so the page background never shows through.
          background: `linear-gradient(135deg, ${color}0d 0%, ${color}24 100%), #ffffff`,
          boxShadow: `0 6px 20px ${color}26`,
          borderLeft: `4px solid ${color}`,
        }}
      >
        <Card.Body>
          <div className="ha-kpi-bubble" />
          <div className="d-flex justify-content-between align-items-start gap-2" style={{ position: "relative" }}>
            <div style={{ minWidth: 0 }}>
              <div className="ha-kpi-label" style={{ color }}>{label}</div>
              <div className="ha-kpi-value" style={{ color }}>{value}</div>
              {hint && <div className="ha-kpi-hint">{hint}</div>}
            </div>
            <div className="ha-kpi-icon" style={{ background: color }}>
              <Icon name={icon} />
            </div>
          </div>
        </Card.Body>
      </Card>
    </Col>
  );
}

/** White rounded card with a blue gradient header (icon + title, optional note / actions on the right). */
export function SectionCard({ title, icon = "bar-chart", note, actions, className = "", bodyClassName = "", children }) {
  return (
    <Card className={`ha-card ${className}`}>
      <Card.Header className="ha-section-header">
        <span className="ha-section-icon">
          <Icon name={icon} />
        </span>
        <span className="ha-section-title">{title}</span>
        {note != null && <span className="ha-section-note">{note}</span>}
        {actions && <span className="ms-auto d-flex gap-2 align-items-center">{actions}</span>}
      </Card.Header>
      <Card.Body className={bodyClassName}>{children}</Card.Body>
    </Card>
  );
}

export const HELPDESK_ANALYTICS_STYLES = `
  .ha-page .form-control,
  .ha-page .form-select {
    border: 1px solid #d4e0ee;
    border-radius: 10px;
    font-size: 13.5px;
    color: #2a3f5f;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .ha-page .form-control:focus,
  .ha-page .form-select:focus {
    border-color: #1e67a8;
    box-shadow: 0 0 0 3px rgba(30, 103, 168, 0.15);
  }
  .ha-page .form-label { font-weight: 600; color: #1a3c6e; font-size: 13px; }

  /* Page header */
  .ha-page-header {
    padding: 20px 24px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border-radius: 12px;
    box-shadow: 0 6px 18px rgba(30, 103, 168, 0.22);
    margin-bottom: 22px;
  }
  .ha-page-title { margin-bottom: 4px; color: #ffffff !important; font-weight: 700; letter-spacing: 0.2px; }
  .ha-page-subtitle { color: rgba(255, 255, 255, 0.88); font-size: 13px; }
  .ha-cta-btn {
    background: #ffffff !important;
    color: #1e67a8 !important;
    border: none !important;
    box-shadow: 0 4px 12px rgba(12, 40, 68, 0.25);
    font-weight: 700;
    border-radius: 8px;
    transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
  }
  .ha-cta-btn:hover { background: #eef6ff !important; transform: translateY(-1px); box-shadow: 0 6px 16px rgba(12, 40, 68, 0.32); }

  /* Cards with gradient section header */
  .ha-card {
    border: none !important;
    border-radius: 16px !important;
    box-shadow: 0 6px 24px rgba(15, 76, 138, 0.10);
    overflow: hidden;
  }
  .ha-section-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important;
    color: #ffffff !important;
    padding: 12px 20px !important;
    border: none !important;
  }
  .ha-section-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.22);
    font-size: 15px;
    flex-shrink: 0;
  }
  .ha-section-title { font-weight: 700; font-size: 0.95rem; letter-spacing: 0.3px; }
  .ha-section-note {
    padding: 2px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.18);
    border: 1px solid rgba(255, 255, 255, 0.25);
    font-size: 11.5px;
    font-weight: 600;
  }
  .ha-section-header .btn-light { background: #ffffff; color: #1e67a8; border: none; font-weight: 600; border-radius: 8px; }
  .ha-section-header .form-select { border: none; }
  .ha-toolbar {
    background: linear-gradient(135deg, #f8f9ff 0%, #eef3fc 100%);
    padding: 14px 20px;
    border-bottom: 1px solid #e3ecf7;
  }
  .ha-help { font-size: 12.5px; color: #526484; line-height: 1.5; }
  .ha-note {
    background: #eef6ff;
    border: 1px solid #d1e6fd;
    border-left: 4px solid #1e67a8;
    border-radius: 10px;
    color: #1a3c6e;
    font-size: 13px;
    padding: 10px 14px;
    margin-bottom: 16px;
  }

  /* Stat tiles */
  .ha-kpi {
    border-top: none !important;
    border-right: none !important;
    border-bottom: none !important;
    border-radius: 16px !important;
    overflow: hidden;
    transition: transform 0.18s ease, box-shadow 0.18s ease;
  }
  .ha-kpi:hover { transform: translateY(-3px); }
  .ha-kpi .card-body { position: relative; overflow: hidden; padding: 18px 20px; }
  .ha-kpi-bubble {
    position: absolute;
    right: -30px;
    top: -30px;
    width: 120px;
    height: 120px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.55);
  }
  .ha-kpi-label { font-size: 12px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase; margin-bottom: 8px; }
  .ha-kpi-value { font-size: 30px; font-weight: 800; line-height: 1; letter-spacing: -0.5px; margin-bottom: 8px; }
  .ha-kpi-hint { font-size: 12px; color: #3c4d6b; font-weight: 500; }
  .ha-kpi-icon {
    width: 46px;
    height: 46px;
    border-radius: 14px;
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
    flex-shrink: 0;
  }

  /* Tabs as pills */
  .ha-tabs.nav-tabs {
    border: none;
    gap: 8px;
    background: #ffffff;
    padding: 6px;
    border-radius: 14px;
    box-shadow: 0 6px 24px rgba(15, 76, 138, 0.10);
    display: inline-flex;
    flex-wrap: wrap;
    margin-bottom: 18px !important;
  }
  .ha-tabs.nav-tabs .nav-link {
    border: none !important;
    border-radius: 10px;
    color: #1a3c6e;
    font-weight: 600;
    padding: 8px 18px;
    background: transparent;
  }
  .ha-tabs.nav-tabs .nav-link:hover { background: #eef6ff; color: #1e67a8; }
  .ha-tabs.nav-tabs .nav-link.active {
    background: linear-gradient(135deg, #1e67a8 0%, #0f3060 100%) !important;
    color: #ffffff !important;
    box-shadow: 0 4px 12px rgba(15, 76, 138, 0.25);
  }
  .ha-tabs.nav-tabs .nav-link::after { display: none; }

  /* Tables */
  .ha-table { border-radius: 10px; overflow: hidden; border-color: #e3ecf7 !important; }
  .ha-table th {
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 100%) !important;
    color: #ffffff !important;
    font-size: 12.5px;
    font-weight: 600;
    white-space: nowrap;
    border-color: rgba(255, 255, 255, 0.15) !important;
    padding: 10px 12px !important;
  }
  .ha-table td { font-size: 13px; vertical-align: middle; padding: 10px 12px !important; border-color: #e3ecf7 !important; }
  .ha-table tbody tr:nth-child(even) td { background: #f8fbff; }
  .ha-table tbody tr:hover td { background: #eef6ff; }
  .ha-wrap { min-width: 180px; max-width: 320px; white-space: pre-wrap; }

  /* Sub-headings inside pop-ups */
  .ha-card-title { font-weight: 700; color: #1e3a5f; margin-bottom: 10px; padding-left: 10px; border-left: 4px solid #1e67a8; }
`;
