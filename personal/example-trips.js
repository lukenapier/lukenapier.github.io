// Trips to look around in. They are only examples: pressing "Keep it" copies one into the private repo, where moments and photos can be added.
const trip = (id, title, when, places) => ({ id, section: 'travel', title, body: '', tags: [], date: when + '-01-01', when, media: [], created: when + '-01-01T12:00:00.000Z', places });
export const TRIPS = [
  trip('20140101-e0000001', 'Europe', '2014', [
    {"key":"x1","name":"UK","spots":[{"key":"x2","name":"London","lat":51.51,"lon":-0.13,"in":"United Kingdom"},{"key":"x3","name":"Southampton","lat":50.9,"lon":-1.4,"in":"United Kingdom"}],"lat":52.8,"lon":-1.74},
    {"key":"x4","name":"Guernsey","lat":49.48,"lon":-2.53},
    {"key":"x5","name":"Ireland","spots":[{"key":"x6","name":"Dublin","lat":53.33,"lon":-6.25,"in":"Ireland"},{"key":"x7","name":"Cobh","lat":51.85,"lon":-8.29,"in":"Ireland"}],"lat":53.15,"lon":-7.57},
    {"key":"x8","name":"Scotland","spots":[{"key":"x9","name":"Cardross","lat":55.96,"lon":-4.65,"in":"United Kingdom"},{"key":"x10","name":"Edinburgh","lat":55.95,"lon":-3.2,"in":"United Kingdom"},{"key":"x11","name":"Inverness","maybe":true,"lat":57.48,"lon":-4.22,"in":"United Kingdom"},{"key":"x12","name":"Glasgow","lat":55.87,"lon":-4.26,"in":"United Kingdom"}],"lat":56.8,"lon":-4.2},
    {"key":"x13","name":"France","spots":[{"key":"x14","name":"Bordeaux","lat":44.84,"lon":-0.58,"in":"France"},{"key":"x15","name":"Normandy","lat":49.1,"lon":-0.1}],"lat":47.06,"lon":2.51},
  ]),
  trip('20160101-e0000002', 'Hawaii', '2016', [
    {"key":"x16","name":"O'ahu","spots":[{"key":"x17","name":"Waikiki","lat":21.29,"lon":-157.84,"in":"Hawaii, United States"},{"key":"x18","name":"Kāneʻohe","lat":21.4,"lon":-157.8,"in":"Hawaii, United States"}],"lat":21.47,"lon":-157.98},
    {"key":"x19","name":"Maui","spots":[{"key":"x20","name":"Honokalani Beach","lat":20.79,"lon":-156},{"key":"x21","name":"Lahaina Banyan Tree","lat":20.87,"lon":-156.68}],"lat":20.8,"lon":-156.33},
  ]),
  trip('20190101-e0000003', 'Mediterranean', '2019', [
    {"key":"x22","name":"Italy","spots":[{"key":"x23","name":"Rome","lat":41.89,"lon":12.51,"in":"Italy"},{"key":"x24","name":"Civitavecchia","lat":42.09,"lon":11.8,"in":"Italy"}],"lat":43.48,"lon":11.73},
    {"key":"x25","name":"Spain","spots":[{"key":"x26","name":"Barcelona","lat":41.39,"lon":2.16,"in":"Spain"}],"lat":40.58,"lon":-3.26},
    {"key":"x27","name":"Greece","spots":[{"key":"x28","name":"Santorini","lat":36.4,"lon":25.4}],"lat":38.98,"lon":23.02},
    {"key":"x29","name":"Malta","spots":[{"key":"x30","name":"Blue grotto","lat":35.82,"lon":14.46,"in":"Malta"}],"lat":35.92,"lon":14.43},
    {"key":"x31","name":"Vatican City","spots":[{"key":"x32","name":"Vatican","lat":41.9,"lon":12.45,"in":"Vatican City"}],"lat":41.9,"lon":12.45},
  ]),
];
