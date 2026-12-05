# StudyMark architecture

## System overview

```mermaid
flowchart LR
    U[Student / Teacher<br/>browser] -->|HTML, CSS, JS| FE[Frontend<br/>public/]
    FE -->|JSON over HTTPS<br/>Bearer token| API[FastAPI<br/>app/main.py]
    API --> R[Routers<br/>auth, predictions,<br/>planner, admin, coach]
    R --> MS[Model service<br/>linear model coefficients]
    R --> DB[(SQLite<br/>users, predictions,<br/>goals, week plan)]
    R -->|optional| G[Groq LLM<br/>study coach]
    T[ml/train.py<br/>scikit-learn] -->|writes| M[models/metrics.json<br/>models/model.pkl]
    M --> MS
```

## Prediction request

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as FastAPI
    participant M as ModelService
    participant D as SQLite
    B->>A: POST /api/predictions (hours, attendance, sleep, previous)
    A->>A: Validate input (Pydantic) and check token
    A->>M: predict(...)
    M-->>A: marks, grade, contributions
    A->>D: INSERT prediction
    A-->>B: 201 saved prediction
    B->>B: Update dashboard charts
```

## Data model

```mermaid
erDiagram
    USERS ||--o{ PREDICTIONS : makes
    USERS ||--o{ GOALS : sets
    USERS ||--o{ WEEK_PLAN : plans
    USERS { int id PK
            text name
            text email UK
            text password_hash
            text role }
    PREDICTIONS { int id PK
                  int user_id FK
                  real hours
                  real attendance
                  real sleep
                  real previous
                  real marks
                  text grade }
    GOALS { int id PK
            int user_id FK
            text title
            int done }
    WEEK_PLAN { int user_id PK
                int day PK
                real hours }
```

## Deployment

```mermaid
flowchart TB
    subgraph Docker
      C[Container: uvicorn + FastAPI + frontend] --- V[(Volume /data<br/>persistent SQLite)]
    end
    subgraph Vercel
      CDN[CDN serves public/] --- F[Serverless function api/index.py<br/>SQLite in /tmp, not permanent]
    end
```

## Design decisions

- **Inference without scikit-learn.** The model is linear, so predictions use the saved coefficients in `models/metrics.json`. This keeps the Vercel function small. scikit-learn is only needed for training.
- **Standard-library security.** Passwords use PBKDF2-SHA256 with a random salt. Tokens are HMAC-signed with an expiry time.
- **Graceful frontend.** If the API is unreachable the frontend runs in demo mode with the same formula, so the UI always works.
- **Honest data.** The advanced model is trained on synthetic data generated in `ml/data.py`. Replace it with real student records before using the predictions for decisions.
