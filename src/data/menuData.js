export const BRAND_INFO = {
  name: 'Dream Fast Food',
  blessing: 'Jai Maa Kali',
  motto: 'Good Food Good Mood',
  phone: '7889389156',
  whatsappDigits: '917889389156',
  hours: '4:00 PM – 11:30 PM Daily'
};

export const TRUST_METRICS = [
  { value: '14 Dishes', label: 'Veg & Non-Veg Plates' },
  { value: '₹50+', label: 'Full Plate Value' },
  { value: '2 Corners', label: 'Separate Veg & Non-Veg' },
  { value: '10 Mins', label: 'Fresh Hot Prep' }
];

export const MENU_ITEMS = [
  // VEG CORNER (9 items from banner)
  {
    id: 'veg-steam-momo',
    name: 'Veg Steam Momo',
    portion: 'Full Plate',
    corner: 'veg',
    category: 'momos',
    price: 60,
    badge: 'Veg · Classic',
    station: 'steamer',
    description:
      'Delicately pleated steamed dumplings stuffed with fresh crunchy cabbage, carrot, onion, and aromatic herbs, served with fiery red chutney.',
    tags: ['Veg Corner', 'Steamed']
  },
  {
    id: 'veg-fry-momo',
    name: 'Veg Fry Momo',
    portion: 'Full Plate',
    corner: 'veg',
    category: 'momos',
    price: 80,
    badge: 'Veg · Crispy',
    station: 'fryer',
    description:
      'Golden deep-fried vegetable momos with a crisp blistered shell and juicy spiced filling, paired with house chili-garlic dip.',
    tags: ['Veg Corner', 'Fried']
  },
  {
    id: 'veg-kurkure-momo',
    name: 'Veg Kurkure Momo',
    portion: 'Full Plate',
    corner: 'veg',
    category: 'momos',
    price: 100,
    badge: 'Veg · Best Seller',
    station: 'fryer',
    description:
      'Extra-crunchy cornflake-crusted fried momos tossed in tangy chaat spice and served piping hot with spicy red momo chutney.',
    tags: ['Veg Corner', 'Extra Crunch']
  },
  {
    id: 'paneer-momo-steam',
    name: 'Paneer Momo Steam',
    portion: 'Full Plate',
    corner: 'veg',
    category: 'momos',
    price: 80,
    badge: 'Veg · Paneer',
    station: 'steamer',
    description:
      'Soft steamed momos packed with crumbled fresh malai paneer, finely chopped scallions, ginger, and cracked black pepper.',
    tags: ['Veg Corner', 'Paneer']
  },
  {
    id: 'paneer-momo-fry',
    name: 'Paneer Momo Fry',
    portion: 'Full Plate',
    corner: 'veg',
    category: 'momos',
    price: 100,
    badge: 'Veg · Crispy',
    station: 'fryer',
    description:
      'Crisp golden-fried paneer momos with a rich spiced cottage-cheese center and smoky street-style chutney.',
    tags: ['Veg Corner', 'Paneer Fry']
  },
  {
    id: 'veg-chowmein',
    name: 'Veg Chowmein',
    portion: 'Full Plate',
    corner: 'veg',
    category: 'wok',
    price: 80,
    badge: 'Veg · Wok Tossed',
    station: 'wok',
    description:
      'High-flame tossed street-style noodles with julienned cabbage, bell peppers, carrots, soy-chili glaze, and smoky wok aroma.',
    tags: ['Veg Corner', 'High Flame']
  },
  {
    id: 'spring-roll',
    name: 'Spring Roll',
    portion: 'Full Plate (2 Pcs)',
    corner: 'veg',
    category: 'rolls-soup',
    price: 70,
    badge: 'Veg · 2 Pcs',
    station: 'fryer',
    description:
      'Two shatteringly crisp golden rolls filled with spiced wok-tossed noodles and crunchy vegetables, served with spicy red dip.',
    tags: ['Veg Corner', '2 Pieces']
  },
  {
    id: 'veg-soup',
    name: 'Veg Soup (Mix Veg Soup)',
    portion: 'Full Plate',
    corner: 'veg',
    category: 'rolls-soup',
    price: 50,
    badge: 'Veg · Hot Bowl',
    station: 'soup',
    description:
      'Comforting piping-hot mixed vegetable broth simmered with sweet corn, carrots, garlic, ginger, and fresh coriander.',
    tags: ['Veg Corner', 'Comfort']
  },
  {
    id: 'veg-fried-rice',
    name: 'Veg Fried Rice',
    portion: 'Full Plate',
    corner: 'veg',
    category: 'wok',
    price: 100,
    badge: 'Veg · Wok Tossed',
    station: 'wok',
    description:
      'Fluffy long-grain rice stir-fried over blazing tawa heat with green peas, diced carrots, spring onions, and savory soy seasoning.',
    tags: ['Veg Corner', 'Fried Rice']
  },

  // NON-VEG CORNER (5 items from banner)
  {
    id: 'chicken-momo-steam',
    name: 'Chicken Momo Steam',
    portion: 'Full Plate',
    corner: 'non-veg',
    category: 'momos',
    price: 100,
    badge: 'Non-Veg · Favorite',
    station: 'steamer',
    description:
      'Juicy minced chicken momos seasoned with garlic, ginger, and onions, steamed fresh and served with fiery street chutney.',
    tags: ['Non-Veg Corner', 'Steamed']
  },
  {
    id: 'egg-momo',
    name: 'Egg Momo',
    portion: 'Full Plate',
    corner: 'non-veg',
    category: 'momos',
    price: 80,
    badge: 'Non-Veg · Special',
    station: 'steamer',
    description:
      'Savory spiced scrambled-egg and herb stuffed momos, steamed soft and paired with tangy red chili-garlic sauce.',
    tags: ['Non-Veg Corner', 'Egg']
  },
  {
    id: 'chicken-chowmein',
    name: 'Chicken Chowmein',
    portion: 'Full Plate',
    corner: 'non-veg',
    category: 'wok',
    price: 100,
    badge: 'Non-Veg · Wok Hit',
    station: 'wok',
    description:
      'Wok-seared noodles loaded with tender shredded chicken, crunchy veggies, dark soy, green chili, and aromatic spring onions.',
    tags: ['Non-Veg Corner', 'High Flame']
  },
  {
    id: 'chicken-fried-rice',
    name: 'Chicken Fried Rice',
    portion: 'Full Plate',
    corner: 'non-veg',
    category: 'wok',
    price: 120,
    badge: 'Non-Veg · Hearty',
    station: 'wok',
    description:
      'Smoky wok-tossed fried rice packed with juicy chicken bites, green peas, carrots, cracked pepper, and rich street-style seasoning.',
    tags: ['Non-Veg Corner', 'Fried Rice']
  },
  {
    id: 'chicken-soup',
    name: 'Chicken Soup',
    portion: 'Full Plate',
    corner: 'non-veg',
    category: 'rolls-soup',
    price: 70,
    badge: 'Non-Veg · Hot Bowl',
    station: 'soup',
    description:
      'Rich golden chicken broth slow-simmered with tender chicken shreds, garlic, pepper, and fresh herbs to warm every mood.',
    tags: ['Non-Veg Corner', 'Hot Soup']
  }
];

export const FAQ_ITEMS = [
  {
    q: 'Are Veg Corner and Non-Veg Corner prepared separately?',
    a: 'Yes. Veg Steam/Fry/Kurkure Momos, Paneer Momos, Veg Chowmein, Spring Rolls, and Mix Veg Soup are handled separately from our Chicken and Egg Corner dishes.'
  },
  {
    q: 'What comes in a Full Plate order?',
    a: 'All menu items are served as generous Full Plates with house spicy red momo chutney. Spring Roll is served as a crisp 2-piece Full Plate (₹70).'
  },
  {
    q: 'Can I pre-order for quick pickup or party bulk orders?',
    a: 'Yes! Add items to your Order Tray and click Order via WhatsApp, or submit the Quick Enquiry form below / call 7889389156 so we prepare everything fresh right before you arrive.'
  },
  {
    q: 'What makes Veg Kurkure Momo (₹100) so crispy?',
    a: 'Each steamed momo is coated in a spiced crunchy cornflake-crumb batter, flash-fried until golden brown, and dusted with tangy street chaat masala.'
  },
  {
    q: 'Can I customize spice levels for Chowmein, Fried Rice, or Soup?',
    a: 'Absolutely — mention mild, medium, or extra fiery chili-garlic when ordering via WhatsApp or at the counter.'
  }
];

export const CART_HOTSPOTS = [
  {
    id: 'hotspot-wok',
    station: 'wok',
    title: 'High-Flame Wok',
    subtitle: 'Chowmein & Fried Rice',
    position: [-1.12, 1.45, 0.2]
  },
  {
    id: 'hotspot-fryer',
    station: 'fryer',
    title: 'Kurkure & Roll Fryer',
    subtitle: 'Kurkure Momo & Spring Rolls',
    position: [-0.22, 1.96, 0.28]
  },
  {
    id: 'hotspot-steamer',
    station: 'steamer',
    title: 'Momo Steamer Stack',
    subtitle: 'Veg, Paneer, Egg & Chicken',
    position: [0.46, 1.66, -0.05]
  },
  {
    id: 'hotspot-soup',
    station: 'soup',
    title: 'Soup Kettle & Chutney',
    subtitle: 'Veg & Chicken Hot Soup',
    position: [1.14, 1.45, 0.04]
  }
];
