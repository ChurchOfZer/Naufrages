// [code, nom anglais (données), dossier, nom, « de » + nom]
const p=(s,f)=>s.trim().split('\n').map(l=>{const[c,en,fr,de]=l.split('|');return{c,en,fr,de,dir:fr.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’' .]+/g,'-').replace(/-+$/,''),...f}});
export const US=p(`01|Alabama|Alabama|de l’Alabama
02|Alaska|Alaska|de l’Alaska
03|Arizona|Arizona|de l’Arizona
04|Arkansas|Arkansas|de l’Arkansas
05|California|Californie|de la Californie
06|Colorado|Colorado|du Colorado
07|Connecticut|Connecticut|du Connecticut
08|Delaware|Delaware|du Delaware
09|District of Columbia|District de Columbia|du District de Columbia
10|Florida|Floride|de la Floride
11|Georgia|Géorgie|de la Géorgie
12|Hawaii|Hawaï|d’Hawaï
13|Idaho|Idaho|de l’Idaho
14|Illinois|Illinois|de l’Illinois
15|Indiana|Indiana|de l’Indiana
16|Iowa|Iowa|de l’Iowa
17|Kansas|Kansas|du Kansas
18|Kentucky|Kentucky|du Kentucky
19|Louisiana|Louisiane|de la Louisiane
20|Maine|Maine|du Maine
21|Maryland|Maryland|du Maryland
22|Massachusetts|Massachusetts|du Massachusetts
23|Michigan|Michigan|du Michigan
24|Minnesota|Minnesota|du Minnesota
25|Mississippi|Mississippi|du Mississippi
26|Missouri|Missouri|du Missouri
27|Montana|Montana|du Montana
28|Nebraska|Nebraska|du Nebraska
29|Nevada|Nevada|du Nevada
30|New Hampshire|New Hampshire|du New Hampshire
31|New Jersey|New Jersey|du New Jersey
32|New Mexico|Nouveau-Mexique|du Nouveau-Mexique
33|New York|État de New York|de l’État de New York
34|North Carolina|Caroline du Nord|de la Caroline du Nord
35|North Dakota|Dakota du Nord|du Dakota du Nord
36|Ohio|Ohio|de l’Ohio
37|Oklahoma|Oklahoma|de l’Oklahoma
38|Oregon|Oregon|de l’Oregon
39|Pennsylvania|Pennsylvanie|de la Pennsylvanie
40|Rhode Island|Rhode Island|du Rhode Island
41|South Carolina|Caroline du Sud|de la Caroline du Sud
42|South Dakota|Dakota du Sud|du Dakota du Sud
43|Tennessee|Tennessee|du Tennessee
44|Texas|Texas|du Texas
45|Utah|Utah|de l’Utah
46|Vermont|Vermont|du Vermont
47|Virginia|Virginie|de la Virginie
48|Washington|État de Washington|de l’État de Washington
49|West Virginia|Virginie-Occidentale|de la Virginie-Occidentale
50|Wisconsin|Wisconsin|du Wisconsin
51|Wyoming|Wyoming|du Wyoming`,{k:'US'});
export const CAN=p(`AB|Alberta|Alberta|de l’Alberta
BC|British Columbia|Colombie-Britannique|de la Colombie-Britannique
PE|Prince Edward Island|Île-du-Prince-Édouard|de l’Île-du-Prince-Édouard
MB|Manitoba|Manitoba|du Manitoba
NB|New Brunswick|Nouveau-Brunswick|du Nouveau-Brunswick
NS|Nova Scotia|Nouvelle-Écosse|de la Nouvelle-Écosse
NU|Nunavut|Nunavut|du Nunavut
ON|Ontario|Ontario|de l’Ontario
SK|Saskatchewan|Saskatchewan|de la Saskatchewan
NL|Newfoundland and Labrador|Terre-Neuve-et-Labrador|de Terre-Neuve-et-Labrador
NT|Northwest Territories|Territoires du Nord-Ouest|des Territoires du Nord-Ouest
YT|Yukon|Yukon|du Yukon`,{k:'CA'});
export const MEX=p(`01|ags|Aguascalientes|de l’Aguascalientes
02|bc|Basse-Californie|de la Basse-Californie
03|bcs|Basse-Californie du Sud|de la Basse-Californie du Sud
04|camp|Campeche|du Campeche
05|coah|Coahuila|du Coahuila
06|col|Colima|du Colima
07|chis|Chiapas|du Chiapas
08|chih|Chihuahua|du Chihuahua
09|cdmx|Mexico (ville)|de la ville de Mexico
10|dgo|Durango|du Durango
11|gto|Guanajuato|du Guanajuato
12|gro|Guerrero|du Guerrero
13|hgo|Hidalgo|de l’Hidalgo
14|jal|Jalisco|du Jalisco
15|mex|État de Mexico|de l’État de Mexico
16|mich|Michoacán|du Michoacán
17|mor|Morelos|du Morelos
18|nay|Nayarit|du Nayarit
19|nl|Nuevo León|du Nuevo León
20|oax|Oaxaca|de l’Oaxaca
21|pue|Puebla|du Puebla
22|qro|Querétaro|du Querétaro
23|qr|Quintana Roo|du Quintana Roo
24|slp|San Luis Potosí|du San Luis Potosí
25|sin|Sinaloa|du Sinaloa
26|son|Sonora|du Sonora
27|tab|Tabasco|du Tabasco
28|tamps|Tamaulipas|du Tamaulipas
29|tlax|Tlaxcala|du Tlaxcala
30|ver|Veracruz|du Veracruz
31|yuc|Yucatán|du Yucatán
32|zac|Zacatecas|du Zacatecas`,{k:'MX'});
