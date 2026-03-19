import { HuggingFaceTransformersEmbeddings } from "@langchain/community/embeddings/huggingface_transformers";
import { CONFIG } from "./config.ts";
import { DocumentProcessor } from "./documentProcessor.ts";
import { type PretrainedOptions } from "@huggingface/transformers";
import { Neo4jVectorStore } from "@langchain/community/vectorstores/neo4j_vector";
import { ChatOpenAI } from "@langchain/openai";
import { AI } from "./ai.ts";
import { writeFile, mkdir } from 'node:fs/promises'

let _neo4jVectorStore = null

async function clearAll(vectorStore: Neo4jVectorStore, nodeLabel: string): Promise<void>{
    console.log(`🧹 Clearing existing nodes with label '${nodeLabel}'...`);
    await vectorStore.query(
        `MATCH (n:\`${nodeLabel}\`) DETACH DELETE n`
    )
    console.log(`✅ Cleared all nodes with label '${nodeLabel}'.`);
}

try{
    console.log("🚀 Initializing Embeddings system with Neo4j...");
    const documentProcessor = new DocumentProcessor(
        CONFIG.pdf.path,
        CONFIG.textSplitter,
    )
    const documents = await documentProcessor.loadAndSplit();
    const embeddings= new HuggingFaceTransformersEmbeddings({
        model: CONFIG.embedding.modelName,
        pretrainedOptions: CONFIG.embedding.pretrainedOptions as PretrainedOptions
    })

    const nlpModel = new ChatOpenAI({
        temperature: CONFIG.openRouter.temperature,
        maxRetries: CONFIG.openRouter.maxRetries,
        modelName: CONFIG.openRouter.nlpModel,
        openAIApiKey: CONFIG.openRouter.apiKey,
        configuration: {
            baseURL: CONFIG.openRouter.url,
            defaultHeaders: CONFIG.openRouter.defaultHeaders,
        }
    })

    _neo4jVectorStore = await Neo4jVectorStore.fromExistingGraph(
        embeddings,
        CONFIG.neo4j
    )
    await clearAll(_neo4jVectorStore, CONFIG.neo4j.nodeLabel);
    for(const [index, doc] of documents.entries()){
        console.log(`📌 Adding chunk ${index + 1}/${documents.length} to Neo4j...`);
        await _neo4jVectorStore.addDocuments([doc])
    }
    console.log("🎉 All documents processed and added to Neo4j successfully!");

    console.log("🔍 Second Phase: Searching by similarity...");

    const questions = [
        //"o que são tensores e o que eles significam no javascript?",
        "Como converter objetos JavaScript em tensores?",
        "O que é normalização de dados e por que é necessária?",
        "Como funciona uma rede neural no TensorFlow.js?",
        "O que significa treinar uma rede neural?",
        "o que é hot enconding e quando usar?"
    ]

    const ai = new AI({
        debugLog: console.log,
        vectorStore: _neo4jVectorStore,
        nlpModel: nlpModel,
        promptConfig: CONFIG.promptConfig,
        templateText: CONFIG.templateText,
        topK: CONFIG.similarity.topK
    });
    for(const index in questions){
        const question = questions[index];
        console.log(`\n${'='.repeat(80)}`)
        console.log(`❓ Question: "${question}"`);
        console.log(`\n${'='.repeat(80)}`)
        const result = await ai.answerQuestion(question!);
        if(result.error){
            console.log("⚠️ No answer could be generated:", result.error);
            continue
        }

        console.log(`\n${result.answer}\n`);
        await mkdir(CONFIG.output.answerFolder, { recursive: true });
        const fileName = `${CONFIG.output.answerFolder}/${CONFIG.output.fileName}_${index}-${Date.now()}.md`;
        await writeFile(fileName, result.answer!);
    }


}catch(error) {
    console.error("Error processing documents:", error);    
}finally{
    await _neo4jVectorStore?.close();
}
