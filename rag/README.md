# Ward Assistant (RAG service)

Answers questions about applying for ward services, in Nepali or English, using only the Markdown files in `docs/`.

## Setup

Run these from the `rag/` folder. Python 3.11 is recommended.

```bash
python3.11 -m venv .venv        # or: ~/.pyenv/versions/3.11.13/bin/python -m venv .venv
source .venv/bin/activate

# Install CPU-only PyTorch first, so the large CUDA build is not downloaded.
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt

cp .env.example .env            # then fill in LLM_BASE_URL, LLM_API_KEY, LLM_MODEL
```

## Build the index

```bash
python ingest.py
```

The first run downloads the embedding model (about 470 MB). Re-run this whenever `docs/` changes. It updates existing chunks and removes stale ones.

## Run

```bash
python app.py                   # listens on 127.0.0.1:8000 only
```

## Test

```bash
curl -s http://127.0.0.1:8000/ask -H 'Content-Type: application/json' \
  -d '{"question":"What documents do I need for a birth certificate?","service":"Birth Certificate"}'

curl -s http://127.0.0.1:8000/ask -H 'Content-Type: application/json' \
  -d '{"question":"जन्म दर्ता कसरी गर्ने?","service":"Birth Certificate"}'

# Out of scope: answered without calling the LLM
curl -s http://127.0.0.1:8000/ask -H 'Content-Type: application/json' \
  -d '{"question":"Who won the football world cup?","service":"Birth Certificate"}'
```

## Documents

- `docs/<applicationType>.md` must use an exact name from `APPLICATION_TYPES` in `backend/models/Application.js`.
- `docs/general/*.md` applies to every service.
- Keep the guides aligned with the citizen application forms, fees, and payment steps in the app.
- Never put citizen data, applications, or uploads in `docs/`.
