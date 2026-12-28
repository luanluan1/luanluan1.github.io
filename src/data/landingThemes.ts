export interface LandingTheme {
	id: "sg" | "ngnl" | "rc" | "ab";
	shortLabel: string;
	name: string;
	code: string;

	titlePrimary: string;
	titlePrefix: string;
	titleAccent: string;
	titleSuffix: string;
	lead: string;
	bg: string;
	accent: string;
	inks: [string, string, string, string];
	lightMode: boolean;
}

// Visual reference: https://www.drleaves.icu/ (Divergence).
export const DEFAULT_THEME: LandingTheme = {
	id: "rc",
	shortLabel: "RC",
	name: "Re:Creators",
	code: "DEV NOTES",
	titlePrimary: "我注视着未来，",
	titlePrefix: "未来也在",
	titleAccent: "注视我",
	titleSuffix: "。",
	lead: "从知识库到智能体，写写我做 AI 应用时踩过的坑。",
	bg: "#f3f4f7",
	accent: "#2b5cff",
	inks: ["#2b5cff", "#0b1a4d", "#38bdf8", "#6d28d9"],
	lightMode: true,
};

export const LANDING_THEMES: LandingTheme[] = [
	{
		id: "sg",
		shortLabel: "SG",
		name: "Steins;Gate",
		code: "AGENT LAB",
		titlePrimary: "让智能体动手，",
		titlePrefix: "也要能",
		titleAccent: "停下",
		titleSuffix: "。",
		lead: "聊聊工具调用、权限边界和失败后的恢复。",
		bg: "#0a0908",
		accent: "#ff9a3c",
		inks: ["#ff8a2a", "#ffcf8a", "#c2410c", "#ff5a1f"],
		lightMode: false,
	},
	{
		id: "ngnl",
		shortLabel: "NG",
		name: "No Game No Life",
		code: "RETRIEVAL",
		titlePrimary: "模型的回答，",
		titlePrefix: "得有",
		titleAccent: "出处",
		titleSuffix: "。",
		lead: "记录我做知识库时，如何找到和核对证据。",
		bg: "#0c0916",
		accent: "#ff4fb3",
		inks: ["#ff4fb3", "#47e5ff", "#8b5cf6", "#f9a8ff"],
		lightMode: false,
	},
	DEFAULT_THEME,
	{
		id: "ab",
		shortLabel: "AB",
		name: "Angel Beats!",
		code: "FIELD NOTES",
		titlePrimary: "项目上线，",
		titlePrefix: "才是",
		titleAccent: "开始",
		titleSuffix: "。",
		lead: "写下真实使用中暴露的问题，以及后来的改动。",
		bg: "#17111f",
		accent: "#ff7a59",
		inks: ["#ff7a59", "#ffd36b", "#c026d3", "#fb7185"],
		lightMode: false,
	},
];
