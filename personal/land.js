// A rough map of the world, drawn by hand as [longitude, latitude] outlines, and some cities to pin by name.
const LAND = `-168 66,-162 70,-156 71,-141 70,-128 70,-115 69,-108 68,-95 69,-94 72,-85 69,-82 67,-87 64,-94 61,-94 58,-88 56,-82 55,-82 52,-79 51,-79 55,-77 57,-78 62,-73 62,-70 59,-65 59,-62 57,-56 52,-60 50,-66 50,-65 48,-61 46,-66 44,-70 43,-70 41,-74 40,-76 37,-76 35,-81 32,-80 27,-80 25,-82 27,-84 30,-89 30,-94 29,-97 27,-98 22,-95 18,-91 19,-90 21,-87 21,-88 16,-83 15,-83 11,-80 9,-77 8,-79 7,-82 8,-86 11,-88 13,-94 16,-102 18,-105 20,-106 23,-112 29,-114 31,-111 25,-110 23,-115 29,-117 33,-121 35,-124 40,-124 47,-128 51,-134 58,-145 60,-152 59,-158 56,-162 55,-157 59,-162 60,-166 62,-161 64
-77 8,-72 12,-68 11,-62 10,-57 6,-51 4,-50 0,-44 -3,-37 -5,-35 -8,-39 -13,-39 -18,-41 -22,-48 -26,-49 -29,-53 -33,-58 -34,-57 -38,-62 -39,-65 -42,-66 -46,-69 -50,-68 -54,-72 -54,-75 -50,-74 -44,-73 -37,-71 -30,-70 -19,-76 -14,-81 -6,-80 -2,-79 2,-77 4
-73 78,-60 82,-35 83,-18 80,-20 74,-25 70,-40 65,-43 60,-50 62,-54 67,-52 70,-58 75,-68 76
-9 43,-2 44,-1 46,-4 48,2 51,8 54,8 57,11 56,11 54,20 55,22 58,24 59,30 60,22 61,25 65,22 66,17 61,19 60,16 57,14 55,11 59,7 58,5 61,12 66,18 70,26 71,41 67,40 65,44 66,46 68,55 69,68 69,67 73,73 72,75 72,82 73,104 78,113 74,130 71,140 73,160 70,180 69,180 65,177 62,163 60,163 56,157 51,156 57,162 61,155 59,142 59,135 55,141 52,140 48,135 43,130 42,127 39,129 36,126 34,125 38,121 39,118 39,122 37,119 35,122 31,120 27,116 23,110 21,108 21,106 19,109 12,105 9,102 13,100 13,99 9,103 4,103 1,101 3,98 8,98 15,94 16,91 22,87 21,80 15,80 11,78 8,76 11,73 18,72 21,67 25,61 25,57 27,51 28,48 30,50 27,52 24,56 26,60 22,55 17,45 13,43 15,39 21,35 28,34 31,36 36,31 37,27 37,26 39,30 41,41 41,37 45,40 47,35 46,31 46,28 43,29 41,26 41,23 40,24 38,22 37,19 42,14 45,12 44,16 41,18 40,16 38,12 42,9 44,3 43,3 42,0 39,-2 37,-5 36,-9 37
-6 36,0 36,10 37,11 34,20 31,20 33,29 31,33 31,35 28,37 21,39 16,43 12,51 12,48 5,41 -2,39 -7,41 -15,35 -20,35 -24,32 -29,27 -34,18 -34,15 -27,12 -17,13 -10,9 -1,9 4,4 6,-4 5,-8 4,-13 9,-17 14,-17 21,-13 28,-10 30,-9 33
114 -22,122 -18,129 -15,132 -11,137 -12,136 -15,140 -18,142 -11,146 -19,153 -25,153 -31,150 -37,146 -39,140 -38,136 -35,131 -31,124 -33,118 -35,115 -34
-5 50,1 51,1 53,-2 56,-2 58,-5 58,-5 55,-3 54,-5 52
-10 52,-6 52,-6 55,-9 54
-24 63,-24 66,-14 66,-14 64,-19 63
130 31,132 34,137 35,140 35,142 40,145 43,142 45,140 42,140 39,136 37,131 34
95 5,100 2,104 -3,105 -6,101 -3
105 -7,114 -8,114 -7,107 -6
109 1,113 3,117 7,119 5,117 -1,115 -4,110 -3
119 0,125 1,122 -1,123 -5,120 -5
131 -1,137 -2,145 -5,150 -10,143 -9,138 -8,134 -4
120 18,122 18,124 13,126 7,122 7,121 13
44 -16,49 -12,50 -16,47 -25,44 -24
173 -35,178 -38,175 -41,173 -40
172 -41,174 -42,170 -46,167 -46
-85 22,-80 23,-74 20,-78 20
-74 20,-69 20,-69 18,-74 18
-80 73,-62 66,-65 62,-78 65,-88 70
-120 72,-105 73,-102 69,-117 69
-95 77,-62 83,-75 78
80 10,82 7,80 6
144 -41,148 -41,147 -43,145 -43
-180 -75,-150 -76,-100 -73,-75 -72,-60 -64,-58 -64,-62 -74,-30 -78,0 -70,60 -67,100 -66,140 -67,170 -72,180 -78,180 -90,-180 -90`
  .split('\n').map((l) => l.split(',').map((p) => p.trim().split(' ').map(Number)));
const SEA = ['47 47,53 47,53 41,50 37,49 41,47 44', '-5 36,-5 35,10 38,15 38,12 36'].map((l) => l.split(',').map((p) => p.split(' ').map(Number)));

function inside(poly, x, y) {
  let on = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[i], [bx, by] = poly[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) on = !on; }
  return on;
}
export const W = 180, H = 90;
let grid;
// One byte per 2 degree square, from the south pole up.
export function land() {
  if (grid) return grid;
  grid = new Uint8Array(W * H);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const x = c * 2 - 179, y = r * 2 - 89; if (LAND.some((p) => inside(p, x, y)) && !SEA.some((p) => inside(p, x, y))) grid[r * W + c] = 255; }
  return grid;
}

export const CITIES = `Madrid 40.4 -3.7|Barcelona 41.4 2.2|Sevilla 37.4 -6|Valencia 39.5 -0.4|Granada 37.2 -3.6|Bilbao 43.3 -2.9|Mallorca 39.6 2.7|Tenerife 28.3 -16.5|Mexico City 19.4 -99.1|Oaxaca 17.1 -96.7|Guadalajara 20.7 -103.3|Cancún 21.2 -86.9|Tulum 20.2 -87.5|Mérida 21 -89.6|Puerto Vallarta 20.7 -105.3|Tijuana 32.5 -117|San Cristóbal de las Casas 16.7 -92.6|Havana 23.1 -82.4|San Juan 18.5 -66.1|Santo Domingo 18.5 -69.9|Guatemala City 14.6 -90.5|Antigua 14.6 -90.7|Lake Atitlán 14.7 -91.2|San Salvador 13.7 -89.2|Tegucigalpa 14.1 -87.2|Managua 12.1 -86.3|San José 9.9 -84.1|Panama City 9 -79.5|Bogotá 4.7 -74.1|Medellín 6.2 -75.6|Cartagena 10.4 -75.5|Caracas 10.5 -66.9|Quito -0.2 -78.5|Galápagos -0.7 -90.4|Lima -12 -77|Cusco -13.5 -72|Machu Picchu -13.2 -72.5|Iquitos -3.7 -73.3|La Paz -16.5 -68.1|Salar de Uyuni -20.1 -67.5|Santiago -33.4 -70.7|Atacama -23 -68.2|Easter Island -27.1 -109.4|Patagonia -50.3 -72.3|Ushuaia -54.8 -68.3|Buenos Aires -34.6 -58.4|Mendoza -32.9 -68.8|Montevideo -34.9 -56.2|Asunción -25.3 -57.6|Rio de Janeiro -22.9 -43.2|São Paulo -23.6 -46.6|Salvador -13 -38.5|Manaus -3.1 -60|New York 40.7 -74|Boston 42.4 -71.1|Philadelphia 40 -75.2|Washington 38.9 -77|Atlanta 33.7 -84.4|Miami 25.8 -80.2|Orlando 28.5 -81.4|New Orleans 30 -90.1|Nashville 36.2 -86.8|Asheville 35.6 -82.6|Chicago 41.9 -87.6|Detroit 42.3 -83|Minneapolis 45 -93.3|St. Louis 38.6 -90.2|Kansas City 39.1 -94.6|Dallas 32.8 -96.8|Austin 30.3 -97.7|Houston 29.8 -95.4|Denver 39.7 -105|Santa Fe 35.7 -105.9|Salt Lake City 40.8 -111.9|Moab 38.6 -109.5|Yellowstone 44.6 -110.5|Phoenix 33.4 -112.1|Sedona 34.9 -111.8|Grand Canyon 36.1 -112.1|Las Vegas 36.2 -115.1|Los Angeles 34.1 -118.2|San Diego 32.7 -117.2|San Francisco 37.8 -122.4|Yosemite 37.8 -119.6|Portland 45.5 -122.7|Seattle 47.6 -122.3|Anchorage 61.2 -149.9|Honolulu 21.3 -157.9|Maui 20.8 -156.3|Vancouver 49.3 -123.1|Banff 51.2 -115.6|Calgary 51 -114.1|Toronto 43.7 -79.4|Montreal 45.5 -73.6|Reykjavík 64.1 -21.9|London 51.5 -0.1|Edinburgh 56 -3.2|Dublin 53.3 -6.3|Paris 48.9 2.4|Lyon 45.8 4.8|Marseille 43.3 5.4|Nice 43.7 7.3|Lisbon 38.7 -9.1|Porto 41.1 -8.6|Brussels 50.8 4.4|Amsterdam 52.4 4.9|Berlin 52.5 13.4|Munich 48.1 11.6|Hamburg 53.6 10|Zurich 47.4 8.5|Interlaken 46.7 7.9|Vienna 48.2 16.4|Prague 50.1 14.4|Budapest 47.5 19|Kraków 50.1 19.9|Warsaw 52.2 21|Copenhagen 55.7 12.6|Stockholm 59.3 18.1|Oslo 59.9 10.8|Tromsø 69.6 19|Helsinki 60.2 24.9|Rome 41.9 12.5|Florence 43.8 11.3|Venice 45.4 12.3|Milan 45.5 9.2|Naples 40.9 14.3|Athens 38 23.7|Santorini 36.4 25.4|Dubrovnik 42.7 18.1|Belgrade 44.8 20.5|Bucharest 44.4 26.1|Sofia 42.7 23.3|Kyiv 50.5 30.5|Moscow 55.8 37.6|Istanbul 41 29|Cappadocia 38.6 34.8|Göbekli Tepe 37.2 38.9|Tbilisi 41.7 44.8|Jerusalem 31.8 35.2|Petra 30.3 35.4|Beirut 33.9 35.5|Cairo 30 31.2|Giza 30 31.1|Luxor 25.7 32.6|Marrakesh 31.6 -8|Fez 34 -5|Tunis 36.8 10.2|Dakar 14.7 -17.4|Accra 5.6 -0.2|Lagos 6.5 3.4|Addis Ababa 9 38.7|Lalibela 12 39|Nairobi -1.3 36.8|Kilimanjaro -3.1 37.4|Zanzibar -6.2 39.2|Victoria Falls -17.9 25.9|Cape Town -33.9 18.4|Johannesburg -26.2 28|Antananarivo -18.9 47.5|Dubai 25.2 55.3|Tehran 35.7 51.4|Samarkand 39.7 67|Delhi 28.6 77.2|Mumbai 19.1 72.9|Goa 15.3 74|Varanasi 25.3 83|Kathmandu 27.7 85.3|Everest 28 86.9|Lhasa 29.7 91.1|Thimphu 27.5 89.6|Colombo 6.9 79.9|Bangkok 13.8 100.5|Chiang Mai 18.8 99|Angkor Wat 13.4 103.9|Hanoi 21 105.8|Ho Chi Minh City 10.8 106.7|Luang Prabang 19.9 102.1|Kuala Lumpur 3.1 101.7|Singapore 1.4 103.8|Bali -8.4 115.2|Jakarta -6.2 106.8|Manila 14.6 121|Hong Kong 22.3 114.2|Shanghai 31.2 121.5|Beijing 39.9 116.4|Taipei 25 121.6|Seoul 37.6 127|Tokyo 35.7 139.7|Kyoto 35 135.8|Osaka 34.7 135.5|Ulaanbaatar 47.9 106.9|Sydney -33.9 151.2|Melbourne -37.8 145|Uluru -25.3 131|Auckland -36.8 174.8|Queenstown -45 168.7|Fiji -17.8 178|Tahiti -17.7 -149.4|Antarctica -75 0`
  .split('|').map((s) => { const m = /^(.+) (-?[\d.]+) (-?[\d.]+)$/.exec(s); return { name: m[1], lat: +m[2], lon: +m[3] }; });
