export interface LandingTheme {
	id: "sg" | "ngnl" | "rc" | "ab";
	shortLabel: string;
	name: string;
	code: string;
	metric: string;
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
	code: "CREATOR LAYER",
	metric: "1.130205",
	titlePrimary: "被创造之物,",
	titlePrefix: "也在",
	titleAccent: "注视",
	titleSuffix: "创造者。",
	lead: "把想法落笔成形:工具与文字的稿纸。",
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
		code: "WORLDLINE α",
		metric: "1.048596",
		titlePrimary: "穿越无数世界线,",
		titlePrefix: "也要",
		titleAccent: "拯救你",
		titleSuffix: "。",
		lead: "工具 · 记录 · 一些尚未收束的东西。",
		bg: "#0a0908",
		accent: "#ff9a3c",
		inks: ["#ff8a2a", "#ffcf8a", "#c2410c", "#ff5a1f"],
		lightMode: false,
	},
	{
		id: "ngnl",
		shortLabel: "NG",
		name: "No Game No Life",
		code: "BLANK 『　』",
		metric: "0.000000",
		titlePrimary: "即使软弱如人类,",
		titlePrefix: "也敢与",
		titleAccent: "神明",
		titleSuffix: "游戏。",
		lead: "这里的一切都是游戏 —— 包括这个网站。",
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
		code: "AFTERLIFE · SSS",
		metric: "0.337187",
		titlePrimary: "总有一天",
		titlePrefix: "人会变成生活在回忆中的",
		titleAccent: "孤独者",
		titleSuffix: "",
		lead: "工具 · 记录 · 以及今天也没有异常的日常。",
		bg: "#17111f",
		accent: "#ff7a59",
		inks: ["#ff7a59", "#ffd36b", "#c026d3", "#fb7185"],
		lightMode: false,
	},
];
