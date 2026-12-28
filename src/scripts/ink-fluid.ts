import { Fluid } from "./drleaves-fluid.js";

export type RgbColor = [number, number, number];

export interface FluidPalette {
	bg: RgbColor;
	inks: RgbColor[];
	lightMode: boolean;
}

export interface InkFluidOptions {
	onContextLost?: () => void;
}

export interface InkFluidController {
	setPalette: (palette: FluidPalette) => void;
	move: (x: number, y: number, dx: number, dy: number, rgb: RgbColor) => void;
	burst: (x: number, y: number, inks: RgbColor[]) => void;
	destroy: () => void;
}

export function hexToRgb(hex: string): RgbColor {
	const clean = hex.replace("#", "").trim();
	if (clean.length !== 6) return [0.05, 0.08, 0.07];
	return [
		Number.parseInt(clean.slice(0, 2), 16) / 255,
		Number.parseInt(clean.slice(2, 4), 16) / 255,
		Number.parseInt(clean.slice(4, 6), 16) / 255,
	];
}

export function createInkFluid(
	canvas: HTMLCanvasElement,
	options: InkFluidOptions = {},
): InkFluidController | null {
	const instance = Fluid(canvas, options.onContextLost);
	if (!instance) return null;
	const engine = instance;

	// Trace one opening stroke so touch users see ink before their first gesture.
	let frame = 0;
	let stroke = 0;
	let stopped = false;
	function stopStroke() {
		cancelAnimationFrame(frame);
		stopped = true;
	}

	return {
		setPalette({ bg, inks, lightMode }) {
			engine.setPalette({ bg, inks, light: Number(lightMode) });
			if (frame || stopped || !lightMode) return;
			function draw() {
				if (stopped || stroke >= 18) return;
				const t = stroke++ / 17;
				const angle = t * Math.PI * 1.4;
				const x = 0.68 + 0.05 * Math.sin(angle);
				const y = 0.21 + 0.39 * t;
				engine.move(
					x,
					y,
					0.004 * Math.cos(angle),
					0.005,
					inks[t < 0.4 ? 0 : 3],
				);
				frame = requestAnimationFrame(draw);
			}
			frame = requestAnimationFrame(draw);
		},
		move(x, y, dx, dy, rgb) {
			stopStroke();
			engine.move(x, y, dx, dy, rgb);
		},
		burst(x, y, inks) {
			stopStroke();
			engine.burst(x, y, inks);
		},
		destroy() {
			stopStroke();
			engine.destroy();
		},
	};
}
