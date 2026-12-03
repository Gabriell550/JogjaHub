import { useSelector } from 'react-redux';
import type { RootState } from '../store';
import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Calendar, ClipboardList, LayoutDashboard, Store, User } from 'lucide-react-native';
import { AppState, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TenantOrderRevision } from '../features/vendor/orders/TenantOrderRevision';
import { IncomingOrderPopup } from '../features/vendor/orders/components/IncomingOrderPopup';
import { bookingApi } from '../api/bookingApi';
import type { BookingRecord } from '../types/bookingRecord';
import ManageCalendarScreen from '../features/vendor/calendar/screens/ManageCalendarScreen';
import { withJogjaPattern } from '../components/JogjaPatternBackground';
import { RubberDockTabBar, type RubberDockPanel } from './RubberDockTabBar';
import { TenantDockLayoutContext } from './TenantDockLayoutContext';
import { closedDockHeight } from './tenantDockGeometry';
import { VendorDashboardStackNavigator } from './VendorDashboardStackNavigator';
import { VendorOrdersStackNavigator } from './VendorOrdersStackNavigator';
import { VendorProfileStackNavigator } from './VendorProfileStackNavigator';
import { VendorServicesStackNavigator } from './VendorServicesStackNavigator';
import type { VendorTabParamList } from './types';

const Tab = createBottomTabNavigator<VendorTabParamList>();
const nativeTenantDock = Platform.OS === 'ios' || Platform.OS === 'android';
const ManageCalendarWithPattern = withJogjaPattern(ManageCalendarScreen, 'tenant');

const panels = {
  Dashboard: {
    description: 'Pantau aktivitas dan kinerja bisnis Anda.',
    actions: [
      { label: 'Aktivitas terbaru', run: navigation => navigation.navigate('Dashboard', { screen: 'RecentActivity' }) },
      { label: 'Statistik bisnis', run: navigation => navigation.navigate('Dashboard', { screen: 'Statistics' }) },
      { label: 'Pendapatan', run: navigation => navigation.navigate('Dashboard', { screen: 'DemoEarnings', initial: false }) },
    ],
  },
  Listing: {
    description: 'Kelola layanan yang tersedia untuk pelanggan.',
    actions: [
      { label: 'Tambah layanan', run: navigation => navigation.navigate('Listing', { screen: 'ServiceForm', params: { mode: 'create' } }) },
    ],
  },
  Calendar: {
    description: 'Atur tanggal, jam, dan kuota pemesanan untuk tiap layanan.',
    actions: [
      { label: 'Kelola layanan', run: navigation => navigation.navigate('Listing', { screen: 'ServicesList' }) },
    ],
  },
  Orders: {
    description: 'Tinjau pesanan masuk dan perbarui statusnya.',
    actions: [
      { label: 'Buka kalender', run: navigation => navigation.navigate('Calendar') },
    ],
  },
  Profile: {
    description: 'Perbarui profil bisnis dan balas pesan pelanggan.',
    actions: [
      { label: 'Edit profil bisnis', run: navigation => navigation.navigate('Profile', { screen: 'EditBusinessProfile' }) },
      { label: 'Pesan pelanggan', run: navigation => navigation.navigate('Profile', { screen: 'VendorChatInbox' }) },
    ],
  },
} satisfies Record<keyof VendorTabParamList, RubberDockPanel>;

export function VendorTabNavigator() {
  const tenantId = useSelector((state: RootState) => state.auth.user?.id);
  const [orderRevision, setOrderRevision] = useState(0);
  const [incomingOrders, setIncomingOrders] = useState<BookingRecord[]>([]);
  useEffect(() => {
    setIncomingOrders([]);
    if (!tenantId) return;
    let active = true;
    let checking = false;
    let latestOrderId: number | undefined;

    async function checkOrders() {
      if (checking || AppState.currentState === 'background' || AppState.currentState === 'inactive') return;
      checking = true;
      try {
        const { data } = await bookingApi.listIncomingBookings();
        if (!active) return;
        const orders: BookingRecord[] = data.data;
        if (latestOrderId !== undefined) {
          const cutoff = latestOrderId;
          let page = 1;
          let lastPage = data.meta.last_page;
          while (orders.length && orders[orders.length - 1].id > cutoff && page < lastPage) {
            const next = await bookingApi.listIncomingBookings({ page: ++page });
            if (!active) return;
            orders.push(...next.data.data);
            lastPage = next.data.meta.last_page;
          }
          if (orders.some(order => order.id > cutoff)) setOrderRevision(value => value + 1);
          const distinct = [...new Map(orders.map(order => [order.uuid, order])).values()];
          const unseen = distinct.filter(order => order.id > cutoff && !order.tenant_viewed_at && (
            order.status === 'pending' || order.status === 'confirmed'
          ));
          if (unseen.length > 0) setIncomingOrders(pending => [...pending, ...unseen]);
        }
        latestOrderId = Math.max(latestOrderId ?? 0, ...orders.map(order => order.id));
      } catch {
        // The next poll retries if the connection is interrupted.
      } finally {
        checking = false;
      }
    }

    void checkOrders();
    const timer = setInterval(checkOrders, 5000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void checkOrders();
    });
    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [tenantId]);

  function dismissOrders() {
    setIncomingOrders([]);
  }

  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [hostHeight, setHostHeight] = useState<number | null>(null);
  const [closedFooterHeight, setClosedFooterHeight] = useState<number | null>(null);
  const usableHeight = hostHeight ?? window.height;
  const closedSceneHeight = usableHeight - (closedFooterHeight ?? closedDockHeight + insets.bottom);
  const tabs = (
    <Tab.Navigator
      tabBar={props => (
        <>
          <RubberDockTabBar
            {...props}
            panels={panels}
            tenantLayout={nativeTenantDock ? { usableHeight, onClosedHeightChange: setClosedFooterHeight } : undefined}
          />
          <IncomingOrderPopup orders={incomingOrders} onClose={dismissOrders} onOpen={id => {
            dismissOrders();
            if (id) props.navigation.navigate('Orders', { screen: 'OrderDetail', params: { id }, initial: false });
            else props.navigation.navigate('Orders', { screen: 'OrdersList' });
          }} />
        </>
      )}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="Dashboard"
        component={VendorDashboardStackNavigator}
        options={{ tabBarLabel: 'Dasbor', tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Listing"
        component={VendorServicesStackNavigator}
        options={{ tabBarLabel: 'Layanan', tabBarIcon: ({ color, size }) => <Store color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Calendar"
        component={ManageCalendarWithPattern}
        options={{ tabBarLabel: 'Kalender', tabBarIcon: ({ color, size }) => <Calendar color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Orders"
        component={VendorOrdersStackNavigator}
        options={{ tabBarLabel: 'Pesanan', tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Profile"
        component={VendorProfileStackNavigator}
        options={{ tabBarLabel: 'Profil', tabBarIcon: ({ color, size }) => <User color={color} size={size} /> }}
      />
    </Tab.Navigator>
  );

  const navigator = <TenantOrderRevision.Provider value={orderRevision}>{tabs}</TenantOrderRevision.Provider>;

  if (!nativeTenantDock) return navigator;

  return (
    <TenantDockLayoutContext.Provider value={closedSceneHeight}>
      <View style={styles.host} onLayout={event => setHostHeight(event.nativeEvent.layout.height)}>
        {navigator}
      </View>
    </TenantDockLayoutContext.Provider>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1 },
});
