import type { RgbColor, InkFluidController } from "./ink-fluid";

export function Fluid(
	canvas: HTMLCanvasElement,
	onContextLost?: () => void,
):
	| (Omit<InkFluidController, "setPalette"> & {
			setPalette(p: { bg: RgbColor; inks: RgbColor[]; light: number }): void;
	  })
	| null;
