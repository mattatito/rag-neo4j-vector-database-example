
# RAG example using Open Router models and Neo4j vector database

- Saves PDF file data inside vector database as embeddings
- Uses json prompt
- Use RAG to get better context to LLM
- Insert context in Open Router model to get answers using the file as a base knowledge


## How to run?


configure your .env file with your personal open router token and model

```
# OpenRouter Configuration

OPENROUTER_API_KEY="your-key-here"
OPENROUTER_SITE_URL=http://localhost:3000
OPENROUTER_SITE_NAME=RAG Example

# Models
NLP_MODEL='nvidia/nemotron-3-nano-30b-a3b:free'

# Embeddings (using Transformers.js locally)
EMBEDDING_MODEL='Xenova/all-MiniLM-L6-v2'

# Neo4j
NEO4J_USER=neo4j
NEO4J_PASSWORD=password
NEO4J_URI=bolt://localhost:7687
NEO4J_DATABASE=neo4j

# Vector search threshold
NEO4J_VECTOR_THRESHOLD=0.9

```

You can change the questions in `index.ts` file:

```ts
 const questions = [
        "Insert",
        "Questions",
        "About the tensores.pdf file",
        "here"
    ] 

```

---

```bash

npm ci

```

After getting dependencies, use:

``` bash
npm run infra:up
npm run dev

```