import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import IncomingOrdersScreen from '../features/vendor/orders/screens/IncomingOrdersScreen';
import OrderDetailScreen from '../features/vendor/orders/screens/OrderDetailScreen';
import { withJogjaPattern } from '../components/JogjaPatternBackground';
import { VendorOrdersStackParamList } from './types';

const Stack = createNativeStackNavigator<VendorOrdersStackParamList>();

const IncomingOrdersWithPattern = withJogjaPattern(IncomingOrdersScreen, 'tenant');
const OrderDetailWithPattern = withJogjaPattern(OrderDetailScreen, 'tenant');

export function VendorOrdersStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="OrdersList" component={IncomingOrdersWithPattern} />
      <Stack.Screen name="OrderDetail" component={OrderDetailWithPattern} />
    </Stack.Navigator>
  );
}