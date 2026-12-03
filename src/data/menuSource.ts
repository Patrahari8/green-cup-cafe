// Menu exactly as printed in "FINAL GCC MENU.pdf" (8 pages, extracted 2026-12-03).
// Names and prices are verbatim — including spellings such as "Panner", "Sause",
// "Hezelnut" — until the owner confirms corrections. The PDF prints a green VEG
// mark on every page, so every item is vegetarian. The PDF has no descriptions,
// photos or customisation choices, so none are invented here.
//
// Images are the menu's own line-art illustrations, matched by item type.

export interface SourceCategory {
  id: string;
  name: string;
  imagePath: string;
  sortOrder: number;
}

export interface SourceItem {
  id: string;
  categoryId: string;
  name: string;
  priceRupees: number;
  imagePath: string;
}

const ILLUSTRATION = {
  beans: '/images/illustrations/beans.webp',
  icedCoffee: '/images/illustrations/iced-coffee.webp',
  mojito: '/images/illustrations/mojito.webp',
  sandwich: '/images/illustrations/sandwich.webp',
  pasta: '/images/illustrations/pasta.webp',
  bread: '/images/illustrations/bread.webp',
  juice: '/images/illustrations/juice.webp',
} as const;

export const SOURCE_CATEGORIES: SourceCategory[] = [
  { id: 'hot-beverages', name: 'Hot Beverages', imagePath: ILLUSTRATION.beans, sortOrder: 1 },
  { id: 'cold-beverages', name: 'Cold Beverages', imagePath: ILLUSTRATION.icedCoffee, sortOrder: 2 },
  { id: 'all-day-snacks', name: 'All-Day Snacks', imagePath: ILLUSTRATION.sandwich, sortOrder: 3 },
  { id: 'breakfast', name: 'Breakfast', imagePath: ILLUSTRATION.juice, sortOrder: 4 },
];

type Row = [name: string, priceRupees: number, image: keyof typeof ILLUSTRATION];

const HOT: Row[] = [
  ['Black Coffee (Espresso)', 30, 'beans'],
  ['Cappuccino', 50, 'beans'],
  ['Cafe Latte', 50, 'beans'],
  ['Masala Chai', 25, 'beans'],
  ['Special Tea', 20, 'beans'],
  ['Ginger Honey Lemon Tea', 40, 'beans'],
  ['Hot Chocolate', 50, 'beans'],
  ['Tapri Coffee', 60, 'beans'],
  ['Cafe Mocha', 60, 'beans'],
  ['Nutella Coffee', 80, 'beans'],
  ['Hezelnut Coffee', 80, 'beans'],
  ['Salted Caramel Coffee', 80, 'beans'],
];

const COLD: Row[] = [
  // PDF page 3
  ['Cold Coffee', 60, 'icedCoffee'],
  ['Cold Coffee (Less Sugar)', 60, 'icedCoffee'],
  ['Cold Chocolate', 60, 'icedCoffee'],
  ['Frappe Mocha', 70, 'icedCoffee'],
  ['Sikanji', 30, 'mojito'],
  ['Cold Coffee With ice Cream', 100, 'icedCoffee'],
  ['Oreo Shake', 80, 'icedCoffee'],
  ['Kitkat Shake', 80, 'icedCoffee'],
  ['Double Chocolate Shake', 100, 'icedCoffee'],
  ['Nutella Shake', 120, 'icedCoffee'],
  ['Drinking Water Bottle', 20, 'mojito'],
  // PDF page 4
  ['Mint Mojito', 70, 'mojito'],
  ['Water melon Mojito', 80, 'mojito'],
  ['Blue Lagoon Mojito', 80, 'mojito'],
  ['Butterscotch Milkshake', 80, 'icedCoffee'],
  ['Green Apple Milkshake', 80, 'icedCoffee'],
  ['Blackcurrant Milkshake', 90, 'icedCoffee'],
  ['Strawberry Milkshake', 80, 'icedCoffee'],
  ['Orange Milkshake', 80, 'icedCoffee'],
  ['Pineapple Milkshake', 80, 'icedCoffee'],
];

const SNACKS: Row[] = [
  // PDF page 5
  ['Veg Cheese Sandwich', 100, 'sandwich'],
  ['Corn Cheese Sandwich', 120, 'sandwich'],
  ['Panner Cheese Sandwich', 140, 'sandwich'],
  ['Green Cup Cafe Special Sandwich', 140, 'sandwich'],
  ['Veg Cheese Burger', 120, 'sandwich'],
  ['Aloo Tikki Burger', 100, 'sandwich'],
  ['Paneer Tikki Burger', 140, 'sandwich'],
  ['French Fries (Plain)', 80, 'bread'],
  ['French Fries (Peri Peri)', 100, 'bread'],
  ['French Fries (Cheese)', 100, 'bread'],
  ['Nachos', 120, 'bread'],
  ['White Sause Pasta', 150, 'pasta'],
  ['Red Sause Pasta', 130, 'pasta'],
  // PDF page 6
  ['Mixed Sause Pasta', 150, 'pasta'],
  ['Masala Maggi', 40, 'pasta'],
  ['Veg Maggi', 70, 'pasta'],
  ['Hot & Sour Soup', 50, 'beans'],
  ['Manchow Soup', 70, 'beans'],
  ['Hakka Noodle', 60, 'pasta'],
  ['Veg Wrap', 100, 'sandwich'],
  ['Paneer Tikki Wrap', 120, 'sandwich'],
  ['Mini Pizza', 80, 'bread'],
  ['American Corn Pizza', 100, 'bread'],
  ['Paneer Pizza', 150, 'bread'],
  ['Special GCC Pizza', 200, 'bread'],
  // PDF page 7
  ['Sweet Corn Chaat', 40, 'sandwich'],
  ['Masala Corn Chaat', 50, 'sandwich'],
  ['Cheese Corn Chaat', 60, 'sandwich'],
  ['Garlic Bread Toast', 60, 'bread'],
  ['Cheese Corn Toast', 80, 'bread'],
  ['Paneer Toast', 100, 'bread'],
];

const BREAKFAST: Row[] = [
  ['Sprouts Chaat', 60, 'sandwich'],
  ['Oats Meal', 80, 'beans'],
  ['Chilla', 50, 'bread'],
  ['ABC Juice', 30, 'juice'],
  ['Green Detox Juice', 40, 'juice'],
  ['Orange Juice', 80, 'juice'],
  ['Pineapple Juice', 70, 'juice'],
  ['Mix Fruit Juice', 100, 'juice'],
  ['Anti Ageing Juice', 40, 'juice'],
];

/**
 * Id for an admin-created menu entity: a slug (what order strings and rules accept,
 * [a-z0-9-]), max `maxLength`, never empty — names with no Latin letters (Hindi,
 * emoji) get a short random id instead.
 */
export function entityId(name: string, maxLength = 40): string {
  const slug = slugify(name).slice(0, maxLength).replace(/-+$/, '');
  if (slug) return slug;
  const random = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  return `item-${random}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function toItems(categoryId: string, rows: Row[]): SourceItem[] {
  return rows.map(([name, priceRupees, image]) => ({
    id: slugify(name),
    categoryId,
    name,
    priceRupees,
    imagePath: ILLUSTRATION[image],
  }));
}

export const SOURCE_ITEMS: SourceItem[] = [
  ...toItems('hot-beverages', HOT),
  ...toItems('cold-beverages', COLD),
  ...toItems('all-day-snacks', SNACKS),
  ...toItems('breakfast', BREAKFAST),
];

/** Contact details printed on every menu page / Instagram bio. */
export const SOURCE_CAFE = {
  cafeName: 'The Green Cup Cafe',
  address: 'Sahajog Nagar Chowk, Budharaja, Sambalpur, Odisha',
  phone: '9437218856',
  instagram: 'the_greencupcafe',
  tagline: 'Crafted for your perfect food experience',
} as const;
