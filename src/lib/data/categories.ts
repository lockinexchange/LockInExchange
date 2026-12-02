export interface CategoryDef {
  slug: string;
  nameEn: string;
  nameNe: string;
  icon: string;
  isRegulated?: boolean;
  subcategories: string[];
}

export const INITIAL_CATEGORIES: CategoryDef[] = [
  {
    slug: 'electronics-technology',
    nameEn: 'Electronics and Technology',
    nameNe: 'इलेक्ट्रोनिक्स र प्रविधि',
    icon: 'Laptop',
    subcategories: ['Laptops', 'Smartphones', 'Cameras', 'Audio & Headphones', 'Tablets'],
  },
  {
    slug: 'automobiles-mobility',
    nameEn: 'Automobiles and Mobility',
    nameNe: 'सवारी साधन र गतिशीलता',
    icon: 'Bike',
    subcategories: ['Bicycles', 'Motorbikes', 'Cars', 'EV Scooters', 'Parts & Gear'],
  },
  {
    slug: 'land-property',
    nameEn: 'Land and Property',
    nameNe: 'जग्गा र सम्पत्ति',
    icon: 'MapPin',
    isRegulated: true,
    subcategories: ['Residential Land', 'Houses', 'Apartments', 'Commercial Property', 'Agricultural Land'],
  },
  {
    slug: 'home-living',
    nameEn: 'Home and Living',
    nameNe: 'घर र जीवनशैली',
    icon: 'Sofa',
    subcategories: ['Furniture', 'Kitchen Appliances', 'Home Decor', 'Gardening'],
  },
  {
    slug: 'fashion-accessories',
    nameEn: 'Fashion and Accessories',
    nameNe: 'फेसन र सामग्री',
    icon: 'Shirt',
    subcategories: ['Clothing', 'Footwear', 'Watches', 'Bags & Backpacks'],
  },
  {
    slug: 'sports-fitness',
    nameEn: 'Sports and Fitness',
    nameNe: 'खेलकुद र फिटनेस',
    icon: 'Dumbbell',
    subcategories: ['Gym Equipment', 'Outdoor Gear', 'Team Sports', 'Cycling'],
  },
  {
    slug: 'books-education',
    nameEn: 'Books and Education',
    nameNe: 'पुस्तक र शिक्षा',
    icon: 'BookOpen',
    subcategories: ['Textbooks', 'Fiction & Non-Fiction', 'Study Guides', 'Stationery'],
  },
  {
    slug: 'toys-games',
    nameEn: 'Toys and Games',
    nameNe: 'खेलौना र खेलहरू',
    icon: 'Gamepad2',
    subcategories: ['Board Games', 'Consoles', 'Kids Toys', 'Puzzles'],
  },
  {
    slug: 'agriculture-farming',
    nameEn: 'Agriculture and Farming',
    nameNe: 'कृषि र खेतीपाती',
    icon: 'Sprout',
    subcategories: ['Farm Tools', 'Seeds & Saplings', 'Irrigation', 'Produce Swap'],
  },
  {
    slug: 'construction-equipment',
    nameEn: 'Construction and Equipment',
    nameNe: 'निर्माण र उपकरण',
    icon: 'Wrench',
    subcategories: ['Power Tools', 'Generators', 'Scaffolding', 'Safety Gear'],
  },
  {
    slug: 'professional-services',
    nameEn: 'Professional Services',
    nameNe: 'व्यावसायिक सेवाहरू',
    icon: 'Briefcase',
    subcategories: ['Accounting', 'Legal Advisory', 'Consulting', 'Architecture'],
  },
  {
    slug: 'creative-services',
    nameEn: 'Creative Services',
    nameNe: 'रचनात्मक सेवाहरू',
    icon: 'Palette',
    subcategories: ['Photography', 'Graphic Design', 'Video Editing', 'Copywriting'],
  },
  {
    slug: 'it-technology-services',
    nameEn: 'IT and Technology Services',
    nameNe: 'आईटी र प्रविधि सेवाहरू',
    icon: 'Code2',
    subcategories: ['Web Development', 'Mobile Apps', 'UI/UX Design', 'Tech Support'],
  },
  {
    slug: 'education-tutoring',
    nameEn: 'Education and Tutoring',
    nameNe: 'शिक्षा र ट्युसन',
    icon: 'GraduationCap',
    subcategories: ['Language Tutoring', 'STEM Coaching', 'Music Lessons', 'Exam Prep'],
  },
  {
    slug: 'health-wellness-services',
    nameEn: 'Health and Wellness Services',
    nameNe: 'स्वास्थ्य र कल्याण सेवाहरू',
    icon: 'HeartPulse',
    isRegulated: true,
    subcategories: ['Yoga & Mindfulness', 'Fitness Coaching', 'Nutrition Guidance'],
  },
  {
    slug: 'events-entertainment',
    nameEn: 'Events and Entertainment',
    nameNe: 'कार्यक्रम र मनोरञ्जन',
    icon: 'Sparkles',
    subcategories: ['Event Planning', 'Venue Access', 'DJ & Sound', 'Catering'],
  },
  {
    slug: 'collectibles',
    nameEn: 'Collectibles',
    nameNe: 'सङ्ग्रहणीय वस्तुहरू',
    icon: 'Award',
    subcategories: ['Vintage Items', 'Art Prints', 'Coins & Stamps', 'Memorabilia'],
  },
  {
    slug: 'musical-instruments',
    nameEn: 'Musical Instruments',
    nameNe: 'संगीत वाद्ययन्त्रहरू',
    icon: 'Music',
    subcategories: ['Guitars', 'Keyboards', 'Percussion', 'Studio Gear'],
  },
  {
    slug: 'business-inventory',
    nameEn: 'Business Inventory',
    nameNe: 'व्यावसायिक सामग्री',
    icon: 'Building2',
    subcategories: ['Office Furniture', 'Surplus Stock', 'Packaging', 'POS Hardware'],
  },
  {
    slug: 'miscellaneous',
    nameEn: 'Miscellaneous',
    nameNe: 'विविध',
    icon: 'Layers',
    subcategories: ['Other Items', 'General Skills'],
  },
];

export const SUPPORTED_COUNTRIES = [
  { code: 'NP', name: 'Nepal', cities: ['Kathmandu', 'Pokhara', 'Lalitpur', 'Biratnagar'] },
  { code: 'IN', name: 'India', cities: ['Bengaluru', 'Mumbai', 'New Delhi', 'Pune'] },
  { code: 'GB', name: 'United Kingdom', cities: ['London', 'Manchester', 'Edinburgh'] },
  { code: 'US', name: 'United States', cities: ['New York', 'San Francisco', 'Austin'] },
  { code: 'AU', name: 'Australia', cities: ['Sydney', 'Melbourne', 'Brisbane'] },
];
