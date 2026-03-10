# SkillNexus — AI-Powered Roadmap Platform

SkillNexus transforms L&D into dynamic, node-based "Learning Journeys." Employees progress by unlocking nodes, validating knowledge via an AI Tutor, and earning XP for the leaderboard.

## 🏗️ Architecture

- **Frontend**: React 19 + Vite 6 + React Icons
- **Backend**: FastAPI + UV Project Management
- **Database**: PostgreSQL (SQLAlchemy Async)
- **AI**: Gemini 2.5-Flash-Lite via LangChain

## 🌟 Core Features

- **Interactive Roadmap Engine**: Visual, node-based SVG graph with progress tracking.
- **AI Personal Tutor**: Context-aware chat helper that generates quizzes and explains topics.
- **Gamification**: Real-time XP tracking, level-up system, and global leaderboards.
- **Admin Dashboard**: Comprehensive analytics on employee progress and skill gaps.
- **AI Roadmap Builder**: Generate 20+ node roadmaps from a single text prompt.
- **Resume Parser**: Career-aware skill extraction to suggest relevant learning paths.

## 🧠 Technical Strategy

### 🌳 Tree/Graph Data Strategy
To handle complex learning paths, SkillNexus uses a recursive **Adjacency List** pattern in the database.
- **Implementation**: Each `RoadmapNode` contains a `parent_id` foreign key referencing its own table (`parent_id` is `NULL` for root nodes).
- **Efficiency**: This strategy allows for infinitely deep nesting with high write performance.
- **Frontend Reconstruction**: The backend delivers a flat list of nodes, which the frontend converts into a nested tree using an $O(N)$ hash-map algorithm before providing it to the SVG rendering engine.

### 🤖 AI Tutor & Prompt Strategy
The "Personal Tutor" behavior is achieved through a multi-layered **Contextual Prompting** system using LangChain:
- **System Persona**: The AI is strictly instructed to behave as an "Expert Corporate Mentor" specialized in the specific topic of the active node.
- **Contextual Guardrails**: Every user message is injected with a system-level context containing the topic title and description. The AI is forbidden from answering off-topic questions (e.g., cooking recipes or general chat) to keep users focused on their learning goals.
- **Structured Evaluating**: For quizzes and roadmap generation, we use `JsonOutputParser` to enforce strict schema adherence, ensuring the AI responses are directly consumable by React components without parsing errors.
- **Memory**: The system maintains a sliding window of the last 10 messages from the chat history stored in PostgreSQL, providing persistent session context.

## � Project Directory Structure

```text
SkillNexus/
├── backend/
│   ├── alembic/            # Database migrations
│   ├── app/
│   │   ├── models/         # SQLAlchemy models (Database schema)
│   │   ├── routers/        # FastAPI endpoints (Business logic)
│   │   ├── schemas/        # Pydantic models (JSON validation)
│   │   ├── services/       # Core logic & AI (Gemini integration)
│   │   ├── config.py       # Pydantic Settings & Env management
│   │   ├── database.py     # SQLAlchemy Async engine
│   │   └── main.py         # App entrypoint & middleware
│   ├── .env.example        # Template for env variables
│   └── seed_data.py        # Demo data & Admin account setup
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable UI building blocks
│   │   ├── pages/          # Layout & View components
│   │   ├── contexts/       # React Context (Auth)
│   │   └── api/            # Axios client configuration
│   └── package.json        # Frontend dependencies
└── pyproject.toml          # UV Project configuration
```

## 🚦 Quick Start

### 1. Prerequisites
- **PostgreSQL**: Running on port `5432`
- **UV**: Modern Python package manager (`pip install uv`)
- **Node.js**: Version 18+

### 2. Environment Configuration
Create a `.env` file in the `backend/` directory based on the following template:
```env
# Database
DATABASE_URL=postgresql+asyncpg://postgres:YOUR_PASSWORD@localhost:5432/skillnexus

# AI Configuration (Gemini)
GOOGLE_API_KEY=your_gemini_api_key_here

# Security
SECRET_KEY=generate_a_random_string_here
```

### 3. Backend Setup
```powershell
cd backend

# Install dependencies
uv sync

# Run database migrations (Initialize tables)
uv run alembic upgrade head

# Seed initial admin & demo data
uv run python seed_data.py

# Launch development server
uv run uvicorn app.main:app --reload
```

### 4. Frontend Setup
```powershell
cd frontend

# Install packages
npm install

# Start Vite dev server
npm run dev
```

## 🔒 Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@skillnexus.com` | `admin123` |
| **Learner** | `learner@skillnexus.com` | `learner123` |

---
Produced by Antigravity AI — SkillNexus MVP 2026.
