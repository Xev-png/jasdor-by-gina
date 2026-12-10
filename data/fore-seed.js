// Complete Fore Coffee Catalog (79 items across 13 categories) & Nationwide Outlets for Jasdor by Gina

const IMG_BASE = "https://biluwstorey.jasdor.page/api/store/brand-images/fore/";

const FORE_CATEGORIES = [
  { key: "cheesy-blast", name: "Cheesy Blast" },
  { key: "favorite-choice", name: "Favorite Choice" },
  { key: "fore-signature", name: "Fore Signature" },
  { key: "coffee", name: "Coffee" },
  { key: "americano-series", name: "Americano Series" },
  { key: "non-coffee", name: "Non Coffee" },
  { key: "fore-junior", name: "Fore Junior" },
  { key: "foreveryone-1l", name: "FOREveryone 1L" },
  { key: "fore-deli", name: "Fore Deli" },
  { key: "ice-blended", name: "Ice Blended" },
  { key: "refresher", name: "Refresher" },
  { key: "tea", name: "Tea" },
  { key: "others", name: "Others" }
];

const FORE_PRODUCTS = [
  // 1. Cheesy Blast (2)
  {
    id: "fore-2716", code: "2716", category: "cheesy-blast",
    name: "Berry Choco Cheese", price: 28000, origPrice: 33000, badge: "Menu baru",
    profile: "non-coffee-iced",
    description: "Kombinasi cokelat pekat dengan sentuhan bluberi segar yang menyatu bersama krim keju gurih dan taburan cokelat granul.",
    remoteImage: IMG_BASE + "f95d15da97595c531fbd10b2fb11cd35.jpg",
    tone: "berry"
  },
  {
    id: "fore-2714", code: "2714", category: "cheesy-blast",
    name: "Cheese Macchiato", price: 26500, origPrice: 31000, badge: "Favorit keju",
    profile: "coffee-iced",
    description: "Perpaduan kopi susu lembut dengan lapisan krim keju gurih di atasnya serta taburan gula aren karamel.",
    remoteImage: IMG_BASE + "b0e4b85a512dfc5a929015adeaeb3b6b.jpg",
    tone: "cheese"
  },

  // 2. Favorite Choice (3)
  {
    id: "fore-2568", code: "2568", category: "favorite-choice",
    name: "Salted Spanish Latte", price: 23000, origPrice: 27000, badge: "Paling laris",
    profile: "coffee-milk",
    description: "Kopi susu bergaya Spanyol dengan sentuhan gurih manis yang seimbang dan tekstur ekstra lembut di tiap tegukan.",
    remoteImage: IMG_BASE + "53ff4635c40d2a7913cfd88bd9b846b5.jpg",
    tone: "caramel"
  },
  {
    id: "fore-2305", code: "2305", category: "favorite-choice",
    name: "Sunrise Mont-Black", price: 25000, origPrice: 29000, badge: "",
    profile: "americano-iced",
    description: "Espresso hitam dingin dengan kesegaran jeruk sitrus cerah dan mahkota krim lembut di bagian atas.",
    remoteImage: IMG_BASE + "2527438d6a8db3377eabbe1dd57e73fb.jpg",
    tone: "citrus"
  },
  {
    id: "fore-1939", code: "1939", category: "favorite-choice",
    name: "Starrycano", price: 25000, origPrice: 29000, badge: "",
    profile: "americano-iced",
    description: "Kopi Americano berkarakter tegas dipadukan sari buah belimbing dan apel manis segar.",
    remoteImage: IMG_BASE + "4fdfa4b4b2854b472f5dcb24d9cbee3a.jpg",
    tone: "citrus"
  },

  // 3. Fore Signature (5)
  {
    id: "fore-1878", code: "1878", category: "fore-signature",
    name: "Kopi Dari Tani", price: 21500, origPrice: 25000, badge: "Khas Fore",
    profile: "coffee-milk",
    description: "Racikan espresso biji kopi pilihan petani Nusantara yang berpadu hangat dengan gula aren asli.",
    remoteImage: IMG_BASE + "547e85bdb457cce6691d5e178909e7eb.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1002", code: "1002", category: "fore-signature",
    name: "Butterscotch Sea Salt Latte", price: 27500, origPrice: 33000, badge: "Paling laris",
    profile: "coffee-iced",
    description: "Paduan butterscotch panggang yang harum dengan espresso lembut dan topping sea salt cream gurih.",
    remoteImage: IMG_BASE + "023d5267834b9c10e3dfd078f8a841ee.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1003", code: "1003", category: "fore-signature",
    name: "Buttercream Latte", price: 27500, origPrice: 33000, badge: "Khas Fore",
    profile: "coffee-iced",
    description: "Kopi susu nikmat dengan lapisan krim mentega manis gurih di atas espresso pilihan.",
    remoteImage: IMG_BASE + "bff04f57d291830500e0b2691307de70.jpg",
    tone: "cheese"
  },
  {
    id: "fore-1004", code: "1004", category: "fore-signature",
    name: "Aren Latte", price: 24500, origPrice: 29000, badge: "Favorit",
    profile: "coffee-milk",
    description: "Rasa klasik espresso Arabika Indonesia yang menyatu mulus bersama susu segar dan gula aren murni.",
    remoteImage: IMG_BASE + "36ae79253a3010c49960fe0e5748c430.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1005", code: "1005", category: "fore-signature",
    name: "Pandan Latte", price: 24500, origPrice: 29000, badge: "Khas Fore",
    profile: "coffee-milk",
    description: "Kopi susu lembut dengan aroma daun pandan alami yang wangi dan manis pas.",
    remoteImage: IMG_BASE + "c2b4368adf99d11e8c70a575fb476774.jpg",
    tone: "matcha"
  },

  // 4. Coffee (10)
  {
    id: "fore-1101", code: "1101", category: "coffee",
    name: "Dirty Matchapresso", price: 26000, origPrice: 31000, badge: "",
    profile: "coffee-iced",
    description: "Pertemuan matcha Jepang pekat, susu dingin segar, dan siraman shot espresso hangat di atasnya.",
    remoteImage: IMG_BASE + "80612e35042e797e594c9813a8a88b83.jpg",
    tone: "matcha"
  },
  {
    id: "fore-1102", code: "1102", category: "coffee",
    name: "Malty Latte", price: 23000, origPrice: 27000, badge: "",
    profile: "coffee-iced",
    description: "Kopi susu dingin dengan cita rasa gandum malt yang kaya, nostalgia, dan creamy.",
    remoteImage: IMG_BASE + "01120241c253a5542435dc5433bbeddc.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1103", code: "1103", category: "coffee",
    name: "Bumi Latte", price: 22000, origPrice: 25000, badge: "Hemat",
    profile: "coffee-iced",
    description: "Perpaduan kopi susu lembut dengan sentuhan karamel gurih yang ringan diminum kapan saja.",
    remoteImage: IMG_BASE + "27b0dce40dec44e03d5455a6a098ea03.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1104", code: "1104", category: "coffee",
    name: "Cappuccino", price: 24500, origPrice: 29000, badge: "",
    profile: "coffee-milk",
    description: "Espresso klasik Arabika dengan busa susu tebal yang halus dan aroma kopi seimbang.",
    remoteImage: IMG_BASE + "2d500ae3660625a6ac27266981b1014c.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1105", code: "1105", category: "coffee",
    name: "Double Iced Shaken Latte", price: 27500, origPrice: 33000, badge: "Kopi kuat",
    profile: "coffee-iced",
    description: "Dua shot espresso pilihan dikocok cepat bersama es batu dan susu segar menghasilkan buih lembut.",
    remoteImage: IMG_BASE + "0849fe02d4c3a902207d3551f92d8e6d.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1106", code: "1106", category: "coffee",
    name: "Café Latte", price: 24500, origPrice: 29000, badge: "",
    profile: "coffee-milk",
    description: "Paduan klasik satu bagian espresso penuh karakter dengan susu segar lembut tanpa pemanis berlebih.",
    remoteImage: IMG_BASE + "ca7220a44ea9d561525a003e89742e2b.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1107", code: "1107", category: "coffee",
    name: "Nutty Oat Latte", price: 32000, origPrice: 39000, badge: "Susu oat",
    profile: "coffee-milk",
    description: "Espresso kaya rasa berpadu susu gandum oat nabati dengan aroma kacang hazelnut panggang.",
    remoteImage: IMG_BASE + "a3f0e3716d10b4a34d53ddbbe9a0398c.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1108", code: "1108", category: "coffee",
    name: "Buttercream Tiramisu Latte", price: 28000, origPrice: 34000, badge: "",
    profile: "coffee-iced",
    description: "Sensasi dessert tiramisu Italia dalam segelas kopi susu dingin berlapis buttercream lembut.",
    remoteImage: IMG_BASE + "eda74e53a56ba70de3a22dd50296a19c.jpg",
    tone: "choco"
  },
  {
    id: "fore-1109", code: "1109", category: "coffee",
    name: "Espresso", price: 18500, origPrice: 21000, badge: "",
    profile: "espresso-only",
    description: "Ekstraksi murni biji kopi Arabika pilihan dengan crema keemasan dan rasa kopi utuh.",
    remoteImage: IMG_BASE + "b4983e0dbb96779c0c81803bc31adf3f.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1110", code: "1110", category: "coffee",
    name: "Caramel Praline Macchiato", price: 28000, origPrice: 34000, badge: "Favorit",
    profile: "coffee-milk",
    description: "Latte berlapis saus karamel dan aroma kacang praline manis gurih yang memanjakan lidah.",
    remoteImage: IMG_BASE + "5bd9b1321228340c19b4af82e05c7558.jpg",
    tone: "caramel"
  },

  // 5. Americano Series (4)
  {
    id: "fore-1201", code: "1201", category: "americano-series",
    name: "Americano", price: 20000, origPrice: 23000, badge: "Rendah kalori",
    profile: "americano",
    description: "Shot espresso Arabika bersih disajikan dengan air murni, segar dinikmati dingin maupun panas.",
    remoteImage: IMG_BASE + "aee73a048c1abd66ed9ad037b5c4edbf.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1202", code: "1202", category: "americano-series",
    name: "Manuka Americano", price: 24500, origPrice: 29000, badge: "",
    profile: "americano",
    description: "Kopi hitam Americano lembut dengan manis alami madu Manuka yang harum menenangkan.",
    remoteImage: IMG_BASE + "082df1f04cc213d036a88b8f45b9b530.jpg",
    tone: "citrus"
  },
  {
    id: "fore-1203", code: "1203", category: "americano-series",
    name: "Triple Peach Americano", price: 24500, origPrice: 29000, badge: "Segar",
    profile: "americano-iced",
    description: "Perpaduan tiga karakter buah persik manis harum dengan espresso dingin yang menyegarkan.",
    remoteImage: IMG_BASE + "fdce90dfcc07256dea24c6d674702d6f.jpg",
    tone: "citrus"
  },
  {
    id: "fore-1204", code: "1204", category: "americano-series",
    name: "Berry Manuka Americano", price: 26000, origPrice: 31000, badge: "",
    profile: "americano-iced",
    description: "Kesegaran buah beri merah berpadu madu Manuka dan shot espresso dingin penuh energi.",
    remoteImage: IMG_BASE + "07a4f6f94b73bcf99fcda7d254278fd3.jpg",
    tone: "berry"
  },

  // 6. Non Coffee (5)
  {
    id: "fore-1301", code: "1301", category: "non-coffee",
    name: "Matcha Butter Salt Cream", price: 26000, origPrice: 31000, badge: "Favorit",
    profile: "non-coffee-iced",
    description: "Teh hijau matcha lembut dengan susu segar dan krim mentega garam laut yang gurih creamy.",
    remoteImage: IMG_BASE + "72083d31ce45cb86a58b6ccd69bf5938.jpg",
    tone: "matcha"
  },
  {
    id: "fore-1302", code: "1302", category: "non-coffee",
    name: "Dark Chocolate", price: 28000, origPrice: 34000, badge: "",
    profile: "non-coffee-milk",
    description: "Minuman cokelat hitam pekat berkualitas tinggi yang dipadukan susu segar hingga kental lembut.",
    remoteImage: IMG_BASE + "834c37af5a656ec026f303341e50b6c0.jpg",
    tone: "choco"
  },
  {
    id: "fore-1303", code: "1303", category: "non-coffee",
    name: "Almond Choco", price: 32000, origPrice: 39000, badge: "Bebas susu sapi",
    profile: "non-coffee-milk",
    description: "Cokelat hitam pekat menyatu dengan susu kacang almond panggang yang gurih dan ringan.",
    remoteImage: IMG_BASE + "b4956ceb12d957fd3359d3328972271e.jpg",
    tone: "choco"
  },
  {
    id: "fore-1304", code: "1304", category: "non-coffee",
    name: "Matcha Green Tea", price: 28000, origPrice: 34000, badge: "",
    profile: "non-coffee-milk",
    description: "Bubuk matcha pilihan dari pucuk teh hijau dengan susu segar bertekstur halus dan menenangkan.",
    remoteImage: IMG_BASE + "2f8887c81b1d91116e1b0a38ba63a771.jpg",
    tone: "matcha"
  },
  {
    id: "fore-1305", code: "1305", category: "non-coffee",
    name: "Classic Milo", price: 21500, origPrice: 25000, badge: "",
    profile: "non-coffee-milk",
    description: "Minuman cokelat malt Milo favorit sepanjang masa dengan takaran susu kental yang pas.",
    remoteImage: IMG_BASE + "b07b2ea6abe19226a99f127a2b21d9c6.jpg",
    tone: "choco"
  },

  // 7. Fore Junior (5)
  {
    id: "fore-1401", code: "1401", category: "fore-junior",
    name: "Biscuit Milky Cheese", price: 24500, origPrice: 29000, badge: "Tanpa kopi",
    profile: "junior",
    description: "Susu segar lembut dengan saus keju gurih dan remahan biskuit renyah kesukaan semua usia.",
    remoteImage: IMG_BASE + "810ae04ae0b039794b2a3723951a68f9.jpg",
    tone: "cheese"
  },
  {
    id: "fore-1402", code: "1402", category: "fore-junior",
    name: "Choco Cookie Shake", price: 24500, origPrice: 29000, badge: "",
    profile: "junior",
    description: "Kocokan susu cokelat dingin bertabur kukis hitam renyah yang manis menyenangkan.",
    remoteImage: IMG_BASE + "e2a31021b2493e8424b6a5d78dad2ab5.jpg",
    tone: "choco"
  },
  {
    id: "fore-1403", code: "1403", category: "fore-junior",
    name: "Butterscotch Milk Crumble", price: 24500, origPrice: 29000, badge: "",
    profile: "junior",
    description: "Susu dingin rasa butterscotch karamel dengan taburan crumble renyah tanpa kandungan kopi.",
    remoteImage: IMG_BASE + "15804a0f13d645d1c2865be6c0824a81.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1404", code: "1404", category: "fore-junior",
    name: "Vanilla O' Crumbs", price: 24500, origPrice: 29000, badge: "",
    profile: "junior",
    description: "Susu vanila harum berpadu remahan biskuit Oreo melimpah di bagian atas.",
    remoteImage: IMG_BASE + "bd012746e2cf4ce5ba21803e40d25244.jpg",
    tone: "cheese"
  },
  {
    id: "fore-1405", code: "1405", category: "fore-junior",
    name: "Choco Caramel Cloud", price: 24500, origPrice: 29000, badge: "",
    profile: "junior",
    description: "Susu cokelat karamel lembut dengan lapisan krim awan halus yang manis ringan.",
    remoteImage: IMG_BASE + "ee09e5d6988b3a6ed3befbbd881b5088.jpg",
    tone: "choco"
  },

  // 8. FOREveryone 1L (15)
  {
    id: "fore-1501", code: "1501", category: "foreveryone-1l",
    name: "Berry Choco Cheese 1L", price: 107000, origPrice: 139000, badge: "Hemat Rp32rb",
    profile: "liter",
    description: "Kemasan botol 1 liter Berry Choco Cheese siap tuang untuk stok kulkas atau berbagi ramai-ramai.",
    remoteImage: IMG_BASE + "9c906fe5c27b8b00e29f1c237c4c159c.jpg",
    tone: "berry"
  },
  {
    id: "fore-1502", code: "1502", category: "foreveryone-1l",
    name: "Cheese Macchiato 1L", price: 99500, origPrice: 129000, badge: "Botol 1L",
    profile: "liter",
    description: "Kemasan 1 liter kopi susu krim keju favorit untuk stok ngopi praktis di rumah atau kantor.",
    remoteImage: IMG_BASE + "fe71b50c2278e806a9799d57f761e2cf.jpg",
    tone: "cheese"
  },
  {
    id: "fore-1503", code: "1503", category: "foreveryone-1l",
    name: "Salted Spanish Latte 1L", price: 77000, origPrice: 99000, badge: "Terlaris 1L",
    profile: "liter",
    description: "Botol 1 liter Salted Spanish Latte gurih lembut, cukup untuk 4 sampai 5 gelas saji.",
    remoteImage: IMG_BASE + "92cb2d5d8052be0525d3143121e6936d.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1504", code: "1504", category: "foreveryone-1l",
    name: "Coco Peach Fusion 1L", price: 69500, origPrice: 89000, badge: "",
    profile: "liter",
    description: "Minuman segar kelapa dan buah persik dalam botol 1 liter untuk pelepas dahaga bersama.",
    remoteImage: IMG_BASE + "156afea426e78af0b13454c46bc79744.jpg",
    tone: "citrus"
  },
  {
    id: "fore-1505", code: "1505", category: "foreveryone-1l",
    name: "Kopi Dari Tani 1L", price: 69500, origPrice: 89000, badge: "Hemat",
    profile: "liter",
    description: "Botol 1 liter Kopi Dari Tani dengan gula aren Nusantara untuk stok harian di kulkas.",
    remoteImage: IMG_BASE + "aec422dd6ee9205af7e9eb0ab43099d4.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1506", code: "1506", category: "foreveryone-1l",
    name: "Bumi Latte 1L", price: 69500, origPrice: 89000, badge: "",
    profile: "liter",
    description: "Botol 1 liter Bumi Latte yang lembut dan ringan, pas untuk teman kerja seharian.",
    remoteImage: IMG_BASE + "2fd3b67dfed626613ed5ef726db93d17.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1507", code: "1507", category: "foreveryone-1l",
    name: "Dark Chocolate 1L", price: 84500, origPrice: 109000, badge: "",
    profile: "liter",
    description: "Cokelat hitam pekat ukuran 1 liter yang disukai seluruh anggota keluarga di rumah.",
    remoteImage: IMG_BASE + "9051fff4bd32fb251240def4be796ecc.jpg",
    tone: "choco"
  },
  {
    id: "fore-1508", code: "1508", category: "foreveryone-1l",
    name: "Butterscotch Sea Salt Latte 1L", price: 99500, origPrice: 129000, badge: "Favorit 1L",
    profile: "liter",
    description: "Menu signature Butterscotch Sea Salt Latte dalam botol 1 liter lebih hemat Rp29.500.",
    remoteImage: IMG_BASE + "db0e10f5eb1a5bd7378b8ec09418a6d6.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1509", code: "1509", category: "foreveryone-1l",
    name: "Aren Latte 1L", price: 77000, origPrice: 99000, badge: "Favorit 1L",
    profile: "liter",
    description: "Kopi susu gula aren khas Fore ukuran 1 liter untuk sajian praktis kapan pun.",
    remoteImage: IMG_BASE + "18fe9cdd71cda9c244f17d79fa6c3a3a.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1510", code: "1510", category: "foreveryone-1l",
    name: "Caramel Praline Macchiato 1L", price: 84500, origPrice: 109000, badge: "",
    profile: "liter",
    description: "Kopi susu saus karamel praline harum dalam botol 1 liter siap tuang dengan es batu.",
    remoteImage: IMG_BASE + "fa8f15afe4926714fd02b1383f29d2b5.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1511", code: "1511", category: "foreveryone-1l",
    name: "Pandan Latte 1L", price: 77000, origPrice: 99000, badge: "",
    profile: "liter",
    description: "Aroma pandan asli berpadu kopi susu lembut dalam kemasan botol 1 liter.",
    remoteImage: IMG_BASE + "15898ef5602b608aa2b2b34dfe50e192.jpg",
    tone: "matcha"
  },
  {
    id: "fore-1512", code: "1512", category: "foreveryone-1l",
    name: "Café Latte 1L", price: 77000, origPrice: 99000, badge: "",
    profile: "liter",
    description: "Kopi susu klasik tanpa pemanis berlebih dalam ukuran botol 1 liter.",
    remoteImage: IMG_BASE + "a6b0f3d8ded4c408e7c2873375cab5c8.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1513", code: "1513", category: "foreveryone-1l",
    name: "Nutty Oat Latte 1L", price: 107000, origPrice: 139000, badge: "Susu oat",
    profile: "liter",
    description: "Nutty Oat Latte berbasis susu gandum pilihan dalam botol 1 liter hemat Rp32.000.",
    remoteImage: IMG_BASE + "d1445615d1557bdec77e286aeeee2a15.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1514", code: "1514", category: "foreveryone-1l",
    name: "Almond Choco 1L", price: 107000, origPrice: 139000, badge: "",
    profile: "liter",
    description: "Paduan cokelat pekat dan susu almond gurih dalam botol besar 1 liter.",
    remoteImage: IMG_BASE + "41b608e040bc7983bb022731c91c883d.jpg",
    tone: "choco"
  },
  {
    id: "fore-1515", code: "1515", category: "foreveryone-1l",
    name: "Matcha Green Tea 1L", price: 84500, origPrice: 109000, badge: "",
    profile: "liter",
    description: "Matcha latte lembut ukuran 1 liter untuk pencinta teh hijau Jepang di rumah.",
    remoteImage: IMG_BASE + "1328eef852d5d95e36f91078216a8ea8.jpg",
    tone: "matcha"
  },

  // 9. Fore Deli (18)
  {
    id: "fore-1601", code: "1601", category: "fore-deli",
    name: "Salt Bread", price: 17000, origPrice: 19000, badge: "Roti hangat",
    profile: "deli",
    description: "Roti mentega lembut bergaya Jepang dengan taburan garam laut renyah di bagian atas.",
    remoteImage: IMG_BASE + "921b99ab11e662ca79ed9dda82a77e21.jpg",
    tone: "pastry"
  },
  {
    id: "fore-1602", code: "1602", category: "fore-deli",
    name: "Beef & Omelette Toast", price: 29500, origPrice: 36000, badge: "Sarapan pas",
    profile: "deli",
    description: "Roti panggang tebal berisi daging sapi asap gurih dan telur dadar lembut.",
    remoteImage: IMG_BASE + "52c1fd675de530e9cac5103c36353cef.jpg",
    tone: "pastry"
  },
  {
    id: "fore-1603", code: "1603", category: "fore-deli",
    name: "Mushroom Truffle Sandwich", price: 34000, origPrice: 42000, badge: "Favorit deli",
    profile: "deli",
    description: "Sandwich panggang isi tumisan jamur champignon wangi minyak truffle dan keju leleh.",
    remoteImage: IMG_BASE + "2a6bb509f21345d97832b3d263133aca.jpg",
    tone: "pastry"
  },
  {
    id: "fore-1604", code: "1604", category: "fore-deli",
    name: "Roll Cake Cheese Pandan", price: 23000, origPrice: 27000, badge: "",
    profile: "deli",
    description: "Bolu gulung pandan lembut dengan isian krim dan parutan keju gurih.",
    remoteImage: IMG_BASE + "2276c989cf5453a6b190f404056d15d7.jpg",
    tone: "matcha"
  },
  {
    id: "fore-1605", code: "1605", category: "fore-deli",
    name: "Roll Cake Peanut Butter & Jam", price: 23000, origPrice: 27000, badge: "",
    profile: "deli",
    description: "Bolu gulung empuk berisi olesan selai kacang gurih dan selai stroberi manis segar.",
    remoteImage: IMG_BASE + "27ae0a5ba3c2f522f11d4f5e2c90b9c7.jpg",
    tone: "berry"
  },
  {
    id: "fore-1606", code: "1606", category: "fore-deli",
    name: "Roll Cake Mocha", price: 23000, origPrice: 27000, badge: "",
    profile: "deli",
    description: "Bolu gulung aroma kopi moka klasik yang pas menemani secangkir kopi.",
    remoteImage: IMG_BASE + "80b6d8dafe88c0bd20efe15f82e89de9.jpg",
    tone: "choco"
  },
  {
    id: "fore-1607", code: "1607", category: "fore-deli",
    name: "Beef Mentai Sandwich", price: 32000, origPrice: 39000, badge: "",
    profile: "deli",
    description: "Sandwich roti lembut isi irisan daging sapi gurih berbalut saus mentai creamy.",
    remoteImage: IMG_BASE + "87629cc2f922b65dcf66c8e6deba1d41.png",
    tone: "pastry"
  },
  {
    id: "fore-1608", code: "1608", category: "fore-deli",
    name: "Cheesy Tuna Sandwich", price: 32000, origPrice: 39000, badge: "",
    profile: "deli",
    description: "Sandwich panggang berisi olahan ikan tuna bumbu gurih dan lelehan keju cheddar.",
    remoteImage: IMG_BASE + "c5ad4b10edc300b8d140d080629187ef.png",
    tone: "pastry"
  },
  {
    id: "fore-1609", code: "1609", category: "fore-deli",
    name: "Chicken Teriyaki Sandwich", price: 32000, origPrice: 39000, badge: "",
    profile: "deli",
    description: "Sandwich mengenyangkan dengan potongan ayam saus teriyaki manis gurih ala Jepang.",
    remoteImage: IMG_BASE + "daa960df7f10ce7c461fbd66e839d914.png",
    tone: "pastry"
  },
  {
    id: "fore-1610", code: "1610", category: "fore-deli",
    name: "Smoked Beef & Cheese Sandwich", price: 32000, origPrice: 39000, badge: "Favorit",
    profile: "deli",
    description: "Kombinasi klasik daging sapi asap pilihan dan keju gurih dalam roti panggang hangat.",
    remoteImage: IMG_BASE + "dd1760492f05c8ce9bf8a78280b67e1b.png",
    tone: "pastry"
  },
  {
    id: "fore-1611", code: "1611", category: "fore-deli",
    name: "Blueberry Cheese Muffin", price: 29500, origPrice: 36000, badge: "",
    profile: "deli",
    description: "Muffin panggang empuk dengan isian buah bluberi asli dan krim keju lembut.",
    remoteImage: IMG_BASE + "3a823f40dc804f387266be492a916628.png",
    tone: "berry"
  },
  {
    id: "fore-1612", code: "1612", category: "fore-deli",
    name: "Choco Melt Muffin", price: 29500, origPrice: 36000, badge: "",
    profile: "deli",
    description: "Muffin cokelat pekat dengan lelehan cokelat hangat di bagian tengahnya.",
    remoteImage: IMG_BASE + "0f1494a2aae0ca78d4544722b584767a.png",
    tone: "choco"
  },
  {
    id: "fore-1613", code: "1613", category: "fore-deli",
    name: "Triple Cheese Danish", price: 29500, origPrice: 36000, badge: "",
    profile: "deli",
    description: "Pastry berlapis renyah dengan perpaduan tiga macam keju panggang yang gurih harum.",
    remoteImage: IMG_BASE + "41a8703aa91509f071ee98ed30707c25.jpg",
    tone: "pastry"
  },
  {
    id: "fore-1614", code: "1614", category: "fore-deli",
    name: "Almond Croissant", price: 29500, origPrice: 36000, badge: "",
    profile: "deli",
    description: "Croissant mentega renyah berisi krim frangipane dan taburan irisan kacang almond panggang.",
    remoteImage: IMG_BASE + "4c687e38b43ca31de9f3409e7a5a8053.jpg",
    tone: "pastry"
  },
  {
    id: "fore-1615", code: "1615", category: "fore-deli",
    name: "Banana Chocolate Cake", price: 23000, origPrice: 27000, badge: "",
    profile: "deli",
    description: "Kue pisang matang yang lembap dan harum berpadu potongan cokelat manis.",
    remoteImage: IMG_BASE + "581314981675e3b791930b195c97ae70.jpg",
    tone: "choco"
  },
  {
    id: "fore-1616", code: "1616", category: "fore-deli",
    name: "Butter Croissant", price: 20500, origPrice: 24000, badge: "Klasik",
    profile: "deli",
    description: "Croissant Prancis berlapis renyah di luar dan lembut beraroma butter di dalam.",
    remoteImage: IMG_BASE + "2ed5783f3272ada41b8562cbb12d5b14.jpg",
    tone: "pastry"
  },
  {
    id: "fore-1617", code: "1617", category: "fore-deli",
    name: "Pain au Chocolat", price: 24500, origPrice: 29000, badge: "",
    profile: "deli",
    description: "Pastry lipat mentega renyah dengan isian batang cokelat hitam lumer di tengah.",
    remoteImage: IMG_BASE + "0fb815772e8a96abd9d30a95451f97a6.jpg",
    tone: "choco"
  },
  {
    id: "fore-1618", code: "1618", category: "fore-deli",
    name: "Kouign-Amann", price: 24500, origPrice: 29000, badge: "Renyah karamel",
    profile: "deli",
    description: "Pastry bundar berlapis mentega dengan kulit gula karamel renyah yang legit.",
    remoteImage: IMG_BASE + "bd8714588cee23e6f544764b9dd4ab7f.jpg",
    tone: "pastry"
  },

  // 10. Ice Blended (4)
  {
    id: "fore-1701", code: "1701", category: "ice-blended",
    name: "Caramel Praline Coffee Ice Blended", price: 28000, origPrice: 34000, badge: "Favorit",
    profile: "ice-blended",
    description: "Minuman es blender kopi susu karamel praline lembut berpadu saus karamel manis.",
    remoteImage: IMG_BASE + "51512b740c4cf60af7676125f121ea8a.jpg",
    tone: "caramel"
  },
  {
    id: "fore-1702", code: "1702", category: "ice-blended",
    name: "Matcha Ice Blended", price: 28000, origPrice: 34000, badge: "",
    profile: "ice-blended",
    description: "Es blender matcha teh hijau creamy yang dingin lembut dan menyegarkan.",
    remoteImage: IMG_BASE + "2c3232b36d4b7ffd9740979bd0641e01.jpg",
    tone: "matcha"
  },
  {
    id: "fore-1703", code: "1703", category: "ice-blended",
    name: "Strawberry Ice Blended", price: 28000, origPrice: 34000, badge: "",
    profile: "ice-blended",
    description: "Es blender susu buah stroberi manis asam segar dengan tekstur es halus.",
    remoteImage: IMG_BASE + "b41c0116c377d92be28314fe4c3280a6.jpg",
    tone: "berry"
  },
  {
    id: "fore-1704", code: "1704", category: "ice-blended",
    name: "Chocolate Ice Blended", price: 30500, origPrice: 37000, badge: "",
    profile: "ice-blended",
    description: "Es blender cokelat hitam kental bertekstur lembut memanjakan pencinta cokelat.",
    remoteImage: IMG_BASE + "d21521d4e6c5c044e2316cf69279e034.jpg",
    tone: "choco"
  },

  // 11. Refresher (3)
  {
    id: "fore-1801", code: "1801", category: "refresher",
    name: "Hibiscus Lychee Peach Yakult", price: 25000, origPrice: 29000, badge: "Segar",
    profile: "refresher",
    description: "Seduhan bunga hibiscus merah dengan leci, buah persik, dan Yakult asam manis segar.",
    remoteImage: IMG_BASE + "011eee7cfdaa90dc3406b527bcfbde4d.jpg",
    tone: "berry"
  },
  {
    id: "fore-1802", code: "1802", category: "refresher",
    name: "Sunny Citrus Jasmine", price: 26000, origPrice: 31000, badge: "",
    profile: "refresher",
    description: "Teh melati harum dipadukan perasan jeruk sitrus cerah yang mengusir dahaga.",
    remoteImage: IMG_BASE + "33f5e34879c14bb8b7ac811e0b75caff.jpg",
    tone: "citrus"
  },
  {
    id: "fore-1803", code: "1803", category: "refresher",
    name: "Coco Peach Fusion", price: 25000, origPrice: 29000, badge: "",
    profile: "refresher",
    description: "Air kelapa segar menyatu lembut dengan manis harum buah persik dingin.",
    remoteImage: IMG_BASE + "7d6999982c5278745f98e0f81932bb77.jpg",
    tone: "citrus"
  },

  // 12. Tea (4)
  {
    id: "fore-1901", code: "1901", category: "tea",
    name: "English Breakfast", price: 25000, origPrice: 29000, badge: "",
    profile: "tea",
    description: "Seduhan daun teh hitam klasik beraroma mantap, nikmat disajikan hangat maupun dingin.",
    remoteImage: IMG_BASE + "471149749d4c0290200bde4df2be965c.jpg",
    tone: "espresso"
  },
  {
    id: "fore-1902", code: "1902", category: "tea",
    name: "Green Tea Jasmine", price: 25000, origPrice: 29000, badge: "",
    profile: "tea",
    description: "Teh hijau pucuk pilihan beraroma kuncup melati yang ringan dan menyegarkan.",
    remoteImage: IMG_BASE + "cb91c8b2641fc0ff6e775d84cf0cc8e4.jpg",
    tone: "matcha"
  },
  {
    id: "fore-1903", code: "1903", category: "tea",
    name: "Pure Chamomile", price: 25000, origPrice: 29000, badge: "Bebas kafein",
    profile: "tea",
    description: "Seduhan kelopak bunga chamomile alami tanpa kafein untuk relaksasi sore dan malam.",
    remoteImage: IMG_BASE + "da3c7603db53990b02cea7a061477916.jpg",
    tone: "citrus"
  },
  {
    id: "fore-1904", code: "1904", category: "tea",
    name: "Green Tea Mint", price: 25000, origPrice: 29000, badge: "",
    profile: "tea",
    description: "Teh hijau bersih dengan sensasi daun mint sejuk yang melegakan tenggorokan.",
    remoteImage: IMG_BASE + "cb91c8b2641fc0ff6e775d84cf0cc8e4.jpg",
    tone: "matcha"
  },

  // 13. Others (1)
  {
    id: "fore-2001", code: "2001", category: "others",
    name: "Greeting Card", price: 8000, origPrice: 8000, badge: "Kartu ucapan",
    profile: "other",
    description: "Kartu ucapan cetak Fore Coffee untuk melengkapi kiriman traktiran ke teman atau pasangan.",
    remoteImage: IMG_BASE + "e440a7c40ea74c13780338cd87c82498.jpg",
    tone: "pastry"
  }
];

const CUSTOMIZATION_PROFILES = {
  "coffee-milk": [
    {
      id: "temp", name: "Suhu sajian", type: "single", required: true,
      options: [
        { id: "iced", label: "Iced (Dingin)", price: 0, default: true },
        { id: "hot", label: "Hot (Panas)", price: 0 }
      ]
    },
    {
      id: "size", name: "Ukuran cup", type: "single", required: true,
      options: [
        { id: "reg", label: "Regular", price: 0, default: true },
        { id: "lrg", label: "Large", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "ice", name: "Takaran es batu", type: "single", required: true, onlyWhen: { temp: "iced" },
      options: [
        { id: "normal-ice", label: "Normal Ice", price: 0, default: true },
        { id: "less-ice", label: "Less Ice", price: 0 },
        { id: "more-ice", label: "More Ice", price: 0 },
        { id: "sep-ice", label: "Es Pisah", price: 0 },
        { id: "no-ice", label: "No Ice", price: 0 }
      ]
    },
    {
      id: "espresso", name: "Takaran espresso", type: "single", required: true,
      options: [
        { id: "normal-shot", label: "Normal Shot", price: 0, default: true },
        { id: "plus-1", label: "+1 Espresso Shot", price: 5000 },
        { id: "plus-2", label: "+2 Espresso Shot", price: 10500 },
        { id: "plus-3", label: "+3 Espresso Shot", price: 15500 }
      ]
    },
    {
      id: "dairy", name: "Pilihan susu", type: "single", required: true,
      options: [
        { id: "milk", label: "Fresh Milk", price: 0, default: true },
        { id: "soy", label: "Soy Multigrain", price: 5000 },
        { id: "oat", label: "Oat Milk", price: 11000 },
        { id: "almond", label: "Almond Milk", price: 11000 }
      ]
    },
    {
      id: "syrup", name: "Tambahan sirup (maks 2)", type: "multi", max: 2,
      options: [
        { id: "syr-aren", label: "Sirup Aren", price: 5000 },
        { id: "syr-hazelnut", label: "Sirup Hazelnut", price: 5000 },
        { id: "syr-pandan", label: "Sirup Pandan", price: 5000 },
        { id: "syr-manuka", label: "Madu Manuka", price: 5000 },
        { id: "syr-vanilla", label: "Sirup Vanilla", price: 5000 },
        { id: "syr-caramel", label: "Salted Caramel", price: 5000 },
        { id: "syr-praline", label: "Pecan Praline", price: 5000 }
      ]
    },
    {
      id: "topping", name: "Topping ekstra (maks 2)", type: "multi", max: 2,
      options: [
        { id: "top-seasalt", label: "Sea Salt Cream", price: 5000 },
        { id: "top-caramel", label: "Caramel Sauce", price: 5000 },
        { id: "top-crumble", label: "Crumble", price: 5000 },
        { id: "top-oreo", label: "Oreo Crumbs", price: 5000 },
        { id: "top-coffee-cream", label: "Coffee Cream", price: 5000 },
        { id: "top-tiramisu", label: "Tiramisu Cream", price: 5000 }
      ]
    }
  ],
  "coffee-iced": [
    {
      id: "size", name: "Ukuran cup (Dingin)", type: "single", required: true,
      options: [
        { id: "reg-ice", label: "Regular Ice", price: 0, default: true },
        { id: "lrg-ice", label: "Large Ice", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "ice", name: "Takaran es batu", type: "single", required: true,
      options: [
        { id: "normal-ice", label: "Normal Ice", price: 0, default: true },
        { id: "less-ice", label: "Less Ice", price: 0 },
        { id: "more-ice", label: "More Ice", price: 0 },
        { id: "sep-ice", label: "Es Pisah", price: 0 },
        { id: "no-ice", label: "No Ice", price: 0 }
      ]
    },
    {
      id: "espresso", name: "Takaran espresso", type: "single", required: true,
      options: [
        { id: "normal-shot", label: "Normal Shot", price: 0, default: true },
        { id: "plus-1", label: "+1 Espresso Shot", price: 5000 },
        { id: "plus-2", label: "+2 Espresso Shot", price: 10500 }
      ]
    },
    {
      id: "dairy", name: "Pilihan susu", type: "single", required: true,
      options: [
        { id: "milk", label: "Fresh Milk", price: 0, default: true },
        { id: "soy", label: "Soy Multigrain", price: 5000 },
        { id: "oat", label: "Oat Milk", price: 11000 },
        { id: "almond", label: "Almond Milk", price: 11000 }
      ]
    },
    {
      id: "topping", name: "Topping ekstra (maks 2)", type: "multi", max: 2,
      options: [
        { id: "top-seasalt", label: "Sea Salt Cream", price: 5000 },
        { id: "top-caramel", label: "Caramel Sauce", price: 5000 },
        { id: "top-crumble", label: "Crumble", price: 5000 },
        { id: "top-oreo", label: "Oreo Crumbs", price: 5000 }
      ]
    }
  ],
  "espresso-only": [
    {
      id: "size", name: "Takaran shot (Panas)", type: "single", required: true,
      options: [
        { id: "single", label: "Single Shot", price: 0, default: true },
        { id: "double", label: "Double Shot", price: 5000 }
      ]
    }
  ],
  "americano": [
    {
      id: "temp", name: "Suhu sajian", type: "single", required: true,
      options: [
        { id: "iced", label: "Iced (Dingin)", price: 0, default: true },
        { id: "hot", label: "Hot (Panas)", price: 0 }
      ]
    },
    {
      id: "size", name: "Ukuran cup", type: "single", required: true,
      options: [
        { id: "reg", label: "Regular", price: 0, default: true },
        { id: "lrg", label: "Large", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "ice", name: "Takaran es batu", type: "single", required: true, onlyWhen: { temp: "iced" },
      options: [
        { id: "normal-ice", label: "Normal Ice", price: 0, default: true },
        { id: "less-ice", label: "Less Ice", price: 0 },
        { id: "more-ice", label: "More Ice", price: 0 },
        { id: "no-ice", label: "No Ice", price: 0 }
      ]
    },
    {
      id: "espresso", name: "Takaran espresso", type: "single", required: true,
      options: [
        { id: "normal-shot", label: "Normal Shot", price: 0, default: true },
        { id: "plus-1", label: "+1 Espresso Shot", price: 5000 },
        { id: "plus-2", label: "+2 Espresso Shot", price: 10500 }
      ]
    }
  ],
  "americano-iced": [
    {
      id: "size", name: "Ukuran cup (Dingin)", type: "single", required: true,
      options: [
        { id: "reg-ice", label: "Regular Ice", price: 0, default: true },
        { id: "lrg-ice", label: "Large Ice", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "ice", name: "Takaran es batu", type: "single", required: true,
      options: [
        { id: "normal-ice", label: "Normal Ice", price: 0, default: true },
        { id: "less-ice", label: "Less Ice", price: 0 },
        { id: "more-ice", label: "More Ice", price: 0 }
      ]
    },
    {
      id: "espresso", name: "Takaran espresso", type: "single", required: true,
      options: [
        { id: "normal-shot", label: "Normal Shot", price: 0, default: true },
        { id: "plus-1", label: "+1 Espresso Shot", price: 5000 }
      ]
    }
  ],
  "non-coffee-milk": [
    {
      id: "temp", name: "Suhu sajian", type: "single", required: true,
      options: [
        { id: "iced", label: "Iced (Dingin)", price: 0, default: true },
        { id: "hot", label: "Hot (Panas)", price: 0 }
      ]
    },
    {
      id: "size", name: "Ukuran cup", type: "single", required: true,
      options: [
        { id: "reg", label: "Regular", price: 0, default: true },
        { id: "lrg", label: "Large", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "ice", name: "Takaran es batu", type: "single", required: true, onlyWhen: { temp: "iced" },
      options: [
        { id: "normal-ice", label: "Normal Ice", price: 0, default: true },
        { id: "less-ice", label: "Less Ice", price: 0 },
        { id: "sep-ice", label: "Es Pisah", price: 0 },
        { id: "no-ice", label: "No Ice", price: 0 }
      ]
    },
    {
      id: "espresso", name: "Tambahan kopi", type: "single", required: true,
      options: [
        { id: "no-coffee", label: "Tanpa Kopi", price: 0, default: true },
        { id: "plus-1", label: "+1 Espresso Shot", price: 5000 }
      ]
    },
    {
      id: "dairy", name: "Pilihan susu", type: "single", required: true,
      options: [
        { id: "milk", label: "Fresh Milk", price: 0, default: true },
        { id: "soy", label: "Soy Multigrain", price: 5000 },
        { id: "oat", label: "Oat Milk", price: 11000 },
        { id: "almond", label: "Almond Milk", price: 11000 }
      ]
    },
    {
      id: "topping", name: "Topping ekstra (maks 2)", type: "multi", max: 2,
      options: [
        { id: "top-seasalt", label: "Sea Salt Cream", price: 5000 },
        { id: "top-oreo", label: "Oreo Crumbs", price: 5000 },
        { id: "top-crumble", label: "Crumble", price: 5000 },
        { id: "top-milo", label: "Milo Powder", price: 5000 }
      ]
    }
  ],
  "non-coffee-iced": [
    {
      id: "size", name: "Ukuran cup (Dingin)", type: "single", required: true,
      options: [
        { id: "reg-ice", label: "Regular Ice", price: 0, default: true },
        { id: "lrg-ice", label: "Large Ice", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "ice", name: "Takaran es batu", type: "single", required: true,
      options: [
        { id: "normal-ice", label: "Normal Ice", price: 0, default: true },
        { id: "less-ice", label: "Less Ice", price: 0 },
        { id: "sep-ice", label: "Es Pisah", price: 0 },
        { id: "no-ice", label: "No Ice", price: 0 }
      ]
    },
    {
      id: "espresso", name: "Tambahan kopi", type: "single", required: true,
      options: [
        { id: "no-coffee", label: "Tanpa Kopi", price: 0, default: true },
        { id: "plus-1", label: "+1 Espresso Shot", price: 5000 }
      ]
    },
    {
      id: "topping", name: "Topping ekstra (maks 2)", type: "multi", max: 2,
      options: [
        { id: "top-seasalt", label: "Sea Salt Cream", price: 5000 },
        { id: "top-oreo", label: "Oreo Crumbs", price: 5000 },
        { id: "top-crumble", label: "Crumble", price: 5000 }
      ]
    }
  ],
  "junior": [
    {
      id: "size", name: "Ukuran cup", type: "single", required: true,
      options: [
        { id: "reg-ice", label: "Regular Ice", price: 0, default: true },
        { id: "lrg-ice", label: "Large Ice", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "ice", name: "Takaran es batu", type: "single", required: true,
      options: [
        { id: "normal-ice", label: "Normal Ice", price: 0, default: true },
        { id: "less-ice", label: "Less Ice", price: 0 }
      ]
    },
    {
      id: "topping", name: "Topping ekstra (maks 2)", type: "multi", max: 2,
      options: [
        { id: "top-oreo", label: "Oreo Crumbs", price: 5000 },
        { id: "top-crumble", label: "Crumble", price: 5000 },
        { id: "top-caramel", label: "Caramel Sauce", price: 5000 }
      ]
    }
  ],
  "ice-blended": [
    {
      id: "size", name: "Ukuran cup", type: "single", required: true,
      options: [
        { id: "reg-blend", label: "Regular Blended", price: 0, default: true },
        { id: "lrg-blend", label: "Large Blended", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "topping", name: "Topping ekstra (maks 2)", type: "multi", max: 2,
      options: [
        { id: "top-caramel", label: "Caramel Sauce", price: 5000 },
        { id: "top-oreo", label: "Oreo Crumbs", price: 5000 },
        { id: "top-seasalt", label: "Sea Salt Cream", price: 5000 }
      ]
    }
  ],
  "refresher": [
    {
      id: "size", name: "Ukuran cup (Dingin)", type: "single", required: true,
      options: [
        { id: "reg-ice", label: "Regular Ice", price: 0, default: true },
        { id: "lrg-ice", label: "Large Ice", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "ice", name: "Takaran es batu", type: "single", required: true,
      options: [
        { id: "normal-ice", label: "Normal Ice", price: 0, default: true },
        { id: "less-ice", label: "Less Ice", price: 0 }
      ]
    }
  ],
  "tea": [
    {
      id: "temp", name: "Suhu sajian", type: "single", required: true,
      options: [
        { id: "iced", label: "Iced (Dingin)", price: 0, default: true },
        { id: "hot", label: "Hot (Panas)", price: 0 }
      ]
    },
    {
      id: "size", name: "Ukuran cup", type: "single", required: true,
      options: [
        { id: "reg", label: "Regular", price: 0, default: true },
        { id: "lrg", label: "Large", price: 5000 }
      ]
    },
    {
      id: "sweetness", name: "Tingkat manis", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    }
  ],
  "liter": [
    {
      id: "sweetness", name: "Tingkat manis botol 1L", type: "single", required: true,
      options: [
        { id: "normal-sweet", label: "Normal Sweet", price: 0, default: true },
        { id: "less-sweet", label: "Less Sweet", price: 0 }
      ]
    },
    {
      id: "serve", name: "Kemasan botol", type: "single", required: true,
      options: [
        { id: "sealed", label: "Botol Segel 1 Liter Dingin", price: 0, default: true }
      ]
    }
  ],
  "deli": [
    {
      id: "warming", name: "Penyajian roti & pastry", type: "single", required: true,
      options: [
        { id: "warmed", label: "Dihangatkan (Warmed)", price: 0, default: true },
        { id: "room", label: "Tidak Dihangatkan", price: 0 }
      ]
    }
  ],
  "other": [
    {
      id: "card-style", name: "Pilihan kartu", type: "single", required: true,
      options: [
        { id: "std-card", label: "Kartu Ucapan Fore Standar", price: 0, default: true }
      ]
    }
  ]
};

const FORE_OUTLETS = require("./fore-outlets-official.json");

const DEFAULT_STORE_CONFIG = {
  storeName: "Jasdor by Gina",
  tagline: "Jajan Fore Coffee tiap hari lebih hemat bareng Gina. Pilih outlet terdekat, racik minumanmu, bayar via QRIS, lalu ambil langsung di meja pickup Fore tanpa antre kasir.",
  pickupNote: "Saat ambil pesanan di outlet Fore, sebutkan nama pemesan atau nama pickup yang tertera di halaman status pesananmu.",
  pickupDefaultName: "Gina",
  isOpen: true,
  closedReason: "Jasdor lagi istirahat sebentar ya. Kamu tetap bebas lihat daftar menu dan cek harga dulu.",
  whatsappNumber: "6285397339937",
  whatsappChannelUrl: "https://wa.me/6285397339937",
  bagFee: 2000,
  bundleTiers: [
    { minItems: 3, discount: 3000, label: "Hemat beli 3+" },
    { minItems: 5, discount: 6000, label: "Hemat beli 5+" }
  ],
  promos: [
    { code: "GINAHEMAT", discount: 3000, minSubtotal: 45000, active: true, description: "Potongan Rp3.000 min. belanja Rp45.000" },
    { code: "NGOPIBARENG", discount: 5000, minSubtotal: 80000, active: true, description: "Potongan Rp5.000 min. belanja Rp80.000" }
  ],
  paymentInfo: {
    qrisTitle: "QRIS Jasdor by Gina (Semua Bank & E-Wallet)",
    qrisImage: "",
    ewalletFallback: "Dana / GoPay / ShopeePay: 0853-9733-9937 (a.n. Gina)",
    expireMinutes: 30
  },
  wifiFore: {
    ssid: "Fore Guest",
    password: "Foreveryone"
  }
};

module.exports = {
  FORE_CATEGORIES,
  FORE_PRODUCTS,
  CUSTOMIZATION_PROFILES,
  FORE_OUTLETS,
  DEFAULT_STORE_CONFIG
};
