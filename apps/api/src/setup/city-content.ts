/*
 * Hand-written text for each city's rentals page (/properties/rent/<city>),
 * written into city.rentContent by the setup job `city-content-v1` where the
 * field is empty or still the first, generic wording. Text an admin wrote in
 * Dashboard → Cities is never replaced. Keys are city slugs.
 *
 *   intro    who rents in the city and what the market is like
 *   areas    [area slug, label, why] — linked only when the area exists
 *   stock    what is commonly available
 *   money    rent, advance and deposit habits in the city
 *   tips     what to check before signing
 *   nearby   other city slugs to link
 */

export interface CityRentText {
  intro: string;
  areas: [string, string, string][];
  stock: string;
  money: string;
  tips: string[];
  nearby: string[];
}

export const CITY_RENT_TEXT: Record<string, CityRentText> = {
  lahore: {
    intro:
      'Lahore has the largest rental market in Punjab. Families move here for schools and jobs, students come for the universities on Canal Road and in Johar Town, and offices in Gulberg keep demand for flats steady. Most rentals are portions of family houses — upper or lower — alongside whole houses in the big housing societies.',
    areas: [
      ['johar-town', 'Johar Town', 'portions and houses close to Expo Centre, hospitals and universities, at mid-range rents.'],
      ['dha-phase-5', 'DHA Phase 5', 'newer houses and the city’s best-known commercial areas; higher rents, steady upkeep.'],
      ['bahria-town', 'Bahria Town', 'gated living with its own schools, parks and mosques; popular with families moving from other cities.'],
      ['model-town', 'Model Town', 'older, larger plots in a quiet green layout, often split into portions.'],
      ['gulberg', 'Gulberg', 'flats and offices near MM Alam Road, Liberty and the main business district.'],
      ['wapda-town', 'Wapda Town', 'family portions at moderate rents with good access to Raiwind Road and the Ring Road.'],
      ['allama-iqbal-town', 'Allama Iqbal Town', 'central, established area with portions and rooms near Moon Market.'],
    ],
    stock:
      '5 and 10 marla houses and their upper and lower portions make up most listings, with 1 kanal houses in DHA and Bahria Town, flats in Gulberg and the new high-rises, and furnished rooms and hostels around the universities.',
    money:
      'Landlords commonly ask for one or two months’ rent in advance plus a refundable security deposit, and an annual increase of around 10% is usual in agreements. Society maintenance is sometimes included in the rent and sometimes charged separately — ask before you agree.',
    tips: [
      'Check whether the portion has its own electricity and gas meters; shared meters cause most disputes.',
      'In older areas, ask about water pressure on upper floors and whether there is an overhead tank.',
      'Register the rent agreement at the local police station (tenant registration is required in Punjab).',
    ],
    nearby: ['gujranwala', 'faisalabad', 'sahiwal', 'sialkot'],
  },
  islamabad: {
    intro:
      'Islamabad’s rental market is shaped by government jobs, embassies, NGOs and families relocating for schools. The city is divided into sectors, each with its own markets, and rents fall the further you go from the F-sectors. Portions in houses are the most common rental, with houses, flats and annexes across the newer housing schemes.',
    areas: [
      ['g-11', 'G-11', 'popular sector for families and young professionals, close to the Kashmir Highway.'],
      ['f-10', 'F-10', 'central and well kept, near markets and the F-9 park; higher rents.'],
      ['e-11', 'E-11', 'flats and houses near the Margalla foothills and the motorway.'],
      ['i-8', 'I-8', 'portions and houses at mid-range rents, close to the IJP Road and Faizabad.'],
      ['bahria-town', 'Bahria Town', 'gated phases with new houses and flats, shared with Rawalpindi.'],
      ['dha-phase-2', 'DHA Phase 2', 'newer houses on the GT Road side with planned amenities.'],
      ['b-17', 'B-17', 'affordable new houses and portions along the motorway.'],
    ],
    stock:
      'Upper and lower portions of 10 marla and 1 kanal houses lead the market, with full houses in the F and E sectors, flats in E-11 and the high-rises, and basements and annexes that rent for less.',
    money:
      'Advances of one to three months’ rent plus a security deposit are typical, and many agreements are for 11 months or a year with a fixed increase. Embassy and NGO tenants often pay several months up front.',
    tips: [
      'Confirm the house is in a CDA-approved sector or society and that the landlord owns it.',
      'Ask whether gas is available — some newer areas run on cylinders.',
      'Register as a tenant at the local police station or through the online Islamabad Police portal.',
    ],
    nearby: ['rawalpindi', 'abbottabad', 'lahore'],
  },
  rawalpindi: {
    intro:
      'Rawalpindi is where many people working in Islamabad choose to live for lower rents. Old neighbourhoods around Saddar and Satellite Town sit beside large new developments in Bahria Town and DHA, and the Metro Bus links both cities.',
    areas: [
      ['bahria-town', 'Bahria Town', 'houses and flats across the phases, with schools and hospitals inside.'],
      ['satellite-town', 'Satellite Town', 'established family area with portions close to Murree Road and Commercial Market.'],
      ['saddar', 'Saddar', 'rooms, flats and shops in the old commercial centre.'],
      ['westridge', 'Westridge', 'quiet residential area near the cantonment.'],
      ['chaklala-scheme-3', 'Chaklala Scheme 3', 'houses near the old airport and Range Road.'],
      ['adiala-road', 'Adiala Road', 'newer housing schemes with lower rents.'],
    ],
    stock:
      '5 and 10 marla houses and portions are the most common, with flats in Bahria Town and rooms around Saddar and Committee Chowk.',
    money:
      'A month or two in advance plus a security deposit is standard. Rents in Bahria Town are noticeably higher than in the older parts of the city.',
    tips: [
      'In low-lying areas near Nullah Leh, ask about flooding in the monsoon.',
      'Check the commute to Islamabad at rush hour from the area you choose.',
      'Tenant registration with the police is required in Punjab.',
    ],
    nearby: ['islamabad', 'abbottabad', 'gujranwala'],
  },
  karachi: {
    intro:
      'Karachi’s rental market is the biggest in the country and is dominated by flats. Families, students and people moving for work rent apartments across Gulshan-e-Iqbal, Gulistan-e-Jauhar and North Nazimabad, while bungalows and sea-side apartments in DHA and Clifton serve the upper end. Commute time matters as much as rent.',
    areas: [
      ['gulshan-e-iqbal', 'Gulshan-e-Iqbal', 'flats and portions at mid-range rents, near universities and hospitals.'],
      ['gulistan-e-jauhar', 'Gulistan-e-Jauhar', 'large apartment blocks, often with lifts and parking, at moderate rents.'],
      ['north-nazimabad', 'North Nazimabad', 'planned blocks with houses and portions, well served by markets.'],
      ['clifton', 'Clifton', 'sea-facing apartments and older bungalows close to Do Darya and the malls.'],
      ['dha-phase-6', 'DHA Phase 6', 'bungalows and modern apartments with higher rents.'],
      ['pechs', 'PECHS', 'central location on Shahrah-e-Faisal and Tariq Road, mixed homes and offices.'],
      ['bahria-town-karachi', 'Bahria Town Karachi', 'newer houses and flats on the Superhighway at lower rents.'],
    ],
    stock:
      'Two and three bedroom flats make up most listings, with portions in houses, bungalows in DHA and Clifton, and shops and offices along the main roads.',
    money:
      'Landlords usually ask for a security deposit of a few months’ rent and the first month in advance; building maintenance is normally paid by the tenant. Agreements are commonly for 11 months.',
    tips: [
      'Ask about water supply: many buildings depend on tankers in summer, which adds to the monthly cost.',
      'Check the lift, generator and parking in apartment blocks, and who pays maintenance.',
      'Register the tenancy with the Sindh Police (online or at the local station).',
    ],
    nearby: ['hyderabad', 'sukkur', 'quetta'],
  },
  multan: {
    intro:
      'Multan’s rentals serve government employees, students at Bahauddin Zakariya University and Nishtar, and families from across southern Punjab. Most homes are houses and portions in planned colonies, with new housing societies growing along the bypass roads.',
    areas: [
      ['gulgasht-colony', 'Gulgasht Colony', 'central family area with portions, shops and restaurants.'],
      ['bosan-road', 'Bosan Road', 'houses and portions on the way to the university and the motorway.'],
      ['dha-multan', 'DHA Multan', 'new, planned houses with higher rents.'],
      ['shah-rukn-e-alam-colony', 'Shah Rukn-e-Alam Colony', 'established colony with moderate rents.'],
      ['wapda-town', 'Wapda Town', 'quiet portions and houses popular with families.'],
      ['cantt', 'Cantt', 'older bungalows and secure surroundings.'],
    ],
    stock: '5 and 10 marla houses and portions dominate, with rooms and hostels near the universities and shops in the city markets.',
    money: 'A month’s advance plus a security deposit is common. Rents are lower than in Lahore for similar homes.',
    tips: [
      'In summer, check the wiring can take air conditioners and ask about load-shedding in the area.',
      'Confirm the society’s approval status for newer schemes.',
      'Tenant registration with the police is required in Punjab.',
    ],
    nearby: ['bahawalpur', 'sahiwal', 'faisalabad'],
  },
  faisalabad: {
    intro:
      'Faisalabad’s textile industry brings workers, engineers and traders to the city, and the Agriculture University adds a large student population. Family houses and portions in planned colonies make up most rentals, with flats still uncommon.',
    areas: [
      ['madina-town', 'Madina Town', 'popular family area near Susan Road with markets and schools.'],
      ['peoples-colony', 'Peoples Colony', 'well-established area with portions and houses near D Ground.'],
      ['canal-road', 'Canal Road', 'newer houses and gated societies.'],
      ['kohinoor-city', 'Kohinoor City', 'central, with offices and family homes.'],
      ['eden-garden', 'Eden Garden', 'planned society with newer houses.'],
      ['jaranwala-road', 'Jaranwala Road', 'lower rents in growing societies.'],
    ],
    stock: 'Houses and portions of 5 to 10 marla lead, with rooms for students and workers, and shops and warehouses on the industrial side.',
    money: 'One or two months in advance plus security is usual. Rents rise near the main markets and in gated schemes.',
    tips: [
      'If you work in a mill on the outskirts, compare the commute before choosing an area.',
      'Ask about separate meters for each portion.',
      'Register the tenancy with the police.',
    ],
    nearby: ['lahore', 'sargodha', 'multan'],
  },
  peshawar: {
    intro:
      'Peshawar’s rentals serve families, government staff, students at the University of Peshawar and medical colleges, and people working with aid agencies. Hayatabad, the city’s planned township, holds most family rentals.',
    areas: [
      ['hayatabad', 'Hayatabad', 'planned phases with houses and portions, schools and parks.'],
      ['university-town', 'University Town', 'houses, rooms and offices close to the universities.'],
      ['university-road', 'University Road', 'flats, rooms and shops along the BRT route.'],
      ['dha-peshawar', 'DHA Peshawar', 'new planned houses on the city’s edge.'],
      ['regi-model-town', 'Regi Model Town', 'newer development with lower rents.'],
      ['cantt', 'Cantt', 'older bungalows and secure surroundings.'],
    ],
    stock: 'Houses and portions in Hayatabad, rooms and hostels around the universities, and shops on University Road.',
    money: 'An advance of one to three months plus security is common; aid-agency tenants often pay longer terms up front.',
    tips: [
      'Check security arrangements for the street and the house.',
      'Ask whether the house has gas and a reliable water source.',
      'Register the tenancy with the local police station.',
    ],
    nearby: ['islamabad', 'abbottabad', 'rawalpindi'],
  },
  gujranwala: {
    intro:
      'Gujranwala is an industrial city with a large trading community, and rentals are mostly houses and portions for families, with a growing number of gated societies along the GT Road.',
    areas: [
      ['satellite-town', 'Satellite Town', 'central family area close to markets.'],
      ['model-town', 'Model Town', 'established area with larger houses.'],
      ['citi-housing', 'Citi Housing', 'gated society with new houses.'],
      ['dc-colony', 'DC Colony', 'newer planned houses and portions.'],
      ['wapda-town', 'Wapda Town', 'moderate rents in a quiet setting.'],
    ],
    stock: 'Houses and portions of 5 and 10 marla, with shops and warehouses for traders.',
    money: 'A month or two in advance plus security is standard.',
    tips: ['Check the commute to the industrial estates.', 'Ask about separate meters.', 'Register the tenancy with the police.'],
    nearby: ['lahore', 'sialkot', 'rawalpindi'],
  },
  sialkot: {
    intro:
      'Sialkot’s export industries — sports goods, surgical instruments and leather — draw managers, engineers and workers, so rentals range from cantonment bungalows to rooms near the factories.',
    areas: [
      ['cantt', 'Cantt', 'secure, green and close to schools; the most sought-after area.'],
      ['kashmir-road', 'Kashmir Road', 'central with houses and shops.'],
      ['citi-housing', 'Citi Housing', 'gated society with newer houses.'],
      ['model-town', 'Model Town', 'family houses and portions.'],
      ['defence-road', 'Defence Road', 'newer houses on the way to the airport.'],
    ],
    stock: 'Family houses and portions, with rooms for workers and offices near the export zones.',
    money: 'An advance plus security deposit is normal; company leases often run for a year.',
    tips: ['Check distance to your factory or office.', 'Ask about drainage in the monsoon.', 'Register the tenancy with the police.'],
    nearby: ['gujranwala', 'lahore'],
  },
  hyderabad: {
    intro:
      'Hyderabad’s rentals serve families, government staff and students at the universities in Jamshoro. Latifabad and Qasimabad hold most family homes, with flats along Auto Bhan Road.',
    areas: [
      ['latifabad', 'Latifabad', 'large residential area with houses and portions at moderate rents.'],
      ['qasimabad', 'Qasimabad', 'close to the Indus bridge and the road to Jamshoro.'],
      ['auto-bhan-road', 'Auto Bhan Road', 'flats, shops and restaurants.'],
      ['citizen-colony', 'Citizen Colony', 'planned houses with newer construction.'],
      ['cantt', 'Cantt', 'older houses in secure surroundings.'],
    ],
    stock: 'Houses, portions and flats, with shops along the main roads.',
    money: 'A security deposit and an advance are usual; rents are well below Karachi’s.',
    tips: ['Ask about water supply and storage.', 'Check power backup for summer.', 'Register the tenancy with the Sindh Police.'],
    nearby: ['karachi', 'sukkur'],
  },
  quetta: {
    intro:
      'Quetta’s rentals are mostly family houses and portions for government staff, traders and students. Winters are harsh, so heating and gas supply shape what a house is worth.',
    areas: [
      ['jinnah-town', 'Jinnah Town', 'planned family area with larger houses.'],
      ['samungli-road', 'Samungli Road', 'houses near the airport and cantonment.'],
      ['shahbaz-town', 'Shahbaz Town', 'family homes at moderate rents.'],
      ['satellite-town', 'Satellite Town', 'established central area.'],
      ['chiltan-housing-scheme', 'Chiltan Housing Scheme', 'newer planned houses.'],
    ],
    stock: 'Houses and portions, with shops along Jinnah Road.',
    money: 'An advance and security deposit are customary; terms are often annual.',
    tips: ['Check gas pressure and heating before winter.', 'Ask about water supply.', 'Register the tenancy with the local police.'],
    nearby: ['karachi', 'multan'],
  },
  bahawalpur: {
    intro:
      'Bahawalpur’s tenants are students at the Islamia University and Quaid-e-Azam Medical College, government staff and families from the surrounding districts. Rents are among the lowest of Punjab’s cities.',
    areas: [
      ['model-town-a', 'Model Town A', 'central family area with houses and portions.'],
      ['satellite-town', 'Satellite Town', 'established neighbourhood near markets.'],
      ['dha-bahawalpur', 'DHA Bahawalpur', 'new planned houses.'],
      ['shadab-colony', 'Shadab Colony', 'moderate rents close to the city.'],
      ['yazman-road', 'Yazman Road', 'newer societies and lower rents.'],
    ],
    stock: 'Houses and portions, with rooms and hostels for students.',
    money: 'A month’s advance plus security is typical.',
    tips: ['Check cooling and power backup for the long summer.', 'Ask about separate meters.', 'Register the tenancy with the police.'],
    nearby: ['multan', 'sahiwal'],
  },
  sargodha: {
    intro:
      'Sargodha, a citrus-growing centre with a large air force base, has rentals mostly for families, government staff and students at the University of Sargodha.',
    areas: [
      ['satellite-town', 'Satellite Town', 'central family area.'],
      ['university-road', 'University Road', 'rooms and portions near the campus.'],
      ['new-satellite-town', 'New Satellite Town', 'newer houses at moderate rents.'],
      ['model-town', 'Model Town', 'established houses.'],
    ],
    stock: 'Houses and portions, with rooms for students.',
    money: 'An advance plus security deposit is normal.',
    tips: ['Ask about water quality and supply.', 'Check separate meters.', 'Register the tenancy with the police.'],
    nearby: ['faisalabad', 'lahore'],
  },
  sahiwal: {
    intro:
      'Sahiwal is a growing divisional city between Lahore and Multan, with rentals for families, teachers, medical staff and students.',
    areas: [
      ['farid-town', 'Farid Town', 'the main family area with houses and portions.'],
      ['jeewan-city', 'Jeewan City', 'newer planned society.'],
      ['canal-colony', 'Canal Colony', 'quiet older neighbourhood.'],
      ['high-street', 'High Street', 'shops and flats in the centre.'],
    ],
    stock: 'Houses, portions and shops.',
    money: 'A month’s advance and a security deposit are common.',
    tips: ['Check the condition of older houses.', 'Ask about separate meters.', 'Register the tenancy with the police.'],
    nearby: ['multan', 'lahore', 'faisalabad'],
  },
  abbottabad: {
    intro:
      'Abbottabad’s cool climate, schools and the Ayub Medical Complex make it a popular place for families, students and retired people to rent. Many houses have views of the surrounding hills.',
    areas: [
      ['mandian', 'Mandian', 'central area close to the hospital and markets.'],
      ['jinnahabad', 'Jinnahabad', 'planned residential area with family homes.'],
      ['supply', 'Supply', 'busy central bazaar area with portions and shops.'],
      ['kakul-road', 'Kakul Road', 'quieter houses near the academy.'],
      ['habibullah-colony', 'Habibullah Colony', 'established family neighbourhood.'],
    ],
    stock: 'Houses, portions and rooms for students.',
    money: 'An advance plus security is customary.',
    tips: ['Check heating and gas for winter.', 'Ask about road access in snow on hill streets.', 'Register the tenancy with the police.'],
    nearby: ['islamabad', 'rawalpindi', 'peshawar'],
  },
  sukkur: {
    intro:
      'Sukkur, on the Indus beside the famous barrage, has rentals for government staff, traders and families from upper Sindh.',
    areas: [
      ['military-road', 'Military Road', 'central houses and shops.'],
      ['new-sukkur', 'New Sukkur', 'newer residential areas.'],
      ['barrage-colony', 'Barrage Colony', 'quiet older neighbourhood.'],
      ['sukkur-township', 'Sukkur Township', 'planned family homes.'],
    ],
    stock: 'Houses and portions, with shops in the bazaars.',
    money: 'An advance and security deposit are usual.',
    tips: ['Check cooling and power backup for the very hot summer.', 'Ask about water supply.', 'Register the tenancy with the Sindh Police.'],
    nearby: ['hyderabad', 'karachi'],
  },
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The HTML for one city's rentals page. `areaSlugs` holds the area slugs that
 * exist in this city; `cityNames` maps city slugs that exist to their names.
 */
export function cityRentHtml(name: string, slug: string, areaSlugs: Set<string>, cityNames: Map<string, string>): string | null {
  const t = CITY_RENT_TEXT[slug];
  if (!t) return null;
  const area = ([s, label, why]: [string, string, string]) =>
    `<li>${areaSlugs.has(s) ? `<a href="/properties/rent/${slug}/${s}"><strong>${esc(label)}</strong></a>` : `<strong>${esc(label)}</strong>`} — ${esc(why)}</li>`;
  const nearby = t.nearby.filter((s) => cityNames.has(s) && s !== slug);
  return [
    `<h2>Renting in ${esc(name)}</h2>`,
    `<p>${esc(t.intro)}</p>`,
    `<h3>Popular areas to rent in ${esc(name)}</h3>`,
    `<ul>${t.areas.map(area).join('')}</ul>`,
    `<h3>What you will find</h3>`,
    `<p>${esc(t.stock)}</p>`,
    `<h3>Advance, deposit and agreements</h3>`,
    `<p>${esc(t.money)}</p>`,
    `<h3>Before you sign</h3>`,
    `<ul>${t.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`,
    nearby.length
      ? `<p>Also looking elsewhere? See ${nearby.map((s) => `<a href="/properties/rent/${s}">rentals in ${esc(cityNames.get(s)!)}</a>`).join(', ')}.</p>`
      : '',
  ].join('');
}
