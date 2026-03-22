# RemitFlow — Cross-Border Remittance Platform
> Nigeria · Benin · Niger | NGN ⇄ XOF

---

## 🚀 Quick Start

### Step 1 — Configure backend
```bash
cd server
cp .env.example .env   # then edit MONGO_URI and JWT_SECRET
```

### Step 2 — Start backend
```bash
cd server && npm install && npm run dev
# → http://localhost:5000
```

### Step 3 — Start frontend
```bash
cd client && npm install && npm run dev
# → http://localhost:5173
```

---

## 👥 Three Roles

| Role  | Access | Login redirect |
|-------|--------|---------------|
| `user`  | `/dashboard` — send, deposit (card), withdraw at agents | `/dashboard` |
| `agent` | `/agent` — accept deposits, authorize withdrawals | `/agent` |
| `admin` | `/admin` — manage users/agents, commissions, KYC | `/admin` |

### Create Admin (MongoDB shell)
```javascript
db.users.updateOne({ email: "you@email.com" }, { $set: { role: "admin" } })
```

### Create Agent (Admin panel → Agents → Create Agent)
Agents are created by admins. They receive a unique code like `AGT-NG-0001`.

---

## 💱 Exchange Rates & Fees

| From | To  | Rate  | Platform Fee | Agent Commission |
|------|-----|-------|-------------|-----------------|
| NGN  | XOF | 0.75  | 1.5%        | —               |
| XOF  | NGN | 1.333 | 1.5%        | —               |
| Any  | Any (same) | 1.0 | 0%   | 0.5% (agent ops)|

---

## 🔄 Core Flows

### User — Card Deposit
1. Go to **Deposit** → choose amount & currency
2. Enter fake card details (Visa: 4xxx, Mastercard: 5xxx)
3. Animated processing screen → wallet credited

### User — Cash Withdrawal (via Agent)
1. Go to **Withdraw** → enter agent code (e.g. `AGT-NG-0001`)
2. Agent is looked up and confirmed
3. Submit → wallet debited, reference generated
4. Show reference to agent at outlet → agent authorizes → cash paid

### Agent — Accept Cash Deposit
1. Customer brings cash to outlet
2. Agent goes to **Accept Deposit** → enters customer email + amount + currency
3. Customer wallet credited · Agent earns 0.5% commission

### Agent — Authorize Withdrawal
1. Customer shows reference at outlet
2. Agent goes to **Withdrawals** → sees pending requests
3. Enter reference manually OR click **Authorize** on the list
4. Pay cash to customer · Agent earns 0.5% commission
5. Can also **Reject** (funds returned to user automatically)

### Admin — Commission Report
`/admin/commissions` → select period (7/30/90/365 days)
- Total platform fees from cross-border sends
- Total agent commissions paid out
- Per-agent breakdown with transaction counts

---

## 📁 Project Structure

```
remitflow/
├── server/
│   ├── controllers/
│   │   ├── authController.js        User auth (register/login/profile)
│   │   ├── walletController.js      Card deposit + balance
│   │   ├── transferController.js    Cross-border send + history
│   │   ├── agentController.js       Agent operations
│   │   └── adminController.js       Admin management + reports
│   ├── models/
│   │   ├── User.js     roles: user | agent | admin
│   │   ├── Wallet.js   NGN | XOF
│   │   └── Transaction.js  types: send|receive|card_deposit|agent_deposit|agent_withdrawal
│   ├── routes/         authRoutes, walletRoutes, transferRoutes, agentRoutes, adminRoutes
│   ├── services/       exchangeService (rates+fees), walletService (double-entry)
│   └── server.js
│
└── client/src/
    ├── components/     Layout, AgentLayout, AdminLayout, Navbar, Sidebar, TransactionTable
    ├── pages/
    │   ├── Login, Register, Dashboard, SendMoney, CardDeposit, Withdraw, Transactions, Profile
    │   ├── agent/      AgentDashboard, AgentDeposit, AgentWithdrawals, AgentTransactions
    │   └── admin/      AdminDashboard, AdminUsers, AdminAgents, AdminTransactions, AdminCommissions
    └── context/AuthContext.jsx
```

---

## 🔐 API Endpoints

```
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/profile

GET  /api/wallet/balance
POST /api/wallet/card-deposit

POST /api/transfer/send
GET  /api/transfer/transactions
GET  /api/transfer/rate?from=NGN&to=XOF&amount=1000

GET  /api/agent/find/:code           ← user: look up agent
POST /api/agent/withdrawal/request   ← user: request cash withdrawal
GET  /api/agent/dashboard            ← agent only
POST /api/agent/deposit              ← agent only
POST /api/agent/withdrawal/authorize ← agent only
POST /api/agent/withdrawal/reject    ← agent only
GET  /api/agent/pending-withdrawals  ← agent only
GET  /api/agent/transactions         ← agent only

GET  /api/admin/dashboard
GET  /api/admin/users
GET  /api/admin/agents
POST /api/admin/agents/create
PATCH /api/admin/agents/:id/approve
PATCH /api/admin/users/:id/freeze
PATCH /api/admin/users/:id/kyc
GET  /api/admin/transactions
GET  /api/admin/commissions?period=30
```
