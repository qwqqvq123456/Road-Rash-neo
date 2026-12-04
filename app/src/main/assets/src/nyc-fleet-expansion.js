// The supplied three vehicle sheets contain 30 distinct looks after duplicate
// supercar colours are merged. Three NYC bus bodies complete this expansion.
// Width is the painted end-view width in the established NYC art units.
export const nycFleetExpansion=[
 ['uptown-fit','commuters-a',0,96,'car',4.0],['city-taupe','commuters-a',1,103,'car',4.4],
 ['forest-white','commuters-a',2,110,'suv',4.6],['corolla-champagne','commuters-a',3,103,'car',4.5],
 ['metro-hatch','commuters-b',0,99,'car',4.0],['odyssey-graphite','commuters-b',1,113,'suv',5.1],
 ['outback-navy','commuters-b',2,107,'suv',4.8],['camry-pearl','commuters-b',3,105,'car',4.9],
 ['microvan-blue','commuters-c',0,91,'suv',3.4],['civic-silver','commuters-c',1,103,'car',4.6],
 ['flatbed-white','commuters-c',2,91,'suv',3.4],['golf-estate','commuters-c',3,104,'car',4.6],
 ['highlander-cab','city-luxury-a',0,113,'taxi',4.9],['highlander-black','city-luxury-a',1,113,'suv',4.9],
 ['tiguan-navy','city-luxury-a',2,107,'suv',4.7],['executive-graphite','city-luxury-a',3,104,'car',4.7],
 ['executive-white','city-luxury-b',0,104,'car',4.7],['sprinter-panel','city-luxury-b',1,119,'suv',6.0],
 ['s-class-black','city-luxury-b',2,109,'car',5.3],['q7-navy','city-luxury-b',3,113,'suv',5.1],
 ['m4-grey','city-sports',0,106,'car',4.7],['gt3-red','city-sports',1,105,'car',4.6],
 ['roadster-blue','city-sports',2,103,'car',4.4],['aventador-grey','city-sports',3,116,'car',4.8],
 ['aventador-white','city-supercars',0,116,'car',4.8],['aventador-black','city-supercars',1,116,'car',4.8],
 ['aventador-orange','city-supercars',2,116,'car',4.8],['aventador-red','city-supercars',3,116,'car',4.8],
 ['aventador-blue','city-buses',0,116,'car',4.8],['aventador-lime','city-buses',1,116,'car',4.8],
 ['mta-orion','city-buses',2,147,'bus',12.0],['mta-xcelsior','city-buses',3,147,'bus',12.2],
 ['mta-articulated','articulated-bus',0,147,'bus',18.3],
];
export const nycExpandedVehicle=new Map(nycFleetExpansion.map(([id,,,width,category,length])=>[id,{width,category,length}]));
