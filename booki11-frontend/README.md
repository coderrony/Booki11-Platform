# Booki11 Frontend - P2P Cricket Betting Platform

## 📋 Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Features](#features)
- [Pages & Routes](#pages--routes)
- [Component Structure](#component-structure)
- [State Management](#state-management)
- [API Integration](#api-integration)
- [Real-time Features](#real-time-features)
- [Authentication Flow](#authentication-flow)
- [SEO Configuration](#seo-configuration)
- [Styling & Theming](#styling--theming)
- [Setup Instructions](#setup-instructions)
- [Environment Variables](#environment-variables)
- [Vercel Deployment](#vercel-deployment)
- [Performance Optimization](#performance-optimization)
- [Build & Production](#build--production)

---

## Overview

Booki11 Frontend is a modern, production-ready Next.js application that provides a seamless user interface for P2P cricket betting. Built with Next.js 15 App Router, React 19, TypeScript, and Tailwind CSS 4, it delivers exceptional performance and user experience.

### Key Highlights

- ✅ **Next.js 15 with App Router**: Latest features and performance
- ✅ **React 19**: Cutting-edge React features
- ✅ **Tailwind CSS 4**: Modern utility-first styling
- ✅ **TypeScript**: Full type safety
- ✅ **Real-time Updates**: Socket.IO for live scores
- ✅ **Server Components**: Optimal performance
- ✅ **SEO Optimized**: Metadata, sitemaps, structured data
- ✅ **Responsive Design**: Mobile-first approach
- ✅ **Dark Mode**: Theme switching support
- ✅ **Production Ready**: Vercel deployment optimized

---

## Technology Stack

### Core Technologies

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 15.5.0 | React framework with App Router |
| **React** | 19.1.0 | UI library |
| **TypeScript** | 5.x | Type safety |
| **Tailwind CSS** | 4.x | Utility-first CSS |

### UI Components & Libraries

| Library | Purpose |
|---------|---------|
| **Radix UI** | Accessible UI primitives |
| **shadcn/ui** | Pre-built component system |
| **Lucide React** | Icon library |
| **react-hook-form** | Form management |
| **zod** | Schema validation |
| **sonner** | Toast notifications |
| **next-themes** | Dark mode support |

### Data & Communication

| Library | Purpose |
|---------|---------|
| **Socket.IO Client** | Real-time WebSocket communication |
| **axios** (via lib) | HTTP client for API calls |
| **jose** | JWT token handling |
| **date-fns** | Date manipulation |

### Development Tools

- **ESLint**: Code linting
- **Turbopack**: Fast bundler (Next.js 15)
- **PostCSS**: CSS processing
- **TypeScript**: Static type checking

---

## Project Architecture

### Directory Structure

```
booki11-frontend/
├── src/
│   ├── app/                      # Next.js App Router pages
│   │   ├── (auth)/              # Authentication routes (grouped)
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── otp-verification/
│   │   │   └── forgot-password/
│   │   ├── [matchSlug]/         # Dynamic match pages
│   │   ├── account/             # User account page
│   │   ├── bank/                # P2P trading & wallet
│   │   ├── bets/                # Create/view bets
│   │   ├── my-bets/             # User's bet history
│   │   ├── matches/             # All matches list
│   │   ├── messages/            # User notifications
│   │   ├── payment-methods/     # Payment method management
│   │   ├── about/               # About page
│   │   ├── contact/             # Contact page
│   │   ├── faq/                 # FAQ page
│   │   ├── how-it-works/        # Platform guide
│   │   ├── privacy-policy/      # Privacy policy
│   │   ├── terms-conditions/    # Terms & conditions
│   │   ├── responsible-gaming/  # Responsible gaming
│   │   ├── security/            # Security information
│   │   ├── layout.tsx           # Root layout
│   │   ├── page.tsx             # Home page
│   │   ├── robots.ts            # Robots.txt generator
│   │   ├── sitemap.ts           # Sitemap generator
│   │   └── manifest.ts          # PWA manifest
│   │
│   ├── components/              # Reusable components
│   │   ├── BankSection/         # P2P trading components
│   │   ├── BettingOptionsSection/ # Betting UI
│   │   ├── CricketMatch/        # Match cards
│   │   ├── ErrorBoundary/       # Error handling
│   │   ├── Footer/              # Site footer
│   │   ├── GlobalOffersSection/ # Global offers display
│   │   ├── Navbar/              # Navigation bar
│   │   ├── SEO/                 # SEO components
│   │   ├── ui/                  # Shadcn UI components
│   │   └── ...
│   │
│   ├── lib/                     # Library code
│   │   ├── apis/                # API client functions
│   │   │   ├── auth.ts          # Auth API
│   │   │   ├── cricketApi.ts    # Cricket API
│   │   │   ├── bettingApi.ts    # Betting API
│   │   │   ├── walletApi.ts     # Wallet API
│   │   │   ├── offersApi.ts     # Offers API
│   │   │   └── messagesApi.ts   # Messages API
│   │   ├── socket.ts            # Socket.IO client
│   │   ├── auth.ts              # Auth utilities
│   │   ├── utils.ts             # Helper functions
│   │   └── ...
│   │
│   ├── contexts/                # React contexts
│   │   └── AuthContext.tsx      # Authentication state
│   │
│   ├── hooks/                   # Custom React hooks
│   │   ├── useMatchData.ts      # Match data hook
│   │   ├── useOffers.ts         # Offers hook
│   │   └── ...
│   │
│   ├── types/                   # TypeScript types
│   │   ├── auth.ts              # Auth types
│   │   ├── betting.ts           # Betting types
│   │   └── cricket.ts           # Cricket types
│   │
│   ├── schemas/                 # Zod validation schemas
│   │   └── auth.ts              # Auth validation
│   │
│   ├── config/                  # Configuration files
│   │   └── seo.config.ts        # SEO configuration
│   │
│   ├── utils/                   # Utility functions
│   │   ├── bettingUtils.ts      # Betting calculations
│   │   ├── errorMessages.ts     # Error handling
│   │   ├── inputValidation.ts   # Input validation
│   │   └── ...
│   │
│   ├── routes.ts                # Route definitions
│   └── middleware.ts            # Next.js middleware
│
├── public/                      # Static assets
│   ├── images/
│   └── ...
│
├── next.config.ts               # Next.js configuration
├── tailwind.config.ts           # Tailwind configuration
├── tsconfig.json                # TypeScript configuration
├── components.json              # Shadcn UI config
├── package.json
└── .env.local                   # Environment variables
```

### Architecture Layers

```
┌─────────────────────────────────────────────┐
│         User Interface (Pages)              │
│     Next.js App Router + Server Components  │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│      Component Layer (React Components)     │
│  - BettingOptions  - CricketMatch           │
│  - BankSection     - Navbar/Footer          │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│       State Management (Context + Hooks)    │
│  - AuthContext (user state)                 │
│  - useMatchData (match data)                │
│  - useOffers (betting offers)               │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│         API Layer (lib/apis)                │
│  - HTTP Client (fetch/axios)                │
│  - Socket.IO Client                         │
│  - JWT Token Management                     │
└─────────────────┬───────────────────────────┘
                  │
┌─────────────────▼───────────────────────────┐
│      Backend API (booki11-backend)          │
│   Express.js Server @ localhost:8000        │
└─────────────────────────────────────────────┘
```

---

## Features

### 1. User Authentication

- **Registration**: Email, phone, password with validation
- **Email Verification**: OTP-based verification (6-digit code)
- **Login**: Secure JWT authentication with HTTP-only cookies
- **Forgot Password**: OTP-based password reset
- **Session Management**: Persistent login with token refresh
- **Profile Management**: View and update user information

### 2. Live Cricket Matches

- **Live Scores**: Real-time score updates via Socket.IO
- **Match Cards**: Beautiful match display with team flags
- **Match Details**: Detailed view with scoreboards
- **Match Filtering**: Filter by status (live, upcoming, completed)
- **Team Information**: Team names, logos, and statistics

### 3. P2P Betting System

- **Create Offers**: Users create betting offers with custom odds
- **Accept Offers**: Browse and accept others' offers
- **Global Offers Feed**: See all available betting opportunities
- **My Offers**: Track your created and accepted offers
- **Bet History**: Complete history of all bets
- **Live Bet Tracking**: Real-time updates on active bets
- **Auto Settlement**: Automatic payout when matches complete

**Betting Options Available**:
- Match Winner (Team A vs Team B)
- Over/Under Runs (specific overs or innings)
- Toss Winner
- Dynamic options based on match phase

### 4. Wallet Management

- **Balance Display**: Real-time balance updates
- **Transaction History**: View all transactions
- **Deposit/Withdrawal**: Manage funds
- **Locked Balance**: View funds in active bets
- **Coin Transfers**: Send coins to other users (20% charge)
- **Transfer Verification**: OTP-protected transfers

### 5. P2P Coin Trading

- **Create Orders**: Buy/sell orders with custom prices
- **Browse Orders**: View all available buy/sell orders
- **Trade Execution**: Initiate and complete trades
- **Escrow Protection**: Coins locked until payment confirmed
- **Trade Chat**: Communicate with trading partners
- **Payment Methods**: Manage payment options (bKash, Nagad, etc.)
- **Trade History**: Track all completed trades

### 6. Real-time Features

- **Live Scores**: Instant match updates
- **Balance Updates**: Real-time balance changes
- **Bet Settlements**: Instant notifications on bet results
- **New Messages**: Push notifications for messages
- **Match Events**: Wickets, boundaries, overs in real-time

### 7. User Experience

- **Responsive Design**: Works on mobile, tablet, desktop
- **Dark Mode**: Toggle between light and dark themes
- **Toast Notifications**: Elegant success/error messages
- **Loading States**: Skeleton loaders and spinners
- **Error Boundaries**: Graceful error handling
- **Client-Only Components**: Proper SSR hydration

### 8. SEO & Discoverability

- **Dynamic Metadata**: Page-specific titles and descriptions
- **Open Graph Tags**: Social media sharing optimization
- **Twitter Cards**: Twitter sharing optimization
- **Structured Data**: JSON-LD for search engines
- **Sitemap**: Auto-generated XML sitemap
- **Robots.txt**: Search engine crawling rules
- **Canonical URLs**: Prevent duplicate content

---

## Pages & Routes

### Public Routes (No Authentication Required)

| Route | Page | Description |
|-------|------|-------------|
| `/` | Home | Landing page with live matches |
| `/matches` | Matches List | All cricket matches |
| `/[matchSlug]` | Match Details | Specific match page |
| `/about` | About | About the platform |
| `/contact` | Contact | Contact information |
| `/faq` | FAQ | Frequently asked questions |
| `/how-it-works` | How It Works | Platform guide |
| `/privacy-policy` | Privacy Policy | Privacy policy |
| `/terms-conditions` | Terms & Conditions | Terms of service |
| `/responsible-gaming` | Responsible Gaming | Gaming responsibility |
| `/security` | Security | Security measures |

### Authentication Routes (Public)

| Route | Page | Description |
|-------|------|-------------|
| `/login` | Login | User login |
| `/register` | Register | Create account |
| `/otp-verification` | OTP Verification | Email verification |
| `/forgot-password` | Forgot Password | Reset password |
| `/verify-email` | Email Verification | Token-based verification |

### Protected Routes (Authentication Required)

| Route | Page | Description |
|-------|------|-------------|
| `/account` | Account | User profile and settings |
| `/bets` | Create Bet | Create new betting offer |
| `/my-bets` | My Bets | User's bet history |
| `/bank` | Bank | P2P trading and wallet |
| `/payment-methods` | Payment Methods | Manage payment options |
| `/messages` | Messages | User notifications |

### Route Protection

Implemented via Next.js middleware (`src/middleware.ts`):

```typescript
// Protected routes require authentication
const protectedRoutes = [
  '/account',
  '/bets',
  '/my-bets',
  '/bank',
  '/payment-methods',
  '/messages'
];

// Redirect to login if not authenticated
// Redirect to home if already authenticated (auth pages)
```

---

## Component Structure

### Component Organization

#### 1. Page-Level Components (`app/*/page.tsx`)

Server Components by default for optimal performance:
- Fetch data on server
- Generate metadata
- Render static content

#### 2. Client Components (`'use client'`)

Used for interactivity:
- Forms and user input
- Socket.IO connections
- State management
- Browser APIs

### Key Component Categories

#### UI Components (`components/ui/`)

Shadcn UI components:
- `Button`, `Input`, `Label`, `Card`
- `Dialog`, `Dropdown`, `Tabs`, `Select`
- `Avatar`, `Badge`, `Scroll Area`
- All styled with Tailwind CSS

#### Feature Components

**BettingOptionsSection**:
- Display betting options for a match
- Create betting offers modal
- Accept offers modal
- Options grid with filtering

**BankSection**:
- P2P trading interface
- Coin transfer form
- Payment methods management
- Trade history and details

**CricketMatch**:
- Match card component
- Live score display
- Team flags and logos

**GlobalOffersSection**:
- Display all open betting offers
- Filter by match/option
- Accept offer functionality

**Navbar**:
- Navigation menu
- User authentication status
- Balance display
- Theme toggle

**Footer**:
- Site links
- Social media
- Copyright information

#### Form Components (`app/(auth)/_components/`)

Authentication forms with validation:
- `LoginForm`
- `RegisterForm`
- `OTPVerificationForm`
- `ForgotPasswordForm`

All use:
- `react-hook-form` for form state
- `zod` for validation
- Toast notifications for feedback

---

## State Management

### AuthContext (`contexts/AuthContext.tsx`)

Global authentication state management:

```typescript
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}
```

**Usage**:
```typescript
'use client';
import { useAuth } from '@/contexts/AuthContext';

function Component() {
  const { user, isAuthenticated, logout } = useAuth();
  
  if (!isAuthenticated) {
    return <LoginPrompt />;
  }
  
  return <div>Welcome, {user.firstName}!</div>;
}
```

### Custom Hooks

#### `useMatchData(fixtureId)`

Fetch and manage match data with real-time updates:

```typescript
const { matchData, loading, error, refreshData } = useMatchData(fixtureId);
```

**Features**:
- Fetches match details from API
- Subscribes to Socket.IO updates
- Auto-refresh on match events
- Error handling

#### `useOffers(fixtureId?, optionKey?)`

Manage betting offers:

```typescript
const { 
  offers, 
  loading, 
  createOffer, 
  acceptOffer, 
  cancelOffer 
} = useOffers(fixtureId, optionKey);
```

**Features**:
- Fetch global or filtered offers
- Create new offers
- Accept existing offers
- Real-time updates

---

## API Integration

### API Client (`lib/apis/`)

Organized by feature:

#### Auth API (`auth.ts`)

```typescript
// Login
await authApi.login(email, password);

// Register
await authApi.register(userData);

// Verify OTP
await authApi.verifyOTP(email, otp);

// Get Profile
const profile = await authApi.getProfile();

// Logout
await authApi.logout();
```

#### Cricket API (`cricketApi.ts`)

```typescript
// Get live scores
const livescores = await cricketApi.getLivescores();

// Get match details
const match = await cricketApi.getFixture(fixtureId);

// Get upcoming matches
const matches = await cricketApi.getLocalFixtures();
```

#### Betting API (`bettingApi.ts`)

```typescript
// Create bet
await bettingApi.createBet(betData);

// Accept bet
await bettingApi.acceptBet(betId, amount);

// Get my bets
const myBets = await bettingApi.getMyBets();
```

#### Offers API (`offersApi.ts`)

```typescript
// Create offer
await offersApi.createOffer(offerData);

// Get global offers
const offers = await offersApi.getGlobalOffers();

// Accept offer
await offersApi.acceptOffer(publicId, amount);

// Cancel offer
await offersApi.cancelOffer(publicId);
```

#### Wallet API (`walletApi.ts`)

```typescript
// Get balance
const { balance, lockedBalance } = await walletApi.getBalance();

// Get transactions
const transactions = await walletApi.getTransactions();

// Transfer coins
await walletApi.transferCoins(recipientEmail, amount);

// Verify transfer OTP
await walletApi.verifyTransfer(transferId, otp);
```

### API Configuration

**Base URL**: Configured via Next.js rewrites in `next.config.ts`

```typescript
// Development
/api/* → http://localhost:8000/api/*

// Production (Vercel)
/api/* → https://your-backend.com/api/*
```

**Authentication**: JWT token in HTTP-only cookie

**Error Handling**: Centralized error messages

---

## Real-time Features

### Socket.IO Integration (`lib/socket.ts`)

#### Connection Management

```typescript
import { socket, connectSocket, disconnectSocket } from '@/lib/socket';

// Connect on component mount
useEffect(() => {
  connectSocket();
  
  return () => {
    disconnectSocket();
  };
}, []);
```

#### Event Listeners

**Match Updates**:
```typescript
socket.on('match_update', ({ fixtureId, events, matchData }) => {
  // Update match state
  setMatchData(matchData);
  // Display events (wickets, boundaries)
  events.forEach(event => showToast(event));
});
```

**Balance Updates**:
```typescript
socket.on('balance_updated', ({ newBalance, lockedBalance }) => {
  // Update wallet state
  setBalance(newBalance);
  setLockedBalance(lockedBalance);
});
```

**Bet Settlements**:
```typescript
socket.on('bet_settled', ({ legId, winnerId, amount }) => {
  // Show notification
  toast.success(`Bet settled! You ${winnerId === user.id ? 'won' : 'lost'}!`);
  // Refresh bets
  refreshMyBets();
});
```

**New Messages**:
```typescript
socket.on('new_message', ({ message }) => {
  // Show notification
  toast.info(`New message: ${message.title}`);
  // Update messages list
  addMessage(message);
});
```

#### Room Management

```typescript
// Join user-specific room
socket.emit('join_user_room', { userId: user.id });

// Join match room for updates
socket.emit('join_match', { fixtureId });

// Join global matches feed
socket.emit('join_matches_feed');
```

---

## Authentication Flow

### Registration Flow

```
1. User fills registration form
   ↓
2. Form validation (zod schema)
   ↓
3. POST /api/v1/auth/register
   ↓
4. Account created (inactive)
   ↓
5. 6-digit OTP sent to email
   ↓
6. Redirect to /otp-verification
   ↓
7. User enters OTP
   ↓
8. POST /api/v1/auth/verify-email
   ↓
9. Account activated
   ↓
10. Redirect to /login
```

### Login Flow

```
1. User enters email & password
   ↓
2. POST /api/v1/auth/login
   ↓
3. Server validates credentials
   ↓
4. JWT token generated
   ↓
5. Token stored in HTTP-only cookie
   ↓
6. AuthContext updated
   ↓
7. Redirect to /account or previous page
```

### Session Management

```
Page Load
   ↓
Check JWT cookie exists
   ↓
GET /api/v1/auth/profile
   ↓
If valid: Load user data
If invalid: Clear auth state
```

### Logout Flow

```
1. User clicks logout
   ↓
2. POST /api/v1/auth/logout
   ↓
3. Server clears cookie
   ↓
4. AuthContext reset
   ↓
5. Redirect to /login
```

---

## SEO Configuration

### Metadata (`app/layout.tsx`)

```typescript
export const metadata: Metadata = {
  title: {
    default: 'Booki11 - P2P Cricket Betting Platform',
    template: '%s | Booki11'
  },
  description: 'Secure peer-to-peer cricket betting platform...',
  keywords: ['cricket', 'betting', 'P2P', 'live scores'],
  authors: [{ name: 'Booki11' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://booki11.com',
    siteName: 'Booki11',
    images: ['/opengraph-image.png']
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Booki11',
    description: '...',
    images: ['/opengraph-image.png']
  }
};
```

### Dynamic Metadata

Each page generates dynamic metadata:

```typescript
// app/[matchSlug]/page.tsx
export async function generateMetadata({ params }): Promise<Metadata> {
  const match = await fetchMatchData(params.matchSlug);
  
  return {
    title: `${match.localteam} vs ${match.visitorteam}`,
    description: `Live betting on ${match.localteam} vs ${match.visitorteam}`,
    openGraph: {
      title: `${match.localteam} vs ${match.visitorteam}`,
      images: [match.thumbnail]
    }
  };
}
```

### Structured Data (`components/SEO/StructuredData.tsx`)

JSON-LD structured data for search engines:

```typescript
{
  "@context": "https://schema.org",
  "@type": "SportsEvent",
  "name": "Bangladesh vs India",
  "startDate": "2025-11-24T10:00:00Z",
  "location": {
    "@type": "Place",
    "name": "Dhaka Stadium"
  }
}
```

### Sitemap (`app/sitemap.ts`)

Auto-generated XML sitemap:

```typescript
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://booki11.com', priority: 1.0 },
    { url: 'https://booki11.com/matches', priority: 0.9 },
    { url: 'https://booki11.com/about', priority: 0.7 },
    // ... dynamic match pages
  ];
}
```

### Robots.txt (`app/robots.ts`)

```typescript
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/account', '/bank', '/messages']
    },
    sitemap: 'https://booki11.com/sitemap.xml'
  };
}
```

---

## Styling & Theming

### Tailwind CSS 4

Modern utility-first CSS with latest features.

**Configuration** (`tailwind.config.ts`):
```typescript
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { ... },
        secondary: { ... }
      }
    }
  },
  plugins: []
};
```

### Dark Mode

Implemented with `next-themes`:

```typescript
import { useTheme } from 'next-themes';

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  
  return (
    <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      Toggle Theme
    </button>
  );
}
```

### CSS Variables

Defined in `globals.css`:

```css
:root {
  --background: 0 0% 100%;
  --foreground: 0 0% 3.9%;
  --primary: 142 76% 36%;
  /* ... */
}

.dark {
  --background: 0 0% 3.9%;
  --foreground: 0 0% 98%;
  /* ... */
}
```

### Component Styling

Using Tailwind classes with `cn()` utility:

```typescript
import { cn } from '@/lib/utils';

<button 
  className={cn(
    "px-4 py-2 rounded-lg",
    "bg-primary text-white",
    "hover:bg-primary/90",
    disabled && "opacity-50 cursor-not-allowed"
  )}
>
  Click Me
</button>
```

---

## Setup Instructions

### Prerequisites

- Node.js v18 or higher
- npm or pnpm
- Backend server running (booki11-backend)

### Installation

1. **Navigate to frontend directory**:
```bash
cd booki11-platform/booki11-frontend
```

2. **Install dependencies**:
```bash
npm install
# or
pnpm install
```

3. **Configure environment variables**:
```bash
cp .env.example .env.local
# Edit .env.local with your values
```

4. **Start development server**:
```bash
npm run dev
```

The app will start on `http://localhost:3000`

### Development Commands

```bash
# Start dev server with Turbopack
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

---

## Environment Variables

Create `.env.local` file:

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SOCKET_URL=http://localhost:8000

# Site Configuration
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_NAME=Booki11

# Backend URLs (for server-side)
BACKEND_API_URL=http://localhost:8000
```

### Production Environment

```env
# Vercel automatically provides these:
# VERCEL_URL - deployment URL
# VERCEL_ENV - environment (production/preview/development)

# Add these in Vercel dashboard:
NEXT_PUBLIC_API_URL=https://api.booki11.com
NEXT_PUBLIC_SOCKET_URL=https://api.booki11.com
NEXT_PUBLIC_SITE_URL=https://booki11.com
BACKEND_API_URL=https://api.booki11.com
```

---

## Vercel Deployment

### Why Vercel?

- ✅ **Optimized for Next.js**: Built by Next.js creators
- ✅ **Zero Configuration**: Deploy with one command
- ✅ **Automatic HTTPS**: Free SSL certificates
- ✅ **Edge Network**: Global CDN
- ✅ **Instant Rollbacks**: One-click rollback
- ✅ **Preview Deployments**: PR previews
- ✅ **Environment Variables**: Easy management
- ✅ **Analytics**: Built-in web analytics

### Deployment Steps

#### Method 1: GitHub Integration (Recommended)

1. **Push code to GitHub**:
```bash
git add .
git commit -m "Ready for deployment"
git push origin main
```

2. **Connect to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Click "Add New Project"
   - Import your GitHub repository
   - Select `booki11-frontend` directory

3. **Configure Project**:
   - Framework Preset: **Next.js**
   - Root Directory: `booki11-frontend`
   - Build Command: `npm run build` (auto-detected)
   - Output Directory: `.next` (auto-detected)

4. **Add Environment Variables**:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend-url.com
   NEXT_PUBLIC_SOCKET_URL=https://your-backend-url.com
   NEXT_PUBLIC_SITE_URL=https://booki11.com
   BACKEND_API_URL=https://your-backend-url.com
   ```

5. **Deploy**:
   - Click "Deploy"
   - Wait for build (1-3 minutes)
   - Your app is live!

#### Method 2: Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
cd booki11-frontend
vercel

# Deploy to production
vercel --prod
```

### Post-Deployment Configuration

#### 1. Custom Domain

In Vercel Dashboard:
1. Go to Project Settings → Domains
2. Add your domain: `booki11.com`
3. Add `www` subdomain: `www.booki11.com`
4. Configure DNS (Vercel provides instructions)
5. Wait for SSL certificate (automatic)

#### 2. Environment Variables

Add in Vercel Dashboard → Settings → Environment Variables:

| Variable | Value | Environments |
|----------|-------|--------------|
| `NEXT_PUBLIC_API_URL` | `https://api.booki11.com` | Production |
| `NEXT_PUBLIC_SOCKET_URL` | `https://api.booki11.com` | Production |
| `NEXT_PUBLIC_SITE_URL` | `https://booki11.com` | Production |

#### 3. Backend Integration

Update `next.config.ts` for production:

```typescript
const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: process.env.BACKEND_API_URL + '/api/:path*',
      },
    ];
  },
};
```

Update CORS in backend to allow Vercel domain:

```typescript
// booki11-backend
cors({
  origin: [
    'https://booki11.com',
    'https://www.booki11.com',
    'https://*.vercel.app' // Preview deployments
  ],
  credentials: true
})
```

#### 4. Analytics Setup

Enable Vercel Analytics:
1. Go to Project → Analytics
2. Click "Enable Analytics"
3. Install package (if using custom analytics):
```bash
npm install @vercel/analytics
```

Add to `app/layout.tsx`:
```typescript
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

### Continuous Deployment

Every push to `main` branch auto-deploys to production.

**Preview Deployments**:
- Every PR gets a unique preview URL
- Test changes before merging
- Share with team for review

**Branch Deployments**:
- `main` → Production
- `develop` → Staging (configure in Vercel)
- Feature branches → Preview

---

## Performance Optimization

### Implemented Optimizations

#### 1. Next.js 15 Features

- **Turbopack**: Faster builds and hot reload
- **Server Components**: Reduced client-side JavaScript
- **Streaming**: Faster initial page load
- **Parallel Routes**: Load multiple routes simultaneously

#### 2. Image Optimization

```typescript
import Image from 'next/image';

<Image
  src="/team-logo.png"
  alt="Team Logo"
  width={48}
  height={48}
  priority={false} // Lazy load
  placeholder="blur" // Show blur on load
/>
```

**Configuration** (`next.config.ts`):
- AVIF and WebP formats
- Multiple device sizes
- Remote pattern allowlist
- Minimum cache TTL: 60 seconds

#### 3. Code Splitting

Automatic code splitting by Next.js:
- Each page loads only necessary code
- Dynamic imports for heavy components
- Shared chunks for common dependencies

#### 4. Font Optimization

```typescript
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });
```

- Self-hosted fonts (no Google Fonts request)
- Optimized font loading
- FOUT prevention

#### 5. Bundle Size Optimization

```typescript
// next.config.ts
compiler: {
  removeConsole: process.env.NODE_ENV === 'production' ? {
    exclude: ['error', 'warn'],
  } : false,
}
```

- Remove console.logs in production
- Tree shaking unused code
- Minification and compression

#### 6. Caching Strategy

```typescript
// app/matches/page.tsx
export const revalidate = 10; // ISR every 10 seconds

// Dynamic pages
export const dynamic = 'force-static'; // Static generation
```

### Performance Metrics

**Target Metrics** (Lighthouse):
- Performance: > 90
- Accessibility: > 95
- Best Practices: > 95
- SEO: > 95

**Core Web Vitals**:
- LCP (Largest Contentful Paint): < 2.5s
- FID (First Input Delay): < 100ms
- CLS (Cumulative Layout Shift): < 0.1

---

## Build & Production

### Build Process

```bash
# Create production build
npm run build
```

**Build Output**:
```
Route (app)                              Size     First Load JS
┌ ○ /                                    5.2 kB        150 kB
├ ○ /about                               3.1 kB        148 kB
├ ƒ /account                             8.4 kB        155 kB
├ ƒ /bank                                12.3 kB       160 kB
├ ƒ /bets                                9.2 kB        156 kB
└ ○ /matches                             4.8 kB        152 kB

○ (Static)  prerendered as static content
ƒ (Dynamic) server-rendered on demand
```

### Production Checklist

- [ ] Environment variables configured
- [ ] Backend URL points to production
- [ ] CORS configured for frontend domain
- [ ] SEO metadata complete
- [ ] Analytics enabled
- [ ] Error tracking setup (optional: Sentry)
- [ ] Images optimized
- [ ] Fonts loaded correctly
- [ ] API rate limits considered
- [ ] Socket.IO connection tested
- [ ] Build completes without errors
- [ ] Lighthouse score > 90

### Monitoring Production

**Vercel Dashboard**:
- Deployment status
- Build logs
- Runtime logs
- Analytics (page views, visitors)
- Performance metrics

**Custom Monitoring** (optional):
```bash
# Add Sentry for error tracking
npm install @sentry/nextjs

# Configure in sentry.client.config.ts
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.VERCEL_ENV,
});
```

---

## Integration with Backend

### API Communication

**Development**:
```
Frontend (localhost:3000)
    ↓ (rewrites /api/* → localhost:8000/api/*)
Backend (localhost:8000)
```

**Production**:
```
Frontend (booki11.com)
    ↓ (rewrites /api/* → api.booki11.com/api/*)
Backend (api.booki11.com)
```

### WebSocket Connection

**Development**:
```typescript
const socket = io('http://localhost:8000', {
  withCredentials: true
});
```

**Production**:
```typescript
const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL, {
  withCredentials: true,
  transports: ['websocket', 'polling']
});
```

### Cookie Sharing

JWT cookies must be accessible to frontend:

**Backend Configuration**:
```typescript
res.cookie('auth_token', token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  domain: process.env.NODE_ENV === 'production' ? '.booki11.com' : 'localhost'
});
```

**Frontend Access**:
Cookies automatically included in API requests via `credentials: 'include'`

---

## Troubleshooting

### Common Issues

**1. API Requests Failing**

```bash
# Check backend is running
curl http://localhost:8000/healthz

# Check environment variables
echo $NEXT_PUBLIC_API_URL

# Check browser console for CORS errors
```

**2. Socket.IO Not Connecting**

```typescript
// Enable debug mode
const socket = io(url, {
  withCredentials: true,
  debug: true
});

socket.on('connect_error', (err) => {
  console.error('Connection error:', err);
});
```

**3. Hydration Errors**

```typescript
// Wrap client-only components
import { ClientOnly } from '@/components/ClientOnly/ClientOnly';

<ClientOnly>
  <ComponentThatUsesWindow />
</ClientOnly>
```

**4. Build Errors**

```bash
# Clear Next.js cache
rm -rf .next

# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Check TypeScript errors
npm run build
```

**5. Images Not Loading**

Check `next.config.ts` remote patterns:
```typescript
images: {
  remotePatterns: [
    { hostname: 'your-image-domain.com' }
  ]
}
```

---

## Support & Documentation

### Additional Resources

- **Next.js Docs**: [nextjs.org/docs](https://nextjs.org/docs)
- **Vercel Docs**: [vercel.com/docs](https://vercel.com/docs)
- **Tailwind CSS**: [tailwindcss.com/docs](https://tailwindcss.com/docs)
- **Shadcn UI**: [ui.shadcn.com](https://ui.shadcn.com)

### Project-Specific

- Backend API: See `booki11-backend/README.md`
- Partners Portal: See `booki11-partners/README.md`

---

## License

Proprietary - All rights reserved

---

**Last Updated**: November 24, 2025  
**Version**: 1.0.0  
**Status**: Production Ready ✅  
**Deployment**: Vercel Optimized 🚀
