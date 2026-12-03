import { SOURCE_CAFE, SOURCE_CATEGORIES, SOURCE_ITEMS } from './menuSource';
import type { CafeSettings, PublicMenu } from '@/types/models';

/** The printed menu as a PublicMenu — what the static (GitHub Pages) build serves. */
export function buildStaticMenu(): PublicMenu {
  return {
    categories: SOURCE_CATEGORIES.map((c) => ({ ...c, description: '', active: true })),
    items: SOURCE_ITEMS.map((item, index) => ({
      id: item.id,
      name: item.name,
      description: '',
      categoryId: item.categoryId,
      pricePaise: item.priceRupees * 100,
      imagePath: item.imagePath,
      isVegetarian: true, // VEG mark on every page of the PDF
      available: true,
      sortOrder: index + 1,
      customisationGroupIds: [],
    })),
    groups: [],
    options: [],
  };
}

export const STATIC_SETTINGS: CafeSettings = {
  cafeName: SOURCE_CAFE.cafeName,
  address: SOURCE_CAFE.address,
  phone: SOURCE_CAFE.phone,
  instagram: SOURCE_CAFE.instagram,
  taxEnabled: false,
  taxRateBasisPoints: 0,
  currency: 'INR',
  acceptingOrders: true,
};

/** WhatsApp number in international format (India +91), from the menu's contact line. */
export const CAFE_WHATSAPP = `91${SOURCE_CAFE.phone}`;
