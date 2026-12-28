interface ReadingSeries {
	title: string;
	slugs: string[];
}

// Slugs follow the intended reading order, independent of publishing dates.
export const projectSeries: ReadingSeries = {
	title: "Codex Enterprise Agent 项目全记录",
	slugs: [
		"codex-enterprise-agent-control-plane",
		"codex-enterprise-agent-runtime",
		"codex-enterprise-agent-execution",
		"codex-enterprise-agent-governance",
		"codex-enterprise-agent-files",
		"codex-enterprise-agent-capabilities",
		"codex-enterprise-agent-delivery",
	],
};

export const readingSeries: ReadingSeries[] = [
	projectSeries,
	{
		title: "从上下文到工具调用",
		slugs: [
			"how-to-build-an-agent",
			"coding-agent-context-rag-code-search",
			"langchain-langgraph-production-workflow",
			"agent-side-effect-tools",
		],
	},
	{
		title: "RAG 从文档入库到权限控制",
		slugs: [
			"rag-document-parsing-and-chunking",
			"rag-chunking-strategies-ragflow-mapping",
			"rag-retrieval-reranking-core-concepts",
			"rag-permission-boundary",
		],
	},
	{
		title: "微调、蒸馏与推理实测",
		slugs: [
			"finetuning-lora-qlora-basics",
			"qwen-distillation-lora-gsm8k-experiment",
			"rtx-5090-vllm-qwen25-serving-benchmark",
			"model-routing-and-evaluation",
		],
	},
	{
		title: "Transformer 数学与注意力",
		slugs: [
			"transformer-foundations-tensors-matmul-broadcasting",
			"transformer-self-attention-from-scratch",
			"transformer-attention-dot-product-vs-cosine",
		],
	},
	{
		title: "读懂 DeepSeek Harness",
		slugs: [
			"deepseek-harness-notes",
			"deepseek-harness-agent-preset",
			"deepseek-harness-cordis",
		],
	},
];
