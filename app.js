(function () {
	"use strict";

	var h = React.createElement;
	var useState = React.useState;
	var useEffect = React.useEffect;
	var useMemo = React.useMemo;
	var useRef = React.useRef;

	var Data = window.AppData;
	var Assets = window.AppAssets;
	var SoundFX = Assets.SoundFX;
	var Speech = Assets.Speech;
	var VesselSVG = Assets.VesselSVG;
	var LengthSVG = Assets.LengthSVG;
	var BadgeSVG = Assets.BadgeSVG;
	var ConfettiBurst = Assets.ConfettiBurst;

	var STORAGE_KEY = "emilka_miary_progress_v2";

	function sanitizeModeMap(rawMap) {
		var clean = {};
		if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) {
			return clean;
		}
		Data.MODES.forEach(function (mode) {
			if (rawMap[mode.id] === true) {
				clean[mode.id] = true;
			}
		});
		return clean;
	}

	function loadProgress() {
		try {
			var raw = window.localStorage.getItem(STORAGE_KEY);
			if (!raw) return { stars: 0, unlockedBadges: {}, completedModes: {} };
			var parsed = JSON.parse(raw);
			return {
				stars:
					parsed && typeof parsed.stars === "number" && isFinite(parsed.stars) && parsed.stars >= 0
						? Math.floor(parsed.stars)
						: 0,
				unlockedBadges: sanitizeModeMap(parsed && parsed.unlockedBadges),
				completedModes: sanitizeModeMap(parsed && parsed.completedModes),
			};
		} catch (e) {
			return { stars: 0, unlockedBadges: {}, completedModes: {} };
		}
	}

	function saveProgress(next) {
		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
		} catch (e) {
			/* storage disabled */
		}
	}

	function clearSavedProgress() {
		try {
			window.localStorage.removeItem(STORAGE_KEY);
			window.localStorage.removeItem("emilka_miary_progress_v1");
		} catch (e) {
			/* storage disabled */
		}
	}

	function formatVolumePl(ml) {
		if (ml === 0) return "0 ml";
		if (ml < 1000) return ml + " ml";
		var liters = ml / 1000;
		var txt = String(liters).replace(".", ",");
		return txt + " l (" + ml + " ml)";
	}

	function shuffleItemsForTask(items, seedStr) {
		var arr = items.slice();
		var seed = 0;
		for (var i = 0; i < seedStr.length; i += 1) {
			seed = (seed * 31 + seedStr.charCodeAt(i)) % 997;
		}
		for (var j = arr.length - 1; j > 0; j -= 1) {
			seed = (seed * 37 + 13) % 997;
			var idx = seed % (j + 1);
			var tmp = arr[j];
			arr[j] = arr[idx];
			arr[idx] = tmp;
		}
		var alreadySorted = arr.every(function (item, index) {
			return item.rank === index + 1;
		});
		if (alreadySorted && arr.length > 1) {
			var first = arr[0];
			arr[0] = arr[arr.length - 1];
			arr[arr.length - 1] = first;
		}
		return arr;
	}

	/* ------------------------------------------------------------------ */
	/* Crisp Inline SVG Icons (No emoji system)                           */
	/* ------------------------------------------------------------------ */

	function Icon(props) {
		var name = props.name;
		var size = props.size || 24;
		var common = {
			width: size,
			height: size,
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: 2.3,
			strokeLinecap: "round",
			strokeLinejoin: "round",
			"aria-hidden": "true",
			style: { flexShrink: 0, display: "inline-block" },
		};

		switch (name) {
			case "water":
				return h(
					"svg",
					common,
					h("path", {
						d: "M12 2.5C8.5 7.5 6 11 6 14.5a6 6 0 0 0 12 0C18 11 15.5 7.5 12 2.5Z",
						fill: "#38BDF8",
					}),
				);
			case "ruler":
				return h(
					"svg",
					common,
					h(
						"g",
						{ transform: "rotate(-28 12 12)" },
						h("rect", {
							x: 2,
							y: 7.5,
							width: 20,
							height: 9,
							rx: 2,
							fill: "#FDE68A",
							strokeWidth: 2,
						}),
						h("line", { x1: 6, y1: 7.5, x2: 6, y2: 11.5, strokeWidth: 1.6 }),
						h("line", { x1: 9, y1: 7.5, x2: 9, y2: 10.2, strokeWidth: 1.5 }),
						h("line", { x1: 12, y1: 7.5, x2: 12, y2: 12, strokeWidth: 1.6 }),
						h("line", { x1: 15, y1: 7.5, x2: 15, y2: 10.2, strokeWidth: 1.5 }),
						h("line", { x1: 18, y1: 7.5, x2: 18, y2: 11.5, strokeWidth: 1.6 }),
					),
				);
			case "scale":
				return h(
					"svg",
					common,
					h("path", { d: "M4 8h16" }),
					h("path", { d: "M12 4v16" }),
					h("path", { d: "M7 20h10" }),
					h("circle", { cx: 6, cy: 13, r: 2.5, fill: "#FEF3C7" }),
					h("circle", { cx: 18, cy: 13, r: 2.5, fill: "#BAE6FD" }),
				);
			case "map":
				return h(
					"svg",
					common,
					h("polygon", {
						points: "3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21",
						fill: "#DCFCE7",
					}),
					h("line", { x1: 9, y1: 3, x2: 9, y2: 18 }),
					h("line", { x1: 15, y1: 6, x2: 15, y2: 21 }),
				);
			case "speaker":
				return h(
					"svg",
					common,
					h("polygon", {
						points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5",
						fill: "#FACC15",
					}),
					h("path", { d: "M15.5 8.5a5 5 0 0 1 0 7" }),
					h("path", { d: "M18.5 6a8.5 8.5 0 0 1 0 12" }),
				);
			case "soundOn":
				return h(
					"svg",
					common,
					h("polygon", { points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5" }),
					h("path", { d: "M15.5 8.5a5 5 0 0 1 0 7" }),
				);
			case "soundOff":
				return h(
					"svg",
					common,
					h("polygon", { points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5" }),
					h("line", { x1: 21, y1: 9, x2: 15, y2: 15 }),
					h("line", { x1: 15, y1: 9, x2: 21, y2: 15 }),
				);
			case "star":
				return h(
					"svg",
					common,
					h("polygon", {
						points:
							"12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2",
						fill: "#FACC15",
					}),
				);
			case "book":
				return h(
					"svg",
					common,
					h("path", { d: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20" }),
					h("path", {
						d: "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z",
						fill: "#FEF3C7",
					}),
				);
			case "flask":
				return h(
					"svg",
					common,
					h("path", { d: "M9 3h6" }),
					h("path", { d: "M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 17l-5-9V3" }),
					h("path", { d: "M7.5 14h9" }),
				);
			case "home":
				return h(
					"svg",
					common,
					h("path", { d: "M3 10.5 12 3l9 7.5" }),
					h("path", { d: "M5 9.5V20h14V9.5" }),
				);
			case "undo":
				return h(
					"svg",
					common,
					h("path", { d: "M9 14 4 9l5-5" }),
					h("path", { d: "M4 9h10.5a5.5 5.5 0 0 1 0 11H11" }),
				);
			case "trash":
				return h(
					"svg",
					common,
					h("path", { d: "M3 6h18" }),
					h("path", { d: "M8 6V4h8v2" }),
					h("path", { d: "M6 6l1 14h10l1-14" }),
				);
			case "check":
				return h(
					"svg",
					common,
					h("polyline", { points: "20 6 9 17 4 12" }),
				);
			case "arrowRight":
				return h(
					"svg",
					common,
					h("line", { x1: 5, y1: 12, x2: 19, y2: 12 }),
					h("polyline", { points: "13 6 19 12 13 18" }),
				);
			default:
				return null;
		}
	}

	function SpeakButton(props) {
		if (!Speech.isSupported()) return null;
		return h(
			"button",
			{
				type: "button",
				className: "speak-btn",
				onClick: function () {
					SoundFX.playPop();
					Speech.speak(props.text);
				},
				"aria-label": "Przeczytaj polecenie na głos",
				title: "Przeczytaj na głos",
			},
			h(Icon, { name: "speaker", size: 24 }),
			h("span", null, "Posłuchaj"),
		);
	}

	function HeroRulerSVG() {
		var ticks = [];
		var nums = [];
		for (var i = 0; i <= 10; i += 1) {
			var x = 22 + i * 10.5;
			var major = i % 2 === 0;
			ticks.push(
				h("line", {
					key: "t" + i,
					x1: x,
					y1: 34,
					x2: x,
					y2: major ? 49 : 43,
					stroke: "#1E293B",
					strokeWidth: major ? 2 : 1.4,
					strokeLinecap: "round",
				}),
			);
			if (major) {
				nums.push(
					h(
						"text",
						{
							key: "n" + i,
							x: x,
							y: 63,
							textAnchor: "middle",
							fontSize: 10,
							fontWeight: 700,
							fill: "#1E293B",
							fontFamily: "'Baloo 2','Nunito',sans-serif",
						},
						String(i / 2),
					),
				);
			}
		}
		return h(
			"svg",
			{
				viewBox: "0 0 150 110",
				width: 118,
				height: 86,
				"aria-hidden": "true",
				style: { display: "block", overflow: "visible" },
			},
			h(
				"g",
				{ transform: "rotate(-16 75 55)" },
				h("rect", {
					x: 10,
					y: 34,
					width: 130,
					height: 38,
					rx: 7,
					fill: "#F6C28B",
					stroke: "#1E293B",
					strokeWidth: 3,
				}),
				h("line", {
					x1: 18,
					y1: 66,
					x2: 132,
					y2: 66,
					stroke: "#FEF3C7",
					strokeWidth: 3,
					strokeLinecap: "round",
					opacity: 0.75,
				}),
				ticks,
				nums,
			),
		);
	}

	function ModeIcon(props) {
		var mode = props.mode;
		if (mode.iconVessel) {
			return h(VesselSVG, { type: mode.iconVessel, fillPercent: 60, size: 48 });
		}
		return h(Icon, { name: mode.iconType || "ruler", size: 32 });
	}

	/* ------------------------------------------------------------------ */
	/* Menu View                                                          */
	/* ------------------------------------------------------------------ */

	function MenuView(props) {
		var progress = props.progress;
		var _noticeKey = useState(0);
		var noticeKey = _noticeKey[0];
		var setNoticeKey = _noticeKey[1];

		var _confirmReset = useState(false);
		var confirmReset = _confirmReset[0];
		var setConfirmReset = _confirmReset[1];

		var completedCount = Data.MODES.filter(function (m) {
			return !!progress.completedModes[m.id];
		}).length;
		var remaining = Data.MODES.length - completedCount;
		var remainingLabel =
			remaining === 1
				? "1 dział"
				: remaining >= 2 && remaining <= 4
				? remaining + " działy"
				: remaining + " działów";

		var capacityModes = Data.MODES.filter(function (m) {
			return m.department === "capacity";
		});
		var lengthModes = Data.MODES.filter(function (m) {
			return m.department === "length";
		});

		function renderModeList(modes, featuredFirst) {
			return h(
				"div",
				{ className: "mode-list" },
				modes.map(function (mode, idx) {
					var done = !!progress.completedModes[mode.id];
					return h(
						"button",
						{
							key: mode.id,
							type: "button",
							className:
								"mode-tile" + (featuredFirst && idx === 0 ? " mode-tile-featured" : ""),
							onClick: function () {
								SoundFX.playPop();
								props.onStartMode(mode.id);
							},
						},
						h("div", { className: "mode-tile-icon" }, h(ModeIcon, { mode: mode })),
						h(
							"div",
							null,
							h("span", { className: "mode-tile-title" }, mode.title),
							h("span", { className: "mode-tile-desc" }, mode.shortDesc),
						),
						h(
							"div",
							{ className: "mode-tile-status" },
							h(
								"span",
								{ className: "status-chip tabular" + (done ? " done" : "") },
								done ? h(Icon, { name: "check", size: 15 }) : null,
								done ? "Ukończone" : Data.TASKS[mode.id].length + " zadań",
							),
						),
					);
				}),
			);
		}

		return h(
			"div",
			{ className: "animate__animated animate__fadeIn animate__faster" },
			h(
				"section",
				{ className: "home-hero" },
				h(
					"div",
					null,
					h("h1", null, "Miary pojemności i długości"),
					h(
						"p",
						null,
						"Klikaj kolorowe bloczki, przelewaj wodę w dzbankach, odczytuj pomiary z linijki i zdobywaj odznaki mistrza matematyki!",
					),
					h(
						"div",
						{ className: "explorer-strip" },
						h(
							"button",
							{
								type: "button",
								className: "btn-block btn-amber",
								onClick: function () {
									SoundFX.playPop();
									props.onOpenView("cheatsheet");
								},
							},
							h(Icon, { name: "book", size: 22 }),
							h("span", null, "Ściągawka"),
						),
						h(
							"button",
							{
								type: "button",
								className: "btn-block btn-sky",
								onClick: function () {
									SoundFX.playSplash();
									props.onOpenView("lab");
								},
							},
							h(Icon, { name: "flask", size: 22 }),
							h("span", null, "Laboratorium przelewania"),
						),
					),
				),
				h(
					"div",
					{ className: "hero-showcase", "aria-hidden": "true" },
					h(VesselSVG, { type: "jug", fillPercent: 68, size: 105 }),
					h(VesselSVG, { type: "glass", fillPercent: 75, size: 82 }),
					h(HeroRulerSVG, null),
				),
			),
			h(
				"div",
				{ className: "departments-layout" },
				h(
					"section",
					{ className: "department-zone department-capacity" },
					h(
						"div",
						{ className: "department-head" },
						h(
							"div",
							{ className: "department-title-wrap" },
							h(Icon, { name: "water", size: 30 }),
							h("h2", { style: { margin: 0 } }, "Miary pojemności"),
						),
						h("span", { className: "department-badge-pill" }, "ml · l"),
					),
					renderModeList(capacityModes, true),
				),
				h(
					"section",
					{ className: "department-zone department-length" },
					h(
						"div",
						{ className: "ruler-notches", "aria-hidden": "true" },
						h(
							"svg",
							{ viewBox: "0 0 360 14", preserveAspectRatio: "none" },
							[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map(
								function (i) {
									var x = 12 + i * 18;
									return h("line", {
										key: i,
										x1: x,
										y1: i % 2 === 0 ? 3 : 7,
										x2: x,
										y2: 14,
										stroke: "#1E293B",
										strokeWidth: 2,
										strokeLinecap: "round",
									});
								},
							),
						),
					),
					h(
						"div",
						{ className: "department-head" },
						h(
							"div",
							{ className: "department-title-wrap" },
							h(Icon, { name: "ruler", size: 30 }),
							h("h2", { style: { margin: 0 } }, "Miary długości"),
						),
						h("span", { className: "department-badge-pill" }, "mm · cm · dm · m"),
					),
					renderModeList(lengthModes, false),
				),
			),
			h(
				"section",
				{ className: "badges-shelf" },
				h(
					"div",
					{ className: "badges-shelf-head" },
					h("h2", { style: { margin: 0 } }, "Twoje odznaki nagród"),
					h(
						"div",
						{ style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
						h(
							"button",
							{
								type: "button",
								className:
									"btn-block btn-compact " +
									(props.allCompleted ? "btn-amber" : "btn-soft-amber"),
								onClick: function () {
									if (props.allCompleted) {
										SoundFX.playPop();
										props.onOpenFinale();
									} else {
										SoundFX.playError();
										setNoticeKey(function (k) {
											return k + 1;
										});
									}
								},
							},
							h(Icon, { name: "star", size: 20 }),
							h("span", null, "Wyświetl finałową animację"),
						),
						h(
							"span",
							{ className: "status-chip tabular" },
							"Ukończono " + completedCount + " z " + Data.MODES.length,
						),
						completedCount > 0 || progress.stars > 0
							? h(
									"button",
									{
										type: "button",
										className:
											"btn-block btn-compact " +
											(confirmReset ? "btn-coral" : ""),
										onClick: function () {
											if (!confirmReset) {
												SoundFX.playPop();
												setConfirmReset(true);
											} else {
												SoundFX.playPop();
												setConfirmReset(false);
												setNoticeKey(0);
												props.onResetProgress();
											}
										},
									},
									h(Icon, { name: "trash", size: 18 }),
									h(
										"span",
										null,
										confirmReset ? "Na pewno wyzerować?" : "Resetuj postęp",
									),
							  )
							: null,
					),
				),
				noticeKey > 0 && !props.allCompleted
					? h(
							"div",
							{
								key: "finale-notice-" + noticeKey,
								role: "status",
								className:
									"feedback-bar hint animate__animated animate__headShake animate__faster",
								style: { marginTop: 0, marginBottom: "14px" },
							},
							h(
								"div",
								{ className: "feedback-copy" },
								h(Icon, { name: "star", size: 26 }),
								h(
									"div",
									null,
									h("span", { className: "feedback-title" }, "Najpierw ukończ wszystkie zadania!"),
									h(
										"span",
										{ className: "feedback-desc" },
										"Aby odblokować Wielki Finał i Złoty Medal, ukończ jeszcze " +
											remainingLabel +
											" (ukończono " +
											completedCount +
											" z " +
											Data.MODES.length +
											").",
									),
								),
							),
						)
					: null,
				h(
					"div",
					{ className: "badges-row" },
					Data.MODES.map(function (mode) {
						var badge = Data.BADGES[mode.id];
						var unlocked = !!progress.unlockedBadges[mode.id];
						return h(
							"div",
							{
								key: mode.id,
								className: "badge-slot" + (unlocked ? " unlocked" : ""),
							},
							h(BadgeSVG, { id: mode.id, unlocked: unlocked, size: 74 }),
							h("span", { className: "badge-slot-name" }, badge.title),
						);
					}),
				),
			),
		);
	}

	/* ------------------------------------------------------------------ */
	/* Ściągawka (Interactive Cheat Sheet)                                */
	/* ------------------------------------------------------------------ */

	function CheatSheetView(props) {
		var _tab = useState("capacity");
		var tab = _tab[0];
		var setTab = _tab[1];

		var _poured = useState(false);
		var poured = _poured[0];
		var setPoured = _poured[1];

		var _unitStep = useState(0);
		var unitStep = _unitStep[0];
		var setUnitStep = _unitStep[1];

		var lengthUnits = [
			{
				label: "1 cm = 10 mm",
				desc: "Między dwiema kreskami centymetra mieści się 10 małych milimetrów.",
				eq: "1 centymetr = 10 milimetrów",
				scene: "cheat_cm",
			},
			{
				label: "1 dm = 10 cm",
				desc: "Jeden decymetr to dziesięć centymetrów na szkolnej linijce.",
				eq: "1 decymetr = 10 centymetrów",
				scene: "cheat_dm",
			},
			{
				label: "1 m = 10 dm = 100 cm",
				desc: "Jeden metr to aż sto centymetrów albo dziesięć decymetrów!",
				eq: "1 metr = 10 decymetrów = 100 centymetrów",
				scene: "cheat_m",
			},
		];

		return h(
			"section",
			{ className: "stage-panel animate__animated animate__fadeIn animate__faster" },
			h(
				"div",
				{ className: "stage-nav" },
				h(
					"button",
					{
						type: "button",
						className: "btn-block btn-compact",
						onClick: function () {
							SoundFX.playPop();
							props.onBack();
						},
					},
					h(Icon, { name: "home", size: 20 }),
					h("span", null, "Menu główne"),
				),
				h("h2", { style: { margin: 0 } }, "Ściągawka z miar"),
				h(SpeakButton, {
					text:
						tab === "capacity"
							? "Jeden litr to dwa pół litra po pięćset mililitrów, albo cztery ćwierć litra po dwieście pięćdziesiąt mililitrów, czyli tysiąc mililitrów."
							: "Jeden centymetr to dziesięć milimetrów. Jeden decymetr to dziesięć centymetrów. Jeden metr to dziesięć decymetrów, czyli sto centymetrów.",
				}),
			),
			h(
				"div",
				{ className: "tabs-row", role: "tablist" },
				h(
					"button",
					{
						type: "button",
						role: "tab",
						"aria-selected": tab === "capacity",
						className: "btn-block tab-btn" + (tab === "capacity" ? " active" : ""),
						onClick: function () {
							SoundFX.playPop();
							setTab("capacity");
						},
					},
					h(Icon, { name: "water", size: 22 }),
					h("span", null, "Pojemność"),
				),
				h(
					"button",
					{
						type: "button",
						role: "tab",
						"aria-selected": tab === "length",
						className: "btn-block tab-btn" + (tab === "length" ? " active" : ""),
						onClick: function () {
							SoundFX.playPop();
							setTab("length");
						},
					},
					h(Icon, { name: "ruler", size: 22 }),
					h("span", null, "Długość"),
				),
			),
			tab === "capacity"
				? h(
						"div",
						{
							key: "tab-cap",
							className: "cheat-grid animate__animated animate__fadeInUp animate__faster",
						},
						h(
							"div",
							{ className: "cheat-panel" },
							h("h3", null, "Najważniejsze zamiany pojemności"),
							h(
								"div",
								{ className: "cheat-formula-list tabular" },
								h("div", { className: "formula-pill" }, h("span", null, "1 litr (1 l)"), h("span", null, "1000 ml")),
								h("div", { className: "formula-pill" }, h("span", null, "Pół litra (0,5 l)"), h("span", null, "500 ml")),
								h("div", { className: "formula-pill" }, h("span", null, "Ćwierć litra"), h("span", null, "250 ml")),
								h("div", { className: "formula-pill" }, h("span", null, "1 litr"), h("span", null, "2 × pół litra")),
								h("div", { className: "formula-pill" }, h("span", null, "1 litr"), h("span", null, "4 × ćwierć litra")),
							),
						),
						h(
							"div",
							{ className: "cheat-panel", style: { textAlign: "center" } },
							h("h3", null, "Animowane rozlewanie 1 litra"),
							h(
								"div",
								{
									style: {
										display: "flex",
										justifyContent: "center",
										alignItems: "center",
										gap: "16px",
										margin: "10px 0",
									},
								},
								h(VesselSVG, {
									type: "bottle",
									fillPercent: poured ? 0 : 90,
									size: 105,
								}),
								h(
									"button",
									{
										type: "button",
										className: "btn-block btn-sky",
										onClick: function () {
											SoundFX.playSplash();
											setPoured(function (v) {
												return !v;
											});
										},
									},
									h("span", null, poured ? "Napełnij z powrotem" : "Rozlej 1 litr!"),
								),
							),
							h(
								"div",
								{ className: "pour-demo-row" },
								[1, 2].map(function (n) {
									return h(
										"div",
										{ key: "m" + n, className: "demo-unit" },
										h(VesselSVG, { type: "mug", fillPercent: poured ? 85 : 0, size: 70 }),
										h("span", null, "500 ml"),
									);
								}),
							),
							h(
								"div",
								{ className: "pour-demo-row" },
								[1, 2, 3, 4].map(function (n) {
									return h(
										"div",
										{ key: "g" + n, className: "demo-unit" },
										h(VesselSVG, { type: "glass", fillPercent: poured ? 85 : 0, size: 58 }),
										h("span", null, "250 ml"),
									);
								}),
							),
						),
				  )
				: h(
						"div",
						{
							key: "tab-len",
							className: "cheat-grid animate__animated animate__fadeInUp animate__faster",
						},
						h(
							"div",
							{ className: "cheat-panel" },
							h("h3", null, "Kliknij zależność, aby zobaczyć wyjaśnienie"),
							h(
								"div",
								{ className: "cheat-formula-list tabular" },
								lengthUnits.map(function (u, idx) {
									return h(
										"button",
										{
											key: u.label,
											type: "button",
											className:
												"btn-block option-btn " +
												(unitStep === idx ? "btn-amber" : "btn-soft-amber"),
											onClick: function () {
												SoundFX.playPop();
												setUnitStep(idx);
											},
										},
										h("span", null, u.label),
									);
								}),
							),
						),
						h(
							"div",
							{ className: "cheat-panel" },
							h("h3", null, lengthUnits[unitStep].eq),
							h("p", { style: { fontWeight: 700 } }, lengthUnits[unitStep].desc),
							h(
								"div",
								{
									key: lengthUnits[unitStep].scene,
									className: "animate__animated animate__fadeIn animate__faster",
								},
								h(LengthSVG, { scene: lengthUnits[unitStep].scene }),
							),
						),
				  ),
		);
	}

	/* ------------------------------------------------------------------ */
	/* Laboratorium przelewania                                           */
	/* ------------------------------------------------------------------ */

	function LabView(props) {
		var tanks = Data.LAB_CONFIG.tanks;
		var liquids = Data.LAB_CONFIG.liquids;
		var tools = Data.LAB_CONFIG.tools;

		var _tankId = useState(tanks[0].id);
		var tankId = _tankId[0];
		var setTankId = _tankId[1];

		var _liquidId = useState(liquids[0].id);
		var liquidId = _liquidId[0];
		var setLiquidId = _liquidId[1];

		var _history = useState([]);
		var history = _history[0];
		var setHistory = _history[1];

		var _animKey = useState(0);
		var animKey = _animKey[0];
		var setAnimKey = _animKey[1];

		var tank = tanks.find(function (t) {
			return t.id === tankId;
		}) || tanks[0];
		var liquid = liquids.find(function (l) {
			return l.id === liquidId;
		}) || liquids[0];

		var currentMl = history.reduce(function (sum, item) {
			return sum + item;
		}, 0);
		var overflow = currentMl > tank.maxMl;
		var pct = Math.min(100, Math.round((currentMl / tank.maxMl) * 100));

		function addVolume(ml) {
			if (currentMl + ml > tank.maxMl) {
				SoundFX.playError();
			} else {
				SoundFX.playSplash();
			}
			setHistory(function (prev) {
				return prev.concat([ml]);
			});
			setAnimKey(function (k) {
				return k + 1;
			});
		}

		return h(
			"section",
			{ className: "stage-panel animate__animated animate__fadeIn animate__faster" },
			h(
				"div",
				{ className: "stage-nav" },
				h(
					"button",
					{
						type: "button",
						className: "btn-block btn-compact",
						onClick: function () {
							SoundFX.playPop();
							props.onBack();
						},
					},
					h(Icon, { name: "home", size: 20 }),
					h("span", null, "Menu główne"),
				),
				h("h2", { style: { margin: 0 } }, "Laboratorium przelewania"),
				h(SpeakButton, {
					text: "Wybierz duży pojemnik, kolor napoju i przelewaj wodę z mniejszych naczyń.",
				}),
			),
			h(
				"div",
				{ className: "lab-layout" },
				h(
					"div",
					{
						key: "vessel-" + animKey,
						className:
							"vessel-stage animate__animated animate__faster " +
							(overflow ? "animate__wobble" : animKey > 0 ? "animate__pulse" : ""),
					},
					h(VesselSVG, {
						type: tank.vesselType,
						fillPercent: pct,
						overflow: overflow,
						ticks: tank.ticks,
						liquidColor: liquid.color,
						size: 210,
					}),
					h(
						"div",
						{ className: "volume-readout tabular" },
						formatVolumePl(currentMl) + " / " + formatVolumePl(tank.maxMl),
					),
					overflow
						? h(
								"p",
								{
									style: {
										color: "#BE123C",
										fontWeight: 800,
										marginTop: "8px",
										marginBottom: 0,
									},
								},
								"Ojej! Woda się przelała poza naczynie.",
						  )
						: null,
				),
				h(
					"div",
					null,
					h("h3", { style: { marginTop: 0 } }, "1. Wybierz główne naczynie"),
					h(
						"div",
						{ className: "lab-chip-group" },
						tanks.map(function (t) {
							return h(
								"button",
								{
									key: t.id,
									type: "button",
									className: "lab-chip" + (t.id === tank.id ? " active" : ""),
									onClick: function () {
										SoundFX.playPop();
										setTankId(t.id);
										setHistory([]);
									},
								},
								h("span", null, t.label),
							);
						}),
					),
					h("h3", null, "2. Wybierz napój"),
					h(
						"div",
						{ className: "lab-chip-group" },
						liquids.map(function (l) {
							return h(
								"button",
								{
									key: l.id,
									type: "button",
									className: "lab-chip" + (l.id === liquid.id ? " active" : ""),
									onClick: function () {
										SoundFX.playPop();
										setLiquidId(l.id);
									},
								},
								h("span", { className: "color-swatch", style: { backgroundColor: l.color } }),
								h("span", null, l.label),
							);
						}),
					),
					h("h3", null, "3. Dolewaj wybraną miarką"),
					h(
						"div",
						{ className: "pour-tools-grid" },
						tools.map(function (tool) {
							return h(
								"button",
								{
									key: tool.id,
									type: "button",
									className: "tool-block",
									onClick: function () {
										addVolume(tool.ml);
									},
								},
								h(VesselSVG, {
									type: tool.vesselType,
									fillPercent: 72,
									liquidColor: liquid.color,
									size: 56,
								}),
								h("span", { className: "tool-block-label tabular" }, "+ " + tool.label),
								h("span", { className: "tool-block-sub" }, tool.name),
							);
						}),
					),
					h(
						"div",
						{ className: "pour-utility-row", style: { marginTop: "14px" } },
						h(
							"button",
							{
								type: "button",
								className: "btn-block btn-compact",
								disabled: history.length === 0,
								onClick: function () {
									SoundFX.playPop();
									setHistory(function (prev) {
										return prev.slice(0, -1);
									});
								},
							},
							h(Icon, { name: "undo", size: 18 }),
							h("span", null, "Cofnij ostatni ruch"),
						),
						h(
							"button",
							{
								type: "button",
								className: "btn-block btn-compact btn-soft-amber",
								disabled: history.length === 0,
								onClick: function () {
									SoundFX.playPop();
									setHistory([]);
								},
							},
							h(Icon, { name: "trash", size: 18 }),
							h("span", null, "Wylej wszystko"),
						),
					),
				),
			),
		);
	}

	/* ------------------------------------------------------------------ */
	/* Summary Screen & Celebration Overlay                               */
	/* ------------------------------------------------------------------ */

	var BALLOON_PALETTE = ["#FB7185", "#38BDF8", "#FACC15", "#34D399", "#FB923C"];
	var BALLOON_MOTIFS = ["drop", "star", "ruler"];

	function isReducedMotion() {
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

	function GoldMedalSVG(props) {
		var size = (props && props.size) || 148;
		return h(
			"svg",
			{
				viewBox: "0 0 180 180",
				width: size,
				height: size,
				role: "img",
				"aria-label": "Złoty medal Mistrz Miar",
				style: { display: "block", margin: "0 auto" },
			},
			// Ribbon tails
			h("polygon", {
				points: "54,18 82,18 92,76 62,76",
				fill: "#E11D48",
				stroke: "#1E293B",
				strokeWidth: 3,
				strokeLinejoin: "round",
			}),
			h("polygon", {
				points: "98,18 126,18 118,76 88,76",
				fill: "#0284C7",
				stroke: "#1E293B",
				strokeWidth: 3,
				strokeLinejoin: "round",
			}),
			// Outer gold coin
			h("circle", {
				cx: 90,
				cy: 108,
				r: 58,
				fill: "#FACC15",
				stroke: "#1E293B",
				strokeWidth: 3.5,
			}),
			h("circle", {
				cx: 90,
				cy: 108,
				r: 47,
				fill: "#FDE047",
				stroke: "#CA8A04",
				strokeWidth: 2.5,
				strokeDasharray: "6 4",
			}),
			// Star center
			h("polygon", {
				points: "90,69 97,85 114,87 101,99 105,116 90,107 75,116 79,99 66,87 83,85",
				fill: "#FFFBEB",
				stroke: "#B45309",
				strokeWidth: 2.5,
				strokeLinejoin: "round",
			}),
			// Banner ribbon across bottom
			h("rect", {
				x: 24,
				y: 128,
				width: 132,
				height: 30,
				rx: 15,
				fill: "#FFFFFF",
				stroke: "#1E293B",
				strokeWidth: 3,
			}),
			h(
				"text",
				{
					x: 90,
					y: 148,
					textAnchor: "middle",
					fontSize: 15,
					fontWeight: 800,
					fill: "#1E293B",
					fontFamily: "'Baloo 2','Nunito',sans-serif",
				},
				"MISTRZ MIAR!",
			),
		);
	}

	function RibbonHalfSVG(props) {
		var isLeft = props.side === "left";
		var ticks = [];
		for (var i = 0; i <= 16; i += 1) {
			var x = 10 + i * 20;
			var major = i % 2 === 0;
			ticks.push(
				h("line", {
					key: "rt" + i,
					x1: x,
					y1: 8,
					x2: x,
					y2: major ? 26 : 18,
					stroke: "#1E293B",
					strokeWidth: major ? 2.5 : 1.8,
					strokeLinecap: "round",
				}),
			);
			if (major) {
				ticks.push(
					h(
						"text",
						{
							key: "rn" + i,
							x: x,
							y: 44,
							textAnchor: "middle",
							fontSize: 13,
							fontWeight: 800,
							fill: "#1E293B",
							fontFamily: "'Baloo 2','Nunito',sans-serif",
						},
						String((isLeft ? 0 : 8) + i / 2),
					),
				);
			}
		}
		var tearPath = isLeft
			? "M328,8 L338,20 L326,32 L338,44 L328,56 L8,56 L8,8 Z"
			: "M12,8 L2,20 L14,32 L2,44 L12,56 L332,56 L332,8 Z";
		return h(
			"svg",
			{
				viewBox: "0 0 340 64",
				style: { width: "100%", height: "100%", display: "block", overflow: "visible" },
				"aria-hidden": "true",
			},
			h("path", {
				d: tearPath,
				fill: isLeft ? "#FACC15" : "#FB7185",
				stroke: "#1E293B",
				strokeWidth: 3.5,
				strokeLinejoin: "round",
			}),
			ticks,
		);
	}

	function BalloonOrBubbleSVG(props) {
		var isBubble = props.kind === "bubble";
		var color = props.color || "#38BDF8";
		var motif = props.motif || "drop";

		function renderMotif() {
			if (motif === "star") {
				return h("polygon", {
					points: "32,21 35,28 42,29 37,34 38,41 32,37 26,41 27,34 22,29 29,28",
					fill: "#FFFBEB",
					stroke: "#1E293B",
					strokeWidth: 1.8,
					strokeLinejoin: "round",
				});
			}
			if (motif === "ruler") {
				return h(
					"g",
					{ transform: "rotate(-20 32 32)" },
					h("rect", {
						x: 20,
						y: 26,
						width: 24,
						height: 11,
						rx: 2.5,
						fill: "#FDE68A",
						stroke: "#1E293B",
						strokeWidth: 1.8,
					}),
					h("line", { x1: 25, y1: 26, x2: 25, y2: 31, stroke: "#1E293B", strokeWidth: 1.5 }),
					h("line", { x1: 32, y1: 26, x2: 32, y2: 32, stroke: "#1E293B", strokeWidth: 1.5 }),
					h("line", { x1: 39, y1: 26, x2: 39, y2: 31, stroke: "#1E293B", strokeWidth: 1.5 }),
				);
			}
			return h("path", {
				d: "M32,20 C27,27 25,31 25,35 A7,7 0 0 0 39,35 C39,31 37,27 32,20 Z",
				fill: isBubble ? "#38BDF8" : "#E0F2FE",
				stroke: "#1E293B",
				strokeWidth: 1.8,
				strokeLinejoin: "round",
			});
		}

		if (isBubble) {
			return h(
				"svg",
				{ viewBox: "0 0 64 68", width: 62, height: 66, "aria-hidden": "true" },
				h("circle", {
					cx: 32,
					cy: 32,
					r: 25,
					fill: "rgba(186, 230, 253, 0.72)",
					stroke: "#0284C7",
					strokeWidth: 3,
				}),
				h("path", {
					d: "M17,24 A18,18 0 0 1 30,13",
					fill: "none",
					stroke: "#FFFFFF",
					strokeWidth: 3.5,
					strokeLinecap: "round",
				}),
				renderMotif(),
			);
		}

		return h(
			"svg",
			{ viewBox: "0 0 64 84", width: 60, height: 78, "aria-hidden": "true" },
			h("path", {
				d: "M32,59 Q27,69 34,76 Q37,80 31,83",
				fill: "none",
				stroke: "#1E293B",
				strokeWidth: 2.2,
				strokeLinecap: "round",
			}),
			h("polygon", {
				points: "28,58 36,58 32,52",
				fill: color,
				stroke: "#1E293B",
				strokeWidth: 2.2,
				strokeLinejoin: "round",
			}),
			h("ellipse", {
				cx: 32,
				cy: 30,
				rx: 23,
				ry: 26,
				fill: color,
				stroke: "#1E293B",
				strokeWidth: 2.8,
			}),
			h("path", {
				d: "M17,22 A15,18 0 0 1 28,10",
				fill: "none",
				stroke: "#FFFFFF",
				strokeWidth: 3.2,
				strokeLinecap: "round",
				opacity: 0.85,
			}),
			renderMotif(),
		);
	}

	function CelebrationOverlay(props) {
		var reduced = isReducedMotion();
		var _ribbonPhase = useState(reduced ? "done" : "unroll");
		var ribbonPhase = _ribbonPhase[0];
		var setRibbonPhase = _ribbonPhase[1];

		var _balloons = useState([]);
		var balloons = _balloons[0];
		var setBalloons = _balloons[1];

		var _bursts = useState([]);
		var bursts = _bursts[0];
		var setBursts = _bursts[1];

		var _poppedCount = useState(0);
		var poppedCount = _poppedCount[0];
		var setPoppedCount = _poppedCount[1];

		var _egg67Open = useState(false);
		var egg67Open = _egg67Open[0];
		var setEgg67Open = _egg67Open[1];

		var nextIdRef = useRef(1);
		var poppedCountRef = useRef(0);
		var egg67ShownRef = useRef(false);
		var poppedIdsRef = useRef({});
		var timersRef = useRef([]);
		var intervalRef = useRef(null);

		function addTimeout(fn, ms) {
			var tid = window.setTimeout(function () {
				timersRef.current = timersRef.current.filter(function (id) {
					return id !== tid;
				});
				fn();
			}, ms);
			timersRef.current.push(tid);
			return tid;
		}

		useEffect(
			function () {
				if (!props.active || reduced) return undefined;

				addTimeout(function () {
					setRibbonPhase("snap");
				}, 760);

				addTimeout(function () {
					setRibbonPhase("done");
				}, 1780);

				function spawnOne() {
					var id = nextIdRef.current;
					nextIdRef.current += 1;
					var kind = id % 3 === 0 ? "bubble" : "balloon";
					var color = BALLOON_PALETTE[id % BALLOON_PALETTE.length];
					var motif = BALLOON_MOTIFS[id % BALLOON_MOTIFS.length];
					var leftPct = 4 + ((id * 29) % 87);
					var durationSec = 5.0 + (id % 4) * 0.85;
					var swayPx = (id % 2 === 0 ? 1 : -1) * (14 + (id % 3) * 8);

					setBalloons(function (prev) {
						var capped = prev.length >= 22 ? prev.slice(prev.length - 21) : prev;
						return capped.concat([
							{
								id: id,
								kind: kind,
								color: color,
								motif: motif,
								leftPct: leftPct,
								durationSec: durationSec,
								swayPx: swayPx,
								popped: false,
							},
						]);
					});

					addTimeout(function () {
						setBalloons(function (prev) {
							return prev.filter(function (b) {
								return b.id !== id;
							});
						});
					}, Math.round(durationSec * 1000) + 250);
				}

				addTimeout(function () {
					spawnOne();
					spawnOne();
					spawnOne();
					spawnOne();
					spawnOne();
					spawnOne();
					intervalRef.current = window.setInterval(spawnOne, 370);
				}, 900);

				return function () {
					if (intervalRef.current !== null) {
						window.clearInterval(intervalRef.current);
						intervalRef.current = null;
					}
					timersRef.current.forEach(function (tid) {
						window.clearTimeout(tid);
					});
					timersRef.current = [];
				};
			},
			[props.active, reduced],
		);

		function handlePop(item, e) {
			if (item.popped || poppedIdsRef.current[item.id]) return;
			poppedIdsRef.current[item.id] = true;
			SoundFX.playPop();
			poppedCountRef.current += 1;
			var nextCount = poppedCountRef.current;
			setPoppedCount(nextCount);
			if (nextCount >= 67 && !egg67ShownRef.current) {
				egg67ShownRef.current = true;
				setEgg67Open(true);
				SoundFX.playFanfare();
			}
			setBalloons(function (prev) {
				return prev.map(function (b) {
					return b.id === item.id ? Object.assign({}, b, { popped: true }) : b;
				});
			});

			var bx = e && typeof e.clientX === "number" ? e.clientX : 200;
			var by = e && typeof e.clientY === "number" ? e.clientY : 200;
			var burstId = "burst-" + item.id + "-" + Date.now();
			setBursts(function (prev) {
				return prev.concat([{ id: burstId, x: bx, y: by }]);
			});

			addTimeout(function () {
				setBalloons(function (prev) {
					return prev.filter(function (b) {
						return b.id !== item.id;
					});
				});
			}, 300);

			addTimeout(function () {
				setBursts(function (prev) {
					return prev.filter(function (br) {
						return br.id !== burstId;
					});
				});
			}, 560);
		}

		if (reduced) return null;

		var fullCls = props.fullPage ? " is-fullpage" : "";

		var overlayContent = h(
			React.Fragment,
			null,
			ribbonPhase !== "done"
				? h(
						"div",
						{
							className: "celebration-ribbon-stage" + fullCls,
							"aria-hidden": "true",
						},
						h(
							"div",
							{
								className:
									"ribbon-track " +
									(ribbonPhase === "snap" ? "is-snapped" : "is-unrolling"),
							},
							h(
								"div",
								{ className: "ribbon-half ribbon-half-left" },
								h(RibbonHalfSVG, { side: "left" }),
							),
							h(
								"div",
								{ className: "ribbon-half ribbon-half-right" },
								h(RibbonHalfSVG, { side: "right" }),
							),
						),
				  )
				: null,
			h(
				"div",
				{
					className: "balloon-layer" + fullCls,
					"aria-label": "Latające baloniki i bąbelki",
				},
				balloons.map(function (item) {
					return h(
						"button",
						{
							key: item.id,
							type: "button",
							className: "balloon-btn",
							"aria-label":
								item.kind === "bubble"
									? "Przebij bąbelek wody"
									: "Przebij balonik",
							style: {
								left: item.leftPct + "%",
								animationDuration: item.durationSec + "s",
							},
							onClick: function (e) {
								handlePop(item, e);
							},
						},
						h(
							"span",
							{
								className:
									"balloon-sway" +
									(item.popped
										? " animate__animated animate__zoomOut animate__faster"
										: ""),
								style: { "--sway": item.swayPx + "px" },
							},
							h(BalloonOrBubbleSVG, {
								kind: item.kind,
								color: item.color,
								motif: item.motif,
							}),
						),
					);
				}),
				bursts.map(function (br) {
					return h(
						"div",
						{
							key: br.id,
							className: "pop-burst" + fullCls,
							"aria-hidden": "true",
							style: { left: br.x + "px", top: br.y + "px" },
						},
						[0, 1, 2, 3, 4].map(function (idx) {
							return h("span", {
								key: idx,
								className: "pop-star pop-star-" + idx,
							});
						}),
					);
				}),
			),
			h(
				"div",
				{ className: "balloon-counter tabular" + fullCls, "aria-live": "polite" },
				h(
					"svg",
					{ viewBox: "0 0 24 28", width: 20, height: 24, "aria-hidden": "true" },
					h("ellipse", {
						cx: 12,
						cy: 11,
						rx: 8,
						ry: 9.5,
						fill: "#FB7185",
						stroke: "#1E293B",
						strokeWidth: 2,
					}),
					h("path", {
						d: "M12,21 Q10,25 13,27",
						fill: "none",
						stroke: "#1E293B",
						strokeWidth: 1.8,
						strokeLinecap: "round",
					}),
				),
				h("span", null, "Przebite baloniki: " + poppedCount),
			),
			egg67Open
				? h(
						"div",
						{
							className:
								"easter-egg-67-backdrop animate__animated animate__fadeIn animate__faster",
							role: "dialog",
							"aria-modal": "true",
							"aria-label": "Sekretna animacja 67",
						},
						h(
							"div",
							{
								className:
									"easter-egg-67-card animate__animated animate__jackInTheBox animate__fast",
							},
							h(
								"div",
								{ className: "egg-digits-row", "aria-hidden": "true" },
								h("span", { className: "egg-digit egg-digit-6" }, "6"),
								h("span", { className: "egg-digit egg-digit-7" }, "7"),
							),
							h("h2", { style: { marginTop: "6px" } }, "SEKRET 67 ODKRYTY!"),
							h(
								"p",
								{ style: { fontWeight: 800, fontSize: "1.08rem" } },
								"Niesamowite! Przebiłeś dokładnie 67 baloników!",
							),
							h(
								"button",
								{
									type: "button",
									className: "btn-block btn-amber",
									onClick: function () {
										SoundFX.playPop();
										setEgg67Open(false);
									},
								},
								h(Icon, { name: "check", size: 20 }),
								h("span", null, "Super, bawię się dalej!"),
							),
						),
				  )
				: null,
		);

		if (
			typeof document !== "undefined" &&
			document.body &&
			typeof ReactDOM !== "undefined" &&
			ReactDOM.createPortal
		) {
			return ReactDOM.createPortal(overlayContent, document.body);
		}
		return overlayContent;
	}

	function GrandFinaleOverlay(props) {
		useEffect(function () {
			SoundFX.playFanfare();
		}, []);

		var content = h(
			"div",
			{
				className: "grand-finale-backdrop animate__animated animate__fadeIn animate__faster",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Wielki Finał — ukończono wszystkie zadania",
			},
			h(ConfettiBurst, { active: true }),
			h(CelebrationOverlay, { active: true, fullPage: true }),
			h(
				"section",
				{ className: "grand-finale-card animate__animated animate__bounceIn animate__fast" },
				h("h1", null, "WIELKI FINAŁ! Mistrz Miar!"),
				h(
					"p",
					{ style: { fontSize: "1.18rem", fontWeight: 800 } },
					"Ukończyłeś wszystkie 8 działów i wszystkie 43 zadania!",
				),
				h(
					"div",
					{
						className:
							"summary-medal-wrap animate__animated animate__jackInTheBox animate__fast",
					},
					h(GoldMedalSVG, { size: 190 }),
				),
				h(
					"div",
					{ className: "summary-stars" },
					[1, 2, 3, 4, 5].map(function (n) {
						return h(Icon, { key: n, name: "star", size: 36 });
					}),
				),
				h(
					"p",
					{ className: "tabular", style: { fontWeight: 800, fontSize: "1.15rem" } },
					"Łącznie zdobytych gwiazdek: " + props.progress.stars,
				),
				h(
					"div",
					{ className: "grand-finale-badges" },
					Data.MODES.map(function (m) {
						return h(
							"div",
							{ key: m.id, className: "grand-finale-badge-item" },
							h(BadgeSVG, { id: m.id, unlocked: true, size: 60 }),
							h("span", null, Data.BADGES[m.id].title),
						);
					}),
				),
				h(
					"div",
					{ className: "grand-finale-actions" },
					h(
						"button",
						{
							type: "button",
							className: "btn-block btn-emerald",
							onClick: function () {
								SoundFX.playPop();
								props.onClose();
							},
						},
						h(Icon, { name: "home", size: 22 }),
						h("span", null, "Wróć do menu głównego"),
					),
				),
			),
		);

		if (
			typeof document !== "undefined" &&
			document.body &&
			typeof ReactDOM !== "undefined" &&
			ReactDOM.createPortal
		) {
			return ReactDOM.createPortal(content, document.body);
		}
		return content;
	}

	function SummaryView(props) {
		var mode = Data.MODES.find(function (m) {
			return m.id === props.modeId;
		});
		var badge = Data.BADGES[props.modeId];

		return h(
			"div",
			{ className: "summary-stage" },
			h(ConfettiBurst, { active: true }),
			h(CelebrationOverlay, { active: true }),
			h(
				"section",
				{ className: "summary-card animate__animated animate__bounceIn animate__fast" },
				h(
					"h1",
					null,
					props.allCompleted
						? "Gratulacje! Ukończyłeś wszystkie zadania!"
						: "Brawo! Tryb ukończony!",
				),
				h(
					"p",
					{ style: { fontSize: "1.1rem", fontWeight: 700 } },
					"Ukończyłeś wszystkie zadania w dziale: " + mode.title + ".",
				),
				h(
					"div",
					{
						className:
							"summary-medal-wrap animate__animated animate__jackInTheBox animate__fast",
					},
					h(GoldMedalSVG, { size: 148 }),
				),
				h(
					"div",
					{ className: "summary-stars" },
					[1, 2, 3].map(function (n) {
						return h(Icon, { key: n, name: "star", size: 38 });
					}),
				),
				h(
					"p",
					{ className: "tabular", style: { fontWeight: 800, fontSize: "1.12rem" } },
					"Zdobyte gwiazdki w tej rundzie: +" + props.earnedStars,
				),
				h(
					"div",
					{ className: "summary-badge-wrap animate__animated animate__tada animate__fast" },
					h(BadgeSVG, { id: props.modeId, unlocked: true, size: 100 }),
					h("strong", { style: { fontFamily: "var(--font-display)", fontSize: "1.2rem" } }, badge.title),
					h("span", { style: { fontWeight: 700, color: "var(--ink-muted)" } }, badge.subtitle),
				),
				h(
					"div",
					{ className: "summary-actions" },
					props.allCompleted
						? h(
								"button",
								{
									type: "button",
									className: "btn-block btn-sky",
									onClick: function () {
										SoundFX.playPop();
										props.onOpenFinale();
									},
								},
								h(Icon, { name: "star", size: 20 }),
								h("span", null, "Otwórz Wielki Finał!"),
						  )
						: null,
					h(
						"button",
						{
							type: "button",
							className: "btn-block btn-emerald",
							onClick: function () {
								SoundFX.playPop();
								props.onMenu();
							},
						},
						h(Icon, { name: "home", size: 20 }),
						h("span", null, "Wróć do menu"),
					),
					h(
						"button",
						{
							type: "button",
							className: "btn-block btn-amber",
							onClick: function () {
								SoundFX.playPop();
								props.onReplay();
							},
						},
						h(Icon, { name: "undo", size: 20 }),
						h("span", null, "Zagraj jeszcze raz"),
					),
				),
			),
		);
	}

	/* ------------------------------------------------------------------ */
	/* Exercise View (All 8 Interactive Modes)                            */
	/* ------------------------------------------------------------------ */

	function ExerciseView(props) {
		var modeId = props.modeId;
		var mode = Data.MODES.find(function (m) {
			return m.id === modeId;
		});
		var tasks = Data.TASKS[modeId] || [];

		var _index = useState(0);
		var index = _index[0];
		var setIndex = _index[1];

		var _roundStars = useState(0);
		var roundStars = _roundStars[0];
		var setRoundStars = _roundStars[1];

		var _solved = useState(false);
		var solved = _solved[0];
		var setSolved = _solved[1];

		var _feedback = useState(null); // { type: 'success' | 'hint', title, text }
		var feedback = _feedback[0];
		var setFeedback = _feedback[1];

		var _animKey = useState(0);
		var animKey = _animKey[0];
		var setAnimKey = _animKey[1];

		var _animClass = useState("animate__fadeInUp");
		var animClass = _animClass[0];
		var setAnimClass = _animClass[1];

		var _finished = useState(false);
		var finished = _finished[0];
		var setFinished = _finished[1];

		// Mode 1 (pour) state
		var _pourHistory = useState([]);
		var pourHistory = _pourHistory[0];
		var setPourHistory = _pourHistory[1];

		// Mode 2 & 7 (compare) state
		var _chosenSign = useState(null);
		var chosenSign = _chosenSign[0];
		var setChosenSign = _chosenSign[1];

		// Mode 3 (sort) state
		var _sortPlaced = useState([]);
		var sortPlaced = _sortPlaced[0];
		var setSortPlaced = _sortPlaced[1];

		// Mode 4, 5, 6, 8 (multiple choice) state
		var _pickedChoice = useState(null);
		var pickedChoice = _pickedChoice[0];
		var setPickedChoice = _pickedChoice[1];

		var task = tasks[index];

		var shuffledSortItems = useMemo(
			function () {
				if (modeId !== "sort_vol" || !task) return [];
				return shuffleItemsForTask(task.items, task.id);
			},
			[modeId, task],
		);

		useEffect(function () {
			return function () {
				Speech.stop();
			};
		}, []);

		function resetTaskState() {
			setSolved(false);
			setFeedback(null);
			setPourHistory([]);
			setChosenSign(null);
			setSortPlaced([]);
			setPickedChoice(null);
			setAnimClass("animate__fadeInUp");
			setAnimKey(function (k) {
				return k + 1;
			});
		}

		function triggerAnim(cls) {
			setAnimClass(cls);
			setAnimKey(function (k) {
				return k + 1;
			});
		}

		function markSuccess(explanationText) {
			if (solved) return;
			var praise =
				Data.PRAISE_MESSAGES[(index + roundStars) % Data.PRAISE_MESSAGES.length];
			SoundFX.playSuccess();
			setSolved(true);
			setRoundStars(function (s) {
				return s + 1;
			});
			props.onEarnStar();
			setFeedback({
				type: "success",
				title: praise,
				text: explanationText || "Zadanie rozwiązane bezbłędnie.",
			});
			triggerAnim("animate__tada");
		}

		function markHint(hintText, anim) {
			SoundFX.playError();
			setFeedback({
				type: "hint",
				title: "Prawie! Spróbuj jeszcze raz",
				text: hintText,
			});
			triggerAnim(anim || "animate__headShake");
		}

		function goNext() {
			Speech.stop();
			SoundFX.playPop();
			if (index + 1 < tasks.length) {
				setIndex(index + 1);
				resetTaskState();
			} else {
				SoundFX.playFanfare();
				props.onCompleteMode(modeId);
				setFinished(true);
			}
		}

		if (finished) {
			return h(SummaryView, {
				modeId: modeId,
				earnedStars: roundStars,
				allCompleted: props.allCompleted,
				onOpenFinale: props.onOpenFinale,
				onMenu: props.onBack,
				onReplay: function () {
					setFinished(false);
					setIndex(0);
					setRoundStars(0);
					resetTaskState();
				},
			});
		}

		if (!task) return null;

		var progressPct = Math.round(
			((index + (solved ? 1 : 0)) / tasks.length) * 100,
		);

		/* --- Render board per mode --- */
		function renderBoard() {
			if (modeId === "pour") {
				var currentMl = pourHistory.reduce(function (a, b) {
					return a + b;
				}, 0);
				var overflow = currentMl > task.maxMl;
				var fillPct = Math.min(100, Math.round((currentMl / task.maxMl) * 100));
				var targetPct = Math.round((task.targetMl / task.maxMl) * 100);

				return h(
					"div",
					{ className: "pour-arena" },
					h(
						"div",
						{
							key: "pour-v-" + animKey,
							className:
								"vessel-stage animate__animated animate__faster " +
								(overflow
									? "animate__wobble"
									: solved
									? "animate__tada"
									: animKey > 0
									? "animate__pulse"
									: ""),
						},
						h(VesselSVG, {
							type: task.targetVessel,
							fillPercent: fillPct,
							targetPercent: targetPct,
							overflow: overflow,
							ticks: task.ticks,
							size: 205,
						}),
						h(
							"div",
							{ className: "volume-readout tabular" },
							"W naczyniu: " + formatVolumePl(currentMl) + " · Cel: " + task.targetLabel,
						),
					),
					h(
						"div",
						{ className: "pour-controls" },
						h(
							"div",
							{ className: "pour-tools-grid" },
							task.tools.map(function (tool) {
								return h(
									"button",
									{
										key: tool.id,
										type: "button",
										disabled: solved,
										className: "tool-block",
										onClick: function () {
											var nextMl = currentMl + tool.ml;
											setPourHistory(function (prev) {
												return prev.concat([tool.ml]);
											});
											if (nextMl === task.targetMl) {
												markSuccess(
													"Udało się dolać dokładnie " + task.targetLabel + "!",
												);
											} else if (nextMl > task.targetMl) {
												markHint(
													"Wlałeś za dużo (" +
														formatVolumePl(nextMl) +
														"). Cofnij ruch albo wylej wodę i spróbuj ponownie.",
													"animate__wobble",
												);
											} else {
												SoundFX.playSplash();
												setFeedback(null);
												triggerAnim("animate__pulse");
											}
										},
									},
									h(VesselSVG, { type: tool.vesselType, fillPercent: 76, size: 62 }),
									h("span", { className: "tool-block-label tabular" }, "+ " + tool.label),
									h("span", { className: "tool-block-sub" }, tool.sublabel),
								);
							}),
						),
						h(
							"div",
							{ className: "pour-utility-row" },
							h(
								"button",
								{
									type: "button",
									className: "btn-block btn-compact",
									disabled: solved || pourHistory.length === 0,
									onClick: function () {
										SoundFX.playPop();
										setFeedback(null);
										setPourHistory(function (prev) {
											var next = prev.slice(0, -1);
											var nextMl = next.reduce(function (a, b) {
												return a + b;
											}, 0);
											if (nextMl === task.targetMl) {
												markSuccess("Dokładnie " + task.targetLabel + "!");
											}
											return next;
										});
									},
								},
								h(Icon, { name: "undo", size: 18 }),
								h("span", null, "Cofnij ruch"),
							),
							h(
								"button",
								{
									type: "button",
									className: "btn-block btn-compact btn-soft-amber",
									disabled: solved || pourHistory.length === 0,
									onClick: function () {
										SoundFX.playPop();
										setFeedback(null);
										setPourHistory([]);
									},
								},
								h(Icon, { name: "trash", size: 18 }),
								h("span", null, "Wylej wszystko"),
							),
						),
					),
				);
			}

			if (modeId === "compare_vol" || modeId === "compare_len") {
				var isVol = modeId === "compare_vol";
				function renderSideContent(side) {
					if (!isVol) {
						return h("div", { className: "compare-big-value tabular" }, side);
					}
					var vessels = [];
					side.items.forEach(function (group, gi) {
						for (var c = 0; c < group.count; c += 1) {
							vessels.push(
								h(
									"div",
									{ key: gi + "-" + c, className: "demo-unit" },
									h(VesselSVG, { type: group.vesselType, fillPercent: 78, size: 64 }),
									h("span", { className: "tabular" }, group.label),
								),
							);
						}
					});
					return h(
						React.Fragment,
						null,
						h("div", { className: "compare-vessels-row" }, vessels),
						h("div", { className: "compare-side-title" }, side.text),
					);
				}

				return h(
					"div",
					null,
					h(
						"div",
						{ className: "compare-arena" },
						h(
							"div",
							{ className: "compare-side" },
							renderSideContent(isVol ? task.left : task.leftText),
						),
						h(
							"div",
							{
								key: "slot-" + animKey,
								className:
									"compare-slot animate__animated animate__faster " +
									(chosenSign ? "filled " : "") +
									(solved ? "animate__tada" : chosenSign ? "animate__headShake" : ""),
							},
							chosenSign || "?",
						),
						h(
							"div",
							{ className: "compare-side" },
							renderSideContent(isVol ? task.right : task.rightText),
						),
					),
					h(
						"div",
						{ className: "symbol-picker" },
						["<", "=", ">"].map(function (sym) {
							var activeWrong = !solved && chosenSign === sym;
							var activeRight = solved && chosenSign === sym;
							return h(
								"button",
								{
									key: sym,
									type: "button",
									disabled: solved,
									className:
										"btn-block symbol-btn " +
										(activeRight
											? "btn-emerald"
											: activeWrong
											? "btn-coral"
											: "btn-soft-sky"),
									onClick: function () {
										setChosenSign(sym);
										if (sym === task.answer) {
											markSuccess(task.explanation);
										} else {
											markHint(task.hint, "animate__headShake");
										}
									},
								},
								sym,
							);
						}),
					),
				);
			}

			if (modeId === "sort_vol") {
				return h(
					"div",
					null,
					h(
						"div",
						{
							key: "sort-slots-" + animKey,
							className:
								"sort-slots animate__animated animate__faster " +
								(solved
									? "animate__tada"
									: feedback && feedback.type === "hint"
									? "animate__headShake"
									: ""),
						},
						[0, 1, 2, 3].map(function (slotIdx) {
							var item = sortPlaced[slotIdx];
							return h(
								"button",
								{
									key: "slot-" + slotIdx,
									type: "button",
									disabled: solved || !item,
									className: "sort-slot" + (item ? " filled" : ""),
									onClick: function () {
										if (!item || solved) return;
										SoundFX.playPop();
										setFeedback(null);
										setSortPlaced(function (prev) {
											return prev.filter(function (x) {
												return x.id !== item.id;
											});
										});
									},
								},
								h(
									"span",
									{ className: "sort-slot-num tabular" },
									slotIdx === 0
										? "1. Najmniejsze"
										: slotIdx === 3
										? "4. Największe"
										: slotIdx + 1 + ".",
								),
								item
									? h(
											React.Fragment,
											null,
											h(VesselSVG, { type: item.vesselType, fillPercent: 68, size: 54 }),
											h("strong", null, item.label),
									  )
									: h("span", { style: { color: "var(--ink-muted)", fontWeight: 700 } }, "Kliknij bloczek"),
							);
						}),
					),
					h(
						"div",
						{ className: "sort-pool" },
						shuffledSortItems.map(function (item) {
							var isPicked = sortPlaced.some(function (x) {
								return x.id === item.id;
							});
							return h(
								"button",
								{
									key: item.id,
									type: "button",
									disabled: solved || isPicked,
									className: "sort-block-btn" + (isPicked ? " picked" : ""),
									onClick: function () {
										if (isPicked || solved) return;
										var next = sortPlaced.concat([item]);
										setSortPlaced(next);
										if (next.length === 4) {
											var ok = next.every(function (x, i) {
												return x.rank === i + 1;
											});
											if (ok) {
												markSuccess(task.explanation);
											} else {
												markHint(
													task.hint + " Kliknij ułożony bloczek, aby go zdjąć.",
													"animate__headShake",
												);
											}
										} else {
											SoundFX.playPop();
											setFeedback(null);
										}
									},
								},
								h(VesselSVG, { type: item.vesselType, fillPercent: 72, size: 68 }),
								h("strong", null, item.label),
								h("span", { className: "tool-block-sub tabular" }, item.sublabel),
							);
						}),
					),
				);
			}

			if (modeId === "convert_len") {
				return h(
					"div",
					null,
					h(
						"div",
						{
							key: "conv-" + animKey,
							className:
								"equation-box tabular animate__animated animate__faster " +
								(solved
									? "animate__tada"
									: pickedChoice !== null
									? "animate__headShake"
									: ""),
						},
						h("span", null, task.leftText),
						h("span", null, "="),
						h(
							"span",
							{ className: "equation-blank" + (solved ? " solved" : "") },
							solved ? task.correctValue : "?",
						),
						h("span", null, task.rightUnit),
					),
					h(
						"p",
						{
							style: {
								textAlign: "center",
								fontWeight: 800,
								color: "var(--ink-muted)",
								marginBottom: "14px",
							},
						},
						"Wskazówka ze ściągawki: " + task.ruleText,
					),
					h(
						"div",
						{ className: "convert-options" },
						task.options.map(function (opt) {
							var isPicked = pickedChoice === opt;
							var isRight = solved && opt === task.correctValue;
							return h(
								"button",
								{
									key: opt,
									type: "button",
									disabled: solved,
									className:
										"btn-block tabular " +
										(isRight
											? "btn-emerald"
											: isPicked
											? "btn-coral"
											: "btn-soft-amber"),
									style: { fontSize: "1.45rem" },
									onClick: function () {
										setPickedChoice(opt);
										if (opt === task.correctValue) {
											markSuccess(task.explanation);
										} else {
											markHint(task.hint, "animate__headShake");
										}
									},
								},
								opt,
							);
						}),
					),
				);
			}

			// riddles_vol, estimate_vol, riddles_len
			return h(
				"div",
				{ className: "scene-grid" },
				h(
					"div",
					{
						key: "scene-" + animKey,
						className:
							"scene-frame animate__animated animate__faster " +
							(solved ? "animate__heartBeat" : ""),
					},
					modeId === "riddles_len"
						? h(LengthSVG, { scene: task.scene })
						: h(
								React.Fragment,
								null,
								h(VesselSVG, { type: task.vesselType, fillPercent: 72, size: 175 }),
								task.visualNote
									? h("p", { className: "scene-caption" }, task.visualNote)
									: task.itemName
									? h("p", { className: "scene-caption" }, task.itemName)
									: null,
						  ),
				),
				h(
					"div",
					{ className: "options-stack" },
					task.options.map(function (opt, optIdx) {
						var isChosen = pickedChoice === optIdx;
						var isCorrectBtn = solved && optIdx === task.correctIndex;
						var isWrongBtn = !solved && isChosen && optIdx !== task.correctIndex;
						return h(
							"button",
							{
								key: opt,
								type: "button",
								disabled: solved,
								className:
									"btn-block option-btn tabular" +
									(isCorrectBtn
										? " selected-correct"
										: isWrongBtn
										? " selected-wrong"
										: ""),
								onClick: function () {
									setPickedChoice(optIdx);
									if (optIdx === task.correctIndex) {
										markSuccess(task.explanation);
									} else {
										markHint(task.hint, "animate__headShake");
									}
								},
							},
							h("span", null, opt),
						);
					}),
				),
			);
		}

		return h(
			"section",
			{ className: "stage-panel animate__animated animate__fadeIn animate__faster" },
			h(
				"div",
				{ className: "stage-nav" },
				h(
					"button",
					{
						type: "button",
						className: "btn-block btn-compact",
						onClick: function () {
							Speech.stop();
							SoundFX.playPop();
							props.onBack();
						},
					},
					h(Icon, { name: "home", size: 20 }),
					h("span", null, "Menu główne"),
				),
				h(
					"div",
					{ className: "progress-wrap" },
					h(
						"div",
						{
							className: "progress-track",
							role: "progressbar",
							"aria-valuenow": progressPct,
							"aria-valuemin": 0,
							"aria-valuemax": 100,
						},
						h("div", { className: "progress-fill", style: { width: progressPct + "%" } }),
					),
					h(
						"span",
						{ className: "progress-label tabular" },
						mode.title + " · " + (index + 1) + "/" + tasks.length,
					),
				),
			),
			h(
				"div",
				{
					className:
						"prompt-banner" + (task.isStarChallenge ? " star-challenge" : ""),
				},
				h(
					"div",
					null,
					task.isStarChallenge
						? h(
								"div",
								{ className: "star-badge-tag" },
								h(Icon, { name: "star", size: 16 }),
								h("span", null, "Zadanie z gwiazdką"),
						  )
						: null,
					h("h2", { className: "prompt-text" }, task.prompt),
				),
				h(SpeakButton, { text: task.speechText || task.prompt }),
			),
			h(
				"div",
				{
					key: "board-" + task.id,
					className: "animate__animated animate__fadeInUp animate__faster",
				},
				renderBoard(),
			),
			feedback
				? h(
						"div",
						{
							key: "fb-" + animKey,
							className:
								"feedback-bar animate__animated animate__faster " +
								(feedback.type === "success"
									? "success animate__bounceIn"
									: "hint " + animClass),
						},
						h(
							"div",
							{ className: "feedback-copy" },
							h(Icon, {
								name: feedback.type === "success" ? "star" : "undo",
								size: 28,
							}),
							h(
								"div",
								null,
								h("span", { className: "feedback-title" }, feedback.title),
								h("span", { className: "feedback-desc" }, feedback.text),
							),
						),
						feedback.type === "success"
							? h(
									"button",
									{
										type: "button",
										className: "btn-block btn-emerald",
										onClick: goNext,
									},
									h(
										"span",
										null,
										index + 1 < tasks.length ? "Następne zadanie" : "Zobacz nagrodę",
									),
									h(Icon, { name: "arrowRight", size: 20 }),
							  )
							: null,
				  )
				: null,
		);
	}

	/* ------------------------------------------------------------------ */
	/* Root App                                                           */
	/* ------------------------------------------------------------------ */

	function App() {
		var _view = useState("menu"); // 'menu' | 'mode' | 'cheatsheet' | 'lab'
		var view = _view[0];
		var setView = _view[1];

		var _activeMode = useState(null);
		var activeMode = _activeMode[0];
		var setActiveMode = _activeMode[1];

		var _muted = useState(SoundFX.isMuted());
		var muted = _muted[0];
		var setMuted = _muted[1];

		var _progress = useState(loadProgress);
		var progress = _progress[0];
		var setProgress = _progress[1];

		var _showFinale = useState(false);
		var showFinale = _showFinale[0];
		var setShowFinale = _showFinale[1];

		var _pendingFinale = useState(false);
		var pendingFinale = _pendingFinale[0];
		var setPendingFinale = _pendingFinale[1];

		var allCompleted = Data.MODES.every(function (m) {
			return !!progress.completedModes[m.id];
		});

		function updateProgress(updater) {
			setProgress(function (prev) {
				var next = updater(prev);
				saveProgress(next);
				return next;
			});
		}

		function toggleMute() {
			var next = !muted;
			SoundFX.setMuted(next);
			setMuted(next);
			if (!next) SoundFX.playPop();
		}

		function resetProgress() {
			clearSavedProgress();
			setPendingFinale(false);
			setShowFinale(false);
			setProgress({ stars: 0, unlockedBadges: {}, completedModes: {} });
		}

		return h(
			"div",
			{ className: "app-shell" },
			h(
				"header",
				{ className: "topbar" },
				h(
					"button",
					{
						type: "button",
						className: "brand-button",
						onClick: function () {
							Speech.stop();
							SoundFX.playPop();
							setView("menu");
						},
					},
					h("span", { className: "brand-mark" }, h(Icon, { name: "star", size: 26 })),
					h(
						"span",
						null,
						h("span", { className: "brand-title" }, "Pracownia Miar"),
						h("span", { className: "brand-sub" }, "Matematyka dla klas 1–3"),
					),
				),
				h(
					"div",
					{ className: "topbar-actions" },
					h(
						"div",
						{ className: "star-counter tabular", title: "Twoje zdobyte gwiazdki" },
						h(Icon, { name: "star", size: 20 }),
						h("span", null, progress.stars + " gwiazdek"),
					),
					h(
						"button",
						{
							type: "button",
							className: "btn-block btn-compact",
							onClick: toggleMute,
							"aria-label": muted ? "Włącz dźwięki" : "Wycisz dźwięki",
							title: muted ? "Włącz dźwięki" : "Wycisz dźwięki",
						},
						h(Icon, { name: muted ? "soundOff" : "soundOn", size: 20 }),
						h("span", null, muted ? "Dźwięk wyciszony" : "Dźwięk włączony"),
					),
				),
			),
			h(
				"main",
				null,
				view === "menu"
					? h(MenuView, {
							progress: progress,
							allCompleted: allCompleted,
							onResetProgress: resetProgress,
							onOpenFinale: function () {
								setShowFinale(true);
							},
							onStartMode: function (modeId) {
								setActiveMode(modeId);
								setView("mode");
							},
							onOpenView: function (nextView) {
								setView(nextView);
							},
					  })
					: null,
				view === "cheatsheet"
					? h(CheatSheetView, {
							onBack: function () {
								setView("menu");
							},
					  })
					: null,
				view === "lab"
					? h(LabView, {
							onBack: function () {
								setView("menu");
							},
					  })
					: null,
				view === "mode" && activeMode
					? h(ExerciseView, {
							key: activeMode,
							modeId: activeMode,
							allCompleted: allCompleted,
							onOpenFinale: function () {
								setPendingFinale(false);
								setShowFinale(true);
							},
							onBack: function () {
								setView("menu");
								if (pendingFinale) {
									setPendingFinale(false);
									setShowFinale(true);
								}
							},
							onEarnStar: function () {
								updateProgress(function (prev) {
									return {
										stars: prev.stars + 1,
										unlockedBadges: prev.unlockedBadges,
										completedModes: prev.completedModes,
									};
								});
							},
							onCompleteMode: function (id) {
								var wasAllDone = Data.MODES.every(function (m) {
									return !!progress.completedModes[m.id];
								});
								var nextDoneCount = Data.MODES.filter(function (m) {
									return m.id === id || !!progress.completedModes[m.id];
								}).length;
								if (!wasAllDone && nextDoneCount === Data.MODES.length) {
									setPendingFinale(true);
								}
								updateProgress(function (prev) {
									var nextBadges = Object.assign({}, prev.unlockedBadges);
									var nextCompleted = Object.assign({}, prev.completedModes);
									nextBadges[id] = true;
									nextCompleted[id] = true;
									return {
										stars: prev.stars,
										unlockedBadges: nextBadges,
										completedModes: nextCompleted,
									};
								});
							},
					  })
					: null,
			),
			showFinale
				? h(GrandFinaleOverlay, {
						progress: progress,
						onClose: function () {
							setShowFinale(false);
							setView("menu");
						},
				  })
				: null,
		);
	}

	var rootEl = document.getElementById("root");
	if (rootEl && ReactDOM.createRoot) {
		ReactDOM.createRoot(rootEl).render(h(App));
	} else if (rootEl && ReactDOM.render) {
		ReactDOM.render(h(App), rootEl);
	}
})();
