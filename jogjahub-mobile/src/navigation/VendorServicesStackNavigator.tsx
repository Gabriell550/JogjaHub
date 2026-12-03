import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ListingScreen from '../features/vendor/listing/screens/ListingScreen';
import ServiceFormScreen from '../features/vendor/listing/screens/ServiceFormScreen';
import ServiceDetailScreen from '../features/vendor/listing/screens/ServiceDetailScreen';
import ServiceOrdersScreen from '../features/vendor/listing/screens/ServiceOrdersScreen';
import ServiceReviewsScreen from '../features/vendor/listing/screens/ServiceReviewsScreen';
import { withJogjaPattern } from '../components/JogjaPatternBackground';
import { VendorServicesStackParamList } from './types';

const Stack = createNativeStackNavigator<VendorServicesStackParamList>();

const ListingWithPattern = withJogjaPattern(ListingScreen, 'tenant');
const ServiceFormWithPattern = withJogjaPattern(ServiceFormScreen, 'tenant');
const ServiceDetailWithPattern = withJogjaPattern(ServiceDetailScreen, 'tenant');
const ServiceOrdersWithPattern = withJogjaPattern(ServiceOrdersScreen, 'tenant');
const ServiceReviewsWithPattern = withJogjaPattern(ServiceReviewsScreen, 'tenant');

export function VendorServicesStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ServicesList" component={ListingWithPattern} />
      <Stack.Screen name="ServiceForm" component={ServiceFormWithPattern} />
      <Stack.Screen
        name="ServiceDetail"
        component={ServiceDetailWithPattern}
        options={{ headerShown: true, title: 'Detail Layanan' }}
      />
      <Stack.Screen
        name="ServiceOrders"
        component={ServiceOrdersWithPattern}
        options={{ headerShown: true, title: 'Pesanan Layanan' }}
      />
      <Stack.Screen
        name="ServiceReviews"
        component={ServiceReviewsWithPattern}
        options={{ headerShown: true, title: 'Ulasan Layanan' }}
      />
    </Stack.Navigator>
  );
}