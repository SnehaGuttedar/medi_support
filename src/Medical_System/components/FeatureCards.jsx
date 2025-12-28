import React from "react";
import { useNavigate } from "react-router-dom";

// Presentational grid of cards with icons that navigate to action routes
export default function FeatureCards() {
  const navigate = useNavigate();
  const items = [
    {
      key: "deep",
      title: "Deep Info & QR",
      desc: "Enter PIN to view/edit deep data.",
      icon: "🧬",
      to: "/action/deep",
    },
    {
      key: "reco",
      title: "Recommendations",
      desc: "Personalized health advice.",
      icon: "📊",
      to: "/action/recommendations",
    },
    {
      key: "rem",
      title: "Reminders",
      desc: "Medication and test alerts.",
      icon: "⏰",
      to: "/action/reminders",
    },
    {
      key: "consult",
      title: "Consultations",
      desc: "Doctors and visits.",
      icon: "🩺",
      to: "/action/consultations",
    },
    {
      key: "history",
      title: "History / Export",
      desc: "Timeline and downloads.",
      icon: "🗂️",
      to: "/action/history",
    },
  ];

  return (
    <div className="card">
      <h2 className="card-title">Quick Actions</h2>
      <div className="feature-cards">
        {items.map((it) => (
          <button
            key={it.key}
            className="feature-card"
            onClick={() => navigate(it.to)}
            aria-label={it.title}
          >
            <div className="feature-icon" aria-hidden>
              <span>{it.icon}</span>
            </div>
            <div className="feature-body">
              <div className="feature-title">{it.title}</div>
              <div className="feature-desc">{it.desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
