export type SupportedLocale = 'en' | 'ne';

export const DICTIONARIES: Record<
  SupportedLocale,
  {
    brand: string;
    tagline: string;
    ctaList: string;
    ctaExplore: string;
    nav: {
      home: string;
      explore: string;
      community: string;
      business: string;
      events: string;
      school: string;
      exs: string;
      account: string;
    };
    noCashBadge: string;
    openToOtherOffers: string;
  }
> = {
  en: {
    brand: 'LOCK IN EXCHANGE',
    tagline: 'Have Something. Need Something. Lock In an Exchange.',
    ctaList: 'List Something to Exchange',
    ctaExplore: 'Explore Exchanges',
    nav: {
      home: 'Home',
      explore: 'Explore',
      community: 'Community Exchange',
      business: 'Business Exchange',
      events: 'EX Changeable',
      school: 'EX Changeable School',
      exs: 'EXs',
      account: 'My Account',
    },
    noCashBadge: '100% Cashless Barter',
    openToOtherOffers: 'Open to Other Offers',
  },
  ne: {
    brand: 'LOCK IN EXCHANGE',
    tagline: 'तपाईंसँग केही छ। तपाईंलाई केही चाहिएको छ। एक्सचेन्ज लक इन गर्नुहोस्।',
    ctaList: 'साटासाटको लागि सूचीबद्ध गर्नुहोस्',
    ctaExplore: 'एक्सचेन्ज खोज्नुहोस्',
    nav: {
      home: 'गृहपृष्ठ',
      explore: 'खोज्नुहोस्',
      community: 'सामुदायिक एक्सचेन्ज',
      business: 'व्यावसायिक एक्सचेन्ज',
      events: 'EX Changeable',
      school: 'EX Changeable विद्यालय',
      exs: 'EXs',
      account: 'मेरो खाता',
    },
    noCashBadge: '१००% नगदरहित साटासाट',
    openToOtherOffers: 'अन्य प्रस्तावहरूका लागि खुला',
  },
};
