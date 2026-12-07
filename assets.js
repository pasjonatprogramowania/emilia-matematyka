(function () {
	"use strict";

	var h = React.createElement;

	var INK = "#1E293B";
	var FONT = "'Baloo 2','Nunito','Segoe UI',system-ui,sans-serif";
	var UID_COUNTER = 0;

	function useUid(prefix) {
		return React.useMemo(function () {
			UID_COUNTER += 1;
			return prefix + "-" + UID_COUNTER;
		}, []);
	}

	function clamp(value, min, max) {
		var n = Number(value);
		if (!isFinite(n)) return min;
		return Math.min(max, Math.max(min, n));
	}

	function reducedMotion() {
		try {
			return !!(
				typeof window !== "undefined" &&
				window.matchMedia &&
				window.matchMedia("(prefers-reduced-motion: reduce)").matches
			);
		} catch (e) {
			return false;
		}
	}

	function stroke(extra) {
		return Object.assign(
			{
				stroke: INK,
				strokeWidth: 3,
				strokeLinecap: "round",
				strokeLinejoin: "round",
			},
			extra || {},
		);
	}

	function starPath(cx, cy, rOuter, rInner, points) {
		var d = "";
		var total = points * 2;
		for (var i = 0; i < total; i += 1) {
			var r = i % 2 === 0 ? rOuter : rInner;
			var a = -Math.PI / 2 + (i * Math.PI) / points;
			var x = cx + Math.cos(a) * r;
			var y = cy + Math.sin(a) * r;
			d += (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1);
		}
		return d + "Z";
	}

	function scallopPath(cx, cy, rValley, rBump, points) {
		var step = (Math.PI * 2) / points;
		var d = "";
		for (var i = 0; i < points; i += 1) {
			var a0 = -Math.PI / 2 + i * step;
			var a1 = a0 + step;
			var mid = a0 + step / 2;
			var vx = cx + Math.cos(a0) * rValley;
			var vy = cy + Math.sin(a0) * rValley;
			var ex = cx + Math.cos(a1) * rValley;
			var ey = cy + Math.sin(a1) * rValley;
			var bx = cx + Math.cos(mid) * rBump;
			var by = cy + Math.sin(mid) * rBump;
			d += (i === 0 ? "M" : "L") + vx.toFixed(1) + "," + vy.toFixed(1);
			d +=
				"Q" +
				bx.toFixed(1) +
				"," +
				by.toFixed(1) +
				" " +
				ex.toFixed(1) +
				"," +
				ey.toFixed(1);
		}
		return d + "Z";
	}

	/* ------------------------------------------------------------------ */
	/* SoundFX                                                             */
	/* ------------------------------------------------------------------ */

	var SoundFX = (function () {
		var ctx = null;
		var muted = false;

		try {
			muted = window.localStorage.getItem("emilka_muted") === "1";
		} catch (e) {
			muted = false;
		}

		function persist() {
			try {
				window.localStorage.setItem("emilka_muted", muted ? "1" : "0");
			} catch (e) {
				/* memory only */
			}
		}

		function AudioCtor() {
			if (typeof window === "undefined") return null;
			return window.AudioContext || window.webkitAudioContext || null;
		}

		function ensure() {
			if (muted) return null;
			var Ctor = AudioCtor();
			if (!Ctor) return null;
			if (!ctx) {
				try {
					ctx = new Ctor();
				} catch (e) {
					ctx = null;
					return null;
				}
			}
			if (ctx.state === "suspended") {
				try {
					ctx.resume();
				} catch (e) {
					/* blocked until gesture */
				}
			}
			return ctx;
		}

		function tone(freq, offset, dur, type, vol, endFreq) {
			var c = ensure();
			if (!c) return;
			try {
				var t0 = c.currentTime + (offset || 0);
				var osc = c.createOscillator();
				var gain = c.createGain();
				osc.type = type || "sine";
				osc.frequency.setValueAtTime(freq, t0);
				if (endFreq)
					osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
				gain.gain.setValueAtTime(0.0001, t0);
				gain.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.012);
				gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
				osc.connect(gain);
				gain.connect(c.destination);
				osc.start(t0);
				osc.stop(t0 + dur + 0.03);
			} catch (e) {
				/* audio must never break the lesson */
			}
		}

		return {
			isMuted: function () {
				return muted;
			},
			setMuted: function (next) {
				muted = !!next;
				persist();
			},
			playSplash: function () {
				tone(260, 0, 0.24, "sine", 0.16, 540);
				tone(190, 0.06, 0.18, "sine", 0.09, 320);
			},
			playPop: function () {
				tone(760, 0, 0.09, "triangle", 0.18, 520);
				tone(1140, 0.01, 0.05, "sine", 0.06, 900);
			},
			playSuccess: function () {
				tone(523.25, 0, 0.3, "triangle", 0.16);
				tone(659.25, 0.11, 0.3, "triangle", 0.16);
				tone(783.99, 0.22, 0.3, "triangle", 0.16);
				tone(1046.5, 0.36, 0.42, "triangle", 0.18);
			},
			playError: function () {
				tone(330, 0, 0.2, "sine", 0.11);
				tone(262, 0.18, 0.24, "sine", 0.1);
			},
			playFanfare: function () {
				tone(523.25, 0, 0.28, "triangle", 0.15);
				tone(659.25, 0.12, 0.28, "triangle", 0.15);
				tone(783.99, 0.24, 0.28, "triangle", 0.15);
				tone(1046.5, 0.36, 0.34, "triangle", 0.17);
				tone(1318.51, 0.54, 0.6, "triangle", 0.18);
			},
		};
	})();

	/* ------------------------------------------------------------------ */
	/* Speech                                                              */
	/* ------------------------------------------------------------------ */

	var Speech = (function () {
		var cachedVoices = [];

		function isSupported() {
			return typeof window !== "undefined" && "speechSynthesis" in window;
		}

		function refreshVoices() {
			if (!isSupported()) return [];
			try {
				cachedVoices = window.speechSynthesis.getVoices() || [];
			} catch (e) {
				cachedVoices = [];
			}
			return cachedVoices;
		}

		if (isSupported() && window.speechSynthesis.addEventListener) {
			try {
				window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
			} catch (e) {
				/* ignore */
			}
		}

		function scorePolishVoice(v) {
			var lang = (v.lang || "").toLowerCase();
			if (lang.indexOf("pl") !== 0) return -1;
			var name = (v.name || "").toLowerCase();
			var score = 10;
			if (name.indexOf("google") !== -1) score += 50;
			if (name.indexOf("natural") !== -1 || name.indexOf("neural") !== -1)
				score += 45;
			if (name.indexOf("online") !== -1) score += 35;
			if (
				name.indexOf("zofia") !== -1 ||
				name.indexOf("agnieszka") !== -1 ||
				name.indexOf("maja") !== -1 ||
				name.indexOf("ewa") !== -1 ||
				name.indexOf("zosia") !== -1 ||
				name.indexOf("paulina") !== -1
			) {
				score += 20;
			}
			if (name.indexOf("espeak") !== -1 || name.indexOf("robot") !== -1)
				score -= 30;
			return score;
		}

		function pickBestPolishVoice() {
			var voices = refreshVoices();
			var best = null;
			var bestScore = -1;
			for (var i = 0; i < voices.length; i += 1) {
				var sc = scorePolishVoice(voices[i]);
				if (sc > bestScore) {
					bestScore = sc;
					best = voices[i];
				}
			}
			return best;
		}

		function speak(text) {
			if (!isSupported() || !text) return;
			try {
				window.speechSynthesis.cancel();
				var u = new SpeechSynthesisUtterance(String(text));
				u.lang = "pl-PL";
				var polish = pickBestPolishVoice();
				var vName = polish ? (polish.name || "").toLowerCase() : "";
				var isNeural =
					vName.indexOf("google") !== -1 ||
					vName.indexOf("natural") !== -1 ||
					vName.indexOf("neural") !== -1 ||
					vName.indexOf("online") !== -1;
				u.rate = isNeural ? 0.96 : 0.95;
				u.pitch = isNeural ? 1.0 : 1.02;
				if (polish) u.voice = polish;
				window.speechSynthesis.speak(u);
			} catch (e) {
				/* speech is a bonus, never a blocker */
			}
		}

		function stop() {
			if (!isSupported()) return;
			try {
				window.speechSynthesis.cancel();
			} catch (e) {
				/* ignore */
			}
		}

		return { isSupported: isSupported, speak: speak, stop: stop };
	})();

	/* ------------------------------------------------------------------ */
	/* VesselSVG                                                           */
	/* ------------------------------------------------------------------ */

	var VESSEL_LABELS = {
		spoon: "Łyżka",
		glass: "Szklanka",
		mug: "Kubek",
		juicebox: "Kartonik soku",
		bottle: "Butelka",
		carton: "Karton mleka",
		jug: "Dzbanek",
		pot: "Garnek",
		wateringcan: "Konewka",
		bucket: "Wiaderko",
		aquarium: "Akwarium",
		bathtub: "Wanna",
	};

	function vesselSpec(type) {
		switch (type) {
			case "spoon":
				return {
					bounds: { x: 56, y: 106, w: 52, h: 32 },
					clip: h("ellipse", { cx: 82, cy: 122, rx: 26, ry: 15 }),
					bg: [
						h("path", {
							d: "M110,104 L146,44",
							stroke: INK,
							strokeWidth: 13,
							strokeLinecap: "round",
							fill: "none",
						}),
						h("path", {
							d: "M110,104 L146,44",
							stroke: "#E2E8F0",
							strokeWidth: 6,
							strokeLinecap: "round",
							fill: "none",
						}),
						h(
							"ellipse",
							stroke({ cx: 82, cy: 120, rx: 34, ry: 23, fill: "#F8FAFC" }),
						),
					],
					fg: [
						h(
							"ellipse",
							stroke({ cx: 82, cy: 120, rx: 34, ry: 23, fill: "none" }),
						),
						h("path", {
							d: "M62,114 q8,-10 22,-11",
							stroke: "#FFFFFF",
							strokeWidth: 5,
							fill: "none",
							strokeLinecap: "round",
							opacity: 0.9,
						}),
					],
				};

			case "glass":
				return {
					bounds: { x: 64, y: 62, w: 48, h: 84 },
					clip: h("path", { d: "M64,62 L70,146 L106,146 L112,62 Z" }),
					bg: [
						h(
							"path",
							stroke({
								d: "M58,54 L66,148 Q67,156 76,156 L104,156 Q113,156 114,148 L122,54 Z",
								fill: "rgba(224,242,254,0.55)",
							}),
						),
						h(
							"rect",
							stroke({
								x: 54,
								y: 48,
								width: 72,
								height: 10,
								rx: 5,
								fill: "#E0F2FE",
							}),
						),
						h("line", {
							x1: 74,
							y1: 152,
							x2: 102,
							y2: 152,
							stroke: INK,
							strokeWidth: 5,
							strokeLinecap: "round",
						}),
					],
					fg: [
						h("path", {
							d: "M68,66 L74,136",
							stroke: "#FFFFFF",
							strokeWidth: 5,
							fill: "none",
							strokeLinecap: "round",
							opacity: 0.85,
						}),
						h("line", {
							x1: 58,
							y1: 61,
							x2: 118,
							y2: 61,
							stroke: "#BAE6FD",
							strokeWidth: 2,
							strokeLinecap: "round",
						}),
					],
				};

			case "mug":
				return {
					bounds: { x: 54, y: 68, w: 60, h: 74 },
					clip: h("rect", { x: 54, y: 68, width: 60, height: 74, rx: 9 }),
					bg: [
						h("path", {
							d: "M120,82 C146,82 146,128 120,128",
							stroke: INK,
							strokeWidth: 14,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M120,82 C146,82 146,128 120,128",
							stroke: "#FFF7ED",
							strokeWidth: 7,
							fill: "none",
							strokeLinecap: "round",
						}),
						h(
							"rect",
							stroke({
								x: 46,
								y: 58,
								width: 76,
								height: 94,
								rx: 14,
								fill: "#FFF7ED",
							}),
						),
						h(
							"ellipse",
							stroke({ cx: 84, cy: 58, rx: 38, ry: 9, fill: "#FFEDD5" }),
						),
					],
					fg: [
						h(
							"ellipse",
							stroke({ cx: 84, cy: 58, rx: 30, ry: 6, fill: "none" }),
						),
						h("rect", {
							x: 55,
							y: 82,
							width: 6,
							height: 40,
							rx: 3,
							fill: "#FFFFFF",
							opacity: 0.85,
						}),
					],
				};

			case "juicebox":
				return {
					bounds: { x: 60, y: 62, w: 52, h: 82 },
					clip: h("rect", { x: 60, y: 62, width: 52, height: 82, rx: 3 }),
					bg: [
						h("path", {
							d: "M100,34 L112,12 L126,16",
							stroke: INK,
							strokeWidth: 8,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M100,34 L112,12 L126,16",
							stroke: "#F97316",
							strokeWidth: 4,
							fill: "none",
							strokeLinecap: "round",
						}),
						h(
							"path",
							stroke({ d: "M52,52 L88,26 L124,52 Z", fill: "#FB923C" }),
						),
						h(
							"rect",
							stroke({
								x: 52,
								y: 52,
								width: 72,
								height: 100,
								rx: 6,
								fill: "#FDBA74",
							}),
						),
					],
					fg: [
						h(
							"rect",
							stroke({
								x: 62,
								y: 92,
								width: 52,
								height: 34,
								rx: 8,
								fill: "#FEF3C7",
								strokeWidth: 2.5,
							}),
						),
						h(
							"path",
							stroke({
								d: "M88,100 C83,107 83,112 88,115 C93,112 93,107 88,100 Z",
								fill: "#F59E0B",
								strokeWidth: 2,
							}),
						),
						h("path", {
							d: "M66,58 L78,44",
							stroke: "#FFFFFF",
							strokeWidth: 4,
							strokeLinecap: "round",
							opacity: 0.6,
						}),
					],
				};

			case "bottle":
				return {
					bounds: { x: 66, y: 54, w: 44, h: 88 },
					clip: h("path", {
						d: "M82,50 L82,55 C73,60 70,66 69,76 L65,145 L111,145 L107,76 C106,66 103,60 94,55 L94,50 Z",
					}),
					bg: [
						h(
							"rect",
							stroke({
								x: 74,
								y: 22,
								width: 28,
								height: 14,
								rx: 4,
								fill: "#0EA5E9",
							}),
						),
						h(
							"path",
							stroke({
								d: "M78,34 L78,48 C66,54 64,62 62,74 L58,146 Q57,156 68,156 L108,156 Q119,156 118,146 L114,74 C112,62 110,54 98,48 L98,34 Z",
								fill: "rgba(224,242,254,0.65)",
							}),
						),
						h("line", {
							x1: 80,
							y1: 34,
							x2: 96,
							y2: 34,
							stroke: INK,
							strokeWidth: 2.5,
							strokeLinecap: "round",
						}),
					],
					fg: [
						h(
							"rect",
							stroke({
								x: 64,
								y: 102,
								width: 48,
								height: 30,
								rx: 5,
								fill: "#E0F2FE",
								strokeWidth: 2.5,
							}),
						),
						h("path", {
							d: "M70,110 q6,-4 12,0 t12,0 t12,0",
							stroke: "#7DD3FC",
							strokeWidth: 3,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M71,80 L68,136",
							stroke: "#FFFFFF",
							strokeWidth: 4,
							fill: "none",
							strokeLinecap: "round",
							opacity: 0.85,
						}),
						h("line", {
							x1: 76,
							y1: 28,
							x2: 100,
							y2: 28,
							stroke: "#7DD3FC",
							strokeWidth: 2,
							strokeLinecap: "round",
						}),
					],
				};

			case "carton":
				return {
					bounds: { x: 60, y: 68, w: 56, h: 76 },
					clip: h("rect", { x: 60, y: 68, width: 56, height: 76, rx: 2 }),
					bg: [
						h(
							"path",
							stroke({ d: "M54,62 L88,30 L122,62 Z", fill: "#E2E8F0" }),
						),
						h(
							"path",
							stroke({ d: "M96,45 L122,62 L99,62 Z", fill: "#CBD5E1" }),
						),
						h(
							"rect",
							stroke({
								x: 54,
								y: 62,
								width: 68,
								height: 90,
								rx: 4,
								fill: "#F8FAFC",
							}),
						),
					],
					fg: [
						h(
							"path",
							stroke({
								d: "M88,92 C81,103 81,110 88,114 C95,110 95,103 88,92 Z",
								fill: "#DBEAFE",
								strokeWidth: 2.5,
							}),
						),
						h("path", {
							d: "M62,72 L70,64",
							stroke: "#FFFFFF",
							strokeWidth: 4,
							strokeLinecap: "round",
							opacity: 0.9,
						}),
						h("line", {
							x1: 60,
							y1: 132,
							x2: 116,
							y2: 132,
							stroke: "#E2E8F0",
							strokeWidth: 3,
							strokeLinecap: "round",
						}),
					],
				};

			case "jug":
				return {
					bounds: { x: 57, y: 70, w: 56, h: 77 },
					clip: h("path", {
						d: "M68,70 L57,140 Q57,147 64,147 L106,147 Q113,147 113,140 L102,70 Z",
					}),
					bg: [
						h("path", {
							d: "M112,82 C144,82 144,132 112,136",
							stroke: INK,
							strokeWidth: 14,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M112,82 C144,82 144,132 112,136",
							stroke: "#CCFBF1",
							strokeWidth: 7,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", stroke({ d: "M64,64 L44,50 L66,52 Z", fill: "#CCFBF1" })),
						h(
							"path",
							stroke({
								d: "M64,64 L50,140 Q49,154 64,154 L106,154 Q121,154 120,140 L106,64 Z",
								fill: "rgba(204,251,241,0.8)",
							}),
						),
					],
					fg: [
						h("path", {
							d: "M72,80 L64,136",
							stroke: "#FFFFFF",
							strokeWidth: 4,
							fill: "none",
							strokeLinecap: "round",
							opacity: 0.85,
						}),
						h("line", {
							x1: 96,
							y1: 96,
							x2: 108,
							y2: 96,
							stroke: INK,
							strokeWidth: 2,
							strokeLinecap: "round",
						}),
						h("line", {
							x1: 98,
							y1: 112,
							x2: 110,
							y2: 112,
							stroke: INK,
							strokeWidth: 2,
							strokeLinecap: "round",
						}),
						h("line", {
							x1: 100,
							y1: 128,
							x2: 112,
							y2: 128,
							stroke: INK,
							strokeWidth: 2,
							strokeLinecap: "round",
						}),
					],
				};

			case "pot":
				return {
					bounds: { x: 58, y: 84, w: 60, h: 62 },
					clip: h("rect", { x: 58, y: 84, width: 60, height: 62, rx: 10 }),
					bg: [
						h(
							"rect",
							stroke({
								x: 34,
								y: 88,
								width: 14,
								height: 22,
								rx: 6,
								fill: "#CBD5E1",
							}),
						),
						h(
							"rect",
							stroke({
								x: 128,
								y: 88,
								width: 14,
								height: 22,
								rx: 6,
								fill: "#CBD5E1",
							}),
						),
						h(
							"rect",
							stroke({
								x: 52,
								y: 80,
								width: 72,
								height: 72,
								rx: 14,
								fill: "#F1F5F9",
							}),
						),
						h(
							"rect",
							stroke({
								x: 46,
								y: 68,
								width: 84,
								height: 16,
								rx: 8,
								fill: "#E2E8F0",
							}),
						),
					],
					fg: [
						h("line", {
							x1: 58,
							y1: 76,
							x2: 88,
							y2: 76,
							stroke: "#FFFFFF",
							strokeWidth: 4,
							strokeLinecap: "round",
							opacity: 0.95,
						}),
						h("path", {
							d: "M58,100 L58,128 Q58,138 68,138 L84,138",
							stroke: "#FFFFFF",
							strokeWidth: 4,
							fill: "none",
							strokeLinecap: "round",
							opacity: 0.85,
						}),
					],
				};

			case "wateringcan":
				return {
					bounds: { x: 68, y: 84, w: 56, h: 56 },
					clip: h("rect", { x: 68, y: 84, width: 56, height: 56, rx: 8 }),
					bg: [
						h("path", {
							d: "M76,76 C76,44 116,44 116,76",
							stroke: INK,
							strokeWidth: 11,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M76,76 C76,44 116,44 116,76",
							stroke: "#5EEAD4",
							strokeWidth: 5,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M64,126 L30,74",
							stroke: INK,
							strokeWidth: 13,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M64,126 L30,74",
							stroke: "#5EEAD4",
							strokeWidth: 7,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("g", { transform: "rotate(-34 26 68)" }, [
							h(
								"ellipse",
								stroke({ cx: 26, cy: 68, rx: 13, ry: 8, fill: "#5EEAD4" }),
							),
							h("circle", { cx: 22, cy: 66, r: 1.6, fill: INK }),
							h("circle", { cx: 28, cy: 64, r: 1.6, fill: INK }),
							h("circle", { cx: 28, cy: 71, r: 1.6, fill: INK }),
						]),
						h(
							"rect",
							stroke({
								x: 62,
								y: 76,
								width: 68,
								height: 72,
								rx: 12,
								fill: "#99F6E4",
							}),
						),
					],
					fg: [
						h("path", {
							d: "M70,90 L70,132",
							stroke: "#FFFFFF",
							strokeWidth: 4,
							fill: "none",
							strokeLinecap: "round",
							opacity: 0.85,
						}),
						h("path", {
							d: "M96,140 c0,-8 12,-8 12,0 c0,5 -12,5 -12,0 Z",
							fill: "#34D399",
							stroke: INK,
							strokeWidth: 2,
						}),
					],
				};

			case "bucket":
				return {
					bounds: { x: 62, y: 72, w: 52, h: 74 },
					clip: h("path", { d: "M62,72 L69,146 L107,146 L114,72 Z" }),
					bg: [
						h("path", {
							d: "M56,68 C56,24 120,24 120,68",
							stroke: INK,
							strokeWidth: 6,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M56,68 C56,24 120,24 120,68",
							stroke: "#94A3B8",
							strokeWidth: 2.5,
							fill: "none",
							strokeLinecap: "round",
						}),
						h(
							"path",
							stroke({
								d: "M56,68 L64,148 Q65,156 74,156 L102,156 Q111,156 112,148 L120,68 Z",
								fill: "#E2E8F0",
							}),
						),
						h(
							"ellipse",
							stroke({ cx: 88, cy: 68, rx: 32, ry: 7, fill: "#CBD5E1" }),
						),
					],
					fg: [
						h("path", {
							d: "M70,82 L76,140",
							stroke: "#FFFFFF",
							strokeWidth: 4,
							fill: "none",
							strokeLinecap: "round",
							opacity: 0.8,
						}),
						h("line", {
							x1: 68,
							y1: 112,
							x2: 108,
							y2: 112,
							stroke: "#94A3B8",
							strokeWidth: 2.5,
							strokeLinecap: "round",
						}),
					],
				};

			case "aquarium":
				return {
					bounds: { x: 50, y: 74, w: 78, h: 64 },
					clip: h("rect", { x: 50, y: 74, width: 78, height: 64, rx: 4 }),
					bg: [
						h(
							"rect",
							stroke({
								x: 44,
								y: 52,
								width: 90,
								height: 92,
								rx: 8,
								fill: "rgba(224,242,254,0.55)",
							}),
						),
						h("rect", { x: 50, y: 136, width: 78, height: 4, fill: "#BAE6FD" }),
					],
					fg: [
						h("ellipse", { cx: 62, cy: 136, rx: 8, ry: 4, fill: "#94A3B8" }),
						h("ellipse", { cx: 74, cy: 138, rx: 6, ry: 3.5, fill: "#CBD5E1" }),
						h("ellipse", { cx: 110, cy: 137, rx: 9, ry: 4, fill: "#94A3B8" }),
						h("path", {
							d: "M58,134 q2,-20 10,-24 q-2,14 4,24 Z",
							fill: "#34D399",
							stroke: INK,
							strokeWidth: 2,
						}),
						h("path", {
							d: "M104,132 q-2,-16 -10,-20 q2,12 -4,20 Z",
							fill: "#4ADE80",
							stroke: INK,
							strokeWidth: 2,
						}),
						h(
							"path",
							stroke({
								d: "M74,128 q7,-6 14,0 q-7,6 -14,0 Z",
								fill: "#FB923C",
								strokeWidth: 2,
							}),
						),
						h("path", {
							d: "M74,128 l-6,-5 v10 Z",
							fill: "#FB923C",
							stroke: INK,
							strokeWidth: 1.5,
						}),
						h("circle", { cx: 84, cy: 126, r: 1.5, fill: INK }),
						h("circle", {
							cx: 96,
							cy: 108,
							r: 2.5,
							fill: "none",
							stroke: "#FFFFFF",
							strokeWidth: 1.5,
						}),
						h("circle", {
							cx: 102,
							cy: 100,
							r: 1.8,
							fill: "none",
							stroke: "#FFFFFF",
							strokeWidth: 1.5,
						}),
						h("path", {
							d: "M52,62 L64,54",
							stroke: "#FFFFFF",
							strokeWidth: 4,
							strokeLinecap: "round",
							opacity: 0.8,
						}),
					],
				};

			case "bathtub":
				return {
					bounds: { x: 48, y: 98, w: 84, h: 42 },
					clip: h("path", {
						d: "M48,98 L52,128 Q54,140 66,140 L114,140 Q126,140 128,128 L132,98 Z",
					}),
					bg: [
						h("path", {
							d: "M40,82 L40,60 Q40,50 52,50",
							stroke: INK,
							strokeWidth: 8,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M40,82 L40,60 Q40,50 52,50",
							stroke: "#E2E8F0",
							strokeWidth: 3.5,
							fill: "none",
							strokeLinecap: "round",
						}),
						h(
							"circle",
							stroke({
								cx: 40,
								cy: 62,
								r: 4,
								fill: "#CBD5E1",
								strokeWidth: 2.5,
							}),
						),
						h("path", {
							d: "M58,150 q-4,8 -10,10",
							stroke: INK,
							strokeWidth: 5,
							fill: "none",
							strokeLinecap: "round",
						}),
						h("path", {
							d: "M122,150 q4,8 10,10",
							stroke: INK,
							strokeWidth: 5,
							fill: "none",
							strokeLinecap: "round",
						}),
						h(
							"path",
							stroke({
								d: "M40,92 L44,132 Q46,150 66,150 L114,150 Q134,150 136,132 L140,92 Z",
								fill: "#F1F5F9",
							}),
						),
						h(
							"rect",
							stroke({
								x: 34,
								y: 82,
								width: 112,
								height: 14,
								rx: 7,
								fill: "#E2E8F0",
							}),
						),
					],
					fg: [
						h(
							"circle",
							stroke({
								cx: 64,
								cy: 88,
								r: 6,
								fill: "rgba(255,255,255,0.85)",
								strokeWidth: 2.5,
							}),
						),
						h(
							"circle",
							stroke({
								cx: 96,
								cy: 84,
								r: 5,
								fill: "rgba(255,255,255,0.85)",
								strokeWidth: 2.5,
							}),
						),
						h(
							"circle",
							stroke({
								cx: 118,
								cy: 90,
								r: 7,
								fill: "rgba(255,255,255,0.85)",
								strokeWidth: 2.5,
							}),
						),
						h("path", {
							d: "M52,90 L80,90",
							stroke: "#FFFFFF",
							strokeWidth: 4,
							strokeLinecap: "round",
							opacity: 0.9,
						}),
					],
				};

			default:
				return vesselSpec("glass");
		}
	}

	function waveD(x, w, flip) {
		var s = w / 4;
		var a = flip ? -5 : 5;
		return (
			"M" +
			x +
			",0 q" +
			s / 2 +
			"," +
			a +
			" " +
			s +
			",0 t" +
			s +
			",0 t" +
			s +
			",0 t" +
			s +
			",0 L" +
			(x + w) +
			",18 L" +
			x +
			",18 Z"
		);
	}

	function VesselSVG(props) {
		props = props || {};
		var type = props.type || "glass";
		var bounds = vesselSpec(type).bounds;
		var fillPercent = clamp(
			props.fillPercent != null ? props.fillPercent : 55,
			0,
			100,
		);
		var targetPercent =
			props.targetPercent != null ? clamp(props.targetPercent, 0, 100) : null;
		var liquidColor = props.liquidColor || "#38BDF8";
		var size = props.size != null ? props.size : 140;
		var reduced = reducedMotion();
		var uid = useUid("vessel");
		var clipId = uid + "-clip";
		var dropCls = uid + "-drop";
		var spec = vesselSpec(type);

		var surfaceY = bounds.y + bounds.h * (1 - fillPercent / 100);
		var liquidHeight = Math.max(0, bounds.y + bounds.h - surfaceY);
		var transition =
			"y 0.45s cubic-bezier(0.22,1,0.36,1), height 0.45s cubic-bezier(0.22,1,0.36,1), transform 0.45s ease";

		var ticks = Array.isArray(props.ticks) ? props.ticks : [];
		var targetY =
			targetPercent != null
				? bounds.y + bounds.h * (1 - targetPercent / 100)
				: 0;

		var svgChildren = [
			h("defs", { key: "defs" }, [
				h("clipPath", { key: "clip", id: clipId }, spec.clip),
			]),
			h("g", { key: "bg" }, spec.bg),
			h(
				"g",
				{ key: "liquid", clipPath: "url(#" + clipId + ")" },
				h("rect", {
					x: bounds.x,
					y: bounds.y,
					width: bounds.w,
					height: bounds.h + 4,
					fill: liquidColor,
					style: {
						transform:
							"translateY(" +
							(bounds.h * (1 - fillPercent / 100)).toFixed(2) +
							"px)",
						transition: reduced
							? "none"
							: "transform 0.45s cubic-bezier(0.22,1,0.36,1)",
					},
				}),
				h(
					"g",
					{
						style: {
							transform: "translateY(" + surfaceY + "px)",
							transition: reduced
								? "none"
								: "transform 0.45s cubic-bezier(0.22,1,0.36,1)",
						},
					},
					h(
						"path",
						{ d: waveD(bounds.x, bounds.w, false), fill: liquidColor },
						!reduced
							? h("animate", {
									attributeName: "d",
									values:
										waveD(bounds.x, bounds.w, false) +
										";" +
										waveD(bounds.x, bounds.w, true) +
										";" +
										waveD(bounds.x, bounds.w, false),
									dur: "3.2s",
									repeatCount: "indefinite",
								})
							: null,
					),
				),
				h("path", {
					d:
						"M" +
						bounds.x +
						"," +
						(surfaceY + 2) +
						" q" +
						bounds.w / 8 +
						",-4 " +
						bounds.w / 4 +
						",0 t" +
						bounds.w / 4 +
						",0 t" +
						bounds.w / 4 +
						",0 t" +
						bounds.w / 4 +
						",0",
					stroke: "#FFFFFF",
					strokeWidth: 2,
					fill: "none",
					opacity: 0.35,
					strokeLinecap: "round",
				}),
			),
			h("g", { key: "fg" }, spec.fg),
		];

		if (targetPercent != null) {
			svgChildren.push(
				h(
					"g",
					{ key: "target" },
					h("line", {
						x1: bounds.x - 6,
						y1: targetY,
						x2: bounds.x + bounds.w + 6,
						y2: targetY,
						stroke: "#E11D48",
						strokeWidth: 2.5,
						strokeDasharray: "6 4",
						strokeLinecap: "round",
					}),
					h("path", {
						d:
							"M" +
							(bounds.x + bounds.w + 6) +
							"," +
							(targetY - 4) +
							" l7,4 l-7,4 Z",
						fill: "#E11D48",
					}),
					h(
						"text",
						{
							x: bounds.x - 8,
							y: targetY - 6,
							textAnchor: "end",
							fontSize: 11,
							fontWeight: 700,
							fill: "#E11D48",
							fontFamily: FONT,
						},
						"cel",
					),
				),
			);
		}

		if (ticks.length > 0) {
			svgChildren.push(
				h(
					"g",
					{ key: "ticks" },
					ticks.map(function (tick, index) {
						var pct = clamp(tick.pct, 0, 100);
						var ty = bounds.y + bounds.h * (1 - pct / 100);
						return h(
							"g",
							{ key: "tick-" + index },
							h("line", {
								x1: 150,
								y1: ty,
								x2: 156,
								y2: ty,
								stroke: INK,
								strokeWidth: 2,
								strokeLinecap: "round",
							}),
							h(
								"text",
								{
									x: 160,
									y: ty + 3.5,
									fontSize: 10,
									fontWeight: 700,
									fill: "#475569",
									fontFamily: FONT,
								},
								String(tick.label),
							),
						);
					}),
				),
			);
		}

		if (props.overflow) {
			var drops = [];
			for (var i = 0; i < 5; i += 1) {
				drops.push(
					h("circle", {
						key: "drop-" + i,
						cx: bounds.x + bounds.w * (0.14 + i * 0.18),
						cy: bounds.y - 2,
						r: 3 + (i % 2),
						fill: liquidColor,
						stroke: INK,
						strokeWidth: 1.5,
						className: dropCls,
						style: { animationDelay: i * 0.14 + "s" },
					}),
				);
			}
			drops.push(
				h("path", {
					key: "drop-arc",
					d: "M" + (bounds.x - 8) + "," + (bounds.y - 4) + " q 8,-12 18,-2",
					stroke: liquidColor,
					strokeWidth: 3,
					fill: "none",
					strokeLinecap: "round",
					opacity: 0.85,
				}),
			);
			svgChildren.push(
				h(
					"g",
					{ key: "splash" },
					h(
						"style",
						null,
						"." +
							dropCls +
							"{animation:vdrop-" +
							uid +
							" 1.1s ease-out infinite}" +
							"@keyframes vdrop-" +
							uid +
							"{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-18px);opacity:0}}" +
							"@media (prefers-reduced-motion: reduce){." +
							dropCls +
							"{animation:none;opacity:.7}}",
					),
					drops,
				),
			);
		}

		return h(
			"svg",
			{
				viewBox: "0 0 200 180",
				role: "img",
				"aria-label": VESSEL_LABELS[type] || "Naczynie",
				className: props.className,
				style: {
					width: typeof size === "number" ? size + "px" : size,
					height: "auto",
					display: "block",
					overflow: "visible",
				},
			},
			svgChildren,
		);
	}

	/* ------------------------------------------------------------------ */
	/* LengthSVG                                                           */
	/* ------------------------------------------------------------------ */

	function label(x, y, text, extra) {
		return h(
			"text",
			Object.assign(
				{
					x: x,
					y: y,
					fill: INK,
					fontSize: 15,
					fontWeight: 700,
					fontFamily: FONT,
				},
				extra || {},
			),
			text,
		);
	}

	function compareObjectsScene() {
		var ticks = [];
		for (var i = 0; i <= 15; i += 1) {
			var x = 130 + i * (290 / 15);
			ticks.push(
				h("line", {
					key: "rt" + i,
					x1: x,
					y1: 148,
					x2: x,
					y2: 148 + (i % 5 === 0 ? 14 : 8),
					stroke: INK,
					strokeWidth: 2,
					strokeLinecap: "round",
				}),
			);
		}
		return [
			label(24, 67, "A. Gumka"),
			h("rect", {
				key: "e1",
				x: 130,
				y: 44,
				width: 78,
				height: 32,
				rx: 9,
				fill: "#F9A8D4",
			}),
			h("rect", {
				key: "e2",
				x: 158,
				y: 44,
				width: 20,
				height: 32,
				fill: "#93C5FD",
			}),
			h(
				"rect",
				stroke({
					key: "e3",
					x: 130,
					y: 44,
					width: 78,
					height: 32,
					rx: 9,
					fill: "none",
				}),
			),

			label(24, 116, "B. Ołówek"),
			h("rect", {
				key: "p1",
				x: 130,
				y: 96,
				width: 26,
				height: 26,
				rx: 7,
				fill: "#F9A8D4",
			}),
			h("rect", {
				key: "p2",
				x: 156,
				y: 96,
				width: 12,
				height: 26,
				fill: "#CBD5E1",
			}),
			h("rect", {
				key: "p3",
				x: 168,
				y: 96,
				width: 150,
				height: 26,
				fill: "#FDE68A",
			}),
			h("polygon", {
				key: "p4",
				points: "318,96 346,109 318,122",
				fill: "#FCD34D",
			}),
			h("polygon", {
				key: "p5",
				points: "336,102 346,109 336,116",
				fill: "#334155",
			}),
			h("line", {
				key: "p6",
				x1: 168,
				y1: 102,
				x2: 318,
				y2: 102,
				stroke: "#F59E0B",
				strokeWidth: 2,
				strokeLinecap: "round",
			}),
			h(
				"rect",
				stroke({
					key: "p7",
					x: 130,
					y: 96,
					width: 26,
					height: 26,
					rx: 7,
					fill: "none",
				}),
			),

			label(24, 170, "C. Linijka"),
			h("rect", {
				key: "r1",
				x: 130,
				y: 148,
				width: 290,
				height: 30,
				rx: 6,
				fill: "#F6C28B",
			}),
			ticks,
			h(
				"rect",
				stroke({
					key: "r2",
					x: 130,
					y: 148,
					width: 290,
					height: 30,
					rx: 6,
					fill: "none",
				}),
			),
		];
	}

	function rulerMeasureScene() {
		var i;
		var marks = [];
		var numbers = [];
		for (i = 0; i <= 24; i += 1) {
			var mx = 40 + i * 15;
			var isCm = i % 2 === 0;
			marks.push(
				h("line", {
					key: "m" + i,
					x1: mx,
					y1: 140,
					x2: mx,
					y2: 140 + (isCm ? 16 : 9),
					stroke: INK,
					strokeWidth: isCm ? 2.5 : 1.5,
					strokeLinecap: "round",
				}),
			);
		}
		for (i = 0; i <= 12; i += 1) {
			numbers.push(
				h(
					"text",
					{
						key: "n" + i,
						x: 40 + i * 30,
						y: 172,
						textAnchor: "middle",
						fontSize: 12,
						fontWeight: 700,
						fill: INK,
						fontFamily: FONT,
					},
					String(i),
				),
			);
		}
		return [
			h("rect", {
				key: "block",
				x: 100,
				y: 56,
				width: 210,
				height: 40,
				rx: 12,
				fill: "#F97316",
			}),
			h("rect", {
				key: "block2",
				x: 126,
				y: 56,
				width: 24,
				height: 40,
				fill: "#FDBA74",
			}),
			h("rect", {
				key: "block3",
				x: 264,
				y: 56,
				width: 20,
				height: 40,
				fill: "#FDBA74",
			}),
			h(
				"rect",
				stroke({
					key: "block4",
					x: 100,
					y: 56,
					width: 210,
					height: 40,
					rx: 12,
					fill: "none",
				}),
			),
			h("line", {
				key: "shine",
				x1: 118,
				y1: 64,
				x2: 288,
				y2: 64,
				stroke: "#FFFFFF",
				strokeWidth: 3,
				strokeLinecap: "round",
				opacity: 0.7,
			}),

			h("line", {
				key: "g1",
				x1: 100,
				y1: 96,
				x2: 100,
				y2: 140,
				stroke: "#E11D48",
				strokeWidth: 2.5,
				strokeDasharray: "5 4",
			}),
			h("line", {
				key: "g2",
				x1: 310,
				y1: 96,
				x2: 310,
				y2: 140,
				stroke: "#E11D48",
				strokeWidth: 2.5,
				strokeDasharray: "5 4",
			}),
			h("circle", { key: "g1d", cx: 100, cy: 96, r: 3.5, fill: "#E11D48" }),
			h("circle", { key: "g2d", cx: 310, cy: 96, r: 3.5, fill: "#E11D48" }),

			h("rect", {
				key: "ruler",
				x: 40,
				y: 140,
				width: 360,
				height: 42,
				rx: 6,
				fill: "#F6C28B",
			}),
			marks,
			numbers,
			h(
				"rect",
				stroke({
					key: "ruler2",
					x: 40,
					y: 140,
					width: 360,
					height: 42,
					rx: 6,
					fill: "none",
				}),
			),
		];
	}

	function ribbonsScene() {
		var top =
			"M74,64 C112,42 150,86 188,64 C226,42 264,86 302,64 C332,48 362,56 386,64";
		var bottom =
			"M74,140 C116,118 158,162 200,140 C242,118 284,162 326,140 C358,124 392,134 416,140";
		return [
			h("path", {
				key: "t0",
				d: top,
				stroke: INK,
				strokeWidth: 24,
				fill: "none",
				strokeLinecap: "round",
			}),
			h("path", {
				key: "t1",
				d: top,
				stroke: "#FB7185",
				strokeWidth: 16,
				fill: "none",
				strokeLinecap: "round",
			}),
			h(
				"path",
				stroke({ key: "t2", d: "M74,64 L42,44 L46,72 Z", fill: "#FB7185" }),
			),
			h(
				"path",
				stroke({ key: "t3", d: "M74,64 L42,88 L54,60 Z", fill: "#FB7185" }),
			),
			h("circle", stroke({ key: "t4", cx: 72, cy: 64, r: 8, fill: "#FB7185" })),
			label(74, 26, "Ania — 120 cm", { fill: "#E11D48", fontSize: 16 }),

			h("path", {
				key: "b0",
				d: bottom,
				stroke: INK,
				strokeWidth: 24,
				fill: "none",
				strokeLinecap: "round",
			}),
			h("path", {
				key: "b1",
				d: bottom,
				stroke: "#2DD4BF",
				strokeWidth: 16,
				fill: "none",
				strokeLinecap: "round",
			}),
			h(
				"path",
				stroke({ key: "b2", d: "M74,140 L42,120 L46,148 Z", fill: "#2DD4BF" }),
			),
			h(
				"path",
				stroke({ key: "b3", d: "M74,140 L42,164 L54,136 Z", fill: "#2DD4BF" }),
			),
			h(
				"circle",
				stroke({ key: "b4", cx: 72, cy: 140, r: 8, fill: "#2DD4BF" }),
			),
			label(74, 102, "Kasia — 1 m 30 cm", { fill: "#0F766E", fontSize: 16 }),
		];
	}

	function tapeCutScene() {
		var scissors = [
			h("path", {
				key: "s1",
				d: "M-10,24 L2,4",
				stroke: INK,
				strokeWidth: 4,
				fill: "none",
				strokeLinecap: "round",
			}),
			h("path", {
				key: "s2",
				d: "M10,24 L-2,4",
				stroke: INK,
				strokeWidth: 4,
				fill: "none",
				strokeLinecap: "round",
			}),
			h(
				"circle",
				stroke({
					key: "s3",
					cx: -14,
					cy: 28,
					r: 6,
					fill: "none",
					strokeWidth: 3,
				}),
			),
			h(
				"circle",
				stroke({
					key: "s4",
					cx: 14,
					cy: 28,
					r: 6,
					fill: "none",
					strokeWidth: 3,
				}),
			),
			h("circle", { key: "s5", cx: 0, cy: 4, r: 2.6, fill: INK }),
		];
		return [
			label(40, 72, "3 m", { fill: "#BE123C", fontSize: 16 }),
			h("path", {
				key: "rib1",
				d: "M40,112 L258,112",
				stroke: INK,
				strokeWidth: 22,
				strokeLinecap: "butt",
			}),
			h("path", {
				key: "rib2",
				d: "M40,112 L258,112",
				stroke: "#FB7185",
				strokeWidth: 15,
				strokeLinecap: "butt",
			}),
			h("path", {
				key: "rib3",
				d: "M272,112 L428,112",
				stroke: INK,
				strokeWidth: 22,
				strokeLinecap: "butt",
			}),
			h("path", {
				key: "rib4",
				d: "M272,112 L428,112",
				stroke: "#FB7185",
				strokeWidth: 15,
				strokeLinecap: "butt",
			}),
			h("line", {
				key: "ribsent",
				x1: 40,
				y1: 112,
				x2: 428,
				y2: 112,
				stroke: "#FECDD3",
				strokeWidth: 2,
				strokeDasharray: "2 12",
				strokeLinecap: "round",
			}),
			label(349, 84, "125 cm", {
				textAnchor: "middle",
				fill: "#BE123C",
				fontSize: 14,
			}),

			h("path", {
				key: "brk",
				d: "M40,136 L40,150 L258,150 L258,136",
				stroke: INK,
				strokeWidth: 2.5,
				fill: "none",
				strokeLinecap: "round",
				strokeLinejoin: "round",
			}),
			label(149, 174, "? cm", {
				textAnchor: "middle",
				fill: "#0F766E",
				fontSize: 16,
			}),

			h(
				"g",
				{ key: "scissors", transform: "translate(264 104) rotate(16)" },
				scissors,
			),
		];
	}

	function lauraMapScene() {
		var halo = { stroke: "#FFF7ED", strokeWidth: 6, paintOrder: "stroke" };
		return [
			// house
			h("rect", {
				key: "h1",
				x: 48,
				y: 76,
				width: 46,
				height: 40,
				rx: 3,
				fill: "#FDE68A",
			}),
			h("polygon", {
				key: "h2",
				points: "42,76 71,50 100,76",
				fill: "#F87171",
			}),
			h("rect", {
				key: "h3",
				x: 64,
				y: 94,
				width: 14,
				height: 22,
				rx: 2,
				fill: "#92400E",
			}),
			h("rect", {
				key: "h4",
				x: 80,
				y: 84,
				width: 12,
				height: 12,
				rx: 2,
				fill: "#93C5FD",
			}),
			h(
				"rect",
				stroke({
					key: "h5",
					x: 48,
					y: 76,
					width: 46,
					height: 40,
					rx: 3,
					fill: "none",
					strokeWidth: 2.5,
				}),
			),
			h(
				"polygon",
				stroke({
					key: "h6",
					points: "42,76 71,50 100,76",
					fill: "none",
					strokeWidth: 2.5,
				}),
			),
			label(70, 136, "Dom Laury", { textAnchor: "middle", fontSize: 13 }),

			// swings
			h(
				"path",
				stroke({
					key: "w1",
					d: "M204,108 L230,56 L256,108",
					fill: "none",
					strokeWidth: 4,
				}),
			),
			h("line", {
				key: "w2",
				x1: 210,
				y1: 66,
				x2: 250,
				y2: 66,
				stroke: INK,
				strokeWidth: 4,
				strokeLinecap: "round",
			}),
			h("line", {
				key: "w3",
				x1: 220,
				y1: 66,
				x2: 220,
				y2: 92,
				stroke: INK,
				strokeWidth: 2.5,
				strokeLinecap: "round",
			}),
			h("line", {
				key: "w4",
				x1: 240,
				y1: 66,
				x2: 240,
				y2: 92,
				stroke: INK,
				strokeWidth: 2.5,
				strokeLinecap: "round",
			}),
			h(
				"rect",
				stroke({
					key: "w5",
					x: 212,
					y: 92,
					width: 36,
					height: 7,
					rx: 3.5,
					fill: "#FBBF24",
					strokeWidth: 2.5,
				}),
			),
			label(230, 136, "Plac zabaw", { textAnchor: "middle", fontSize: 13 }),

			// shop
			h("rect", {
				key: "s1",
				x: 366,
				y: 78,
				width: 52,
				height: 38,
				rx: 3,
				fill: "#BFDBFE",
			}),
			h(
				"rect",
				stroke({
					key: "s2",
					x: 360,
					y: 70,
					width: 64,
					height: 14,
					rx: 3,
					fill: "#F87171",
					strokeWidth: 2.5,
				}),
			),
			h("rect", {
				key: "s3",
				x: 370,
				y: 70,
				width: 10,
				height: 14,
				fill: "#FEF3C7",
			}),
			h("rect", {
				key: "s4",
				x: 390,
				y: 70,
				width: 10,
				height: 14,
				fill: "#FEF3C7",
			}),
			h("rect", {
				key: "s5",
				x: 410,
				y: 70,
				width: 10,
				height: 14,
				fill: "#FEF3C7",
			}),
			h("rect", {
				key: "s6",
				x: 374,
				y: 92,
				width: 13,
				height: 24,
				rx: 2,
				fill: "#92400E",
			}),
			h("rect", {
				key: "s7",
				x: 394,
				y: 92,
				width: 18,
				height: 14,
				rx: 2,
				fill: "#FEF3C7",
			}),
			h(
				"rect",
				stroke({
					key: "s8",
					x: 366,
					y: 78,
					width: 52,
					height: 38,
					rx: 3,
					fill: "none",
					strokeWidth: 2.5,
				}),
			),
			label(392, 136, "Sklep", { textAnchor: "middle", fontSize: 13 }),

			// dashed route
			h("path", {
				key: "p1",
				d: "M104,96 C130,150 172,150 198,96",
				stroke: INK,
				strokeWidth: 3,
				strokeDasharray: "7 7",
				fill: "none",
				strokeLinecap: "round",
			}),
			h("path", {
				key: "p2",
				d: "M262,96 C290,150 330,150 356,96",
				stroke: INK,
				strokeWidth: 3,
				strokeDasharray: "7 7",
				fill: "none",
				strokeLinecap: "round",
			}),
			label(150, 182, "79 m", {
				textAnchor: "middle",
				fontSize: 14,
				fill: "#0F766E",
				stroke: halo.stroke,
				strokeWidth: halo.strokeWidth,
				paintOrder: halo.paintOrder,
			}),
			label(312, 182, "83 m", {
				textAnchor: "middle",
				fontSize: 14,
				fill: "#0F766E",
				stroke: halo.stroke,
				strokeWidth: halo.strokeWidth,
				paintOrder: halo.paintOrder,
			}),
		];
	}

	function stringScene() {
		var top =
			"M40,64 C80,46 100,84 140,64 C170,50 192,80 230,64 C270,50 292,84 330,64 C360,50 382,74 400,64";
		var bottom =
			"M40,140 C78,124 100,158 138,140 C166,128 188,156 226,140 C264,124 286,158 330,140";
		var knots = [
			h(
				"circle",
				stroke({
					key: "k1",
					cx: 140,
					cy: 65,
					r: 5,
					fill: "#FDE68A",
					strokeWidth: 2.5,
				}),
			),
			h(
				"circle",
				stroke({
					key: "k2",
					cx: 230,
					cy: 65,
					r: 5,
					fill: "#FDE68A",
					strokeWidth: 2.5,
				}),
			),
			h(
				"circle",
				stroke({
					key: "k3",
					cx: 330,
					cy: 65,
					r: 5,
					fill: "#FDE68A",
					strokeWidth: 2.5,
				}),
			),
			h(
				"circle",
				stroke({
					key: "k4",
					cx: 138,
					cy: 141,
					r: 5,
					fill: "#BAE6FD",
					strokeWidth: 2.5,
				}),
			),
			h(
				"circle",
				stroke({
					key: "k5",
					cx: 226,
					cy: 141,
					r: 5,
					fill: "#BAE6FD",
					strokeWidth: 2.5,
				}),
			),
			h(
				"circle",
				stroke({
					key: "k6",
					cx: 330,
					cy: 140,
					r: 5,
					fill: "#BAE6FD",
					strokeWidth: 2.5,
				}),
			),
		];
		return [
			label(40, 26, "Sznurek 1: 2 m 40 cm", { fill: "#B45309", fontSize: 16 }),
			h("path", {
				key: "t0",
				d: top,
				stroke: INK,
				strokeWidth: 12,
				fill: "none",
				strokeLinecap: "round",
			}),
			h("path", {
				key: "t1",
				d: top,
				stroke: "#F59E0B",
				strokeWidth: 6,
				fill: "none",
				strokeLinecap: "round",
			}),
			label(40, 104, "Sznurek 2", { fill: "#0369A1", fontSize: 15 }),
			h("path", {
				key: "b0",
				d: bottom,
				stroke: INK,
				strokeWidth: 12,
				fill: "none",
				strokeLinecap: "round",
			}),
			h("path", {
				key: "b1",
				d: bottom,
				stroke: "#38BDF8",
				strokeWidth: 6,
				fill: "none",
				strokeLinecap: "round",
			}),
			knots,

			h("path", {
				key: "brk",
				d: "M40,164 L40,176 L330,176 L330,164",
				stroke: INK,
				strokeWidth: 2.5,
				fill: "none",
				strokeLinecap: "round",
				strokeLinejoin: "round",
			}),
			label(185, 198, "? cm", {
				textAnchor: "middle",
				fill: "#0369A1",
				fontSize: 16,
			}),

			h("line", {
				key: "guide",
				x1: 400,
				y1: 72,
				x2: 400,
				y2: 152,
				stroke: INK,
				strokeWidth: 2,
				strokeDasharray: "5 5",
			}),
			h(
				"rect",
				stroke({
					key: "tag",
					x: 330,
					y: 100,
					width: 84,
					height: 30,
					rx: 15,
					fill: "#FEF3C7",
					strokeWidth: 2.5,
				}),
			),
			label(372, 120, "- 65 cm", {
				textAnchor: "middle",
				fontSize: 13,
				fill: "#B45309",
			}),
		];
	}

	function cheatCmScene() {
		var x0 = 50;
		var step = 36; // 10 mm * 36 = 360px wide
		var mmBlocks = [];
		var ticks = [];
		var nums = [];
		var colors = ["#38BDF8", "#7DD3FC"];
		for (var i = 0; i < 10; i += 1) {
			mmBlocks.push(
				h("rect", {
					key: "mmb" + i,
					x: x0 + i * step,
					y: 66,
					width: step,
					height: 26,
					fill: colors[i % 2],
					stroke: INK,
					strokeWidth: 2,
				}),
			);
		}
		for (var j = 0; j <= 10; j += 1) {
			var tx = x0 + j * step;
			var isMajor = j === 0 || j === 5 || j === 10;
			ticks.push(
				h("line", {
					key: "cmt" + j,
					x1: tx,
					y1: 112,
					x2: tx,
					y2: 112 + (j === 0 || j === 10 ? 22 : j === 5 ? 17 : 11),
					stroke: INK,
					strokeWidth: isMajor ? 2.5 : 1.8,
					strokeLinecap: "round",
				}),
			);
			nums.push(
				h(
					"text",
					{
						key: "cmn" + j,
						x: tx,
						y: 147,
						textAnchor: "middle",
						fontSize: isMajor ? 12 : 10,
						fontWeight: 700,
						fill: INK,
						fontFamily: FONT,
					},
					j === 10 ? "10 mm" : String(j),
				),
			);
		}
		return [
			label(230, 34, "Powiększony fragment linijki: 10 małych milimetrów", {
				textAnchor: "middle",
				fontSize: 15,
				fill: "#0369A1",
			}),
			h("text", {
				key: "mm-top",
				x: 230,
				y: 57,
				textAnchor: "middle",
				fontSize: 13,
				fontWeight: 700,
				fill: INK,
				fontFamily: FONT,
			}, "10 części po 1 mm"),
			mmBlocks,
			h("rect", {
				key: "cmr",
				x: 36,
				y: 112,
				width: 388,
				height: 44,
				rx: 7,
				fill: "#F6C28B",
			}),
			ticks,
			nums,
			h(
				"rect",
				stroke({
					key: "cmr2",
					x: 36,
					y: 112,
					width: 388,
					height: 44,
					rx: 7,
					fill: "none",
				}),
			),
			h("path", {
				key: "cmbrk",
				d: "M50,164 L50,176 L410,176 L410,164",
				stroke: "#0369A1",
				strokeWidth: 2.5,
				fill: "none",
				strokeLinecap: "round",
				strokeLinejoin: "round",
			}),
			label(230, 198, "1 cm = 10 mm", {
				textAnchor: "middle",
				fontSize: 17,
				fill: "#0369A1",
			}),
		];
	}

	function cheatDmScene() {
		var x0 = 50;
		var step = 36; // 10 cm * 36 = 360px wide
		var cmBlocks = [];
		var ticks = [];
		var nums = [];
		var colors = ["#34D399", "#6EE7B7"];
		for (var i = 0; i < 10; i += 1) {
			cmBlocks.push(
				h("rect", {
					key: "cmb" + i,
					x: x0 + i * step,
					y: 66,
					width: step,
					height: 28,
					fill: colors[i % 2],
					stroke: INK,
					strokeWidth: 2,
				}),
			);
			cmBlocks.push(
				h(
					"text",
					{
						key: "cml" + i,
						x: x0 + i * step + step / 2,
						y: 84,
						textAnchor: "middle",
						fontSize: 10,
						fontWeight: 700,
						fill: INK,
						fontFamily: FONT,
					},
					"1 cm",
				),
			);
		}
		for (var j = 0; j <= 10; j += 1) {
			var tx = x0 + j * step;
			ticks.push(
				h("line", {
					key: "dmt" + j,
					x1: tx,
					y1: 112,
					x2: tx,
					y2: 129,
					stroke: INK,
					strokeWidth: 2.5,
					strokeLinecap: "round",
				}),
			);
			nums.push(
				h(
					"text",
					{
						key: "dmn" + j,
						x: tx,
						y: 146,
						textAnchor: "middle",
						fontSize: 12,
						fontWeight: 700,
						fill: INK,
						fontFamily: FONT,
					},
					j === 10 ? "10 cm" : String(j),
				),
			);
		}
		return [
			label(230, 34, "Jeden decymetr to odcinek od 0 do 10 cm na linijce", {
				textAnchor: "middle",
				fontSize: 15,
				fill: "#047857",
			}),
			cmBlocks,
			h("rect", {
				key: "dmr",
				x: 36,
				y: 112,
				width: 388,
				height: 44,
				rx: 7,
				fill: "#F6C28B",
			}),
			ticks,
			nums,
			h(
				"rect",
				stroke({
					key: "dmr2",
					x: 36,
					y: 112,
					width: 388,
					height: 44,
					rx: 7,
					fill: "none",
				}),
			),
			h("path", {
				key: "dmbrk",
				d: "M50,164 L50,176 L410,176 L410,164",
				stroke: "#047857",
				strokeWidth: 2.5,
				fill: "none",
				strokeLinecap: "round",
				strokeLinejoin: "round",
			}),
			label(230, 198, "1 dm = 10 cm", {
				textAnchor: "middle",
				fontSize: 17,
				fill: "#047857",
			}),
		];
	}

	function cheatMScene() {
		var x0 = 40;
		var step = 38; // 10 dm * 38 = 380px wide
		var dmBlocks = [];
		var cmNums = [];
		var colors = ["#FBBF24", "#FDE68A"];
		for (var i = 0; i < 10; i += 1) {
			dmBlocks.push(
				h("rect", {
					key: "dmb" + i,
					x: x0 + i * step,
					y: 78,
					width: step,
					height: 44,
					fill: colors[i % 2],
					stroke: INK,
					strokeWidth: 2,
				}),
			);
			dmBlocks.push(
				h(
					"text",
					{
						key: "dml" + i,
						x: x0 + i * step + step / 2,
						y: 104,
						textAnchor: "middle",
						fontSize: 10,
						fontWeight: 700,
						fill: INK,
						fontFamily: FONT,
					},
					"1 dm",
				),
			);
		}
		for (var j = 0; j <= 10; j += 1) {
			cmNums.push(
				h(
					"text",
					{
						key: "mn" + j,
						x: x0 + j * step,
						y: 142,
						textAnchor: "middle",
						fontSize: 10.5,
						fontWeight: 700,
						fill: INK,
						fontFamily: FONT,
					},
					j === 0 ? "0" : j === 10 ? "100 cm" : String(j * 10),
				),
			);
		}
		return [
			label(230, 30, "Taśma o długości 1 metra: 10 decymetrów po 10 cm", {
				textAnchor: "middle",
				fontSize: 15,
				fill: "#B45309",
			}),
			h("path", {
				key: "mtop",
				d: "M40,66 L40,56 L420,56 L420,66",
				stroke: "#B45309",
				strokeWidth: 2.5,
				fill: "none",
				strokeLinecap: "round",
				strokeLinejoin: "round",
			}),
			label(230, 50, "10 dm", {
				textAnchor: "middle",
				fontSize: 13,
				fill: "#B45309",
			}),
			dmBlocks,
			cmNums,
			h("path", {
				key: "mbrk",
				d: "M40,154 L40,168 L420,168 L420,154",
				stroke: "#B45309",
				strokeWidth: 2.5,
				fill: "none",
				strokeLinecap: "round",
				strokeLinejoin: "round",
			}),
			label(230, 192, "1 m = 10 dm = 100 cm", {
				textAnchor: "middle",
				fontSize: 17,
				fill: "#B45309",
			}),
		];
	}

	function LengthSVG(props) {
		props = props || {};
		var scene = props.scene;
		var children;

		switch (scene) {
			case "compare_objects":
				children = compareObjectsScene();
				break;
			case "ruler_measure":
				children = rulerMeasureScene();
				break;
			case "ribbons":
				children = ribbonsScene();
				break;
			case "tape_cut":
				children = tapeCutScene();
				break;
			case "laura_map":
				children = lauraMapScene();
				break;
			case "string_challenge":
				children = stringScene();
				break;
			case "cheat_cm":
				children = cheatCmScene();
				break;
			case "cheat_dm":
				children = cheatDmScene();
				break;
			case "cheat_m":
				children = cheatMScene();
				break;
			default:
				children = compareObjectsScene();
		}

		return h(
			"svg",
			{
				viewBox: "0 0 460 210",
				role: "img",
				"aria-label": "Ilustracja zadania o długości",
				className: props.className,
				style: {
					width: "100%",
					height: "auto",
					display: "block",
					overflow: "visible",
				},
			},
			h("rect", {
				key: "paper",
				x: 0,
				y: 0,
				width: 460,
				height: 210,
				rx: 14,
				fill: "#FFFBF5",
			}),
			children,
		);
	}

	/* ------------------------------------------------------------------ */
	/* BadgeSVG                                                            */
	/* ------------------------------------------------------------------ */

	var BADGE_COLORS = {
		pour: "#38BDF8",
		compare_vol: "#F59E0B",
		sort_vol: "#34D399",
		riddles_vol: "#A78BFA",
		estimate_vol: "#FB7185",
		convert_len: "#0EA5E9",
		compare_len: "#F97316",
		riddles_len: "#10B981",
	};

	function badgeIcon(id) {
		var W = "#FFFFFF";
		switch (id) {
			case "pour":
				return [
					h(
						"path",
						stroke({
							key: "i",
							d: "M50,30 C43,42 38,49 38,56 A12,12 0 0 0 62,56 C62,49 57,42 50,30 Z",
							fill: W,
							strokeWidth: 2,
						}),
					),
				];
			case "compare_vol":
				return [
					h(
						"rect",
						stroke({
							key: "a",
							x: 36,
							y: 52,
							width: 11,
							height: 18,
							rx: 4,
							fill: W,
							strokeWidth: 2,
						}),
					),
					h(
						"rect",
						stroke({
							key: "b",
							x: 53,
							y: 40,
							width: 11,
							height: 30,
							rx: 4,
							fill: W,
							strokeWidth: 2,
						}),
					),
				];
			case "sort_vol":
				return [12, 20, 28].map(function (hh, i) {
					return h(
						"rect",
						stroke({
							key: "s" + i,
							x: 34 + i * 12,
							y: 68 - hh,
							width: 9,
							height: hh,
							rx: 3,
							fill: W,
							strokeWidth: 2,
						}),
					);
				});
			case "riddles_vol":
				return [
					h(
						"text",
						{
							key: "q",
							x: 50,
							y: 68,
							textAnchor: "middle",
							fontSize: 46,
							fontWeight: 800,
							fill: W,
							fontFamily: FONT,
							stroke: INK,
							strokeWidth: 1.5,
						},
						"?",
					),
				];
			case "estimate_vol":
				return [
					h("path", {
						key: "e",
						d: "M32,50 Q50,33 68,50 Q50,67 32,50 Z",
						fill: "none",
						stroke: W,
						strokeWidth: 3.5,
						strokeLinejoin: "round",
						strokeLinecap: "round",
					}),
					h("circle", { key: "p", cx: 50, cy: 50, r: 6, fill: W }),
				];
			case "convert_len":
				return [
					h("line", {
						key: "l",
						x1: 34,
						y1: 50,
						x2: 66,
						y2: 50,
						stroke: W,
						strokeWidth: 4,
						strokeLinecap: "round",
					}),
					h("path", { key: "al", d: "M34,50 l9,-6 v12 Z", fill: W }),
					h("path", { key: "ar", d: "M66,50 l-9,-6 v12 Z", fill: W }),
				];
			case "compare_len":
				return [
					h("rect", {
						key: "r1",
						x: 33,
						y: 39,
						width: 34,
						height: 8,
						rx: 3,
						fill: W,
					}),
					h("rect", {
						key: "r2",
						x: 33,
						y: 54,
						width: 24,
						height: 8,
						rx: 3,
						fill: W,
					}),
				];
			case "riddles_len":
				return [
					h(
						"text",
						{
							key: "q",
							x: 50,
							y: 62,
							textAnchor: "middle",
							fontSize: 42,
							fontWeight: 800,
							fill: W,
							fontFamily: FONT,
						},
						"?",
					),
					h("rect", {
						key: "r",
						x: 38,
						y: 66,
						width: 24,
						height: 4,
						rx: 2,
						fill: W,
					}),
				];
			default:
				return [h("circle", { key: "c", cx: 50, cy: 50, r: 10, fill: W })];
		}
	}

	function BadgeSVG(props) {
		props = props || {};
		var id = props.id || "pour";
		var size = props.size != null ? props.size : 88;
		var unlocked = !!props.unlocked;
		var color = BADGE_COLORS[id] || "#F59E0B";

		if (!unlocked) {
			return h(
				"svg",
				{
					viewBox: "0 0 100 100",
					width: size,
					height: size,
					role: "img",
					"aria-label": "Odznaka zablokowana",
					style: { display: "block" },
				},
				h("circle", {
					cx: 50,
					cy: 50,
					r: 42,
					fill: "#F8FAFC",
					stroke: "#CBD5E1",
					strokeWidth: 2.5,
					strokeDasharray: "6 5",
				}),
				h("path", {
					d: starPath(50, 50, 20, 8.5, 5),
					fill: "#E2E8F0",
					stroke: "#CBD5E1",
					strokeWidth: 2,
					strokeLinejoin: "round",
				}),
			);
		}

		return h(
			"svg",
			{
				viewBox: "0 0 100 100",
				width: size,
				height: size,
				role: "img",
				"aria-label": "Odznaka zdobyta",
				style: { display: "block" },
			},
			h("path", {
				d: scallopPath(50, 50, 40, 49, 14),
				fill: "#FBBF24",
				stroke: INK,
				strokeWidth: 2.5,
				strokeLinejoin: "round",
			}),
			h("circle", {
				cx: 50,
				cy: 50,
				r: 32,
				fill: color,
				stroke: INK,
				strokeWidth: 2.5,
			}),
			h("circle", {
				cx: 50,
				cy: 50,
				r: 26,
				fill: "none",
				stroke: "#FFFFFF",
				strokeWidth: 1.5,
				opacity: 0.5,
			}),
			badgeIcon(id),
			h("path", {
				d: starPath(21, 20, 6, 2.5, 4),
				fill: "#FEF3C7",
				stroke: "#B45309",
				strokeWidth: 1.5,
				strokeLinejoin: "round",
			}),
			h("path", {
				d: starPath(80, 78, 5, 2, 4),
				fill: "#FEF3C7",
				stroke: "#B45309",
				strokeWidth: 1.5,
				strokeLinejoin: "round",
			}),
		);
	}

	/* ------------------------------------------------------------------ */
	/* ConfettiBurst                                                       */
	/* ------------------------------------------------------------------ */

	var CONFETTI_COLORS = [
		"#FB7185",
		"#FBBF24",
		"#34D399",
		"#38BDF8",
		"#A78BFA",
		"#F97316",
		"#F472B6",
	];

	function pseudoRandom(seed, salt) {
		var v = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
		return v - Math.floor(v);
	}

	function ConfettiBurst(props) {
		props = props || {};
		if (!props.active || reducedMotion()) return null;

		var pieces = [];
		for (var i = 0; i < 28; i += 1) {
			var left = Math.round(pseudoRandom(i, 1) * 96) + 2;
			var delay = (pseudoRandom(i, 2) * 0.6).toFixed(2);
			var duration = (2.2 + pseudoRandom(i, 3) * 1.6).toFixed(2);
			var drift = Math.round(pseudoRandom(i, 4) * 180 - 90);
			var w = 7 + Math.round(pseudoRandom(i, 5) * 7);
			var hgt = 10 + Math.round(pseudoRandom(i, 6) * 10);
			pieces.push(
				h("span", {
					key: "confetti-" + i,
					className: "confetti-piece",
					style: {
						position: "absolute",
						top: "-20px",
						left: left + "%",
						width: w + "px",
						height: hgt + "px",
						backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
						borderRadius: i % 3 === 0 ? "50%" : "2px",
						"--drift": drift + "px",
						animation:
							"confetti-fall " + duration + "s linear " + delay + "s forwards",
						willChange: "transform, opacity",
					},
				}),
			);
		}

		return h(
			"div",
			{
				className: "confetti-layer",
				"aria-hidden": "true",
				style: {
					position: "fixed",
					inset: 0,
					pointerEvents: "none",
					overflow: "hidden",
					zIndex: 9999,
				},
			},
			h(
				"style",
				null,
				"@keyframes confetti-fall{0%{transform:translate3d(0,-8vh,0) rotate(0deg);opacity:1}100%{transform:translate3d(var(--drift,0px),108vh,0) rotate(720deg);opacity:0}}",
			),
			pieces,
		);
	}

	window.AppAssets = {
		SoundFX: SoundFX,
		Speech: Speech,
		VesselSVG: VesselSVG,
		LengthSVG: LengthSVG,
		BadgeSVG: BadgeSVG,
		ConfettiBurst: ConfettiBurst,
	};
})();
