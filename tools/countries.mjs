// ISO code of every page, and where update.mjs finds its debt: IMF (share of GDP, times the GDP of the same release), AMECO (amounts), or by hand.
const IMF = `ZAF Afrique-du-Sud, ALB Albanie, DZA Algerie, AND Andorre, SAU Arabie-saoudite, ARG Argentine, BGD Bangladesh, BLR Bielorussie, BOL Bolivie,
BIH Bosnie-Herzegovine, BRA Bresil, CHL Chili, CHN Chine, COL Colombie, CRI Costa-Rica, EGY Egypte, ARE Emirats-arabes-unis, ETH Ethiopie, GEO Georgie,
GHA Ghana, IND Inde, IDN Indonesie, IRQ Irak, IRN Iran, ISL Islande, KAZ Kazakhstan, KWT Koweit, LAO Laos, LBN Liban, LBY Libye, LIE Liechtenstein,
LUX Luxembourg, MDG Madagascar, MYS Malaisie, MLI Mali, MAR Maroc, MEX Mexique, MNG Mongolie, MNE Montenegro, NPL Nepal, NER Niger, NGA Nigeria,
NZL Nouvelle-Zelande, OMN Oman, UGA Ouganda, PAK Pakistan, PAN Panama, PRY Paraguay, PER Perou, PHL Philippines, QAT Qatar, ROU Roumanie, RUS Russie,
RWA Rwanda, SEN Senegal, TWN Taiwan, THA Thailande, TGO Togo, TUR Turquie, UKR Ukraine, VEN Venezuela, VNM Viet-Nam, YEM Yemen, ZWE Zimbabwe`;
const AMECO = `AUT Autriche, BEL Belgique, BGR Bulgarie, HRV Croatie, ESP Espagne, EST Estonie, USA Etats-Unis, FIN Finlande, FRA France, GRC Grece,
HUN Hongrie, IRL Irlande, ITA Italie, JPN Japon, LTU Lituanie, NLD Pays-Bas, POL Pologne, PRT Portugal, GBR Royaume-Uni, SVN Slovenie, SWE Suede,
CZE Tchequie`;
const HAND = `DEU Allemagne, AUS Australie, CAN Canada, KOR Coree-du-Sud, CUB Cuba, DNK Danemark, CYM Iles-Caimans, MCO Monaco, NOR Norvege, QUE Quebec,
SOM Somalie, CHE Suisse`;
/** { page folder: [ISO code, 'imf' | 'ameco' | 'hand'] }. QUE stands for Québec, which has no code of its own. */
export const SOURCE = {};
for (const [from, list] of Object.entries({ imf: IMF, ameco: AMECO, hand: HAND })) for (const s of list.split(/,\s+/)) { const [iso, dir] = s.split(' '); SOURCE[dir] = [iso, from]; }
