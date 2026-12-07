(function () {
	"use strict";

	const PRAISE_MESSAGES = [
		"Brawo!",
		"Świetna robota!",
		"Znakomicie!",
		"Ekstra!",
		"Mistrzowsko!",
		"Tak trzymaj!",
		"Super wynik!",
		"Genialnie!",
	];

	const BADGES = {
		pour: {
			id: "pour",
			title: "Mistrz przelewania",
			subtitle: "Dolewasz płyny prosto do celu",
			department: "capacity",
		},
		compare_vol: {
			id: "compare_vol",
			title: "Łowca nierówności",
			subtitle: "Bez błędu porównujesz pojemności",
			department: "capacity",
		},
		sort_vol: {
			id: "sort_vol",
			title: "Porządek w kuchni",
			subtitle: "Układasz naczynia od najmniejszego",
			department: "capacity",
		},
		riddles_vol: {
			id: "riddles_vol",
			title: "Detektyw litrów",
			subtitle: "Rozwiązujesz zagadki o pojemności",
			department: "capacity",
		},
		estimate_vol: {
			id: "estimate_vol",
			title: "Zgaduj-zgadula",
			subtitle: "Trafnie dobierasz pojemność",
			department: "capacity",
		},
		convert_len: {
			id: "convert_len",
			title: "Mistrz jednostek",
			subtitle: "Zamieniasz milimetry, centymetry i metry",
			department: "length",
		},
		compare_len: {
			id: "compare_len",
			title: "Ostre oko",
			subtitle: "Porównujesz długości bez pomyłki",
			department: "length",
		},
		riddles_len: {
			id: "riddles_len",
			title: "Mały geodeta",
			subtitle: "Odczytujesz linijkę i rozwiązujesz mapki",
			department: "length",
		},
	};

	const MODES = [
		{
			id: "pour",
			department: "capacity",
			title: "Przelewanie do celu",
			shortDesc: "Dolewaj płyny z naczyń, aby uzyskać dokładną ilość",
			iconVessel: "jug",
		},
		{
			id: "compare_vol",
			department: "capacity",
			title: "Porównywanie pojemności",
			shortDesc: "Wstaw znak <, = albo > między naczyniami",
			iconVessel: "bottle",
		},
		{
			id: "sort_vol",
			department: "capacity",
			title: "Od najmniejszego do największego",
			shortDesc: "Ułóż pojemności od najmniejszej do największej",
			iconVessel: "bucket",
		},
		{
			id: "riddles_vol",
			department: "capacity",
			title: "Zagadki o pojemności",
			shortDesc: "Rozwiąż ciekawe zadania z życia codziennego",
			iconVessel: "wateringcan",
		},
		{
			id: "estimate_vol",
			department: "capacity",
			title: "Co tu pasuje?",
			shortDesc: "Dobierz właściwą pojemność do każdego przedmiotu",
			iconVessel: "aquarium",
		},
		{
			id: "convert_len",
			department: "length",
			title: "Zamień jednostki",
			shortDesc: "Przeliczaj mm, cm, dm oraz metry",
			iconType: "ruler",
		},
		{
			id: "compare_len",
			department: "length",
			title: "Porównywanie długości",
			shortDesc: "Porównaj długości za pomocą znaków <, =, >",
			iconType: "scale",
		},
		{
			id: "riddles_len",
			department: "length",
			title: "Zagadki i pomiary długości",
			shortDesc: "Odczytuj linijkę, mapkę i rozwiązuj wyzwania",
			iconType: "map",
		},
	];

	const LAB_CONFIG = {
		tanks: [
			{
				id: "tank2",
				label: "Dzbanek 2 l",
				maxMl: 2000,
				vesselType: "jug",
				ticks: [
					{ pct: 25, label: "0,5 l" },
					{ pct: 50, label: "1 l" },
					{ pct: 75, label: "1,5 l" },
					{ pct: 100, label: "2 l" },
				],
			},
			{
				id: "tank5",
				label: "Konewka 5 l",
				maxMl: 5000,
				vesselType: "wateringcan",
				ticks: [
					{ pct: 20, label: "1 l" },
					{ pct: 40, label: "2 l" },
					{ pct: 60, label: "3 l" },
					{ pct: 80, label: "4 l" },
					{ pct: 100, label: "5 l" },
				],
			},
			{
				id: "tank10",
				label: "Wiadro 10 l",
				maxMl: 10000,
				vesselType: "bucket",
				ticks: [
					{ pct: 25, label: "2,5 l" },
					{ pct: 50, label: "5 l" },
					{ pct: 75, label: "7,5 l" },
					{ pct: 100, label: "10 l" },
				],
			},
		],
		liquids: [
			{ id: "water", label: "Woda", color: "#38BDF8" },
			{ id: "apple", label: "Sok jabłkowy", color: "#F59E0B" },
			{ id: "strawberry", label: "Kompot truskawkowy", color: "#FB7185" },
			{ id: "mint", label: "Lemoniada miętowa", color: "#34D399" },
		],
		tools: [
			{
				id: "spoon",
				ml: 5,
				label: "5 ml",
				name: "Łyżeczka",
				vesselType: "spoon",
			},
			{
				id: "glass",
				ml: 250,
				label: "250 ml",
				name: "Szklanka",
				vesselType: "glass",
			},
			{ id: "mug", ml: 500, label: "0,5 l", name: "Kubek", vesselType: "mug" },
			{
				id: "bottle",
				ml: 1000,
				label: "1 l",
				name: "Butelka",
				vesselType: "bottle",
			},
			{ id: "jug", ml: 2000, label: "2 l", name: "Dzbanek", vesselType: "jug" },
		],
	};

	const TASKS = {
		pour: [
			{
				id: "pour-1",
				prompt: "Napełnij dzbanek do 3 litrów.",
				speechText: "Napełnij dzbanek do trzech litrów.",
				targetMl: 3000,
				maxMl: 3500,
				targetVessel: "jug",
				targetLabel: "3 l",
				ticks: [
					{ pct: 28.6, label: "1 l" },
					{ pct: 57.1, label: "2 l" },
					{ pct: 85.7, label: "3 l" },
				],
				tools: [
					{
						id: "bottle",
						ml: 1000,
						label: "1 l",
						sublabel: "butelka",
						vesselType: "bottle",
					},
					{
						id: "jug",
						ml: 2000,
						label: "2 l",
						sublabel: "dzbanek",
						vesselType: "jug",
					},
				],
				hint: "Wlej jedną butelkę (1 l) i jeden dzbanek (2 l). Razem będzie 3 l.",
			},
			{
				id: "pour-2",
				prompt: "Napełnij wiadro do 7 litrów.",
				speechText: "Napełnij wiadro do siedmiu litrów.",
				targetMl: 7000,
				maxMl: 8000,
				targetVessel: "bucket",
				targetLabel: "7 l",
				ticks: [
					{ pct: 25, label: "2 l" },
					{ pct: 50, label: "4 l" },
					{ pct: 75, label: "6 l" },
					{ pct: 87.5, label: "7 l" },
				],
				tools: [
					{
						id: "jug",
						ml: 2000,
						label: "2 l",
						sublabel: "dzbanek",
						vesselType: "jug",
					},
					{
						id: "bottle",
						ml: 1000,
						label: "1 l",
						sublabel: "butelka",
						vesselType: "bottle",
					},
				],
				hint: "Trzy dzbanki po 2 l to 6 l. Dodaj jeszcze butelkę 1 l i masz 7 l.",
			},
			{
				id: "pour-3",
				prompt: "Napełnij dzbanek do 2 litrów.",
				speechText: "Napełnij dzbanek do dwóch litrów.",
				targetMl: 2000,
				maxMl: 2500,
				targetVessel: "jug",
				targetLabel: "2 l",
				ticks: [
					{ pct: 20, label: "0,5 l" },
					{ pct: 40, label: "1 l" },
					{ pct: 60, label: "1,5 l" },
					{ pct: 80, label: "2 l" },
				],
				tools: [
					{
						id: "mug",
						ml: 500,
						label: "0,5 l",
						sublabel: "pół litra",
						vesselType: "mug",
					},
				],
				hint: "Jeden kubek to pół litra. Cztery kubki to dwa litry.",
			},
			{
				id: "pour-4",
				prompt: "Napełnij butelkę do 1 litra.",
				speechText: "Napełnij butelkę do jednego litra.",
				targetMl: 1000,
				maxMl: 1250,
				targetVessel: "bottle",
				targetLabel: "1 l",
				ticks: [
					{ pct: 20, label: "250 ml" },
					{ pct: 40, label: "500 ml" },
					{ pct: 60, label: "750 ml" },
					{ pct: 80, label: "1 l" },
				],
				tools: [
					{
						id: "glass",
						ml: 250,
						label: "250 ml",
						sublabel: "ćwierć litra",
						vesselType: "glass",
					},
				],
				hint: "Ćwierć litra to 250 ml. Cztery szklanki dają razem 1 litr.",
			},
			{
				id: "pour-5",
				prompt: "Napełnij garnek do 2,5 litra.",
				speechText: "Napełnij garnek do dwóch i pół litra.",
				targetMl: 2500,
				maxMl: 3000,
				targetVessel: "pot",
				targetLabel: "2,5 l",
				ticks: [
					{ pct: 33.3, label: "1 l" },
					{ pct: 66.7, label: "2 l" },
					{ pct: 83.3, label: "2,5 l" },
				],
				tools: [
					{
						id: "bottle",
						ml: 1000,
						label: "1 l",
						sublabel: "butelka",
						vesselType: "bottle",
					},
					{
						id: "mug",
						ml: 500,
						label: "0,5 l",
						sublabel: "kubek",
						vesselType: "mug",
					},
				],
				hint: "Dwie butelki to 2 l. Dodaj jeden kubek (0,5 l) i masz 2,5 l.",
			},
			{
				id: "pour-6",
				prompt: "Napełnij dzbanek do 1,5 litra.",
				speechText: "Napełnij dzbanek do półtora litra.",
				targetMl: 1500,
				maxMl: 2000,
				targetVessel: "jug",
				targetLabel: "1,5 l",
				ticks: [
					{ pct: 25, label: "0,5 l" },
					{ pct: 50, label: "1 l" },
					{ pct: 75, label: "1,5 l" },
				],
				tools: [
					{
						id: "mug",
						ml: 500,
						label: "0,5 l",
						sublabel: "kubek",
						vesselType: "mug",
					},
					{
						id: "glass",
						ml: 250,
						label: "250 ml",
						sublabel: "szklanka",
						vesselType: "glass",
					},
				],
				hint: "Trzy kubki po 0,5 l to 1,5 l. Możesz też wlać dwa kubki i dwie szklanki.",
			},
		],

		compare_vol: [
			{
				id: "cmpv-1",
				prompt: "Porównaj: 2 butelki po 1 l oraz 1 dzbanek 2 l.",
				speechText:
					"Porównaj dwie butelki po litrze oraz jeden dzbanek dwulitrowy.",
				left: {
					text: "2 butelki po 1 l",
					items: [{ vesselType: "bottle", count: 2, label: "1 l" }],
				},
				right: {
					text: "1 dzbanek 2 l",
					items: [{ vesselType: "jug", count: 1, label: "2 l" }],
				},
				answer: "=",
				hint: "2 butelki po 1 l to 2 l. Dzbanek ma 2 l.",
				explanation: "2 × 1 l = 2 l, więc obie strony są równe.",
			},
			{
				id: "cmpv-2",
				prompt: "Porównaj: 3 szklanki po 250 ml oraz 1 karton 1 l.",
				speechText:
					"Porównaj trzy szklanki po dwieście pięćdziesiąt mililitrów oraz karton jednego litra.",
				left: {
					text: "3 szklanki po 250 ml",
					items: [{ vesselType: "glass", count: 3, label: "250 ml" }],
				},
				right: {
					text: "1 karton 1 l",
					items: [{ vesselType: "carton", count: 1, label: "1 l" }],
				},
				answer: "<",
				hint: "3 × 250 ml = 750 ml. Karton ma 1 l, czyli 1000 ml.",
				explanation:
					"750 ml to mniej niż 1000 ml, dlatego 3 szklanki < 1 karton.",
			},
			{
				id: "cmpv-3",
				prompt: "Porównaj: 1 wiadro 5 l oraz 4 kartony po 1 l.",
				speechText:
					"Porównaj wiadro pięciolitrowe oraz cztery kartony po litrze.",
				left: {
					text: "1 wiadro 5 l",
					items: [{ vesselType: "bucket", count: 1, label: "5 l" }],
				},
				right: {
					text: "4 kartony po 1 l",
					items: [{ vesselType: "carton", count: 4, label: "1 l" }],
				},
				answer: ">",
				hint: "4 kartony po 1 l dają razem 4 l.",
				explanation: "5 l to więcej niż 4 l, dlatego wiadro > 4 kartony.",
			},
			{
				id: "cmpv-4",
				prompt: "Porównaj: 2 kubki po pół litra oraz 1 butelka 1 l.",
				speechText:
					"Porównaj dwa kubki po pół litra oraz butelkę jednego litra.",
				left: {
					text: "2 kubki po pół litra (0,5 l)",
					items: [{ vesselType: "mug", count: 2, label: "0,5 l" }],
				},
				right: {
					text: "1 butelka 1 l",
					items: [{ vesselType: "bottle", count: 1, label: "1 l" }],
				},
				answer: "=",
				hint: "Dwa kubki po 0,5 l to razem 1 l.",
				explanation: "2 × 0,5 l = 1 l, więc obie strony są równe.",
			},
			{
				id: "cmpv-5",
				prompt:
					"Porównaj: 1 butelka 1 l i 1 kubek 0,5 l oraz 4 szklanki po 250 ml.",
				speechText:
					"Porównaj butelkę litra i kubek pół litra oraz cztery szklanki po dwieście pięćdziesiąt mililitrów.",
				left: {
					text: "1 butelka 1 l + 1 kubek 0,5 l",
					items: [
						{ vesselType: "bottle", count: 1, label: "1 l" },
						{ vesselType: "mug", count: 1, label: "0,5 l" },
					],
				},
				right: {
					text: "4 szklanki po 250 ml",
					items: [{ vesselType: "glass", count: 4, label: "250 ml" }],
				},
				answer: ">",
				hint: "1 l + 0,5 l = 1,5 l. Cztery szklanki po 250 ml to 1000 ml, czyli 1 l.",
				explanation:
					"1,5 l to więcej niż 1 l, dlatego lewa strona jest większa.",
			},
			{
				id: "cmpv-6",
				prompt: "Porównaj: 6 szklanek po 250 ml oraz 1 dzbanek 1,5 l.",
				speechText:
					"Porównaj sześć szklanek po dwieście pięćdziesiąt mililitrów oraz dzbanek półtora litra.",
				left: {
					text: "6 szklanek po 250 ml",
					items: [{ vesselType: "glass", count: 6, label: "250 ml" }],
				},
				right: {
					text: "1 dzbanek 1,5 l",
					items: [{ vesselType: "jug", count: 1, label: "1,5 l" }],
				},
				answer: "=",
				hint: "6 × 250 ml = 1500 ml. To dokładnie 1,5 l.",
				explanation: "1500 ml to 1,5 l, więc obie strony są równe.",
			},
		],

		sort_vol: [
			{
				id: "sortv-1",
				prompt: "Ułóż naczynia od najmniejszej pojemności do największej.",
				speechText:
					"Ułóż łyżeczkę, szklankę, butelkę wody i wiadro od najmniejszego do największego.",
				items: [
					{
						id: "spoon",
						label: "Łyżeczka",
						sublabel: "5 ml",
						vesselType: "spoon",
						rank: 1,
					},
					{
						id: "glass",
						label: "Szklanka",
						sublabel: "250 ml",
						vesselType: "glass",
						rank: 2,
					},
					{
						id: "bottle",
						label: "Butelka wody",
						sublabel: "1 l",
						vesselType: "bottle",
						rank: 3,
					},
					{
						id: "bucket",
						label: "Wiadro",
						sublabel: "10 l",
						vesselType: "bucket",
						rank: 4,
					},
				],
				hint: "Zacznij od łyżeczki – ona mieści najmniej.",
				explanation:
					"Łyżeczka 5 ml < szklanka 250 ml < butelka 1 l < wiadro 10 l.",
			},
			{
				id: "sortv-2",
				prompt: "Ułóż pojemniki od najmniejszej pojemności do największej.",
				speechText:
					"Ułóż łyżeczkę syropu, mały soczek, karton mleka i dużą butlę od najmniejszego do największego.",
				items: [
					{
						id: "spoon-syrup",
						label: "Łyżeczka syropu",
						sublabel: "5 ml",
						vesselType: "spoon",
						rank: 1,
					},
					{
						id: "juicebox",
						label: "Mały soczek",
						sublabel: "200 ml",
						vesselType: "juicebox",
						rank: 2,
					},
					{
						id: "carton",
						label: "Karton mleka",
						sublabel: "1 l",
						vesselType: "carton",
						rank: 3,
					},
					{
						id: "wateringcan-5",
						label: "Duża butla",
						sublabel: "5 l",
						vesselType: "wateringcan",
						rank: 4,
					},
				],
				hint: "5 ml to najmniej, a 5 l to najwięcej w tym zestawie.",
				explanation: "Łyżeczka 5 ml < soczek 200 ml < karton 1 l < butla 5 l.",
			},
			{
				id: "sortv-3",
				prompt: "Ułóż pojemności od najmniejszej do największej.",
				speechText:
					"Ułóż ćwierć litra, pół litra, jeden litr i dwa litry od najmniejszego do największego.",
				items: [
					{
						id: "quarter",
						label: "Ćwierć litra",
						sublabel: "250 ml",
						vesselType: "glass",
						rank: 1,
					},
					{
						id: "half",
						label: "Pół litra",
						sublabel: "500 ml",
						vesselType: "mug",
						rank: 2,
					},
					{
						id: "liter",
						label: "1 litr",
						sublabel: "1000 ml",
						vesselType: "bottle",
						rank: 3,
					},
					{
						id: "two-liters",
						label: "2 litry",
						sublabel: "2000 ml",
						vesselType: "jug",
						rank: 4,
					},
				],
				hint: "250 ml to mniej niż 500 ml, a 1000 ml to 1 litr.",
				explanation: "250 ml < 500 ml < 1000 ml < 2000 ml.",
			},
			{
				id: "sortv-4",
				prompt: "Ułóż naczynia od najmniejszej pojemności do największej.",
				speechText:
					"Ułóż szklankę, dzbanek, konewkę i wannę od najmniejszego do największego.",
				items: [
					{
						id: "glass-250",
						label: "Szklanka",
						sublabel: "250 ml",
						vesselType: "glass",
						rank: 1,
					},
					{
						id: "jug-15",
						label: "Dzbanek",
						sublabel: "1,5 l",
						vesselType: "jug",
						rank: 2,
					},
					{
						id: "wateringcan-5",
						label: "Konewka",
						sublabel: "5 l",
						vesselType: "wateringcan",
						rank: 3,
					},
					{
						id: "bathtub",
						label: "Wanna",
						sublabel: "150 l",
						vesselType: "bathtub",
						rank: 4,
					},
				],
				hint: "Wanna mieści najwięcej wody ze wszystkich naczyń.",
				explanation:
					"Szklanka 0,25 l < dzbanek 1,5 l < konewka 5 l < wanna 150 l.",
			},
		],

		riddles_vol: [
			{
				id: "ridv-1",
				prompt:
					"Mama kupiła 2 litry mleka i 3 litry soku jabłkowego. Ile litrów napojów kupiła razem?",
				speechText:
					"Mama kupiła dwa litry mleka i trzy litry soku jabłkowego. Ile litrów napojów kupiła razem?",
				vesselType: "carton",
				visualNote: "Na stole stoją karton mleka i butelka soku jabłkowego.",
				options: ["4 l", "5 l", "6 l"],
				correctIndex: 1,
				hint: "Dodaj litry mleka i litry soku.",
				explanation: "2 l + 3 l = 5 l. Mama kupiła 5 litrów napojów.",
			},
			{
				id: "ridv-2",
				prompt:
					"W dzbanku było 6 litrów kompotu. Dzieci wypiły 2 litry. Ile litrów kompotu zostało?",
				speechText:
					"W dzbanku było sześć litrów kompotu. Dzieci wypiły dwa litry. Ile litrów kompotu zostało?",
				vesselType: "jug",
				visualNote: "Duży dzbanek z kompotem stoi na stole.",
				options: ["3 l", "4 l", "8 l"],
				correctIndex: 1,
				hint: "Od tego, co było, odejmij to, co wypito.",
				explanation: "6 l − 2 l = 4 l. W dzbanku zostały 4 litry kompotu.",
			},
			{
				id: "ridv-3",
				prompt:
					"Tomek ma 1 litr wody. Chce rozlać ją po równo do kubków po pół litra. Ile kubków napełni?",
				speechText:
					"Tomek ma jeden litr wody. Chce rozlać ją po równo do kubków po pół litra. Ile kubków napełni?",
				vesselType: "mug",
				visualNote: "Tomek trzyma butelkę wody i dwa kubki.",
				options: ["2 kubki", "4 kubki", "1 kubek"],
				correctIndex: 0,
				hint: "Pół litra i pół litra to razem jeden litr.",
				explanation: "1 l to 2 razy po 0,5 l, więc Tomek napełni 2 kubki.",
			},
			{
				id: "ridv-4",
				prompt:
					"Do podlania grządki potrzeba 8 litrów wody. Konewka ma pojemność 2 litrów. Ile razy trzeba ją napełnić?",
				speechText:
					"Do podlania grządki potrzeba osiem litrów wody. Konewka ma pojemność dwóch litrów. Ile razy trzeba ją napełnić?",
				vesselType: "wateringcan",
				visualNote: "W ogrodzie stoi konewka przy grządce z kwiatami.",
				options: ["3 razy", "4 razy", "6 razy"],
				correctIndex: 1,
				hint: "Ile konewek po 2 l zmieści się w 8 l?",
				explanation: "8 l : 2 l = 4. Konewkę trzeba napełnić 4 razy.",
			},
			{
				id: "ridv-5",
				prompt:
					"Kasia wlała do dzbanka 4 szklanki wody po 250 ml (ćwierć litra). Ile litrów wody ma w dzbanku?",
				speechText:
					"Kasia wlała do dzbanka cztery szklanki wody po dwieście pięćdziesiąt mililitrów. Ile litrów wody ma w dzbanku?",
				vesselType: "glass",
				visualNote: "Kasia przelewa wodę ze szklanki do dzbanka.",
				options: ["1 litr", "2 litry", "4 litry"],
				correctIndex: 0,
				hint: "Cztery ćwierci litra to jeden cały litr.",
				explanation: "4 × 250 ml = 1000 ml, czyli 1 litr.",
			},
			{
				id: "ridv-6",
				prompt:
					"W wiadrze było 10 litrów wody. Tata zużył 3 litry na kwiaty i 2 litry na umycie roweru. Ile litrów zostało w wiadrze?",
				speechText:
					"W wiadrze było dziesięć litrów wody. Tata zużył trzy litry na kwiaty i dwa litry na umycie roweru. Ile litrów zostało w wiadrze?",
				vesselType: "bucket",
				visualNote: "Tata podlewa kwiaty z wiadra obok roweru.",
				options: ["5 litrów", "6 litrów", "7 litrów"],
				correctIndex: 0,
				hint: "Najpierw dodaj zużyte litry, potem odejmij je od 10 l.",
				explanation:
					"3 l + 2 l = 5 l zużytej wody. 10 l − 5 l = 5 l. W wiadrze zostało 5 litrów.",
			},
		],

		estimate_vol: [
			{
				id: "estv-1",
				prompt: "Ile płynu mieści łyżeczka syropu?",
				speechText:
					"Ile płynu mieści łyżeczka syropu? Wybierz najlepszą odpowiedź.",
				itemName: "Łyżeczka syropu",
				vesselType: "spoon",
				options: ["5 ml", "500 ml", "5 litrów"],
				correctIndex: 0,
				hint: "Łyżeczka to mała miarka, mniejsza niż szklanka.",
				explanation: "Łyżeczka mieści około 5 ml syropu.",
			},
			{
				id: "estv-2",
				prompt: "Ile soku mieści się w szklance?",
				speechText:
					"Ile soku mieści się w szklance? Wybierz najlepszą odpowiedź.",
				itemName: "Szklanka soku",
				vesselType: "glass",
				options: ["250 ml", "5 ml", "25 litrów"],
				correctIndex: 0,
				hint: "Szklanka to ćwierć litra.",
				explanation: "Szklanka mieści 250 ml soku, czyli ćwierć litra.",
			},
			{
				id: "estv-3",
				prompt: "Ile mleka jest w kartonie mleka?",
				speechText:
					"Ile mleka jest w kartonie mleka? Wybierz najlepszą odpowiedź.",
				itemName: "Karton mleka",
				vesselType: "carton",
				options: ["1 litr", "10 ml", "100 litrów"],
				correctIndex: 0,
				hint: "Karton mleka to zwykle jeden litr.",
				explanation: "W kartonie mleka jest 1 litr, czyli 1000 ml.",
			},
			{
				id: "estv-4",
				prompt: "Ile wody mieści konewka ogrodowa?",
				speechText:
					"Ile wody mieści konewka ogrodowa? Wybierz najlepszą odpowiedź.",
				itemName: "Konewka ogrodowa",
				vesselType: "wateringcan",
				options: ["5 litrów", "50 ml", "500 litrów"],
				correctIndex: 0,
				hint: "Konewka jest większa od butelki, ale mniejsza od wanny.",
				explanation: "Konewka ogrodowa mieści około 5 litrów wody.",
			},
			{
				id: "estv-5",
				prompt: "Ile wody mieści domowe akwarium?",
				speechText:
					"Ile wody mieści domowe akwarium? Wybierz najlepszą odpowiedź.",
				itemName: "Akwarium domowe",
				vesselType: "aquarium",
				options: ["40 litrów", "40 ml", "1 litr"],
				correctIndex: 0,
				hint: "Akwarium to duży zbiornik, większy niż wiadro.",
				explanation: "Domowe akwarium mieści około 40 litrów wody.",
			},
			{
				id: "estv-6",
				prompt: "Ile wody mieści wanna pełna wody?",
				speechText:
					"Ile wody mieści wanna pełna wody? Wybierz najlepszą odpowiedź.",
				itemName: "Wanna pełna wody",
				vesselType: "bathtub",
				options: ["150 litrów", "2 litry", "250 ml"],
				correctIndex: 0,
				hint: "Wanna to największe naczynie w domu.",
				explanation: "Wanna mieści około 150 litrów wody.",
			},
		],

		convert_len: [
			{
				id: "conv-1",
				prompt: "Ile milimetrów to 5 centymetrów?",
				speechText:
					"Ile milimetrów to pięć centymetrów? Wybierz właściwą liczbę.",
				leftText: "5 cm",
				rightUnit: "mm",
				options: ["5", "50", "500"],
				correctValue: "50",
				ruleText: "1 cm = 10 mm",
				hint: "Jeden centymetr to dziesięć milimetrów.",
				explanation: "5 × 10 = 50, więc 5 cm = 50 mm.",
			},
			{
				id: "conv-2",
				prompt: "Ile decymetrów to 30 centymetrów?",
				speechText:
					"Ile decymetrów to trzydzieści centymetrów? Wybierz właściwą liczbę.",
				leftText: "30 cm",
				rightUnit: "dm",
				options: ["3", "30", "300"],
				correctValue: "3",
				ruleText: "1 dm = 10 cm",
				hint: "Jeden decymetr to dziesięć centymetrów.",
				explanation: "30 : 10 = 3, więc 30 cm = 3 dm.",
			},
			{
				id: "conv-3",
				prompt: "Ile centymetrów to 2 metry?",
				speechText: "Ile centymetrów to dwa metry? Wybierz właściwą liczbę.",
				leftText: "2 m",
				rightUnit: "cm",
				options: ["20", "200", "2000"],
				correctValue: "200",
				ruleText: "1 m = 100 cm",
				hint: "Jeden metr to sto centymetrów.",
				explanation: "2 × 100 = 200, więc 2 m = 200 cm.",
			},
			{
				id: "conv-4",
				prompt: "Ile centymetrów to 4 decymetry?",
				speechText:
					"Ile centymetrów to cztery decymetry? Wybierz właściwą liczbę.",
				leftText: "4 dm",
				rightUnit: "cm",
				options: ["4", "40", "400"],
				correctValue: "40",
				ruleText: "1 dm = 10 cm",
				hint: "Jeden decymetr to dziesięć centymetrów.",
				explanation: "4 × 10 = 40, więc 4 dm = 40 cm.",
			},
		],

		compare_len: [
			{
				id: "cmpl-1",
				prompt: "Porównaj długości: 15 cm i 20 cm.",
				speechText:
					"Porównaj piętnaście centymetrów i dwadzieścia centymetrów.",
				leftText: "15 cm",
				rightText: "20 cm",
				answer: "<",
				hint: "Obie długości są w centymetrach, więc porównaj liczby.",
				explanation: "15 jest mniejsze od 20, dlatego 15 cm < 20 cm.",
			},
			{
				id: "cmpl-2",
				prompt: "Porównaj długości: 1 m i 100 cm.",
				speechText: "Porównaj jeden metr i sto centymetrów.",
				leftText: "1 m",
				rightText: "100 cm",
				answer: "=",
				hint: "Zamień metry na centymetry.",
				explanation: "1 m = 100 cm, więc obie długości są równe.",
			},
			{
				id: "cmpl-3",
				prompt: "Porównaj długości: 35 cm i 3 m.",
				speechText: "Porównaj trzydzieści pięć centymetrów i trzy metry.",
				leftText: "35 cm",
				rightText: "3 m",
				answer: "<",
				hint: "3 m to 300 cm.",
				explanation: "35 cm to mniej niż 300 cm, dlatego 35 cm < 3 m.",
			},
			{
				id: "cmpl-4",
				prompt: "Porównaj długości: 2 m i 200 cm.",
				speechText: "Porównaj dwa metry i dwieście centymetrów.",
				leftText: "2 m",
				rightText: "200 cm",
				answer: "=",
				hint: "2 m to 2 × 100 cm.",
				explanation: "2 m = 200 cm, więc obie długości są równe.",
			},
			{
				id: "cmpl-5",
				prompt: "Porównaj długości: 50 cm i 1 m.",
				speechText: "Porównaj pięćdziesiąt centymetrów i jeden metr.",
				leftText: "50 cm",
				rightText: "1 m",
				answer: "<",
				hint: "1 m to 100 cm.",
				explanation: "50 cm to mniej niż 100 cm, dlatego 50 cm < 1 m.",
			},
		],

		riddles_len: [
			{
				id: "ridl-1",
				title: "Który przedmiot jest najdłuższy?",
				prompt: "Który z przedmiotów jest najdłuższy?",
				speechText:
					"Który z przedmiotów jest najdłuższy: gumka, ołówek czy linijka?",
				scene: "compare_objects",
				isStarChallenge: false,
				options: ["A. Gumka", "B. Ołówek", "C. Linijka"],
				correctIndex: 2,
				hint: "Linijka ma zwykle 15–30 cm, a ołówek i gumka są krótsze.",
				explanation: "Linijka jest najdłuższa z tych trzech przedmiotów.",
			},
			{
				id: "ridl-2",
				title: "Odczytaj pomiar",
				prompt:
					"Przedmiot zaczyna się na linijce przy 2 cm, a kończy przy 9 cm. Jaką ma długość?",
				speechText:
					"Przedmiot zaczyna się na linijce przy dwóch centymetrach, a kończy przy dziewięciu centymetrach. Jaką ma długość?",
				scene: "ruler_measure",
				isStarChallenge: false,
				options: ["A. 9 cm", "B. 7 cm", "C. 11 cm"],
				correctIndex: 1,
				hint: "Odejmij początek od końca: 9 − 2.",
				explanation: "9 cm − 2 cm = 7 cm. Przedmiot ma 7 cm długości.",
			},
			{
				id: "ridl-3",
				title: "Kto ma dłuższą wstążkę?",
				prompt:
					"Ania ma wstążkę o długości 120 cm, a Kasia o długości 1 m 30 cm. Kto ma dłuższą wstążkę?",
				speechText:
					"Ania ma wstążkę o długości stu dwudziestu centymetrów, a Kasia o długości jednego metra i trzydziestu centymetrów. Kto ma dłuższą wstążkę?",
				scene: "ribbons",
				isStarChallenge: false,
				options: ["A. Ania", "B. Kasia", "C. Obie mają taką samą długość"],
				correctIndex: 1,
				hint: "Zamień 1 m 30 cm na centymetry.",
				explanation:
					"1 m 30 cm = 130 cm. 130 cm to więcej niż 120 cm, więc dłuższą wstążkę ma Kasia.",
			},
			{
				id: "ridl-4",
				title: "Zadanie tekstowe – wstążka",
				prompt:
					"Mama kupiła 3 metry wstążki. Do zapakowania prezentów wykorzystała 125 cm. Ile centymetrów wstążki jej zostało?",
				speechText:
					"Mama kupiła trzy metry wstążki. Do zapakowania prezentów wykorzystała sto dwadzieścia pięć centymetrów. Ile centymetrów wstążki jej zostało?",
				scene: "tape_cut",
				isStarChallenge: false,
				options: ["A. 175 cm", "B. 185 cm", "C. 275 cm"],
				correctIndex: 0,
				hint: "Najpierw zamień 3 m na centymetry.",
				explanation:
					"3 m = 300 cm. 300 cm − 125 cm = 175 cm. Zostało 175 cm wstążki.",
			},
			{
				id: "ridl-5",
				title: "Trasa Laury",
				prompt:
					"Odległość od domu Laury do placu zabaw wynosi 79 m, a od placu zabaw do sklepu 83 m. Jaką odległość pokonuje Laura idąc z domu do sklepu, a potem z powrotem na plac zabaw?",
				speechText:
					"Odległość od domu Laury do placu zabaw wynosi siedemdziesiąt dziewięć metrów, a od placu zabaw do sklepu osiemdziesiąt trzy metry. Jaką odległość pokonuje Laura idąc z domu do sklepu, a potem z powrotem na plac zabaw?",
				scene: "laura_map",
				isStarChallenge: false,
				options: ["162 m", "245 m", "241 m"],
				correctIndex: 1,
				hint: "Dom → sklep to 79 m + 83 m. Potem dodaj drogę ze sklepu na plac zabaw.",
				explanation:
					"79 m + 83 m = 162 m do sklepu. Powrót na plac zabaw to jeszcze 83 m. Razem 162 m + 83 m = 245 m.",
			},
			{
				id: "ridl-6",
				title: "Zadanie z gwiazdką (Wyzwanie!)",
				prompt:
					"Długość pierwszego sznurka wynosi 2 m 40 cm. Drugi sznurek jest o 65 cm krótszy. Ile wynosi długość drugiego sznurka?",
				speechText:
					"Długość pierwszego sznurka wynosi dwa metry i czterdzieści centymetrów. Drugi sznurek jest o sześćdziesiąt pięć centymetrów krótszy. Ile wynosi długość drugiego sznurka?",
				scene: "string_challenge",
				isStarChallenge: true,
				options: [
					"1 m 75 cm (175 cm)",
					"1 m 85 cm (185 cm)",
					"2 m 15 cm (215 cm)",
				],
				correctIndex: 0,
				hint: "Zamień 2 m 40 cm na centymetry, a potem odejmij 65 cm.",
				explanation:
					"2 m 40 cm = 240 cm. 240 cm − 65 cm = 175 cm, czyli 1 m 75 cm. Drugi sznurek ma 1 m 75 cm.",
			},
		],
	};

	window.AppData = {
		PRAISE_MESSAGES: PRAISE_MESSAGES,
		BADGES: BADGES,
		MODES: MODES,
		LAB_CONFIG: LAB_CONFIG,
		TASKS: TASKS,
	};
})();
