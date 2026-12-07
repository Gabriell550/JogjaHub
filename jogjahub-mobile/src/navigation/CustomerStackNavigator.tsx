
import React from 'react';
import ChatInbox from '../features/shared/chat/ChatInbox';
import ChatRoom from '../features/shared/chat/ChatRoom';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CustomerTabNavigator } from './CustomerTabNavigator';
import NotificationsScreen from '../features/shared/notifications/NotificationsScreen';
import BookingScreen from '../features/customer/booking/screens/BookingScreen';
import BookingDetailScreen from '../features/customer/my-bookings/screens/BookingDetailScreen';
import BookingConfirmationScreen from '../features/customer/booking/screens/BookingConfirmationScreen';
import PaymentSuccessScreen from '../features/customer/booking/screens/PaymentSuccessScreen';
import HotelBookingScreen from '../features/customer/hotel/screens/HotelBookingScreen';
import BeautyStyleScreen from '../features/customer/beauty/screens/BeautyStyleScreen';
import GiftingRouteScreen from '../features/customer/gifting/screens/GiftingRouteScreen';
import CatalogScreen from '../features/customer/catalog/screens/CatalogScreen';
import CustomerServiceDetailScreen from '../features/customer/service-detail/screens/CustomerServiceDetailScreen';
import VendorDetailScreen from '../features/customer/vendor-detail/screens/VendorDetailScreen';
import EditCustomerProfileScreen from '../features/customer/profile/screens/EditCustomerProfileScreen';
import { FocusedJogjaPatternBackground, withJogjaPattern } from '../components/JogjaPatternBackground';
import { CustomerStackParamList } from './types';

const Stack = createNativeStackNavigator<CustomerStackParamList>();

const NotificationsWithPattern = withJogjaPattern(NotificationsScreen, 'customer');
const CatalogWithPattern = withJogjaPattern(CatalogScreen, 'customer');
const HotelBookingWithPattern = withJogjaPattern(HotelBookingScreen, 'customer');
const BeautyStyleWithPattern = withJogjaPattern(BeautyStyleScreen, 'customer');
const GiftingWithPattern = withJogjaPattern(GiftingRouteScreen, 'customer');
const CustomerServiceDetailWithPattern = withJogjaPattern(CustomerServiceDetailScreen, 'customer');
const VendorDetailWithPattern = withJogjaPattern(VendorDetailScreen, 'customer');
const PaymentSuccessWithPattern = withJogjaPattern(PaymentSuccessScreen, 'customer');
const BookingDetailWithPattern = withJogjaPattern(BookingDetailScreen, 'customer');
const BookingConfirmationWithPattern = withJogjaPattern(BookingConfirmationScreen, 'customer');
const EditCustomerProfileWithPattern = withJogjaPattern(EditCustomerProfileScreen, 'customer');

export function CustomerStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="CustomerTabs"
        component={CustomerTabNavigator}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsWithPattern}
        options={{ headerShown: true, title: 'Aktivitas Pesanan' }}
      />
      <Stack.Screen name="CustomerChats" options={{ headerShown: true, title: 'Pesan' }}>
        {({ navigation }) => (
          <FocusedJogjaPatternBackground variant="customer">
            <ChatInbox role="customer" open={(id, name) => navigation.navigate('CustomerChatRoom', { id, name })} />
          </FocusedJogjaPatternBackground>
        )}
      </Stack.Screen>
      <Stack.Screen name="CustomerChatRoom" options={({ route }) => ({ headerShown: true, title: route.params.name })}>
        {({ route }) => (
          <FocusedJogjaPatternBackground variant="customer">
            <ChatRoom key={route.params.id} role="customer" id={route.params.id} initialDraft={route.params.draft} />
          </FocusedJogjaPatternBackground>
        )}
      </Stack.Screen>
      <Stack.Screen name="Catalog" component={CatalogWithPattern} />
      <Stack.Screen name="HotelBooking" component={HotelBookingWithPattern} />
      <Stack.Screen name="BeautyStyle" component={BeautyStyleWithPattern} />
      <Stack.Screen name="Gifting" component={GiftingWithPattern} />
      <Stack.Screen name="ServiceDetail" component={CustomerServiceDetailWithPattern} />
      <Stack.Screen name="VendorDetail" component={VendorDetailWithPattern} />
      <Stack.Screen name="Booking" component={BookingScreen} />
      <Stack.Screen name="PaymentSuccess" component={PaymentSuccessWithPattern} />
      <Stack.Screen name="BookingDetail" component={BookingDetailWithPattern} options={{ headerShown: true, title: 'Detail Pesanan' }} />
      <Stack.Screen
        name="BookingConfirmation"
        component={BookingConfirmationWithPattern}
      />
      <Stack.Screen
        name="EditCustomerProfile"
        component={EditCustomerProfileWithPattern}
      />
    </Stack.Navigator>
  );
}
