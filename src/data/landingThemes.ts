export interface LandingTheme {
	id: "emerald" | "amber" | "paper" | "neon";
	shortLabel: string;
	name: string;
	code: string;
	metric: string;
	titlePrimary: string;
	titleAccent: string;
	titleSuffix: string;
	lead: string;
	bg: string;
	accent: string;
	inks: [string, string, string, string];
	lightMode: boolean;
}

export const LANDING_THEMES: LandingTheme[] = [
	{
		id: "emerald",
		shortLabel: "EM",
		name: "翡翠暗夜",
		code: "LAB 01 · AGENT ENGINEERING",
		metric: "SYSTEMS · 2026",
		titlePrimary: "构建可控的",
		titleAccent: "AI 应用与 Agent",
		titleSuffix: "。",
		lead: "项目 · 复盘 · 真实边界下的工程实践。",
		bg: "#070d0b",
		accent: "#10b981",
		inks: ["#10b981", "#34d399", "#0ea5e9", "#6ee7b7"],
		lightMode: false,
	},
	{
		id: "amber",
		shortLabel: "AM",
		name: "琥珀微光",
		code: "LAB 02 · RUNTIME & EVAL",
		metric: "TRACE · VERIFY",
		titlePrimary: "把模糊的智能，做成",
		titleAccent: "可核验",
		titleSuffix: "的系统。",
		lead: "RAG · 权限边界 · 模型评测与对照实验。",
		bg: "#0c0907",
		accent: "#f59e0b",
		inks: ["#f59e0b", "#fb923c", "#ea580c", "#fde68a"],
		lightMode: false,
	},
	{
		id: "paper",
		shortLabel: "IN",
		name: "宣纸水墨",
		code: "LAB 03 · FIELD NOTES",
		metric: "INK · ARCHIVE",
		titlePrimary: "用代码与记录，沉淀",
		titleAccent: "每一次落地",
		titleSuffix: "。",
		lead: "从架构草图到上线验收的完整工程笔记。",
		bg: "#f3f4f6",
		accent: "#2563eb",
		inks: ["#2563eb", "#0d9488", "#4f46e5", "#0284c7"],
		lightMode: true,
	},
	{
		id: "neon",
		shortLabel: "NE",
		name: "午夜霓虹",
		code: "LAB 04 · FULL-STACK LAB",
		metric: "BUILD · SHIP",
		titlePrimary: "让想法快速成形，保持",
		titleAccent: "清晰的边界",
		titleSuffix: "。",
		lead: "舆情监测 · 治理平台 · 零依赖 Agent 实验。",
		bg: "#090814",
		accent: "#ec4899",
		inks: ["#ec4899", "#38bdf8", "#8b5cf6", "#a78bfa"],
		lightMode: false,
	},
];
