// ["Name", "info; more info", "POINT (lon lat)"],   info may be "", and a row with no coordinates is a heading
var mapData = [
["Lakes", "", ""],
["Largest Lake, Largest Endorheic Lake & Largest Saline in the world – Caspian Sea", "", ""],
["Largest Freshwater (volume), Oldest Freshwater & Deepest Lake in the World – Lake Baikal", "", ""],
["Largest Freshwater lake by area – Lake Superior", "", ""],
["Lowest exposed land point on Earth – Dead Sea", "", ""],
["Highest Navigablke Lake – Lake Titicaca", "", ""],
["Largest Lake in India (brackish) – Lake Baikal", "", ""],
["Largest FW lake in India – Wular Lake", "", ""],

["Note – ⚠ means the lake is at rick of ⚠", "", ""],
["NA", "", ""],
["Lake Winnipeg", "", "POINT (-98.125139 53.0097973)"],
["Lake Superior", "Note that Superior is connected to Huron & not Michigan", "POINT (-88.0481856 47.9608975)"],
["Lake Huron", "", "POINT (-82.3439898 44.9113631)"],
["Lake Michigan", "", "POINT (-86.9307818 44.6462167)"],

["Lake Erie", "", "POINT (-81.1519732 42.2051575)"],
["Lake Ontario", "Lake Ontario is connected to St Lawrence River, which forms part of the St Lawrence Waterway", "POINT (-77.9631915 43.6331254)"],

["Lake Mead (USA) ⚠", "", "POINT (-114.4144415 36.1435231)"],
["Salton Sea (USA) ⚠", "", "POINT (-115.8434122 33.3286185)"],
["Tulare Lake (USA) ⚠", "", "POINT (-119.8315867 36.1795408)"],
["Pyramid Lake (USA) ⚠", "", "POINT (-118.7751843 34.6548333)"],
["Lake Cuitzeo (Mexico) ⚠", "", "POINT (-101.1051259 19.9218463)"],
["Lake Chapala or Lago de Chapala (Mexico) ⚠", "", "POINT (-103.0126523 20.2473245)"],

["SA", "", ""],
["Lake Poopó (Bolivia) ⚠", "", "POINT (-67.0464591 -18.7942434)"],
["Uyuni (Bolivia) – Lithium", "", "POINT (-66.8215967 -20.4618174)"],

["Salar de Atacama (Chile) – Lithium", "", "POINT (-68.25 -23.5)"],

["Olaroz (Argentina) – Lithium, Salt Pan", "", "POINT (-66.8667236 -23.3666134)"],
["Salar del Hombre Muerto (Argentina) – Salt Lake", "", "POINT (-67.0697532 -25.3493635)"],
["Tonle Sap (Cambodia)", "", "POINT (104.1125925 12.9011218)"],

["Af", "", ""],
["Lake Faguibine (Mali) ⚠", "", "POINT (-3.9674371 16.756252)"],

["Lake Turkana (Kenya, Ethiopia)", "", "POINT (36.1176316 4.2186308)"],

["Lake Albert (DRC, Uganda)", "", "POINT (30.7994734 1.6449296)"],

["Lake George", "Lake George is located entirely in Uganda; The Equator bisects Lake George and then passes through the northern part of Lake Victoria", "POINT (30.2128764 0)"],

["Lake Edward", "Lake Edward lies in DRC, Uganda; Equator goes NORTH of it and does NOT pass through Edward", "POINT (29.5928764 -0.3516073)"],

["Lake Kivu (DRC, Rwanda)", "", "POINT (29.2007631 -1.9474015)"],
["Lake Victoria", "Lake Victoria – Equator passes through Northern part of Lake Victoria; Uganda, Kenya, Tanzania lie are the countries around Lake Victoria; While Equator passes through Uganda & Kenya, it does NOT pass through Tanzania; The Serengeti NP of Tanzania is just a east to Lake Victoria", "POLYGON (POLYGON ((33.2293058 -2.0714353, 34.1301847 -0.9182829, 34.0642668 -0.7425202, 34.2180754 -0.4788636, 34.5147062 -0.4788636, 34.4707609 -0.3360449, 34.8223234 -0.3580172, 34.8003508 -0.1712517, 34.6795011 -0.0833613, 34.371884 -0.2042105, 34.240048 -0.3360449, 33.8884855 0.1583377, 33.4710051 0.3011588, 33.2512785 0.3890478, 33.0425383 0.1473514, 32.7349211 -0.006457, 32.5371672 0.257214, 31.9219328 -0.1163202, 32.2075773 -0.2811141, 32.2405363 -0.4459056, 31.9219328 -0.4459056, 31.6692472 -0.8084321, 31.8230558 -1.1160056, 31.7351652 -1.7969339, 31.6362883 -2.159266, 31.6802336 -2.4666322, 31.8340422 -2.2910025, 31.8010832 -2.7410066, 31.9988371 -2.6532133, 32.1856047 -2.30198, 32.4382902 -2.4446798, 32.7678801 -2.4885843, 32.9216886 -2.8397663, 32.9216886 -2.4117504, 33.1304289 -2.4007737, 33.3281828 -2.5215118, 33.5479094 -2.4117504, 33.7896086 -2.2470917, 33.7456633 -2.0275181, 33.569882 -2.159266, 33.2293058 -2.0714353))"],

["Lake Tanganyika (DRC, Brundi, Tanzania, Zambia)", "", "POINT (29.5755002 -6.0671816)"],

["Lake Mweru", "", "POINT (28.6787032 -8.9244306)"],
["Lake Rukwa", "", "POINT (32.2197363 -7.9128951)"],
["Lake Malawi – Tanzania, Malawi, Mozambique", "", "POINT (34.5712598 -11.572876)"],

["Lake Kariba (Zambia, Zimbabwe)", "", "POINT (27.8474978 -17.0454829)"],
["Nwetwe Pan (Botswana) – Lithium", "", "POINT (25.1987906 -20.6251762)"],
["Sua Pan (Botswana) – Lithium", "", "POINT (25.9609671 -20.8139933)"],

["Asia", "", ""],
["Dead Sea (Israel, Jordan, Palestine) ⚠", "", "POINT (35.4731895 31.5590287)"],
["Lake Urmia (Iran) ⚠", "", "POINT (45.3943312 37.6822019)"],

["Lake Hamun (Iran-Afghan border) – Dried", "", "POINT (61.3932787 30.4863025)"],

["Lake Shalkar (Kazakhstan) ⚠", "", "POINT (51.6916504 50.5706241)"],
["Aral Sea (Kazakh, Uzbek border) ⚠", "", "POINT (59.6134113 45.3963063)"],
["Lake Balkhash (Kazakhstan)", "", "POINT (74.7799019 46.5619638)"],

["Lake Chany (Russia) ⚠", "", "POINT (77.666667 54.833333)"],

["Aibihu or Lake Ebinur (China) ⚠", "", "POINT (83.009118 44.8982655)"],
["Luobupo or Lop Nur (China) ⚠, later in NCM", "", "POINT (90.285688 40.32028)"],
["Poyang Lake (CHN) ⚠", "", "POINT (116.1832068 29.1451148)"],

["Aus", "", ""],
["Lake Hindmarsh (Australia) ⚠", "", "POINT (141.9156992 -36.0548115)"],
["Yarli or Lake Albert (South Australia)", "", "POINT (139.3001 -35.6188299)"],
];
