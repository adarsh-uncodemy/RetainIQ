# RetainIQ — AI Churn Prediction + Retention Strategy Agent

A professional, frontend-only React application for exploring customer churn risk and generating retention playbooks. It intentionally has **no backend, API server, or database**.

## Features

- Hybrid interface: dark navigation sidebar with a light content workspace (optional dark content mode in Settings).
- Overview dashboard with live customer metrics, risk distribution, customer plan chart, and priority accounts.
- Customer directory with search, risk/plan filters, add, edit, delete, customer detail drawer, and CSV export.
- CSV import using Papa Parse. Common column names are supported (see below).
- Browser-side churn scoring engine with Low / Medium / High risk bands and explainable risk signals.
- Customer-specific retention recommendations based on risk signals.
- Customer segments, reports, and a local rule-based retention copilot.
- LocalStorage persistence; restore sample data, backup CSV, or clear local data in Settings.
- Responsive desktop, tablet, and mobile layouts.

## Requirements

- Node.js 18+ (Node.js 20 LTS recommended)
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

Create a production build:

```bash
npm run build
npm run preview
```

## CSV import format

Recommended headers:

```csv
name,email,plan,monthlySpend,lastActiveDays,completion,complaints,tenureMonths,paymentFailures,satisfaction,source,city,status
Aarav Sharma,aarav@example.com,Premium,1799,24,15,3,4,1,2,Organic,Delhi,Active
```

The importer also recognizes `customer_name`, `monthly_spend`, `last_active_days`, `completion_rate`, `tenure_months`, and `payment_failures`.

## How the prediction works

`src/utils/engine.js` calculates a heuristic score using inactivity, completion, support complaints, payment failures, satisfaction, and short tenure. Risk bands are:

- Low: score below 38
- Medium: 38–64
- High: 65 and above

The score is a **demo heuristic**, not a calibrated probability and not a trained machine-learning model. The copilot is also local rule-based logic, not a live LLM. Do not use these estimates for consequential customer decisions without validation.

## Data and privacy

Customer records are saved in the current browser's LocalStorage. They are not synchronized between browsers or users. Clearing browser site data may remove them. Use CSV export to create a backup. No login, secure multi-user access, remote persistence, email sending, or live AI API is included.

## Project structure

```text
churn-retention-agent/
├── index.html
├── package.json
├── README.md
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── styles.css
    ├── data/seed.js
    └── utils/engine.js
```
