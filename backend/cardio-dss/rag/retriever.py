from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import FakeEmbeddings

PERSIST_DIR = "rag/vectorstore"

_vs = None

def get_vs():
    global _vs
    if _vs is None:
        _vs = Chroma(
            persist_directory=PERSIST_DIR,
            embedding_function=FakeEmbeddings(size=384),
        )
    return _vs

def retrieve_guideline_snippets(query: str, k: int = 5):
    vs = get_vs()
    docs = vs.similarity_search_with_score(query, k=k)
    out = []
    for doc, score in docs:
        out.append({
            "title": doc.metadata.get("source", "guideline"),
            "source": doc.metadata.get("source", "guideline"),
            "snippet": doc.page_content[:450],
            "score": float(score),
        })
    return out
