import React, { useEffect, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { categoryApi } from '../../../../api/categoryApi';
import type { CustomerStackParamList } from '../../../../navigation/types';
import { useCatalog, type CatalogCard } from '../../catalog/useCatalog';
import GiftingScreen, { type GiftingItem } from './GiftingScreen';

type Props = NativeStackScreenProps<CustomerStackParamList, 'Gifting'>;
type Category = {
  id: number;
  name: string;
  subcategories?: { id: number; name: string }[];
};

const fallbackCategories = [
  { id: 'selempang', name: 'Selempang' },
  { id: 'akrilik', name: 'Akrilik' },
  { id: 'florist', name: 'Florist' },
  { id: 'plakat', name: 'Plakat' },
];

function toGiftingItem(card: CatalogCard): GiftingItem {
  return {
    id: card.id,
    name: card.serviceName,
    vendor: card.name,
    description: card.description ?? 'Layanan gifting untuk momen wisuda.',
    price: card.priceFrom,
    photoUrl: card.imageUrls[0],
    subcategoryId: card.subcategoryId,
    subcategoryName: card.category,
    rating: card.rating,
    bookingCount: card.bookingsCount,
  };
}

export default function GiftingRouteScreen({ navigation }: Props) {
  const [category, setCategory] = useState<Category>();
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [categoryError, setCategoryError] = useState(false);
  const [categoryAttempt, setCategoryAttempt] = useState(0);
  const catalog = useCatalog(category?.id);

  useEffect(() => {
    let active = true;
    setCategoryLoading(true);
    setCategoryError(false);
    categoryApi.getCategories()
      .then(({ data }) => {
        if (!active) return;
        setCategory((data.data as Category[]).find(item => item.name.trim().toLowerCase() === 'gifting'));
      })
      .catch(() => {
        if (active) setCategoryError(true);
      })
      .finally(() => {
        if (active) setCategoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryAttempt]);

  const items = catalog.cards.map(toGiftingItem);
  const categories = (category?.subcategories ?? []).map(item => ({
    id: String(item.id),
    name: item.name,
  }));
  const visibleCategories = categories.length > 0 ? categories : fallbackCategories;

  return (
    <GiftingScreen
      items={items}
      categories={visibleCategories}
      loading={categoryLoading || catalog.loading}
      error={categoryError || catalog.error ? 'Layanan gifting gagal dimuat.' : undefined}
      onRetry={() => {
        if (categoryError) setCategoryAttempt(value => value + 1);
        catalog.retry();
      }}
      onBack={() => navigation.goBack()}
      onBook={id => navigation.navigate('Booking', { serviceId: id })}
      onProfile={() => navigation.navigate('EditCustomerProfile')}
    />
  );
}
