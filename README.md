# 🏏 Booki11 Platform: Comprehensive P2P Cricket Betting & Trading Ecosystem

Booki11 is a production-grade, full-stack ecosystem designed for real-time peer-to-peer (P2P) cricket betting and secure coin trading. Built with a focus on high performance, real-time data synchronization, and scalable architecture, this platform eliminates the traditional bookmaker by allowing users to bet against each other directly.

---

## 🏗️ System Architecture & Modules

The platform is divided into three specialized interconnected modules:

1.  **Backend API**: The central engine (Node.js/Express) handling business logic, betting engines, and automated settlements.
2.  **Frontend App**: A high-performance user interface (Next.js 15/React 19) for bettors and traders.
3.  **Partners Portal**: A robust administrative dashboard (Next.js 15) for platform owners, partners, and support staff.

---

## 🔥 Key Feature Highlights

### 🏟️ Advanced Betting Engine
- **P2P Matching**: Users create betting offers; others accept them. The system acts as a neutral facilitator.
- **Real-Time Odds**: Powered by **Socket.io**, providing sub-second updates for live matches.
- **Smart Settlement**: An automated engine that fetches data from **SportMonks API** to settle bets instantly upon match conclusion.
- **Bet Management**: Support for multiple bet types with automated commission calculation.

### 💰 P2P Trading & Wallet System
- **Escrow-Protected Trading**: Secure marketplace for buying/selling platform coins between users.
- **Multi-State Balances**: Tracks `Main Balance`, `Locked Balance` (for active bets), and `Pending Transactions`.
- **Transaction Ledger**: Complete audit trail for every single coin movement within the platform.

### 🛠️ Administrative & Partner Control
- **RBAC (Role-Based Access Control)**: Granular permissions for Super Admins, Regional Partners, and Support Agents.
- **User Governance**: Capability to monitor user activity, adjust balances, and manage KYC/Account status.
- **Financial Analytics**: Deep insights into platform revenue, partner commissions, and betting volumes.

---

## 🛠️ Detailed Technology Stack

### **Frontend & Partners Portal**
- **Framework**: Next.js 15 (App Router), React 19.
- **Styling**: Tailwind CSS 4 (Utility-first, high performance).
- **State Management**: React Context API & Server Actions.
- **Authentication**: NextAuth.js (Auth.js) with JWT strategy.
- **Icons**: Lucide React.

### **Backend Server**
- **Runtime**: Node.js & Express.js.
- **Database**: PostgreSQL (via Prisma ORM).
- **Caching & Real-time**: Redis (Upstash) and Socket.io.
- **Task Scheduling**: Node-cron for background settlement checks.

---

## 🚀 Performance Optimizations
- **Database Efficiency**: Optimized Prisma queries resulting in an **85% reduction** in unnecessary DB hits.
- **Redis Integration**: Utilizing `SCAN` instead of `KEYS` to prevent blocking during high-traffic match hours.
- **Cost Management**: Conditional API polling to reduce external Sports Data provider costs ($60-110 saved monthly).

---

## 🛠️ Installation & Development Setup

### Prerequisites
- Node.js (v18+)
- PostgreSQL Database
- Redis Instance

### 1. Clone the Repository
```bash
git clone [https://github.com/coderrony/Booki11-Platform.git](https://github.com/coderrony/Booki11-Platform.git)
cd Booki11-Platform
