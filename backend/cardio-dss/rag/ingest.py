import os
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import FakeEmbeddings  # swap with real embeddings later

DATA_DIR = "data/guidelines_txt"
PERSIST_DIR = "rag/vectorstore"

def load_texts():
    texts = []
    for fn in os.listdir(DATA_DIR):
        if fn.endswith(".txt"):
            with open(os.path.join(DATA_DIR, fn), "r", encoding="utf-8", errors="ignore") as f:
                texts.append((fn, f.read()))
    return texts

def main():
    splitter = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=150)
    docs = []
    metadatas = []

    for fn, txt in load_texts():
        chunks = splitter.split_text(txt)
        for c in chunks:
            docs.append(c)
            metadatas.append({"source": fn})

    # NOTE: FakeEmbeddings is only for local demo without API keys.
    # Replace with OpenAIEmbeddings / other embeddings for real RAG.
    vs = Chroma.from_texts(
        texts=docs,
        embedding=FakeEmbeddings(size=384),
        metadatas=metadatas,
        persist_directory=PERSIST_DIR,
    )
    vs.persist()
    print("✅ Ingested chunks:", len(docs))

if __name__ == "__main__":
    main()
