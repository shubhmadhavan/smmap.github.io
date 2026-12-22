// ["Name", "info; more info", "POINT (lon lat)"],   info may be "", and a row with no coordinates is a heading
var mapData = [
["Tiger reserves in India are notified by State Governments based on the advice and approval of NTCA", "", ""],
["NTCA (Sec 38L of WPA, 1972. Min in charge of MoEFCC as Chairperson) – Project Tiger (Centrally Sponsored Scheme), approve Tiger Conservation Plan of States, Tiger Reserves norms & approval", "", ""],

["UK", "", ""],
["Rajaji NP-TR (UK)", "Rajaji NP-TR – River Ganga flows through it", "POINT (78.1945701 29.9759805)"],
["Jim Corbett NP-TR (UK)", "Jim Corbett NP-TR – River Ramganga flows through it", "POINT (78.7746603 29.5300138)"],

["UP", "", ""],
["Amangarh (New Jim Corbett) (UP)", "", "POINT (78.83966 29.38012)"],
["Pilibhit TR", "Pilibhit TR – Sarada & Khakra rivers flow through Pilibhit", "POINT (80.0459001 28.722237)"],
["Dudhwa NP-TR (UP)", "Dudhwa NP – Mohana and the Suheli (tributaries of Ghaghara) flow through it; Katarniaghat WLS – Geruwa River flows through it; Kishanpur Wildlife Sanctuary – Sarda River forms its border", "POINT (80.6464716 28.4911815)"],
["Ranipur TR (UP)", "Ranipur TR (UP) – Chitrakoot dis, UP", "POINT (81.1265515 24.9694334)"],

["RS", "", ""],
["Sariska NP-TR", "", "POINT (76.4389167 27.3104429)"],
["Karauli-Dholpur TR", "", "POINT (77.28648 26.50714)"],
["Ranthambore NP-TR", "", "POINT (76.5025742 26.0173274)"],
["Ramgarh Visdhari TR", "", "POINT (75.6656732 25.4936146)"],
["Mukundra NP-TR", "", "POINT (75.6744012 24.9659242)"],

["MP", "", ""],
["Panna NP-TR (MP)", "", "POINT (79.9416518 24.5904659)"],
["Veerangana Durgavati TR", "Veerangana Durgavati TR (Sagar & Damoh dis, MP) – Named after Rani Durgavati & her sacrifice d. Mughal invastion of Gondwana. ICGS Rani Durgavati is also named after her.", "POINT (79.0654949 23.6398907)"],
["Bandhavgarh NP-TR (MP)", "Bandhavgarh NP-TR – Charanganga River, trib of Son, flows through it", "POINT (81.0230149 23.7251695)"],
["Sanjay Dubhri NP-TR (MP)", "", "POINT (82.0625052 23.8678276)"],
["Ratapani TR", "Ratapani TR (Raisen, MP) – do NOT confuse with Ranipur (UP)", "POINT (77.72229 22.91776)"],
["Satpura NP-TR (MP)", "Satpura NP. Denwa River (trib of Tawa) flows through Satpura & Bori; Bori WLS, Satpura NP, Pachmari Sanctuary together form Pachmarhi Biosphere Reserve.", "POINT (78.3650283 22.5777284)"],
["Bori WLS-TR", "Bori WLS-TR – Tawa River forms its Western boundary; Denwa River (trib of Tawa) flows through Satpura & Bori; Bori WLS, Satpura NP, Pachmari Sanctuary together form Pachmarhi Biosphere Reserve.", "POINT (78.08 22.403)"],
["Kanha NP-TR (MP)", "Kanha NP – Banjar River (trib of Narmada) on West & Halon River on East", "POINT (80.6608852 22.1457849)"],
["Indira Priyadarshini Pench NP-TR (MP-MH)", "", "POINT (79.2938428 21.7473031)"],

["BR", "", ""],
["Valmiki NP-TR (BR)", "", "POINT (84.1215416 27.3824285)"],

["JH", "", ""],
["Palamu TR (JH)", "", "POINT (84.2352722 23.6849645)"],

["WB", "", ""],
["Buxa NP-TR (WB)", "", "POINT (89.5483371 26.6473355)"],
["Sundarbans NP-TR", "", "POINT (88.8839543 21.8095594)"],

["AS", "", ""],
["Manas NP-TR-WLS-ER (AS)", "", "POINT (91.0011499 26.6594075)"],
["Orang NP-TR", "", "POINT (92.3004053 26.5747701)"],
["Nameri NP-TR (AS)", "River Kameng or Jia Bhoreli flows through Nameri NP-TR (AS) and Pakke NP-TR(AR); lies opposite to Pakke NP-TR (AR)", "POINT (92.8474436 26.9727381)"],
["Kaziranga NP-TR (AS)", "", "POINT (93.3565552 26.6779639)"],

["AR", "", ""],
["Pakke NP-TR", "River Kameng or Jia Bhoreli flows through Nameri NP-TR (AS) and Pakke NP-TR(AR); lies opposite to Pakke NP-TR (AR)", "POINT (92.8130437 27.137566)"],
["Kamlang NP-TR", "River Kamlang (trib of Lohit river) flows through Kamlang NP-TR; So, it is in Lohit district, AR but the Lohit river itself doesn't flow through it.", "POINT (96.1771703 27.9128159)"],
["Namdapha NP-TR", "Namdapha NP-TR in Changlang dis, AR; Noadihang river flows through it.", "POINT (96.5179431 27.4384506)"],

["TR", "", ""],
["Dampa TR-WLS (TR)", "", "POINT (92.4179725 23.5034329)"],

["OD", "", ""],
["Similipal NP-TR", "", "POINT (86.3141099 21.6100333)"],
["Satkosia TR (OD)", "", "POINT (84.7189111 20.4903776)"],

["CG", "", ""],
["Guru Ghasidas–Tamor Pingla TR", "", "POINT (82.5079032 23.5196013)"],
["Achanakmar TR (CG)", "", "POINT (81.78125 22.46939)"],
["Udanti-Sitanadi Tiger Reserve", "", "POINT (82.3702767 20.1203252)"],
["Indravati NP-TR (CG)", "", "POINT (81.0312989 19.2058944)"],

["MH", "", ""],
["Melghat TR (MH)", "", "POINT (77.1485163 21.4060416)"],
["Navegaon-Nagzira NP-TR", "", "POINT (80.1673423 20.9824197)"],
["Tadoba Andheri NP-TR", "", "POINT (79.3349097 20.3332099)"],
["Sahyadri TR", "", "POINT (73.8093113 17.4862194)"],

["TG", "", ""],
["Kawal TR (TG)", "", "POINT (78.998973 19.118895)"],
["Amrabad TR (TG)", "", "POINT (78.7216189 16.2677414)"],

["AP", "", ""],
["Nagarjuna Sagar-Srisailam TR (AP)", "", "POINT (78.7720506 15.6551708)"],

["KN", "", ""],
["Kali NP-TR (Anshi NP) (KN)", "", "POINT (74.417262 15.0264295)"],
["Bhadra TR (KN)", "", "POINT (75.6234448 13.6687344)"],
["Nagarhole NP-TR (KN)", "", "POINT (76.1510815 12.0734366)"],
["Biligiri Ranganatha Temple (BRT) WLS-TR (KN)", "", "POINT (77.0539865 11.9510929)"],
["Bandipur NP-TR (KN)", "", "POINT (76.461998 11.790289)"],

["TN", "", ""],
["Mudumalai NP-TR (TN)", "", "POINT (76.5199016 11.5871757)"],
["Sathyamangalam TR (TN)", "", "POINT (77.2321621 11.641345)"],
["Anaimalai/ Indira Gandhi NP-TR (TN)", "", "POINT (77.1244534 10.4260237)"],
["Srivilliputhur-Megamalai TR (SMTR)", "", "POINT (77.4321073 9.5904449)"],
["Kalakkad Mundanthurai TR (TN)", "", "POINT (77.3094674 8.68834)"],

["KL", "", ""],
["Parambikulam TR", "", "POINT (76.8135893 10.44384)"],
["Periyar NP-TR", "", "POINT (77.2247404 9.5027828)"],
];

/* 
["Nallamala TR (AP)", "", ""],

*/
