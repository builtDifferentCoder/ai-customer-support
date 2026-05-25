# PinkSupport - AI Customer Support Help Desk

PinkSupport is a modern, premium AI-powered customer support help desk and agent dashboard built with Next.js, Prisma, Tailwind CSS, and Google Gemini AI. It automates ticket triage, tone analysis, and drafts response recommendations, alongside a robust team management interface and a searchable self-service Knowledge Base.

---

## 🌟 Core Features

1. **AI-Powered Ticket Co-Pilot**
   * **Auto-Categorization**: Incoming tickets are automatically classified as *Billing*, *Technical*, *Feature Request*, or *Bug Report*.
   * **Customer Sentiment**: Real-time evaluation of client messages (Positive, Neutral, Negative) using Gemini.
   * **Smart Draft Composer**: Generates context-aware replies using Gemini based on the ticket description and conversation history.
   * **Priority Recommendation**: Suggests raising or lowering ticket priority with reasoning, which can be applied with a single click.

2. **Knowledge Base Documentation**
   * Rich help documentation with category browsing (Getting Started, Troubleshooting, API, Billing).
   * Live client search with fast filtering.
   * Drawer article viewer that automatically tracks and increments article view counts.
   * **Resolved Ticket-to-Doc Automation**: When a ticket is marked `resolved`, agents can generate a formatted Knowledge Base article draft from the conversation using Gemini, inspect it, edit, and publish it directly.
   * **Admin Privileges**: Article authoring, updates, and deletion are locked to Administrators.

3. **Analytics Dashboard**
   * Real-time metrics overview cards.
   * Date range filtering (7, 30, 90 days).
   * Interactive charts (Recharts) displaying:
     * **Ticket Volume Trends**: Daily incoming counts.
     * **Priority Breakdown**: High/Medium/Low distribution bar chart.
     * **Category Share**: Billing/Technical/Feature/Bug donut chart.
     * **CSAT & Team Metrics**: Ticket resolution counts, average reply speeds, and satisfaction trends by agent.

4. **Team Management & Settings**
   * **Access Controls**: Role-based routing (`admin` vs `agent`) powered by NextAuth.js.
   * **AI Configuration Toggles**: Instantly enable/disable AI actions or toggle Developer Mock Mode (runs the entire app without a Gemini API key using mock heuristics).
   * **Operation Hours**: Select business hours start and end ranges.
   * **Team Directory**: Invite new team members directly via email (assigns role, default password is `password123`) or remove accounts from the database.

5. **Polish & Real-Time Updates**
   * **Live Polling**: Synchronizes the ticketing queue every 10 seconds in the background.
   * **Real-time Notifications**: Triggers elegant toast notifications (`sonner`) when a new ticket is added to the system.
   * **Live Counter Badges**: Displays a dynamic pink badge next to the Tickets sidebar showing the current count of unassigned tickets.
   * **Global Safeguards**: Covered with React Error Boundaries to catch segment failures gracefully and offer reload options.
   * Sliding mobile menu drawer for responsive screens.

---

## 🛠️ Technology Stack

* **Framework**: Next.js 14 (App Router)
* **Database & ORM**: Prisma ORM with SQLite (`dev.db` file)
* **Authentication**: NextAuth.js (Credentials Provider)
* **State Management & Fetching**: TanStack Query (React Query)
* **AI Engine**: Google Generative AI SDK (`@google/generative-ai`)
* **Styling**: Tailwind CSS & Lucide Icons
* **Charts**: Recharts
* **Notifications**: Sonner

---

## ⚙️ Environment Variables

Create a `.env.local` file in the root directory and add the following keys:

```env
# NextAuth Settings
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your_nextauth_jwt_secret_any_long_string"

# Google Gemini API Credentials
# (If not provided, toggle AI Mock Mode 'on' in Settings to simulate runs)
GEMINI_API_KEY="AIzaSyYourGeminiApiKeyHere"
```

---

## 🚀 Setup & Installation

### 1. Install Dependencies
Run the package manager installation command:
```bash
npm install
```

### 2. Prepare the Database Schema
Push the Prisma schema to synchronize with the local SQLite file:
```bash
npx prisma db push
```

### 3. Seed Initial Mock Data
Run the database seed script to populate system settings, default articles, mock tickets, and base user accounts:
```bash
node prisma/seed.js
```

### 4. Run the Development Server
Launch the development environment:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) on your browser to view the application.

---

## 🔐 Default Access Credentials

After seeding the database, you can log in using these accounts:

* **Administrator Access**
  * **Email**: `admin@example.com`
  * **Password**: `password123`
  * *Privileges: Full access, configuration editing, team invitation/deletion, and KB publishing.*

* **Standard Support Agent**
  * **Email**: `agent@example.com`
  * **Password**: `password123`
  * *Privileges: View dashboard metrics, claim and chat on tickets, inspect KB articles, and read-only settings view.*
