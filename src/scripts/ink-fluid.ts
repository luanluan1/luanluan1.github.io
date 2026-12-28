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
	resize: () => void;
	destroy: () => void;
}

interface FboTarget {
	texture: WebGLTexture;
	fbo: WebGLFramebuffer;
	width: number;
	height: number;
	texelX: number;
	texelY: number;
}

interface DoubleFbo {
	read: FboTarget;
	write: FboTarget;
	swap: () => void;
}

interface FboSet {
	velocity: DoubleFbo;
	dye: DoubleFbo;
	divergence: FboTarget;
	curl: FboTarget;
	pressure: DoubleFbo;
	textures: WebGLTexture[];
	fbos: WebGLFramebuffer[];
	aspect: number;
}

interface ShaderProgram {
	program: WebGLProgram;
	uniforms: Record<string, WebGLUniformLocation | null>;
}

const FULLSCREEN_VERTEX = `#version 300 es
in vec2 aPosition;
uniform vec2 uTexelSize;
out vec2 vUv;
out vec2 vLeft;
out vec2 vRight;
out vec2 vTop;
out vec2 vBottom;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  vLeft = vUv - vec2(uTexelSize.x, 0.0);
  vRight = vUv + vec2(uTexelSize.x, 0.0);
  vTop = vUv + vec2(0.0, uTexelSize.y);
  vBottom = vUv - vec2(0.0, uTexelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAG_PREFIX = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vLeft;
in vec2 vRight;
in vec2 vTop;
in vec2 vBottom;
out vec4 fragColor;
`;

const FRAG_SHADERS = {
	splat: `
uniform sampler2D uTarget;
uniform float uAspect;
uniform float uRadius;
uniform vec3 uColor;
uniform vec2 uPoint;

void main() {
  vec2 delta = vUv - uPoint;
  delta.x *= uAspect;
  float influence = exp(-dot(delta, delta) / max(uRadius, 0.0001));
  vec3 base = texture(uTarget, vUv).rgb;
  fragColor = vec4(base + influence * uColor, 1.0);
}`,
	advect: `
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uSimTexel;
uniform float uDt;
uniform float uDissipation;

void main() {
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uSimTexel;
  vec4 sampled = texture(uSource, coord);
  fragColor = sampled / (1.0 + uDissipation * uDt);
}`,
	divergence: `
uniform sampler2D uVelocity;

void main() {
  float L = texture(uVelocity, vLeft).x;
  float R = texture(uVelocity, vRight).x;
  float T = texture(uVelocity, vTop).y;
  float B = texture(uVelocity, vBottom).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vLeft.x < 0.0) L = -C.x;
  if (vRight.x > 1.0) R = -C.x;
  if (vTop.y > 1.0) T = -C.y;
  if (vBottom.y < 0.0) B = -C.y;
  float div = 0.5 * (R - L + T - B);
  fragColor = vec4(div, 0.0, 0.0, 1.0);
}`,
	curl: `
uniform sampler2D uVelocity;

void main() {
  float L = texture(uVelocity, vLeft).y;
  float R = texture(uVelocity, vRight).y;
  float T = texture(uVelocity, vTop).x;
  float B = texture(uVelocity, vBottom).x;
  float vorticity = 0.5 * (R - L - T + B);
  fragColor = vec4(vorticity, 0.0, 0.0, 1.0);
}`,
	vorticity: `
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uCurlStrength;
uniform float uDt;

void main() {
  float L = texture(uCurl, vLeft).x;
  float R = texture(uCurl, vRight).x;
  float T = texture(uCurl, vTop).x;
  float B = texture(uCurl, vBottom).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(L) - abs(R));
  force /= length(force) + 0.0001;
  force *= uCurlStrength * C;
  vec2 vel = texture(uVelocity, vUv).xy;
  fragColor = vec4(vel + force * uDt, 0.0, 1.0);
}`,
	clear: `
uniform sampler2D uTexture;
uniform float uValue;

void main() {
  fragColor = uValue * texture(uTexture, vUv);
}`,
	pressure: `
uniform sampler2D uPressure;
uniform sampler2D uDivergence;

void main() {
  float L = texture(uPressure, vLeft).x;
  float R = texture(uPressure, vRight).x;
  float T = texture(uPressure, vTop).x;
  float B = texture(uPressure, vBottom).x;
  float div = texture(uDivergence, vUv).x;
  float p = 0.25 * (L + R + B + T - div);
  fragColor = vec4(p, 0.0, 0.0, 1.0);
}`,
	gradientSubtract: `
uniform sampler2D uPressure;
uniform sampler2D uVelocity;

void main() {
  float L = texture(uPressure, vLeft).x;
  float R = texture(uPressure, vRight).x;
  float T = texture(uPressure, vTop).x;
  float B = texture(uPressure, vBottom).x;
  vec2 vel = texture(uVelocity, vUv).xy;
  vel -= vec2(R - L, T - B);
  fragColor = vec4(vel, 0.0, 1.0);
}`,
	display: `
uniform sampler2D uDye;
uniform vec3 uBg;
uniform float uLightMode;

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec3 c = texture(uDye, vUv).rgb;
  vec3 cL = texture(uDye, vLeft).rgb;
  vec3 cR = texture(uDye, vRight).rgb;
  vec3 cT = texture(uDye, vTop).rgb;
  vec3 cB = texture(uDye, vBottom).rgb;

  // Compute subtle surface normal from dye density gradient for glossy fluid relief
  float dx = luma(cR) - luma(cL);
  float dy = luma(cT) - luma(cB);
  vec3 normal = normalize(vec3(dx * 2.4, dy * 2.4, 0.22));
  vec3 lightDir = normalize(vec3(-0.35, 0.55, 0.76));
  float diffuse = clamp(dot(normal, lightDir) * 0.5 + 0.5, 0.0, 1.0);
  float specular = pow(clamp(dot(normal, normalize(lightDir + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 18.0);

  vec3 mapped = 1.0 - exp(-c * 1.15);
  float density = clamp(max(mapped.r, max(mapped.g, mapped.b)), 0.0, 1.0);
  vec3 glow = (cL + cR + cT + cB) * 0.11;

  vec3 color;
  if (uLightMode > 0.5) {
    // Ink-on-paper mode: pigments absorb into warm paper with crisp sheen
    vec3 pigment = mix(uBg, mapped * (0.78 + 0.28 * diffuse), clamp(density * 1.12, 0.0, 0.96));
    color = pigment + vec3(0.06) * specular * density;
  } else {
    // Luminous dark fluid mode: rich ink + soft specular + ambient glow
    vec3 lit = mapped * (0.76 + 0.34 * diffuse) + glow * 0.38;
    color = uBg + lit + vec3(0.14) * specular * density;
  }

  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`,
} as const;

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
	const rawGl = canvas.getContext("webgl2", {
		alpha: false,
		antialias: false,
		depth: false,
		stencil: false,
		preserveDrawingBuffer: false,
		powerPreference: "high-performance",
	});
	if (!rawGl) return null;
	const gl: WebGL2RenderingContext = rawGl;

	const hasFloatRender =
		!!gl.getExtension("EXT_color_buffer_float") ||
		!!gl.getExtension("EXT_color_buffer_half_float");
	if (!hasFloatRender) return null;

	const linearFilter =
		gl.getExtension("OES_texture_half_float_linear") ||
		gl.getExtension("OES_texture_float_linear")
			? gl.LINEAR
			: gl.NEAREST;

	const maxTexParam = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 2048;
	const maxTexDim = Math.min(maxTexParam, 2048);

	const config = {
		simResolution: 128,
		densityDissipation: 0.92,
		velocityDissipation: 0.28,
		pressureDecay: 0.8,
		pressureIterations: 20,
		curlStrength: 28,
		splatRadius: 0.22,
		splatForce: 5600,
	};

	const createdPrograms: WebGLProgram[] = [];

	function compileShader(type: number, source: string): WebGLShader | null {
		const shader = gl.createShader(type);
		if (!shader) return null;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			gl.deleteShader(shader);
			return null;
		}
		return shader;
	}

	function buildProgram(fragmentBody: string): ShaderProgram | null {
		const vs = compileShader(gl.VERTEX_SHADER, FULLSCREEN_VERTEX);
		const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_PREFIX + fragmentBody);
		if (!vs || !fs) {
			if (vs) gl.deleteShader(vs);
			if (fs) gl.deleteShader(fs);
			return null;
		}
		const program = gl.createProgram();
		if (!program) {
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			return null;
		}
		gl.attachShader(program, vs);
		gl.attachShader(program, fs);
		gl.bindAttribLocation(program, 0, "aPosition");
		gl.linkProgram(program);
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			gl.deleteProgram(program);
			return null;
		}
		createdPrograms.push(program);

		const uniforms: Record<string, WebGLUniformLocation | null> = {};
		const uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
		for (let i = 0; i < uniformCount; i++) {
			const info = gl.getActiveUniform(program, i);
			if (info) {
				uniforms[info.name] = gl.getUniformLocation(program, info.name);
			}
		}
		return { program, uniforms };
	}

	function createFbo(
		width: number,
		height: number,
		internalFormat: number,
		format: number,
		filter: number,
		texturesOut: WebGLTexture[],
		fbosOut: WebGLFramebuffer[],
	): FboTarget | null {
		gl.activeTexture(gl.TEXTURE0);
		const texture = gl.createTexture();
		if (!texture) return null;
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			internalFormat,
			width,
			height,
			0,
			format,
			gl.HALF_FLOAT,
			null,
		);

		const fbo = gl.createFramebuffer();
		if (!fbo) {
			gl.deleteTexture(texture);
			return null;
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
		gl.framebufferTexture2D(
			gl.FRAMEBUFFER,
			gl.COLOR_ATTACHMENT0,
			gl.TEXTURE_2D,
			texture,
			0,
		);
		const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
		gl.viewport(0, 0, width, height);
		gl.clearColor(0, 0, 0, 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);

		if (status !== gl.FRAMEBUFFER_COMPLETE) {
			gl.deleteFramebuffer(fbo);
			gl.deleteTexture(texture);
			return null;
		}

		texturesOut.push(texture);
		fbosOut.push(fbo);
		return {
			texture,
			fbo,
			width,
			height,
			texelX: 1 / width,
			texelY: 1 / height,
		};
	}

	function createDoubleFbo(
		width: number,
		height: number,
		internalFormat: number,
		format: number,
		filter: number,
		texturesOut: WebGLTexture[],
		fbosOut: WebGLFramebuffer[],
	): DoubleFbo | null {
		const a = createFbo(
			width,
			height,
			internalFormat,
			format,
			filter,
			texturesOut,
			fbosOut,
		);
		const b = createFbo(
			width,
			height,
			internalFormat,
			format,
			filter,
			texturesOut,
			fbosOut,
		);
		if (!a || !b) return null;
		const pair: DoubleFbo = {
			read: a,
			write: b,
			swap() {
				const tmp = pair.read;
				pair.read = pair.write;
				pair.write = tmp;
			},
		};
		return pair;
	}

	function getScaledDimensions(base: number): [number, number] {
		const aspect =
			Math.max(window.innerWidth, 1) / Math.max(window.innerHeight, 1);
		const clampedAspect = Math.min(Math.max(aspect, 0.35), 2.8);
		let width: number;
		let height: number;
		if (clampedAspect >= 1) {
			width = Math.round(base * clampedAspect);
			height = base;
		} else {
			width = base;
			height = Math.round(base / clampedAspect);
		}
		if (width > maxTexDim) {
			height = Math.max(1, Math.round((height * maxTexDim) / width));
			width = maxTexDim;
		}
		if (height > maxTexDim) {
			width = Math.max(1, Math.round((width * maxTexDim) / height));
			height = maxTexDim;
		}
		return [Math.max(1, width), Math.max(1, height)];
	}

	function disposeFboSet(set: FboSet | null) {
		if (!set) return;
		for (const fbo of set.fbos) gl.deleteFramebuffer(fbo);
		for (const tex of set.textures) gl.deleteTexture(tex);
		set.fbos.length = 0;
		set.textures.length = 0;
	}

	function allocateFboSet(): FboSet | null {
		const textures: WebGLTexture[] = [];
		const fbos: WebGLFramebuffer[] = [];
		const dyeBase =
			Math.min(window.innerWidth, window.innerHeight) < 600 ? 512 : 1024;
		const [simW, simH] = getScaledDimensions(config.simResolution);
		const [dyeW, dyeH] = getScaledDimensions(dyeBase);
		const aspect =
			Math.max(window.innerWidth, 1) / Math.max(window.innerHeight, 1);

		const velocity = createDoubleFbo(
			simW,
			simH,
			gl.RGBA16F,
			gl.RGBA,
			linearFilter,
			textures,
			fbos,
		);
		const dye = createDoubleFbo(
			dyeW,
			dyeH,
			gl.RGBA16F,
			gl.RGBA,
			linearFilter,
			textures,
			fbos,
		);
		const divergence = createFbo(
			simW,
			simH,
			gl.RGBA16F,
			gl.RGBA,
			gl.NEAREST,
			textures,
			fbos,
		);
		const curl = createFbo(
			simW,
			simH,
			gl.RGBA16F,
			gl.RGBA,
			gl.NEAREST,
			textures,
			fbos,
		);
		const pressure = createDoubleFbo(
			simW,
			simH,
			gl.RGBA16F,
			gl.RGBA,
			gl.NEAREST,
			textures,
			fbos,
		);

		if (!velocity || !dye || !divergence || !curl || !pressure) {
			for (const fbo of fbos) gl.deleteFramebuffer(fbo);
			for (const tex of textures) gl.deleteTexture(tex);
			return null;
		}

		return {
			velocity,
			dye,
			divergence,
			curl,
			pressure,
			textures,
			fbos,
			aspect,
		};
	}

	function cleanupBaseResources(
		quadBuffer: WebGLBuffer | null,
		quadVao: WebGLVertexArrayObject | null,
	) {
		for (const prog of createdPrograms) gl.deleteProgram(prog);
		if (quadBuffer) gl.deleteBuffer(quadBuffer);
		if (quadVao) gl.deleteVertexArray(quadVao);
		createdPrograms.length = 0;
	}

	// Build fullscreen quad VAO
	const quadVao = gl.createVertexArray();
	const quadBuffer = gl.createBuffer();
	if (!quadVao || !quadBuffer) {
		cleanupBaseResources(quadBuffer, quadVao);
		return null;
	}
	gl.bindVertexArray(quadVao);
	gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
		gl.STATIC_DRAW,
	);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

	// Compile all shader programs
	const programs = {
		splat: buildProgram(FRAG_SHADERS.splat),
		advect: buildProgram(FRAG_SHADERS.advect),
		divergence: buildProgram(FRAG_SHADERS.divergence),
		curl: buildProgram(FRAG_SHADERS.curl),
		vorticity: buildProgram(FRAG_SHADERS.vorticity),
		clear: buildProgram(FRAG_SHADERS.clear),
		pressure: buildProgram(FRAG_SHADERS.pressure),
		gradientSubtract: buildProgram(FRAG_SHADERS.gradientSubtract),
		display: buildProgram(FRAG_SHADERS.display),
	};

	if (Object.values(programs).some((p) => p === null)) {
		cleanupBaseResources(quadBuffer, quadVao);
		return null;
	}

	const validPrograms = programs as Record<
		keyof typeof FRAG_SHADERS,
		ShaderProgram
	>;

	const initialTargets = allocateFboSet();
	if (!initialTargets) {
		cleanupBaseResources(quadBuffer, quadVao);
		return null;
	}
	let targets: FboSet = initialTargets;

	let palette: FluidPalette = {
		bg: [0.03, 0.05, 0.04],
		inks: [
			[0.06, 0.72, 0.51],
			[0.2, 0.83, 0.6],
		],
		lightMode: false,
	};

	let rafId = 0;
	let destroyed = false;
	let contextLost = false;
	let lastTime = performance.now();
	let idleTimer = 0;

	function bindTexture(unit: number, tex: WebGLTexture) {
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		return unit;
	}

	function blit(target: FboTarget | null) {
		if (target === null) {
			gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		} else {
			gl.viewport(0, 0, target.width, target.height);
			gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
		}
		gl.bindVertexArray(quadVao);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	function stopLoop() {
		if (rafId !== 0) {
			cancelAnimationFrame(rafId);
			rafId = 0;
		}
	}

	function startLoop() {
		if (destroyed || contextLost || document.hidden || rafId !== 0) return;
		lastTime = performance.now();
		rafId = requestAnimationFrame(frame);
	}

	function splat(
		x: number,
		y: number,
		dx: number,
		dy: number,
		rgb: RgbColor,
		radiusScale = 1,
	) {
		if (destroyed || contextLost) return;
		const aspect = Math.max(canvas.width, 1) / Math.max(canvas.height, 1);
		const radius = (config.splatRadius / 100) * radiusScale;
		const scaledRadius = aspect > 1 ? radius * aspect : radius;

		const prog = validPrograms.splat;
		gl.useProgram(prog.program);
		gl.uniform2f(
			prog.uniforms.uTexelSize,
			targets.velocity.read.texelX,
			targets.velocity.read.texelY,
		);
		gl.uniform1i(
			prog.uniforms.uTarget,
			bindTexture(0, targets.velocity.read.texture),
		);
		gl.uniform1f(prog.uniforms.uAspect, aspect);
		gl.uniform2f(prog.uniforms.uPoint, x, y);
		gl.uniform3f(prog.uniforms.uColor, dx, dy, 0.0);
		gl.uniform1f(prog.uniforms.uRadius, scaledRadius);
		blit(targets.velocity.write);
		targets.velocity.swap();

		gl.uniform2f(
			prog.uniforms.uTexelSize,
			targets.dye.read.texelX,
			targets.dye.read.texelY,
		);
		gl.uniform1i(
			prog.uniforms.uTarget,
			bindTexture(0, targets.dye.read.texture),
		);
		gl.uniform3f(prog.uniforms.uColor, rgb[0], rgb[1], rgb[2]);
		gl.uniform1f(prog.uniforms.uRadius, scaledRadius * 1.15);
		blit(targets.dye.write);
		targets.dye.swap();
	}

	function burst(x: number, y: number, inks: RgbColor[]) {
		if (destroyed || contextLost) return;
		const sourceInks = inks.length > 0 ? inks : palette.inks;
		const petals = 8;
		for (let i = 0; i < petals; i++) {
			const angle = (Math.PI * 2 * i) / petals + (Math.random() - 0.5) * 0.45;
			const speed = 280 + Math.random() * 240;
			const dx = Math.cos(angle) * speed;
			const dy = Math.sin(angle) * speed;
			const rgb = sourceInks[i % sourceInks.length];
			splat(
				x + Math.cos(angle) * 0.012,
				y + Math.sin(angle) * 0.012,
				dx,
				dy,
				[rgb[0] * 0.9, rgb[1] * 0.9, rgb[2] * 0.9],
				1.35,
			);
		}
	}

	function resize() {
		if (destroyed || contextLost) return;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		const width = Math.max(1, Math.floor(window.innerWidth * dpr));
		const height = Math.max(1, Math.floor(window.innerHeight * dpr));
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}

		const nextAspect =
			Math.max(window.innerWidth, 1) / Math.max(window.innerHeight, 1);
		const ratioDelta = Math.abs(nextAspect - targets.aspect) / targets.aspect;
		if (ratioDelta > 0.12) {
			const nextTargets = allocateFboSet();
			if (nextTargets) {
				disposeFboSet(targets);
				targets = nextTargets;
				if (palette.inks.length > 0) {
					burst(0.62, 0.48, palette.inks);
				}
			}
		}
	}

	function step(dt: number) {
		gl.disable(gl.BLEND);

		// 1. Curl
		const curlProg = validPrograms.curl;
		gl.useProgram(curlProg.program);
		gl.uniform2f(
			curlProg.uniforms.uTexelSize,
			targets.velocity.read.texelX,
			targets.velocity.read.texelY,
		);
		gl.uniform1i(
			curlProg.uniforms.uVelocity,
			bindTexture(0, targets.velocity.read.texture),
		);
		blit(targets.curl);

		// 2. Vorticity confinement
		const vortProg = validPrograms.vorticity;
		gl.useProgram(vortProg.program);
		gl.uniform2f(
			vortProg.uniforms.uTexelSize,
			targets.velocity.read.texelX,
			targets.velocity.read.texelY,
		);
		gl.uniform1i(
			vortProg.uniforms.uVelocity,
			bindTexture(0, targets.velocity.read.texture),
		);
		gl.uniform1i(vortProg.uniforms.uCurl, bindTexture(1, targets.curl.texture));
		gl.uniform1f(vortProg.uniforms.uCurlStrength, config.curlStrength);
		gl.uniform1f(vortProg.uniforms.uDt, dt);
		blit(targets.velocity.write);
		targets.velocity.swap();

		// 3. Divergence
		const divProg = validPrograms.divergence;
		gl.useProgram(divProg.program);
		gl.uniform2f(
			divProg.uniforms.uTexelSize,
			targets.velocity.read.texelX,
			targets.velocity.read.texelY,
		);
		gl.uniform1i(
			divProg.uniforms.uVelocity,
			bindTexture(0, targets.velocity.read.texture),
		);
		blit(targets.divergence);

		// 4. Pressure decay
		const clearProg = validPrograms.clear;
		gl.useProgram(clearProg.program);
		gl.uniform2f(
			clearProg.uniforms.uTexelSize,
			targets.pressure.read.texelX,
			targets.pressure.read.texelY,
		);
		gl.uniform1i(
			clearProg.uniforms.uTexture,
			bindTexture(0, targets.pressure.read.texture),
		);
		gl.uniform1f(clearProg.uniforms.uValue, config.pressureDecay);
		blit(targets.pressure.write);
		targets.pressure.swap();

		// 5. Pressure Jacobi iterations
		const pressProg = validPrograms.pressure;
		gl.useProgram(pressProg.program);
		gl.uniform2f(
			pressProg.uniforms.uTexelSize,
			targets.velocity.read.texelX,
			targets.velocity.read.texelY,
		);
		gl.uniform1i(
			pressProg.uniforms.uDivergence,
			bindTexture(0, targets.divergence.texture),
		);
		for (let i = 0; i < config.pressureIterations; i++) {
			gl.uniform1i(
				pressProg.uniforms.uPressure,
				bindTexture(1, targets.pressure.read.texture),
			);
			blit(targets.pressure.write);
			targets.pressure.swap();
		}

		// 6. Gradient subtract
		const gradProg = validPrograms.gradientSubtract;
		gl.useProgram(gradProg.program);
		gl.uniform2f(
			gradProg.uniforms.uTexelSize,
			targets.velocity.read.texelX,
			targets.velocity.read.texelY,
		);
		gl.uniform1i(
			gradProg.uniforms.uPressure,
			bindTexture(0, targets.pressure.read.texture),
		);
		gl.uniform1i(
			gradProg.uniforms.uVelocity,
			bindTexture(1, targets.velocity.read.texture),
		);
		blit(targets.velocity.write);
		targets.velocity.swap();

		// 7. Advect velocity
		const advProg = validPrograms.advect;
		gl.useProgram(advProg.program);
		gl.uniform2f(
			advProg.uniforms.uTexelSize,
			targets.velocity.read.texelX,
			targets.velocity.read.texelY,
		);
		gl.uniform2f(
			advProg.uniforms.uSimTexel,
			targets.velocity.read.texelX,
			targets.velocity.read.texelY,
		);
		gl.uniform1i(
			advProg.uniforms.uVelocity,
			bindTexture(0, targets.velocity.read.texture),
		);
		gl.uniform1i(
			advProg.uniforms.uSource,
			bindTexture(1, targets.velocity.read.texture),
		);
		gl.uniform1f(advProg.uniforms.uDt, dt);
		gl.uniform1f(advProg.uniforms.uDissipation, config.velocityDissipation);
		blit(targets.velocity.write);
		targets.velocity.swap();

		// 8. Advect dye
		gl.uniform2f(
			advProg.uniforms.uTexelSize,
			targets.dye.read.texelX,
			targets.dye.read.texelY,
		);
		gl.uniform1i(
			advProg.uniforms.uVelocity,
			bindTexture(0, targets.velocity.read.texture),
		);
		gl.uniform1i(
			advProg.uniforms.uSource,
			bindTexture(1, targets.dye.read.texture),
		);
		gl.uniform1f(advProg.uniforms.uDissipation, config.densityDissipation);
		blit(targets.dye.write);
		targets.dye.swap();
	}

	function render() {
		const dispProg = validPrograms.display;
		gl.useProgram(dispProg.program);
		gl.uniform2f(
			dispProg.uniforms.uTexelSize,
			targets.dye.read.texelX,
			targets.dye.read.texelY,
		);
		gl.uniform1i(
			dispProg.uniforms.uDye,
			bindTexture(0, targets.dye.read.texture),
		);
		gl.uniform3f(
			dispProg.uniforms.uBg,
			palette.bg[0],
			palette.bg[1],
			palette.bg[2],
		);
		gl.uniform1f(dispProg.uniforms.uLightMode, palette.lightMode ? 1.0 : 0.0);
		blit(null);
	}

	function frame(now: number) {
		rafId = 0;
		if (destroyed || contextLost || document.hidden) return;
		const dt = Math.min((now - lastTime) / 1000, 0.0167);
		lastTime = now;
		idleTimer += dt;

		// Subtle ambient ink plume every few seconds so the canvas always feels alive
		if (idleTimer > 4.2 && palette.inks.length > 0) {
			idleTimer = 0;
			const ix = 0.56 + Math.random() * 0.28;
			const iy = 0.32 + Math.random() * 0.36;
			const angle = Math.random() * Math.PI * 2;
			const rgb = palette.inks[Math.floor(Math.random() * palette.inks.length)];
			splat(
				ix,
				iy,
				Math.cos(angle) * 260,
				Math.sin(angle) * 260,
				[rgb[0] * 0.65, rgb[1] * 0.65, rgb[2] * 0.65],
				1.2,
			);
		}

		step(dt);
		render();
		rafId = requestAnimationFrame(frame);
	}

	const onVisibilityChange = () => {
		if (document.hidden) {
			stopLoop();
		} else {
			startLoop();
		}
	};

	const onContextLost = (event: Event) => {
		event.preventDefault();
		contextLost = true;
		stopLoop();
		options.onContextLost?.();
	};

	resize();
	window.addEventListener("resize", resize);
	document.addEventListener("visibilitychange", onVisibilityChange);
	canvas.addEventListener("webglcontextlost", onContextLost);
	startLoop();

	return {
		setPalette(nextPalette: FluidPalette) {
			palette = nextPalette;
		},
		move(x: number, y: number, dx: number, dy: number, rgb: RgbColor) {
			idleTimer = 0;
			splat(
				x,
				y,
				dx * config.splatForce,
				dy * config.splatForce,
				[rgb[0] * 0.72, rgb[1] * 0.72, rgb[2] * 0.72],
				0.95,
			);
		},
		burst(x: number, y: number, inks: RgbColor[]) {
			idleTimer = 0;
			burst(x, y, inks);
		},
		resize,
		destroy() {
			if (destroyed) return;
			destroyed = true;
			stopLoop();
			window.removeEventListener("resize", resize);
			document.removeEventListener("visibilitychange", onVisibilityChange);
			canvas.removeEventListener("webglcontextlost", onContextLost);
			disposeFboSet(targets);
			cleanupBaseResources(quadBuffer, quadVao);
		},
	};
}
