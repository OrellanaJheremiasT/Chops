<div align="center">

# Chops

**Inventory & Sales Management**

A modern retail management platform for organizing products, monitoring inventory, recording sales, and understanding store performance.

[![MIT License](https://img.shields.io/github/license/OrellanaJheremiasT/Chops?style=for-the-badge)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/OrellanaJheremiasT/Chops?style=for-the-badge)](https://github.com/OrellanaJheremiasT/Chops/commits/main)
[![Issues](https://img.shields.io/github/issues/OrellanaJheremiasT/Chops?style=for-the-badge)](https://github.com/OrellanaJheremiasT/Chops/issues)
[![Stars](https://img.shields.io/github/stars/OrellanaJheremiasT/Chops?style=for-the-badge)](https://github.com/OrellanaJheremiasT/Chops/stargazers)

![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Java](https://img.shields.io/badge/Java-25-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4-6DB33F?logo=springboot&logoColor=white)
![Maven](https://img.shields.io/badge/Maven-Wrapper-C71A36?logo=apachemaven&logoColor=white)

</div>

---

## About Chops

**Chops** is a web-based inventory and sales management project designed for convenience stores and other small retail businesses. It aims to bring everyday store operations into one interface: product catalogs, stock by location, point-of-sale workflows, inventory movements, shrinkage, and operational reporting.

The project uses a **React + TypeScript** frontend and a **Java + Spring Boot** REST API. Development is incremental: some screens operate with demo data while backend integration and durable persistence are being expanded.

## Features

| Module | Current scope |
| --- | --- |
| **Dashboard** | Branch KPIs, stock alerts, losses and sales charts based on receipt prices |
| **Products** | Product catalog, categories, and independent SKUs for variants |
| **Locations** | Branches with exhibition and warehouse storage areas |
| **Inventory** | Stock balances by location, consolidated views, and movement registration |
| **Sales** | Exhibition checkout with cart, payment selection, receipts and recent sales |
| **Stock Movements** | Receive, dispatch, and transfer inventory with movement history |
| **Losses & Shrinkage** | Register expired, damaged, quality-related, and other losses; distinguish confirmed theft from unexplained shortages |
| **Physical Stock Count** | Compare counted quantities with recorded stock and document discrepancies |
| **Reports & Analytics** | Period filters, operational summaries, period closings, and CSV/JSON exports |
| **Interface** | Responsive layout, light/dark themes, and English/Spanish language options |

> **Data sources.** In development and builds with `VITE_API_URL`, Dashboard, Inventory, Movements, Sales, Losses, Physical Stock Count and Reports share the Spring Boot ledger. Restarting the API clears its in-memory records, including period closings. Pages without an API URL uses the separate browser ledger and local closings. A failed API request does not switch the page to demo mode.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8 |
| Routing & UI | React Router, lucide-react, custom UI components |
| Backend | Java 25, Spring Boot 4, REST API |
| Build tools | npm, Maven Wrapper |
| Automation | GitHub Actions, Dependabot |
| Current data handling | In-memory backend services; browser-local/demo state in parts of the frontend |
| Planned persistence | Database-backed storage and fully integrated transactions |

## Repository structure

```text
Chops/
├── apps/
│   └── web/                 # React + TypeScript application
├── services/
│   └── api/                 # Spring Boot REST API
├── .github/
│   └── workflows/           # Automation and deployment workflows
├── .gitignore
├── LICENSE
└── README.md
```

## Requirements

- [Git](https://git-scm.com/)
- [Node.js 24](https://nodejs.org/) and npm
- [Java JDK 25](https://adoptium.net/)
- Optional: [Visual Studio Code](https://code.visualstudio.com/)

The backend includes **Maven Wrapper**, so a separate Maven installation is not required.

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/OrellanaJheremiasT/Chops.git
cd Chops
```

### 2. Start the backend

From the repository root:

```bash
cd services/api
./mvnw spring-boot:run
```

On **Windows PowerShell**:

```powershell
cd services/api
.\mvnw.cmd spring-boot:run
```

The API runs at `http://localhost:8080`. Check its health endpoint at:

`http://localhost:8080/api/v1/health`

### 3. Start the frontend

Open a **second terminal** at the repository root:

```bash
cd apps/web
npm install
npm run dev
```

On Windows PowerShell, if the execution policy blocks `npm.ps1`, run `npm.cmd install` and `npm.cmd run dev` instead.

Open `http://localhost:5173` in your browser. During local development, Vite proxies `/api` requests to `http://localhost:8080`.
If that port is already in use, start Spring on a free local port and set
`CHOPS_DEV_PROXY_TARGET` to its origin in `apps/web/.env.development.local` before
starting Vite. A value exported in the terminal takes precedence. For registration
and Account, use the same dev API that serves `/api/v1/auth/profile` (401 when
signed out). A 404 here indicates an older or inactive authentication module.

## REST API

See the [P2-1 API contract](docs/contrato-api-v1.md) for request and response fields, filters, status codes, error details and examples used by the web client.

For a local operator session, start the API with the `dev` profile and set
`CHOPS_DEV_PASSWORD` in the backend environment. The username is `operator`.
The [development login walkthrough](docs/contrato-api-v1.md#sesión-de-desarrollo)
includes PowerShell commands for startup, login and the protected session check.
The welcome page links to GitHub, sign-in and account creation. Enter an email or
existing username, then the password. Pages without an API offers **Open demo**.
New development accounts last until the API restarts. Open **Settings → Account**
to edit your profile, photo or password. Use **Settings → Sign out**
to end it. API clients must retain the session cookie when calling sales,
inventory and losses. The static Pages demo runs locally without an account.

The backend currently provides endpoints in these areas:

| Area | Base path |
| --- | --- |
| API health | `/api/v1/health` |
| Development login and session | `/api/v1/auth/login`, `/api/v1/auth/session` (dev profile) |
| Product catalog | `/api/v1/products` |
| Branches | `/api/v1/branches` |
| Storage locations | `/api/v1/locations` |
| Inventory balances | `/api/v1/inventory/balances` |
| Inventory movements | `/api/v1/inventory/movements` |
| Sales (GET, POST) | `/api/v1/sales` |
| Losses (GET, POST) | `/api/v1/losses` |
| Physical stock counts (GET, POST) | `/api/v1/inventory/counts` |
| Dashboard and report data (GET) | `/api/v1/reports` |
| Period closings (GET, POST) | `/api/v1/reports/closings` |

A stock count sends `sku`, `locationId`, `expected`, `counted` and an optional `note`. Zero is valid. A stale or unchanged balance returns HTTP 409 without an adjustment. Accepted differences create one inventory movement. Shortages remain unexplained unless separately investigated.

Dashboard and Reports read the same stock and movement snapshot. Receipt identifiers link sales to movements and preserve the original price. An ordinary dispatch is excluded from sales even when its reason resembles a receipt.

A closing sends `name`, inclusive `start` and `end` dates, the browser's `timeZone` and `lastMovementId` (zero for an empty ledger). The API copies period operations and current balances by SKU and location. A duplicate period or a changed ledger returns HTTP 409. Download closing JSON before restarting the API to keep a copy.

Checkout sends the location, payment method, amount received and the SKU, quantity and displayed unit price of each line. The server checks prices and stock before any exit. Card payments are simulated. Each loss creates one exit and retains its reason and note. The API catalog does not provide unit costs, so live loss reports omit cost estimates.

Inventory movement quantities are positive whole units. A request containing `1.7` returns HTTP 400 before either balance or the movement history changes. A numeric value such as `2.0` represents two units.

The API and demo cap total available inventory at 9,007,199,254,740,991 units so balances remain exact in JavaScript. Receipts that would exceed the limit return HTTP 409 in the API. Transfers conserve the total. Checkout uses active exhibition locations.

Products carry an opaque `revision`. The web client includes the revision it opened in the product update. A stale update returns HTTP 409 with `Product has changed`. Older clients may omit the revision. Demo catalogs created before this field are upgraded when a product is edited.

> Backend services currently keep core data **in memory**. Restarting the API can reset this data. Persistent database storage remains a future milestone.

## Quality checks

**Frontend build:**

```bash
cd apps/web
npm run build
```

**Frontend lint and regression tests** (from `apps/web`)

```bash
npm run lint
npm test
```

**Backend tests:**

```bash
cd services/api
./mvnw clean test
```

On Windows, replace `./mvnw` with `.\mvnw.cmd`.

## Development status & roadmap

**Status: Under active development.** The interface and initial API modules exist, but the project is not yet a fully integrated production-ready retail system.

- [x] React + TypeScript frontend and Spring Boot project structure
- [x] Responsive navigation, custom controls, dark/light themes, and EN/ES support
- [x] Product, location, and inventory API foundations
- [x] Inventory movements, losses, stock counts, and reporting interfaces
- [x] CSV/JSON export capabilities in reports
- [x] GitHub Actions workflows and Dependabot configuration
- [x] Connect sales and losses to the inventory and stock movements API
- [x] Connect dashboard, stock counts and reports to the same ledger
- [ ] Replace in-memory/demo data with persistent database storage
- [ ] Extend end-to-end coverage across demo and API workflows
- [ ] Authentication, authorization, and production security hardening
- [ ] Deploy and validate the complete frontend + backend solution

See [repository conventions](AGENTS.md) and the [refactoring audit](docs/refactorizacion.md) for module boundaries, verification results and remaining risks.

## Contributing

Contributions and suggestions are welcome through [GitHub Issues](https://github.com/OrellanaJheremiasT/Chops/issues) and Pull Requests.

1. Create a new branch from `dev`, such as `feature/your-feature`.
2. Implement and test your changes.
3. Open a Pull Request targeting `dev`.
4. Changes can be promoted to `main` after review.

## License

Released under the [MIT License](LICENSE).

## Author

**Jheremias T. Orellana** — [@OrellanaJheremiasT](https://github.com/OrellanaJheremiasT)

---

<div align="center">

**Chops — Inventory & Sales Management**

If you find this project interesting, consider giving it a star.

</div>
