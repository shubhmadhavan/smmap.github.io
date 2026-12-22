// ["Name", "info; more info", "POINT (lon lat)"],   info may be "", and a row with no coordinates is a heading
var mapData = [
["Neelam River (trib of Jhelum), JK", "", ""],
["Kishanganga HE Project (JK)", "", "POINT (74.7519341 34.6486313)"],

["Jhelum River", "", ""],
["Uri Hydle Dam (JK)", "", "POINT (74.18118 34.14075)"],
["Mangla Dam Lake (POJK)", "", "POINT (73.6509807 33.2113568)"],

["Chenab River", "", ""],
["Salal Dam (JK)", "", "POINT (74.81118 33.14308)"],
["Baglihar Dam (JK)", "", "POINT (75.3511229 33.1545699)"],
["Ratle Dam (JK)", "", "POINT (75.785494 33.1756706)"],
["Dulhasti Dam (JK)", "", "POINT (75.798862 33.3685412)"],

["Ravi River", "", ""],
["Ranjit Sagar Dam (PJ-JK border)", "Ravi – Ranjit, Shah", "POINT (75.7659211 32.4596104)"],
["Shahpur Kandi Dam (PJ-JK border)", "", "POINT (75.6885592 32.3923972)"],

["Uhl River (trib of Beas), HP", "", ""],
["Shanan HE Project (HP)", "", "POINT (76.8612144 32.0024304)"],

["Beas River", "", ""],
["Pong Dam aka Maharana Pratap Sagar (HP)", "associated with man-made Ramsar site Pong Dam (HP); Also known as Maharana Pratap Sagar Dam (different from Rana Pratap Sagar dam in RS)", "POINT (76.0166561 31.9916099)"],

["Satluj River", "", ""],
["Gobind Sagar Reservoir (HP)", "Gobind Sagar is created by Bhakra Dam (HP); Despite its name, it is in Himachal Pradesh, not Punjab.", "POINT (76.4858919 31.4133005)"],
["Bhakra Dam (HP)", "", "POINT (76.451946 31.4164701)"],

["Tons River (HP-UK border)", "", ""],
["Kishau Dam (HP-UK border, proposed)", "", "POINT (77.70443333333334 30.749805555555557)"],
["Ichari Dam (HP-UK border)", "", "POINT (77.791111 30.613611)"],

["Yamuna River", "", ""],
["Lakhwar Dam (Dehradun, UK)", "", "POINT (77.948925 30.517983)"],
["Hathni Kund (Yamunanagar dis, HR)", "", "POINT (77.583337 30.3145471)"],

["Chambal River", "", ""],
["Jawahar Sagar Dam (RS)", "", "POINT (75.6789803 25.0410762)"],
["Rana-Pratap Sagar (RS)", "Named after Rana Pratap, Rajput ruler of Mewar (region east of Aravalis)", "POINT (75.5490475 24.7900733)"],
["Gandhi Sagar (MP)", "", "POINT (75.5143623 24.4536135)"],

["Banas River, RS", "", ""],
["Nandsamand Dam", "Banasmand & Banaspur (mnemonic); Nandsamand & Bisalpur Reservoir both lie on Banas River", "POINT (73.7747077 24.9274606)"],
["Bisalpur Reservoir (Tonk, RS)", "Banasmand & Banaspur (mnemonic); Nandsamand & Bisalpur Reservoir both lie on Banas River", "POINT (75.3737003 25.856263)"],

["RS", "", ""],
["Khari Dam", "", "POINT (74.2753209 25.705335)"],

["Sindh (trib of Yamuna)", "", ""],
["Madhikeda Reservoir", "Madhikeda or Atal Sagar Dam – Shivpuri dis and on Sindh River in MP", "POINT (77.8739264 25.5123334)"],

["Betwa", "", ""],
["Sukma Dugma Reservoir", "Sukma-Dugma (Jhansi, UP); Sukma-Dugma, Mata-Tila & Raj-Ghat are all on Bet-awa", "POINT (78.5342696 25.1792106)"],
["Mata Tila Dam Reservoir", "Mata Tila Dam (Lalitpur, UP) ; Sukma-Dugma, Mata-Tila & Raj-Ghat are all on Bet-awa", "POINT (78.3347613 25.0632176)"],
["Raj ghat Reservoir (UP-MP)", "Raj ghat is an Inter-State Dam – it is shared bw Lalitpur, UP & Ashoknagar, MP; ; Sukma-Dugma, Mata-Tila & Raj-Ghat are all on Bet-awa", "POINT (78.263272 24.681173)"],

["Virma (trib of Betwa)", "", ""],
["Swami Brahma Nand Dam (UP)", "Swami Brahma Nand Dam lies on Virma, a trib of Betwa River", "POINT (79.6823402 25.5498202)"],

["Dhasan (trib of Betwa)", "", ""],
["Sujara Band (MP)", "Sujara Dam lies on Dhasan River, a trib of Betwa", "POINT (79.1003199 24.630049)"],

["Bhagirathi", "", ""],
["Tehri Dam (UK)", "Tehri Dam is named after its district, Tehri Garhwal of UK", "POINT (78.4706599 30.4060548)"],

["Ganga River", "", ""],
["Narora Dam (UP)", "Narora Dam as well as Narora Atomic Power Plant are in Bulandshahr, UP", "POINT (78.39193 28.19817)"],

["Son", "", ""],
["Ban Sagar Lake (MP)", "Ban Sagar dam lies on Son River in district of Shahdol in MP", "POINT (81.1161596 24.1128556)"],

["Rihand (trib of Son)", "", ""],
["Govind Ballabh Pant Sagar/ Rihand Dam (UP)", "Govind Ballabh Pant Sagar is India's largest manmade lake; GBPS, aka Rihand Dam, is also the second largest water-reservoir in India, only behind MP's Indira Sagar", "POINT (82.8297062 24.10856)"],

["Mayurakshi (trib of Hooghly)", "", ""],
["Massanjore Dam (JH)", "", "POINT (87.284051 24.1557136)"],

["Damodar (trib of Hooghly), JH", "", ""],
["Tenughat Reservoir", "Tenughat reservoir is in Bokaro dis, JH & lies on Damodar River", "POINT (85.7973052 23.7297787)"],

["Barakar (trib of Damodar), JH", "", ""],
["Tilaiya Dam", "Tilaiya and Maithon Dams - both lie in JH and on Barakar River, a trib of Damodar", "POINT (85.5215529 24.3243035)"],
["Maithon Dam", "Tilaiya and Maithon Dams - both lie in JH and on Barakar River, a trib of Damodar", "POINT (86.8152079 23.8584476)"],

["Konar River", "", ""],
["Konar Dam (JH)", "Konar is a small tributary of Damodar River", "POINT (85.7516353 23.9444647)"],

["Swarnarekha River", "", ""],
["Getalsud Dam (JH)", "Getalsud (Swarnarekha River) not to be conf. w. Gersoppa (Shravathi River, KN); Getalsud, Hundru & Chandil all lie on Swarnarekha River", "POINT (85.5346714 23.4554267)"],
["Hundru Waterfall (JH)", "Getalsud, Hundru & Chandil all lie on Swarnarekha River", "POINT (85.6667986 23.4508392)"],
["Chandil Reservoir (JH)", "Getalsud, Hundru & Chandil all lie on Swarnarekha River", "POINT (86.0150167 23.0316844)"],

["Sankh River", "", ""],
["Mandira Dam (OD)", "", "POINT (84.6528506 22.2713869)"],

["Brahmani River", "", ""],
["Rengali Reservoir (OD)", "", "POINT (84.9589402 21.3471019)"],

["Mahanadi, CG", "", ""],
["Dudhwana Dam (CG)", "Dudhwana & Ganrel (both in JH) as well as Hirakud (OD) lie on Mahanadi River; Note that Ganrel (CG, Mahanadi) is not to be confused with Getalsud (Swarnarekha, JH), Gersoppa (Shravathi, KN)", "POINT (81.7745703 20.3086306)"],
["Ganrel Reservoir (CG)", "", "POINT (81.5384444 20.5918119)"],

["Hirakud Dam (OD)", "", "POINT (83.7749867 21.6236917)"],

["Pairi River", "", ""],
["Saundur Dam", "", "POINT (82.1029349 20.2221791)"],

["CG", "", ""],
["Balar Reservoir", "", "POINT (82.498539 21.5236469)"],

["Jonk River", "", ""],
["Patora Dam (OD)", "Patora Dam lies on Jonk River", "POINT (82.4557589 20.7162745)"],

["Hasdeo", "", ""],
["Hasdeo Reservoir (CG)", "", "POINT (82.6507276 22.6670588)"],

["Godavari", "", ""],
["Gangapur Bandh Sagar (MH)", "", "POINT (73.6638592 20.0303617)"],
["Nath Sagar (MH)", "", "POINT (75.2681086 19.5028712)"],
["Sriram Sagar Dam (TG)", "", "POINT (78.2050213 18.9969425)"],

["Pravar (trib of Godavari)", "", ""],
["Nilwande Dam", "Upper Pravara Dam", "POINT (73.9014 19.54617)"],

["Purna (trib of Godavari)", "", ""],
["Khadakpurna Dam (MH)", "", "POINT (76.1156826 20.1145641)"],
["Yeldari Dam (MH)", "", "POINT (76.7163362 19.76659)"],

["Pench (trib of Wainganga, itself trib of Godavari)", "", ""],
["Totladoh Dam (MH)", "", "POINT (79.2317032 21.5790799)"],

["Indravati", "", ""],
["Indravati Power Station (OD)", "", "POINT (82.8420304 19.2889818)"],

["Silleru", "", ""],
["Jolaput Reservoir (OD)", "", "POINT (82.5572162 18.4418563)"],
["Balimela Reservoir (OD)", "", "POINT (82.2087787 18.2477451)"],

["Krishna", "", ""],
["Almatti Reservoir (KN)", "aka Lal Bahadur Shastri Dam", "POINT (75.9055695 16.3684643)"],
["Jurala Dam (TG)", "", "POINT (77.6969432 16.3257043)"],
["Srisailam Sagar (TG-AP border)", "", "POINT (78.8877078 16.0908526)"],
["Nagarjuna Sagar (TG-AP border)", "", "POINT (79.2531772 16.5533433)"],
["Pulichintala Dam (AP)", "", "POINT (80.0621581 16.7706243)"],

["Bhima (trib of Krishna)", "", ""],
["Ujani Dam (Solapur, MH)", "", "POINT (75.0961549 18.1364287)"],

["Koyna (right trib of Krishna River)", "", ""],
["Koyna Dam (MH)", "", "POINT (73.7513i597 17.402477)"],

["Ghatprabha River", "", ""],
["Phatakwadi Lake (MH)", "", "POINT (74.0626456 15.9412602)"],
["Hidkal Dam (KN)", "", "POINT (74.642605 16.1462048)"],

["Bhadra (trib of Tungabhadra)", "", ""],
["Bhadra Res", "", "POINT (75.6301533 13.6990153)"],

["Musi", "", ""],
["Osman Sagar (TG)", "", "POINT (78.2973917 17.3813991)"],
["Himayat Sagar (TG)", "", "POINT (78.3607855 17.3295125)"],
["Hussain Sagar (TG)", "", "POINT (78.478319 17.4255822)"],

["Penna", "", ""],
["Gandikota Dam (AP)", "", "POINT (78.2862866 14.8149269)"],
["Somasila Dam (AP)", "", "POINT (79.3098662 14.4958905)"],
["Kanigiri Res (AP)", "Kanigiri Reservoir receives water from Sangam Barrage on Penna River", "POINT (79.8430506 14.595211)"],

["AP", "", ""],
["Kandaleru Reservoir", "", "POINT (79.5940544 14.347401)"],

["Ponnaiyar", "", ""],
["Krishnagiri Dam (Krishnagiri, TN)", "Ponnaiyar river passes through Krishnagiri dis", "POINT (78.1696715 12.4973078)"],

["Kaveri", "", ""],
["Krishnaraja Sagara Res (KN)", "", "POINT (76.4967919 12.457095)"],
["Mekedatu Dam (KN)", "", "POINT (77.4458151 12.2576017)"],

["Mettur Dam Stanley Res (TN)", "", "POINT (77.8334992 11.9024462)"],

["Hemavati", "", ""],
["Gorur Hemavati Res (KN)", "", "POINT (76.0365749 12.8206986)"],

["TN", "", ""],
["Pykara Lake", "", "POINT (76.5899997 11.4370536)"],

["Bhavani (trib of Krishna)", "", ""],
["Bhavani Sagar Res", "", "POINT (77.0787219 11.4690605)"],

["Nayyali", "", ""],
["Singanallur", "", "POINT (77.0219106 10.9880618)"],

["Kodaganar", "", ""],
["Alagapuri Dam (TN)", "", "POINT (77.9690203 10.584302)"],

["Thamarabarani, TN", "", ""],
["Karayar Dam", "", "POINT (77.310444 8.651334)"],
["Papanasam Lower", "", "POINT (77.3590017 8.6920237)"],

["WEST-FLOWING RIVERS", "", ""],
["Narmada", "", ""],
["Bargi Dam Reservoir", "", "POINT (79.9868265 22.8425525)"],
["Dhuandhar Waterfall", "", "POINT (79.8075411 23.1262738)"],
["Indira Sagar Dam/ Res", "", "POINT (76.6374354 22.2347231)"],

["Sardar Sarovar Dam", "", "POINT (73.743 21.83472)"],

["Tawa (trib of Narmada)", "", ""],
["Tawa Reservoir", "", "POINT (77.9394447 22.4518184)"],

["Tapi", "", ""],
["Ukai Dam/ Vallabh Sagar Dam", "", "POINT (73.684033 21.2540737)"],

["Mandovi", "", ""],
["Carambolim Lake", "", "POINT (73.9278993 15.4887842)"],

["Zuari", "", ""],
["Salaulim Dam", "", "POINT (74.1776131 15.197038)"],

["Kalindi", "", ""],
["Supa Dam Res (KN)", "", "POINT (74.4878124 15.2667415)"],
["Bommanahali Res (KN)", "", "POINT (74.7029042 15.1978392)"],
["Tattihalla Dam (KN)", "", "POINT (74.7890131 15.1279931)"],

["Shravathi", "", ""],
["Gersoppa Res (KN)", "Linganamakki Dam, MG HE Plant & Gersoppa Reservoir – all lie on Shravathi River", "POINT (74.700503 14.2615121)"],
["MG HE Plant (KN)", "Linganamakki Dam, MG HE Plant & Gersoppa Reservoir – all lie on Shravathi River", "POINT (74.7976709 14.2280797)"],
["Linganamakki Dam (KN)", "Linganamakki Dam, MG HE Plant & Gersoppa Reservoir – all lie on Shravathi River", "POINT (74.8456054 14.1764253)"],

["Bharatphuza", "", ""],
["Thoomurthy Dam (TN)", "", "POINT (77.1575358 10.4837169)"],
["Vankalakayam Dam (KL)", "", "POINT (76.8273807 10.6629249)"],

["Uppar (trib of Bharatphuza)", "", ""],
["Aliyar Dam (TN)", "", "POINT (76.9671864 10.4823747)"],

["Gayathri", "", ""],
["Meenkara Dam (KL)", "", "POINT (76.8022488 10.609581)"],

["Periyar", "", ""],
["Idukki Dam (KL)", "", "POINT (76.9772021 9.8429427)"],
["Mullaperiyar Dam (KL)", "", "POINT (77.1491414 9.525965)"],

["Chalakudy (trib of Periyar)", "", ""],
["Shoyalar Res", "", "POINT (76.7686944 10.3116351)"],

["Pamba", "", ""],
["Sabarigiri/ Pamba Dam", "on Pamba River, KL", "POINT (77.159800 9.390600)"],

["Kalladar", "", ""],
["Kallara Meenmutty WF", "despite its name, its NOT on Kallada River – it is on Vamanapuram River", "POINT (77.0857212 8.9470509)"],

["Teesta", "", ""],
["Chungthang Dam", "", "POINT (88.6537239 27.5987441)"],

["Umiam", "", ""],
["Umiam/ Barapani Lake", "locally k.a Dam Sait", "POINT (91.8928297 25.6654174)"],
];
