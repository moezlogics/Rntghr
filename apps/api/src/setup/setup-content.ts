/*
 * Data the setup jobs put in place once (see setup.service.ts). Editable
 * afterwards from the dashboard — these are only the starting values.
 */

/** Benefits per plan, matched by name. Prices and limits are not touched. */
export const PLAN_BENEFITS: Record<string, { perks: Record<string, unknown>; features: string[]; description?: string }> = {
  free: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: false, brandedProfile: false, autoPublish: false, spotlight: false, highlight: false },
    description: 'Start listing today — no card needed. Your listing stays live for a month; renew it for free.',
    features: [
      '1 live listing at a time',
      'Photos and a walkthrough video on every listing',
      'A map on your listing when you add a location',
      'Shown on city, area and size pages',
      'Call and WhatsApp buttons on your listing',
      'Your own agent profile page with a share link',
      'Views and enquiry stats',
    ],
  },
  starter: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: true, brandedProfile: false, autoPublish: false, spotlight: false, highlight: false },
    description: 'For landlords and new dealers with a few rentals.',
    features: [
      '5 live listings',
      '1 featured listing — pinned above the rest, with a Featured tag',
      'Social media links on your profile (Facebook, Instagram, YouTube, TikTok, website)',
      'Photos and a walkthrough video on every listing',
      'Pinned on the map on the listing page',
      'Views and enquiry stats',
      'Valid 1 month',
    ],
  },
  dealer: {
    perks: { verifiedBadge: false, teamMembers: 0, socialLinks: true, brandedProfile: true, autoPublish: false, spotlight: false, highlight: true },
    description: 'For working rental dealers who list every week.',
    features: [
      '15 live listings',
      '3 featured listings — pinned above the rest, with a Featured tag',
      'Social links on your profile',
      "Listed above Free and Starter on your city's dealers page",
      'Profile share button for WhatsApp and Facebook',
      'Pinned on the map on the listing page',
      'Views and enquiry stats per listing',
      'Valid 1 month',
    ],
  },
  agency: {
    perks: { verifiedBadge: true, teamMembers: 3, socialLinks: true, brandedProfile: true, autoPublish: true, spotlight: true, highlight: false },
    description: 'For established agencies with a few agents.',
    features: [
      '40 live listings',
      '10 featured listings — pinned above the rest, with a Featured tag',
      'Verified badge on your profile, every listing and every listing card',
      'Listings go live instantly — no waiting for review',
      'Spotlight in "Verified agencies" on the homepage and agents page',
      'Social links on your profile',
      "In the agencies section at the top of your city's dealers page",
      'Views and enquiry stats per listing',
      'Valid 1 month',
    ],
  },
  'agency plus': {
    perks: { verifiedBadge: true, teamMembers: 10, socialLinks: true, brandedProfile: true, autoPublish: true, spotlight: true, highlight: false },
    description: 'For bigger agencies with a team of agents.',
    features: [
      '100 live listings, shared by your team',
      '25 featured listings — pinned above the rest, with a Featured tag',
      'Up to 10 agent accounts — each agent manages their own listings, you see all of them',
      'Verified badge for you and every agent of your agency',
      'Listings go live instantly — no waiting for review',
      'Spotlight in "Verified agencies" on the homepage and agents page',
      'Agency profile with your team and social links',
      "Top of your city's dealers page, with your agents ranked first",
      'Views and enquiry stats per listing and per agent',
      'Valid 1 month',
    ],
  },
};

const p = (text: string) => `<p>${text}</p>`;
const ul = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const h2 = (t: string) => `<h2>${t}</h2>`;
const a = (href: string, text: string) => `<a href="${href}">${text}</a>`;

/*
 * The site's own pages (Dashboard → Static Pages). Created when missing, and
 * refreshed while nobody has edited them (setup job static-pages-v2). Meta
 * titles never carry the site name; meta descriptions stay within 160
 * characters (the schema rejects longer ones).
 */
export const STATIC_PAGES: { slug: string; title: string; metaTitle: string; metaDescription: string; content: string }[] = [
  {
    slug: 'about',
    title: 'About Rent Ghar',
    metaTitle: 'About Us — A Rentals-Only Property Portal for Pakistan',
    metaDescription: 'Rent Ghar lists only rentals — houses, portions, flats, rooms and shops — with the monthly rent shown, so tenants can find a home and call the owner directly.',
    content: [
      p('Rent Ghar is a Pakistani website for one thing: renting. Tenants search houses, upper and lower portions, flats, rooms, hostels, shops and offices; landlords and dealers list them. There are no plots or sale ads to scroll past.'),
      h2('Why a rentals-only portal'),
      p('Most property portals in Pakistan are built around buying and selling. Rentals get lost between sale ads, prices are missing, and the same house appears five times from five dealers. We built Rent Ghar so a family looking for a 5 marla portion, or a student looking for a room near campus, sees only what can be rented — with the rent on every listing.'),
      h2('How it works for tenants'),
      ul([
        'Choose a city, then an area or society, a type and a size. Each combination has its own page.',
        'Every listing shows the monthly rent, size, photos and how to reach the owner or dealer.',
        'Call or WhatsApp directly. There is no fee for tenants and nothing to sign up for.',
        `Can't find a match? ${a('/find-property-for-me', 'Tell us what you need')} and we look for you.`,
      ]),
      h2('How it works for landlords and dealers'),
      p(`Owners can list a property for free. Dealers and agencies who list every week choose a ${a('/packages', 'plan')} with more listings, featured spots, a verified badge and a profile page. Listings are checked before they go live, and reported listings are reviewed by a person.`),
      h2('Our promise'),
      p(`Rents shown as they are, no fake listings, and a real person when something goes wrong. ${a('/contact', 'Write to us')} any time.`),
    ].join(''),
  },
  {
    slug: 'contact',
    title: 'Contact us',
    metaTitle: 'Contact Us — Help With Listings, Rentals and Dealer Plans',
    metaDescription: 'Reach our team by phone, WhatsApp or email for help finding a rental, listing a property, choosing a dealer plan, or reporting a fake or misleading ad.',
    content: [
      p('We answer calls and WhatsApp messages every day. For a question about a particular listing, send its link so we can find it straight away.'),
      h2('Looking for a rental'),
      ul([
        'Contact the owner or dealer from the listing itself — they know the property and can arrange a visit.',
        `Nothing suitable yet? Use ${a('/find-property-for-me', 'Find a rental for me')} and our team will call you with options.`,
        'Seen a listing that looks fake, has the wrong rent or is already rented? Use the Report button on the listing, or tell us here.',
      ]),
      h2('Landlords, dealers and agencies'),
      ul([
        'Help adding or editing a listing, photos or your profile.',
        'Plans, payments and invoices — include your registered phone number.',
        'Adding agents to your agency account.',
      ]),
      h2('Business enquiries'),
      p('Housing societies, builders and brands who want to reach tenants across Pakistan can email us about advertising and partnerships.'),
    ].join(''),
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    metaTitle: 'Privacy Policy — How Tenant and Landlord Data Is Used',
    metaDescription: 'What information we collect from tenants, landlords and dealers, why we need it, what appears publicly on a listing, and how to correct or delete your data.',
    content: [
      p('This policy covers the information Rent Ghar collects when you browse, contact a landlord, ask us to find a rental, or list a property.'),
      h2('Information we collect'),
      ul([
        '<strong>Account details:</strong> name, mobile number, email and, for dealers, agency name, logo and office address.',
        '<strong>Listings:</strong> the property address or area, rent, size, photos and description you add.',
        '<strong>Rental requests:</strong> what you tell us on Find a rental for me — city, area, budget and contact number — so our team can call you.',
        '<strong>Payments:</strong> plan payment screenshots and transaction references. We do not take card numbers.',
        '<strong>Usage:</strong> pages visited, searches, device and browser, used to improve the site and to count listing views for advertisers.',
      ]),
      h2('What is public'),
      p('A listing shows the details you publish and the contact number you choose. A dealer profile shows the agency name, photo, city and listings. We never show your email publicly.'),
      h2('Who we share it with'),
      p('We do not sell personal data. Hosting, SMS, email and analytics providers process data on our behalf. When you send a rental request, our team may pass your requirement and number to landlords or dealers with matching properties. We share information with authorities when the law requires it.'),
      h2('How long we keep it'),
      p('Listings stay in your account until you delete them; expired listings are hidden from the public. Payment records are kept as accounting rules require.'),
      h2('Your rights'),
      ul([
        'Edit your profile and listings from the dashboard at any time.',
        `Ask us for a copy of your data or to delete your account through the ${a('/contact', 'contact page')}.`,
        'Stop notifications from your browser settings.',
      ]),
      p(`See also the ${a('/cookie-policy', 'cookie policy')}.`),
    ].join(''),
  },
  {
    slug: 'terms',
    title: 'Terms of Service',
    metaTitle: 'Terms of Service — Rules for Listing and Renting',
    metaDescription: 'The terms for tenants who use Rent Ghar and for owners, dealers and agencies who list rentals: listing rules, plans and payments, reports and our liability.',
    content: [
      p('By using Rent Ghar — as a tenant, landlord, dealer or agency — you agree to these terms.'),
      h2('1. What we provide'),
      p('Rent Ghar is an advertising platform for rental property. We publish listings and help tenants contact advertisers. We are not a party to any rental agreement, and we do not collect rent, advances or security deposits.'),
      h2('2. Tenants'),
      ul([
        'Verify a property, its owner and the terms yourself before paying anything.',
        'Use contact details only to enquire about the listing — not for spam or unrelated sales.',
        'Report misleading or fraudulent listings so we can act on them.',
      ]),
      h2('3. Advertisers'),
      ul([
        'You must own the property or be authorised to rent it out.',
        'Rent, size, location and photos must be accurate, and a listing must be removed or marked rented once it is let.',
        `Listings must follow the ${a('/listing-policy', 'listing policy')}. We may edit, pause or remove listings that do not.`,
      ]),
      h2('4. Plans and payments'),
      p(`Paid plans give more listings and features for the period shown on the ${a('/packages', 'plans page')}. Payments are made to the accounts listed on the site and activated once verified. See the ${a('/refund-policy', 'refund policy')}.`),
      h2('5. Accounts'),
      p('Keep your login safe; you are responsible for activity on your account. We may suspend accounts that post fake listings, abuse other users or try to bypass our checks.'),
      h2('6. Liability'),
      p('We take care to remove fraudulent listings but cannot verify every detail an advertiser provides. To the extent the law allows, Rent Ghar is not liable for losses arising from a rental arranged through the site.'),
      h2('7. Changes and law'),
      p('We may update these terms and will show the date of the latest version. Pakistani law applies.'),
    ].join(''),
  },
  {
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    metaTitle: 'Cookie Policy — What We Store in Your Browser',
    metaDescription: 'The few cookies and browser storage the site uses: keeping you signed in, remembering saved listings and searches, counting visits and showing relevant ads.',
    content: [
      p('Rent Ghar uses cookies and your browser\'s local storage for a handful of jobs. Here they are.'),
      ul([
        '<strong>Signing in:</strong> keeps landlords, dealers and tenants logged in to their dashboard.',
        '<strong>Saved items:</strong> remembers listings you saved and your recent searches on this device.',
        '<strong>Analytics:</strong> Google Analytics tells us which pages are used, so we can improve them.',
        '<strong>Advertising:</strong> ad partners may use cookies to limit repeats and measure ads. They do not see your messages or contact details.',
        '<strong>Notifications:</strong> if you allow alerts for new listings, your browser keeps a subscription.',
      ]),
      h2('Turning cookies off'),
      p('You can block or delete cookies in your browser settings. The site still works for browsing, but you will not stay signed in and saved listings on this device will be cleared.'),
    ].join(''),
  },
  {
    slug: 'disclaimer',
    title: 'Disclaimer',
    metaTitle: 'Disclaimer — Listings, Rents and Area Information',
    metaDescription: 'Listings are posted by owners and dealers. How far you can rely on rents, photos and area guides on the site, and what to verify before paying an advance.',
    content: [
      p('Listings on Rent Ghar are written by the people who advertise them — owners, dealers and agencies. We check new listings and act on reports, but we do not inspect properties.'),
      h2('Rents and availability'),
      p('The rent shown is the advertiser\'s asking rent. Final rent, advance, security deposit and annual increase are agreed between you and the landlord. A property may be rented before its listing is removed.'),
      h2('Photos and sizes'),
      p('Photos and sizes come from the advertiser. Marla sizes differ between areas; confirm the covered area and the number of rooms on your visit.'),
      h2('Area guides'),
      p('City and area descriptions give general information about neighbourhoods. They are not a recommendation of any property, society or dealer. Check a housing society\'s approval status with the relevant development authority.'),
      h2('Verified badge'),
      p('A verified badge means we have confirmed the dealer\'s identity and contact details — not that every listing has been inspected.'),
    ].join(''),
  },
  {
    slug: 'listing-policy',
    title: 'Listing Policy',
    metaTitle: 'Listing Policy — Rules for Rental Ads',
    metaDescription: 'What a rental ad must include, which photos and prices are allowed, rules against duplicate and fake listings, and when ads are paused or removed.',
    content: [
      p('These rules apply to every rental advertised on Rent Ghar, whether posted by an owner, a dealer or an agency.'),
      h2('Every listing must'),
      ul([
        'Be for a property that is available for rent now or soon — no sale ads, plots or "wanted" posts.',
        'Show the real monthly rent. "Call for price" or a token figure like Rs 1 is not allowed.',
        'Give the correct city, area and property type, and the size in marla, kanal or square feet.',
        'Use photos of the actual property, without other websites\' watermarks or your phone number on the image.',
      ]),
      h2('Not allowed'),
      ul([
        'Posting the same property more than once, or under different areas to appear in more searches.',
        'Advertising a property you have no authority to rent out.',
        'Bait listings — an attractive rent for a property that does not exist, to collect calls.',
        'Discriminatory wording, or contact details hidden in the description to get around plan limits.',
      ]),
      h2('Rented properties'),
      p('Mark a listing as rented or remove it once it is let. Free listings expire after a month and can be renewed.'),
      h2('How we enforce it'),
      p('New listings are reviewed before going live, except for verified agencies on plans with instant publishing, which are checked afterwards. Listings that break the rules are rejected, edited or removed; repeated or deliberate abuse closes the account.'),
    ].join(''),
  },
  {
    slug: 'refund-policy',
    title: 'Refund Policy',
    metaTitle: 'Refund Policy — Dealer and Landlord Plans',
    metaDescription: 'When plan payments are refunded, what happens to duplicate or mistaken payments, and why tenants never pay us — rent and deposits go to the landlord.',
    content: [
      h2('Tenants'),
      p('Tenants never pay Rent Ghar. Rent, advances and security deposits are paid to the landlord or dealer under your agreement, and their refund is between you and them. If someone asks you to pay "Rent Ghar" for a visit or a booking, it is a scam — please report it.'),
      h2('Plans for landlords, dealers and agencies'),
      ul([
        'A plan activates once we verify your payment. Before activation, you can cancel for a full refund.',
        'After activation, plan fees are not refunded for the current period, but you can choose a different plan for the next one.',
        'Duplicate payments, or payments sent for the wrong plan, are refunded or adjusted after we confirm them.',
        'If a fault on our side stopped your listings from showing for several days, we extend your plan by the days lost.',
      ]),
      h2('How to ask'),
      p(`Send the payment reference and your registered phone number through the ${a('/contact', 'contact page')}. Refunds go back to the account the payment came from, usually within 7–10 working days.`),
    ].join(''),
  },
  {
    slug: 'safety-tips',
    title: 'Renting Safely: Tips for Tenants',
    metaTitle: 'Rental Scam Safety Tips — Renting a House Safely in Pakistan',
    metaDescription: 'How to spot fake rental ads, what to check on a visit, documents to ask for, and how to sign a rent agreement before paying an advance or security deposit.',
    content: [
      p('Most landlords and dealers are honest, but rental scams do happen. These steps protect your money.'),
      h2('Warning signs'),
      ul([
        'A rent far below others in the same area and size.',
        'The "owner" is abroad and asks for an advance before you can see the house.',
        'Pressure to pay today because "many families are interested".',
        'Requests to pay into a personal mobile wallet before any agreement.',
      ]),
      h2('On the visit'),
      ul([
        'See the property in person, inside, and check it matches the photos.',
        'Turn on taps, lights and the geyser; look for damp and check the gas connection.',
        'Ask for recent electricity, gas and water bills to see the actual monthly cost and any arrears.',
        'Meet the owner, or ask the dealer for the owner\'s authority letter.',
      ]),
      h2('Before you pay'),
      ul([
        'Check the owner\'s CNIC against the ownership papers or the latest property tax notice.',
        'Sign a written rent agreement on stamp paper that states rent, advance, security deposit, annual increase, notice period and who pays maintenance.',
        'Pay by bank transfer where possible and get a signed receipt for every payment.',
        'Register the tenancy with the local police — it is a legal requirement and protects both sides.',
      ]),
      p(`Saw a suspicious ad? Use the Report button on the listing or ${a('/contact', 'tell us')}.`),
    ].join(''),
  },
];
