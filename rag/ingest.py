"""Index the Markdown guides in rag/docs/ into ChromaDB.

Run: python ingest.py
Only files inside rag/docs/ are read. Re-running is safe.
"""

import hashlib
import re
import sys
from functools import lru_cache
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DOCS_DIR = BASE_DIR / "docs"
INDEX_DIR = BASE_DIR / "index"
COLLECTION = "ward_docs"
MODEL_NAME = "intfloat/multilingual-e5-small"
MAX_TOKENS = 400
TOP_K = 4
GENERAL = "general"

# Must match APPLICATION_TYPES in backend/models/Application.js.
SERVICES = (
    "Birth Certificate",
    "Death Certificate",
    "Marriage Certificate",
    "Migration Certificate",
    "Recommendation Letter",
    "Character Certificate",
    "Home Tax",
    "Nagarita",
    "NID",
)

HEADING = re.compile(r"^(#{1,6})\s+(.+?)\s*#*\s*$")


@lru_cache(maxsize=1)
def get_model():
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(MODEL_NAME, device="cpu")


def get_collection():
    import chromadb
    from chromadb.config import Settings

    client = chromadb.PersistentClient(
        path=str(INDEX_DIR), settings=Settings(anonymized_telemetry=False)
    )
    return client.get_or_create_collection(
        COLLECTION, configuration={"hnsw": {"space": "cosine"}}, embedding_function=None
    )


def embed(texts, prefix):
    vectors = get_model().encode(
        [prefix + t for t in texts], normalize_embeddings=True, show_progress_bar=False
    )
    return vectors.tolist()


def retrieve(collection, question, service, k=TOP_K):
    """Closest chunks for this service, then one general chunk if it also matches."""
    result = collection.query(
        query_embeddings=embed([question], "query: "),
        n_results=max(k * 2, 8),
        where={"service": {"$in": [service, GENERAL]}},
        include=["documents", "metadatas", "distances"],
    )
    hits = [
        {"text": text, "distance": dist, **meta}
        for text, meta, dist in zip(
            result["documents"][0], result["metadatas"][0], result["distances"][0]
        )
    ]
    service_hits = [hit for hit in hits if hit["service"] == service]
    general_hits = [hit for hit in hits if hit["service"] == GENERAL]
    if service_hits:
        chosen = service_hits[: max(k - 1, 1)]
        if general_hits:
            chosen.append(general_hits[0])
        return chosen[:k]
    return general_hits[:k]


def count_tokens(text):
    return len(get_model().tokenizer.encode(text, add_special_tokens=False, verbose=False))


def split_sections(markdown):
    """Yield (heading path, body) for each section that has a body."""
    path, body, sections, in_code = [], [], [], False

    def flush():
        text = "\n".join(body).strip()
        if text:
            sections.append((" > ".join(title for _, title in path), text))
        body.clear()

    for line in markdown.splitlines():
        if line.lstrip().startswith("```"):
            in_code = not in_code
        match = None if in_code else HEADING.match(line)
        if match:
            flush()
            level = len(match.group(1))
            path = [(lvl, t) for lvl, t in path if lvl < level] + [(level, match.group(2))]
        else:
            body.append(line)
    flush()
    return sections


def hard_split(text, limit):
    """Cut text that has no usable break points into token windows."""
    offsets = get_model().tokenizer(
        text, add_special_tokens=False, return_offsets_mapping=True, verbose=False
    )["offset_mapping"]
    pieces, start = [], 0
    while start < len(offsets):
        end = min(start + limit, len(offsets))
        while True:
            stop = offsets[end][0] if end < len(offsets) else len(text)
            piece = text[offsets[start][0] if start else 0 : stop].strip()
            if count_tokens(piece) <= limit or end - start == 1:
                break
            end -= 1
        if piece:
            pieces.append(piece)
        start = end
    return pieces


SEPARATORS = (r"\n\s*\n", r"\n", r"(?<=[.!?।])\s+", r"\s+")


def split_text(text, limit, level=0):
    if count_tokens(text) <= limit:
        return [text]
    if level == len(SEPARATORS):
        return hard_split(text, limit)
    parts = [p.strip() for p in re.split(SEPARATORS[level], text) if p.strip()]
    if len(parts) < 2:
        return split_text(text, limit, level + 1)

    joiner = ("\n\n", "\n", " ", " ")[level]
    chunks, current = [], ""
    for part in parts:
        for piece in split_text(part, limit, level + 1):
            merged = f"{current}{joiner}{piece}" if current else piece
            if current and count_tokens(merged) > limit:
                chunks.append(current)
                current = piece
            else:
                current = merged
    if current:
        chunks.append(current)
    return chunks


def chunk_document(markdown):
    chunks = []
    for heading, body in split_sections(markdown):
        # Keep the heading on every chunk, capped so the body keeps most of the room.
        header = hard_split(heading, 80)[0] + "\n" if heading else ""
        budget = MAX_TOKENS - count_tokens(header) - 2
        for piece in split_text(body, budget):
            chunks.append(header + piece)
    return chunks


def find_documents():
    """Return (path, service, source) for allowed files inside docs/."""
    root = DOCS_DIR.resolve()
    found, unknown = [], []
    candidates = [(p, p.stem, p.stem in SERVICES) for p in sorted(DOCS_DIR.glob("*.md"))]
    candidates += [(p, GENERAL, True) for p in sorted((DOCS_DIR / GENERAL).glob("*.md"))]
    for path, service, known in candidates:
        if path.is_symlink() or not path.resolve().is_relative_to(root):
            print(f"Skipping link: {path.name}", file=sys.stderr)
        elif not known:
            unknown.append(path.name)
        else:
            found.append((path, service, path.relative_to(DOCS_DIR).as_posix()))
    if unknown:
        sys.exit(
            f"Unknown service file(s): {', '.join(unknown)}\n"
            f"Use one of: {', '.join(SERVICES)}"
        )
    return found


def main():
    documents = find_documents()
    if not documents:
        sys.exit("No documents found in rag/docs/. Index left unchanged.")

    ids, texts, metas = [], [], []
    for path, service, source in documents:
        chunks = chunk_document(path.read_text(encoding="utf-8"))
        for i, chunk in enumerate(chunks):
            ids.append(hashlib.sha256(f"{source}:{i}".encode()).hexdigest())
            texts.append(chunk)
            metas.append({"service": service, "source": source})
        print(f"{source}: {len(chunks)} chunks")
    if not ids:
        sys.exit("Documents are empty. Index left unchanged.")

    collection = get_collection()
    stale = set(collection.get(include=[])["ids"]) - set(ids)
    for start in range(0, len(ids), 64):
        batch = slice(start, start + 64)
        collection.upsert(
            ids=ids[batch],
            documents=texts[batch],
            metadatas=metas[batch],
            embeddings=embed(texts[batch], "passage: "),
        )
    if stale:
        collection.delete(ids=list(stale))
    print(f"Indexed {collection.count()} chunks, removed {len(stale)} stale.")


if __name__ == "__main__":
    main()
