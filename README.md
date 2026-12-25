# VERDICT — Multi-Agent Deliberation & Consensus Engine

**VERDICT** is an interactive AI "boardroom" where you pitch any business, product, or technical decision, and four distinct AI personas—a **CFO**, **Tech Lead**, **Skeptical User**, and **Judge**—debate it live in real time.

Instead of returning a single, polite chatbot answer, VERDICT orchestrates a structured multi-round debate where agents cross-examine each other's weakest assumptions, adapt to mid-debate constraints, track shifting confidence scores on a live chart, and deliver an actionable **GO / NO-GO / CONDITIONAL GO** executive brief.

---

## Key Features

- **Adversarial Multi-Agent Boardroom:** Four isolated personas evaluate proposals through competing lenses (unit economics, technical feasibility, user friction, and impartial arbitration) to eliminate confirmation bias.
- **Two-Round Live Deliberation:**
  - **Round 1 (Opening Statements):** Independent, unhedged positions with confidence scores.
  - **Round 2 (Cross-Examination):** Agents directly challenge each other by name and update their confidence.
- **Mid-Debate Constraint Injection:** Inject new evidence or constraints (e.g., budget cuts, tighter deadlines) to stress-test how recommendations change in Round 2.
- **Real-Time SSE Streaming:** FastAPI streams each agent's structured JSON output to the React UI as soon as it completes.
- **Consensus Trajectory Visualization:** Live Recharts line chart tracking confidence shifts from Round 1 to Round 2.
- **Multi-View Product UI:** Dedicated views for **New Session**, **Live Arena**, **Executive Verdict**, **Session Archive**, and **Council Personas** styled in a Dark Slate & Warm Ivory editorial theme.
- **Exportable Executive Brief:** One-click `.md` download containing the final verdict, minority dissent, key risks, next steps, and full transcript.
- **Provider-Agnostic LLM Fallback:** Powered by **Groq API** (`openai/gpt-oss-20b`) as the primary engine with automatic fallback to **Google Gemini API** (`gemini-2.5-flash`).
- **Session Persistence:** Saves completed deliberations to **MongoDB Atlas** so past sessions can be revisited in the Archive view.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js, Vite, Framer Motion, Recharts, Lucide React |
| **Backend** | Python, FastAPI, Uvicorn, Pydantic, Server-Sent Events (SSE) |
| **AI & Orchestration** | Groq API (primary), Google Gemini API (fallback), Structured JSON Outputs |
| **Database** | MongoDB Atlas (async via Motor) |

---

## Project Structure

```text
verdict-ai/
├── backend/
│   ├── agents.py          # Persona definitions, system prompts, Pydantic schemas
│   ├── llm_client.py      # Groq + Gemini fallback client with JSON extraction
│   ├── orchestrator.py    # Two-round debate loop & SSE event generator
│   ├── database.py        # Async MongoDB Atlas integration (graceful fallback)
│   ├── main.py            # FastAPI server, CORS, and /api/debate/stream endpoint
│   └── .env               # API keys (ignored by Git)
├── frontend/
│   ├── index.html         # Editorial typography (Playfair Display & Inter)
│   └── src/
│       ├── App.jsx        # Multi-view product shell (Setup, Arena, Verdict, Archive, Personas)
│       └── index.css      # Dark Slate & Warm Ivory design system
├── .gitignore
└── README.md

```
Local Setup
1. Clone the repository
Bash
git clone [https://github.com/Jann-preets/verdict-ai.git](https://github.com/Jann-preets/verdict-ai.git)
cd verdict-ai
2. Backend Setup
Bash
cd backend
python3 -m venv venv
./venv/bin/python -m pip install fastapi uvicorn groq google-genai motor python-dotenv pydantic sse-starlette
Create a backend/.env file:

Code snippet
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_gemini_api_key
MONGO_URI=your_mongodb_atlas_uri
(Note: MONGO_URI is optional—if omitted, live debates still run without persistence.)

Start the FastAPI server:

Bash
./venv/bin/python -m uvicorn main:app --reload --port 8000
3. Frontend Setup
Open a new terminal tab:

Bash
cd frontend
npm install
npm run dev
Visit http://localhost:5173 in your browser.

Roadmap
[ ] True Pause-and-Pivot control between Round 1 and Round 2

[ ] Custom Persona Builder (add/edit roles such as Security Auditor or Marketing Lead)

[ ] Cloud deployment (Render for FastAPI backend, Vercel for React frontend)

License
Built as a Generative AI & Multi-Agent Orchestration project.

