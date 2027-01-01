// Stand-in pictures for places that have none of their own yet, so the globe and the film have something to show.
// Each is somebody's photo from Flickr under CC BY 2.0 (found through Open Images): width, height, title, who took it, where it lives.
// They are never saved into an entry. The moment a place has a photo of its own, these stop showing there.
const PICS = {
  london: [
    [900, 600, "Tower Bridge, London", "Tony Webster", "https://www.flickr.com/photos/diversey/15753982286"],
    [900, 675, "London Eye, St Thomas's Hospital & Lambeth Palace from Vauxhall Bridge", "Robert Cutts", "https://www.flickr.com/photos/panr/3292194891"],
    [900, 675, "Tower Bridge of London. Puente de la Torre de Londres. Inglaterra.", "Álvaro JB", "https://www.flickr.com/photos/131095140@N07/16790774442"],
  ],
  southampton: [
    [900, 675, "Southampton Water", "J D Mack", "https://www.flickr.com/photos/29108968@N06/2934708821"],
    [900, 600, "P&O Cruises Britannia Southampton Arriva;", "Gary Bembridge", "https://www.flickr.com/photos/tipsfortravellers/16550825969"],
    [900, 629, "Southampton Container Dock", "Nigel Brown", "https://www.flickr.com/photos/nigel_brown/7176035470"],
  ],
  guernsey: [
    [675, 900, "Standing Stone, Guernsey", "Alistair Young", "https://www.flickr.com/photos/ajy/2621915482"],
    [900, 900, "German ranging tower on #Guernsey #WWII #Channelislands", "Stefan Krasowski", "https://www.flickr.com/photos/rapidtravelchai/15627848077"],
    [900, 675, "Victor Hugo Statue in the Candie Gardens on Guernsey", "Heather Cowper", "https://www.flickr.com/photos/heatheronhertravels/10023208823"],
  ],
  dublin: [
    [900, 675, "River Liffey, Dublin, Ireland", "eutrophication&amp;hypoxia", "https://www.flickr.com/photos/48722974@N07/4606575785"],
    [900, 677, "Temple Bar, Dublin", "Alan Bruce", "https://www.flickr.com/photos/qole2/5203637288"],
    [900, 675, "Trinity College, Dublin", "Fred von Lohmann", "https://www.flickr.com/photos/vonlohmann/5923390552"],
  ],
  cobh: [
    [900, 602, "Camí de Cobh", "Núria i JC", "https://www.flickr.com/photos/nuriaijoancarles/2098291399"],
    [900, 630, "Cobh", "psyberartist", "https://www.flickr.com/photos/psyberartist/8103162335"],
    [900, 675, "Cruise ship in Cobh", "Jeremy Keith", "https://www.flickr.com/photos/adactio/2470922088"],
  ],
  cardross: [
    [900, 675, "Yacht on Loch Lomond", "A Bremner", "https://www.flickr.com/photos/scoobygirl/114667184"],
    [900, 675, "Loch Lomond", "Caspy2003", "https://www.flickr.com/photos/casper_thessaloniki/5187283641"],
    [900, 675, "Loch Lomond", "Rincewind42", "https://www.flickr.com/photos/derekharkness/7821845328"],
  ],
  edinburgh: [
    [900, 824, "Edinburgh Castle", "Narasimman Jayaraman", "https://www.flickr.com/photos/narasclicks/4686383645"],
    [900, 686, "Edinburgh Old Town 3", "Ronnie Macdonald", "https://www.flickr.com/photos/ronmacphotos/5797231061"],
    [900, 656, "back of Edinburgh Castle", "Jennifer Boyer", "https://www.flickr.com/photos/jenniferboyer/180851130"],
  ],
  inverness: [
    [900, 327, "Inverness Panorama", "Narasimman Jayaraman", "https://www.flickr.com/photos/narasclicks/4676356203"],
    [768, 810, "LP--scotland-inverness2159", "Louise Python", "https://www.flickr.com/photos/louisepython/15867594756/"],
    [900, 675, "Loch Ness", "Andrew Crump", "https://www.flickr.com/photos/anaru/3877266534"],
  ],
  glasgow: [
    [900, 600, "Kelvingrove Park, Glasgow.", "Jose Francisco Del Valle Mojica", "https://www.flickr.com/photos/pacomexico/16572827439"],
    [900, 602, "Kelvingrove Art Gallery and Museum, Glasgow, Scotland", "O Palsson", "https://www.flickr.com/photos/opalsson/14298023896"],
    [900, 600, "Glasgow RC Cathedral", "Michael D Beckwith", "https://www.flickr.com/photos/118118485@N05/12643538923"],
  ],
  bordeaux: [
    [599, 900, "Facade, Bordeaux Cathedral", "Jim Whitehead", "https://www.flickr.com/photos/jimwhiteheaducsc/6339753046"],
    [900, 600, "Bordeaux region - snow in the vineyards", "muffinn", "https://www.flickr.com/photos/mwf2005/7027695659"],
    [900, 600, "31/01/2014 20h00 - Bordeaux inondation Quai des Marques Garonne overflow Pont Ch", "SuperCar-RoadTrip.fr", "https://www.flickr.com/photos/xavier33300/12240518623"],
  ],
  normandy: [
    [900, 600, "Mont Saint-Michel Castle - HDR", "Nicolas Raymond", "https://www.flickr.com/photos/82955120@N05/12023482735"],
    [603, 900, "Rainy Day Honfleur, France", "Julia Maudlin", "https://www.flickr.com/photos/juliamaudlin/15033267316"],
    [675, 900, "Etretat - Aiguille de Belval", "Romain Cloff", "https://www.flickr.com/photos/romaincloff/6700323793"],
  ],
  barcelona: [
    [785, 900, "Sagrada Familia Barcelona", "alvizlo", "https://www.flickr.com/photos/alvizlo/2551342245"],
    [900, 675, "Barcelona Skyline", "Francisco Gonzalez", "https://www.flickr.com/photos/franciscojgonzalez/6286572329"],
    [900, 600, "Windows, Sagrada Familia, Barcelona", "Sharon Mollerus", "https://www.flickr.com/photos/clairity/3873035219"],
  ],
  rome: [
    [900, 675, "The Colosseum, Rome, early September, noon.", "Mark McElroy", "https://www.flickr.com/photos/madebymark/4970244477"],
    [900, 675, "Roman Forum", "HarshLight", "https://www.flickr.com/photos/harshlight/2987914733"],
    [900, 600, "Dome of the Pantheon - Rome, Italy", "Artotem", "https://www.flickr.com/photos/artotemsco/18586049398"],
  ],
  vatican: [
    [900, 633, "Entardecer no Vaticano", "Pedro Dias", "https://www.flickr.com/photos/mrconguito/311480017"],
    [900, 599, "Front facade of St Peter's, Vatican", "Andy Hay", "https://www.flickr.com/photos/andyhay/10068935334"],
    [900, 608, "Rome - Vatican City Gardens", "David Ohmer", "https://www.flickr.com/photos/the-o/2215035076/"],
  ],
  bluegrotto: [
    [900, 675, "Entering the Blue Grotto", "Brad Coy", "https://www.flickr.com/photos/bradfordcoy/5854488049"],
    [900, 598, "hike to the Blue Grotto, Malta", "Tobias Scheck", "https://www.flickr.com/photos/uncloned/14056763203"],
  ],
  santorini: [
    [900, 596, "Santorini-Village of Oia 2", "Bruce Harlick", "https://www.flickr.com/photos/brucehh/7627194894"],
    [900, 600, "Santorini church", "Arian Zwegers", "https://www.flickr.com/photos/azwegers/6244972242"],
    [598, 900, "Santorini, #Greece", "2il org", "https://www.flickr.com/photos/78134895@N03/12938861163"],
  ],
  waikiki: [
    [900, 507, "Waikiki Coast, Honolulu (503272)", "Robert Linsdell", "https://www.flickr.com/photos/boblinsdell/17088384160"],
    [900, 675, "Waikiki Banyan Tree", "lettawren", "https://www.flickr.com/photos/32615476@N05/10803935483"],
  ],
  kaneohe: [
    [900, 675, "Byodo-In temple", "CapriMe", "https://www.flickr.com/photos/displacedworld/5435551822"],
    [900, 504, "Mount Olomana - Kailua ≡  Eric Tessmer, Molokai, Hawaii", "Eric Tessmer", "https://www.flickr.com/photos/erictessmer/8731682259"],
    [900, 675, "Sea Turtle Surfacing - Lanikai Beach, Oahu", "Thomas Shahan", "https://www.flickr.com/photos/49580580@N02/14280626425"],
  ],
  lahainabanyantree: [
    [900, 599, "Banyan Tree in Lahaina, Hawaii", "Samantha Levang", "https://www.flickr.com/photos/samanthalevang/14272794208"],
    [900, 600, "Lahaina, Maui Island, Hawai'i", "Prayitno / Thank you for (9 millions +) views", "https://www.flickr.com/photos/prayitnophotography/16611313981"],
    [900, 599, "Lahaina, Maui", "yukihiro.m", "https://www.flickr.com/photos/matsudayukihiro/5003945446/"],
  ],
  honokalanibeach: [
    [900, 600, "Road to Hana, Maui", "Aussie Assault", "https://www.flickr.com/photos/aussieassault/15647320548"],
    [900, 675, "Pailoa Bay, Hana, Maui", "Chris Bucka", "https://www.flickr.com/photos/chrisbucka/10230409096"],
    [900, 675, "The Road to Hana, Maui, Hawaii", "Mike Johnston", "https://www.flickr.com/photos/mikejsolutions/75411538"],
  ],
};
const plain = (name) => String(name || '').normalize('NFD').toLowerCase().replace(/[^a-z]/g, '');
export const SAMPLES = Object.keys(PICS);
export const samplesFor = (name) => { const k = { vaticancity: 'vatican' }[plain(name)] || plain(name); return (Object.hasOwn(PICS, k) ? PICS[k] : []).map(([w, h, title, by, link], i) => ({ sample: true, src: `/personal/samples/${k}-${i + 1}.webp`, w, h, title, by, link })); };
