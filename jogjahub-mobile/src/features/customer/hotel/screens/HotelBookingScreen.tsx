import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Linking,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CustomerStackParamList } from '../../../../navigation/types';

type NavProp = NativeStackNavigationProp<CustomerStackParamList, 'HotelBooking'>;

// ─── CONSTANTS ───────────────────────────────────────────────
const ORANGE = '#E9531E';
const ORANGE2 = '#EB5A24';
const { width: SW } = Dimensions.get('window');

const AREA_FILTERS = ['Semua Jogja', 'Malioboro', 'Sleman', 'Prawirotaman', 'Kaliurang'];
const COUPON_TAGS = ['Pengguna Baru', 'Hotel'];

interface HotelItem {
  id: string;
  name: string;
  area: string;
  stars: number;
  score: number;
  reviews: number;
  origPrice: number;
  price: number;
  discount: number;
  lat: number;
  lng: number;
  distanceLabel: string;
  img: string;
}

const HOTELS: HotelItem[] = [
  {
    id: '1',
    name: 'Garrya Bianti Yogyakarta',
    area: 'Sleman',
    stars: 4,
    score: 8.7,
    reviews: 266,
    origPrice: 2150000,
    price: 1650000,
    discount: 23,
    lat: -7.7425,
    lng: 110.3595,
    distanceLabel: '4,2 km dari pusat Jogja',
    img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80',
  },
  {
    id: '2',
    name: 'Hyatt Regency Yogyakarta',
    area: 'Sleman',
    stars: 5,
    score: 8.4,
    reviews: 251,
    origPrice: 0,
    price: 1250000,
    discount: 0,
    lat: -7.7396,
    lng: 110.3709,
    distanceLabel: '4,8 km dari pusat Jogja',
    img: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600&q=80',
  },
  {
    id: '3',
    name: 'Pakuwon Hotel Yogyakarta',
    area: 'Prawirotaman',
    stars: 4,
    score: 8.2,
    reviews: 183,
    origPrice: 0,
    price: 1180000,
    discount: 0,
    lat: -7.819,
    lng: 110.3715,
    distanceLabel: '2,6 km dari pusat Jogja',
    img: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600&q=80',
  },
  {
    id: '4',
    name: 'Grand Aston Hotel',
    area: 'Malioboro',
    stars: 5,
    score: 9.1,
    reviews: 412,
    origPrice: 2500000,
    price: 2100000,
    discount: 16,
    lat: -7.783,
    lng: 110.3792,
    distanceLabel: '1,4 km dari Malioboro',
    img: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=600&q=80',
  },
  {
    id: '5',
    name: 'Kaliurang Villa & Resort',
    area: 'Kaliurang',
    stars: 4,
    score: 8.6,
    reviews: 149,
    origPrice: 950000,
    price: 760000,
    discount: 20,
    lat: -7.7115,
    lng: 110.388,
    distanceLabel: '9,1 km arah Kaliurang',
    img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80',
  },
];

// ─── DATE HELPERS ────────────────────────────────────────────
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MSHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MFULL = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};
const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();
const isBetween = (d: Date, s: Date, e: Date) => {
  const t = startOf(d).getTime();
  return t > startOf(s).getTime() && t < startOf(e).getTime();
};
const nights = (a: Date, b: Date) =>
  Math.max(1, Math.round((startOf(b).getTime() - startOf(a).getTime()) / 86400000));
const dow = (d: Date) => {
  const w = d.getDay();
  return w === 0 ? 6 : w - 1;
};
const fmtShort = (d: Date) => `${DAYS[dow(d)]}, ${d.getDate()} ${MSHORT[d.getMonth()]}`;
const fmtFull = (d: Date) => `${fmtShort(d)} ${d.getFullYear()}`;

function buildMonth(y: number, m: number): (Date | null)[][] {
  const first = new Date(y, m, 1);
  const off = dow(first);
  const dim = new Date(y, m + 1, 0).getDate();
  const ws: (Date | null)[][] = [];
  let w: (Date | null)[] = Array(off).fill(null);
  for (let d = 1; d <= dim; d++) {
    w.push(new Date(y, m, d));
    if (w.length === 7) {
      ws.push(w);
      w = [];
    }
  }
  if (w.length) {
    while (w.length < 7) w.push(null);
    ws.push(w);
  }
  return ws;
}

const buildMonths = (n = 8) => {
  const t = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(t.getFullYear(), t.getMonth() + i, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
};

// ─── STAR ROW ────────────────────────────────────────────────
function Stars({ n }: { n: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {Array.from({ length: n }).map((_, i) => (
        <Ionicons key={i} name="star" size={11} color="#FBBF24" />
      ))}
    </View>
  );
}

// ─── CALENDAR MODAL (Tap & Tarik/Geser Kalender + Slider Durasi) ──
const CAL_PAD_H = 6;
const CAL_TITLE_H = 40;
const CAL_CELL_H = 46;
const MAX_SLIDER_NIGHTS = 30;
const PRESET_NIGHTS = [
  { label: '1 Mlm', value: 1 },
  { label: '3 Mlm', value: 3 },
  { label: '1 Minggu', value: 7 },
  { label: '2 Minggu', value: 14 },
  { label: '1 Bulan', value: 30 },
];

function CalendarModal({
  visible,
  checkIn,
  checkOut,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  checkIn: Date;
  checkOut: Date;
  onConfirm: (ci: Date, co: Date) => void;
  onClose: () => void;
}) {
  const today = useMemo(() => startOf(new Date()), []);
  const [tmpIn, setTmpIn] = useState(checkIn);
  const [tmpOut, setTmpOut] = useState(checkOut);
  const [step, setStep] = useState<'in' | 'out'>('in');
  const [dragActive, setDragActive] = useState(false);
  const [activeMonthIdx, setActiveMonthIdx] = useState(0);

  const months = useMemo(() => buildMonths(8), []);
  const monthGrids = useMemo(
    () =>
      months.map(({ y, m }) => ({
        y,
        m,
        weeks: buildMonth(y, m),
      })),
    [months]
  );

  const monthLayout = useMemo(() => {
    let cursor = 0;
    return monthGrids.map((mg) => {
      const top = cursor;
      const gridTop = top + CAL_TITLE_H;
      const height = CAL_TITLE_H + mg.weeks.length * CAL_CELL_H;
      cursor += height;
      return { ...mg, top, gridTop, height };
    });
  }, [monthGrids]);

  const n = nights(tmpIn, tmpOut);

  useEffect(() => {
    if (visible) {
      setTmpIn(startOf(checkIn));
      setTmpOut(startOf(checkOut));
      setStep('in');
      setDragActive(false);
      setActiveMonthIdx(0);
    }
  }, [visible, checkIn, checkOut]);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const wrapRef = useRef<React.ComponentRef<typeof View>>(null);
  const wrapBoxRef = useRef({ x: 0, y: 0, w: SW });
  const scrollYRef = useRef(0);
  const tmpInRef = useRef(tmpIn);
  const tmpOutRef = useRef(tmpOut);
  const stepRef = useRef(step);
  const pressedDayRef = useRef<Date | null>(null);
  const anchorRef = useRef<Date | null>(null);
  const dragModeRef = useRef<'none' | 'range' | 'extendOut'>('none');
  const didDragMoveRef = useRef(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  tmpInRef.current = tmpIn;
  tmpOutRef.current = tmpOut;
  stepRef.current = step;

  const measureWrap = () => {
    wrapRef.current?.measureInWindow((x: number, y: number, w: number) => {
      if (w > 0) wrapBoxRef.current = { x, y, w };
    });
  };

  const getDateAt = (pageX: number, pageY: number): Date | null => {
    const { x, y, w } = wrapBoxRef.current;
    const gridW = Math.max(1, w - CAL_PAD_H * 2);
    const relX = pageX - x - CAL_PAD_H;
    const relY = pageY - y + scrollYRef.current;
    const col = Math.max(0, Math.min(6, Math.floor((relX / gridW) * 7)));

    for (const ml of monthLayout) {
      if (relY >= ml.gridTop && relY < ml.top + ml.height) {
        const row = Math.floor((relY - ml.gridTop) / CAL_CELL_H);
        const day = ml.weeks[row]?.[col] ?? null;
        if (!day) return null;
        if (startOf(day).getTime() < today.getTime()) return null;
        return startOf(day);
      }
    }
    return null;
  };

  const clearHoldTimer = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const applyDragToDate = (hovered: Date) => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const hTime = startOf(hovered).getTime();
    const aTime = startOf(anchor).getTime();

    if (dragModeRef.current === 'extendOut') {
      if (hTime <= aTime) {
        setTmpIn(anchor);
        setTmpOut(addDays(anchor, 1));
      } else {
        setTmpIn(anchor);
        setTmpOut(hovered);
      }
      return;
    }

    if (hTime === aTime) {
      setTmpIn(anchor);
      setTmpOut(addDays(anchor, 1));
    } else if (hTime > aTime) {
      setTmpIn(anchor);
      setTmpOut(hovered);
    } else {
      setTmpIn(hovered);
      setTmpOut(anchor);
    }
  };

  const tap = (d: Date) => {
    const ds = startOf(d);
    if (ds.getTime() < today.getTime()) return;
    if (stepRef.current === 'in') {
      setTmpIn(ds);
      setTmpOut(addDays(ds, 1));
      setStep('out');
    } else {
      if (ds.getTime() <= startOf(tmpInRef.current).getTime()) {
        setTmpIn(ds);
        setTmpOut(addDays(ds, 1));
        setStep('out');
      } else {
        setTmpOut(ds);
        setStep('in');
      }
    }
  };

  const calendarPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => {
        if (dragModeRef.current !== 'none') return true;
        if (
          pressedDayRef.current &&
          Math.abs(g.dx) > 8 &&
          Math.abs(g.dx) > Math.abs(g.dy)
        ) {
          clearHoldTimer();
          measureWrap();
          const pressed = pressedDayRef.current;
          if (isSameDay(pressed, tmpOutRef.current)) {
            dragModeRef.current = 'extendOut';
            anchorRef.current = tmpInRef.current;
          } else {
            dragModeRef.current = 'range';
            anchorRef.current = pressed;
          }
          didDragMoveRef.current = true;
          setDragActive(true);
          return true;
        }
        return false;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        if (dragModeRef.current === 'none') return;
        didDragMoveRef.current = true;
        const hovered = getDateAt(g.moveX, g.moveY);
        if (hovered) applyDragToDate(hovered);
      },
      onPanResponderRelease: () => {
        clearHoldTimer();
        if (dragModeRef.current !== 'none') {
          setStep('in');
        }
        dragModeRef.current = 'none';
        pressedDayRef.current = null;
        anchorRef.current = null;
        setDragActive(false);
        setTimeout(() => {
          didDragMoveRef.current = false;
        }, 50);
      },
      onPanResponderTerminate: () => {
        clearHoldTimer();
        dragModeRef.current = 'none';
        pressedDayRef.current = null;
        anchorRef.current = null;
        didDragMoveRef.current = false;
        setDragActive(false);
      },
    })
  ).current;

  const trackWidthRef = useRef(SW - 32);
  const trackLeftRef = useRef(16);
  const trackRef = useRef<React.ComponentRef<typeof View>>(null);

  const setNightsCount = (targetNights: number) => {
    const clamped = Math.max(1, Math.min(MAX_SLIDER_NIGHTS, targetNights));
    const nextOut = addDays(tmpInRef.current, clamped);
    setTmpOut(nextOut);
    setStep('in');

    const outMonthIdx = monthLayout.findIndex(
      (ml) => ml.y === nextOut.getFullYear() && ml.m === nextOut.getMonth()
    );
    if (outMonthIdx > 1) {
      scrollRef.current?.scrollTo({
        y: Math.max(0, monthLayout[outMonthIdx].top - 60),
        animated: true,
      });
    }
  };

  const updateSliderFromX = (pageX: number) => {
    const w = Math.max(1, trackWidthRef.current);
    const ratio = Math.max(0, Math.min(1, (pageX - trackLeftRef.current) / w));
    const calc = Math.round(1 + ratio * (MAX_SLIDER_NIGHTS - 1));
    setTmpOut(addDays(tmpInRef.current, calc));
  };

  const sliderPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const px = e.nativeEvent.pageX;
        trackRef.current?.measureInWindow((x: number, _y: number, w: number) => {
          if (w > 0) {
            trackLeftRef.current = x;
            trackWidthRef.current = w;
          }
          updateSliderFromX(px);
        });
      },
      onPanResponderMove: (_, g) => {
        updateSliderFromX(g.moveX);
      },
      onPanResponderRelease: () => {
        setStep('in');
      },
    })
  ).current;

  const sliderProgress = Math.min(1, Math.max(0, (n - 1) / (MAX_SLIDER_NIGHTS - 1)));

  const jumpMonth = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(monthLayout.length - 1, activeMonthIdx + delta));
    setActiveMonthIdx(nextIdx);
    scrollRef.current?.scrollTo({ y: monthLayout[nextIdx].top, animated: true });
  };

  const currentMonthHeader = monthLayout[activeMonthIdx] ?? monthLayout[0];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F8F9FA' }} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar barStyle="light-content" />

        {/* Header Oranye */}
        <View style={cs.hdr}>
          <Text style={cs.hdrTitle}>Tanggal Menginap</Text>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Sub-bar bulan aktif + navigasi panah + badge malam */}
        <View style={cs.monthNav}>
          <Text style={cs.monthNavTitle}>
            {MSHORT[currentMonthHeader.m]} {currentMonthHeader.y}
          </Text>
          <View style={cs.nightBadge}>
            <Text style={cs.nightBadgeTxt}>{n} malam</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TouchableOpacity style={cs.arrowBtn} onPress={() => jumpMonth(-1)}>
              <Ionicons name="chevron-up" size={18} color="#374151" />
            </TouchableOpacity>
            <TouchableOpacity style={cs.arrowBtn} onPress={() => jumpMonth(1)}>
              <Ionicons name="chevron-down" size={18} color="#374151" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Info hint geser/tarik */}
        <View style={cs.hintBar}>
          <Ionicons name="hand-left-outline" size={13} color={ORANGE} />
          <Text style={cs.hintTxt}>
            {dragActive
              ? 'Geser jari ke tanggal check-out yang diinginkan...'
              : 'Klik atau tahan & geser tanggal, atau tarik slider durasi di bawah'}
          </Text>
        </View>

        {/* Label Hari */}
        <View style={cs.dayRow}>
          {DAYS.map((d) => (
            <Text key={d} style={[cs.dayLbl, d === 'Min' && { color: '#EF4444' }]}>
              {d}
            </Text>
          ))}
        </View>

        {/* Grid Kalender (Support Tap & Drag/Geser) */}
        <View
          ref={wrapRef}
          style={{ flex: 1 }}
          onLayout={measureWrap}
          {...calendarPan.panHandlers}
        >
          <ScrollView
            ref={scrollRef}
            scrollEnabled={!dragActive}
            scrollEventThrottle={16}
            onScroll={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              scrollYRef.current = y;
              for (let i = monthLayout.length - 1; i >= 0; i--) {
                if (y + 20 >= monthLayout[i].top) {
                  if (i !== activeMonthIdx) setActiveMonthIdx(i);
                  break;
                }
              }
            }}
            contentContainerStyle={{ paddingBottom: 190 }}
          >
            {monthLayout.map(({ y, m, weeks }) => (
              <View key={`${y}-${m}`} style={{ paddingHorizontal: CAL_PAD_H }}>
                <View style={cs.mTitleBox}>
                  <Text style={cs.mTitle}>
                    {MFULL[m]} {y}
                  </Text>
                </View>
                {weeks.map((wk, wi) => (
                  <View key={wi} style={{ flexDirection: 'row' }}>
                    {wk.map((day, di) => {
                      if (!day) return <View key={di} style={cs.cell} />;
                      const past = startOf(day).getTime() < today.getTime();
                      const isIn = isSameDay(day, tmpIn);
                      const isOut = isSameDay(day, tmpOut);
                      const inRng = isBetween(day, tmpIn, tmpOut);
                      const isToday = isSameDay(day, today);
                      const isSun = day.getDay() === 0;

                      return (
                        <TouchableOpacity
                          key={di}
                          style={cs.cell}
                          disabled={past}
                          activeOpacity={0.75}
                          onPressIn={() => {
                            if (past) return;
                            clearHoldTimer();
                            measureWrap();
                            pressedDayRef.current = day;
                            holdTimerRef.current = setTimeout(() => {
                              if (isSameDay(day, tmpOutRef.current)) {
                                dragModeRef.current = 'extendOut';
                                anchorRef.current = tmpInRef.current;
                              } else {
                                dragModeRef.current = 'range';
                                anchorRef.current = day;
                                setTmpIn(day);
                                setTmpOut(addDays(day, 1));
                              }
                              didDragMoveRef.current = true;
                              setDragActive(true);
                            }, 160);
                          }}
                          onPressOut={() => {
                            clearHoldTimer();
                            if (dragModeRef.current === 'none') {
                              pressedDayRef.current = null;
                            }
                          }}
                          onPress={() => {
                            if (didDragMoveRef.current) return;
                            tap(day);
                          }}
                        >
                          {(inRng || isIn || isOut) && !isSameDay(tmpIn, tmpOut) && (
                            <View
                              style={[
                                cs.rangeBg,
                                isIn && cs.rangeBgStart,
                                isOut && cs.rangeBgEnd,
                              ]}
                            />
                          )}

                          <View style={[cs.inner, (isIn || isOut) && cs.sel]}>
                            {isToday && (
                              <Text
                                style={[
                                  cs.todayTxt,
                                  (isIn || isOut) && { color: '#FFF' },
                                ]}
                              >
                                Hari ini
                              </Text>
                            )}
                            <Text
                              style={[
                                cs.dayNum,
                                past && { color: '#D1D5DB' },
                                isSun && !isIn && !isOut && !past && { color: '#EF4444' },
                                (isIn || isOut) && { color: '#fff', fontWeight: '700' },
                                inRng && !isIn && !isOut && { color: ORANGE, fontWeight: '700' },
                              ]}
                            >
                              {day.getDate()}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>
        </View>

        {/* Panel Bawah: Tarik Durasi + Check-In / Check-Out Real-time + Lanjutkan */}
        <View style={cs.bottomDock}>
          <View style={cs.durBox}>
            <View style={cs.durHeader}>
              <Text style={cs.durLabel}>Geser / Tarik Durasi Menginap</Text>
              <Text style={cs.durVal}>
                {n} Malam (
                {n >= 30
                  ? '1 Bulan+'
                  : n >= 7
                    ? `${Math.floor(n / 7)} Minggu${n % 7 ? ` ${n % 7} Hari` : ''}`
                    : `${n} Hari`}
                )
              </Text>
            </View>

            {/* Draggable Slider Track */}
            <View
              ref={trackRef}
              style={cs.sliderTouch}
              onLayout={() => {
                trackRef.current?.measureInWindow((x: number, _y: number, w: number) => {
                  if (w > 0) {
                    trackLeftRef.current = x;
                    trackWidthRef.current = w;
                  }
                });
              }}
              {...sliderPan.panHandlers}
            >
              <View style={cs.sliderTrack}>
                <View style={[cs.sliderFill, { width: `${sliderProgress * 100}%` }]} />
              </View>
              <View style={[cs.sliderThumb, { left: `${sliderProgress * 100}%` }]}>
                <View style={cs.sliderThumbDot} />
              </View>
            </View>

            {/* Quick Presets */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginTop: 6 }}>
              {PRESET_NIGHTS.map((p) => {
                const active = n === p.value;
                return (
                  <TouchableOpacity
                    key={p.value}
                    style={[cs.presetChip, active && cs.presetChipActive]}
                    onPress={() => setNightsCount(p.value)}
                  >
                    <Text style={[cs.presetTxt, active && cs.presetTxtActive]}>{p.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <View style={cs.foot}>
            <View style={{ flex: 1 }}>
              <Text style={cs.footLbl}>Check-In</Text>
              <Text style={cs.footDate}>{fmtFull(tmpIn)}</Text>
            </View>
            <View style={{ width: 1, height: 34, backgroundColor: '#E5E7EB', marginHorizontal: 10 }} />
            <View style={{ flex: 1 }}>
              <Text style={cs.footLbl}>Check-out</Text>
              <Text style={cs.footDate}>{fmtFull(tmpOut)}</Text>
            </View>
            <TouchableOpacity
              style={cs.footBtn}
              onPress={() => {
                onConfirm(tmpIn, tmpOut);
                onClose();
              }}
            >
              <Text style={cs.footBtnTxt}>Lanjutkan</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const cs = StyleSheet.create({
  hdr: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: ORANGE,
  },
  hdrTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 8,
  },
  monthNavTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  nightBadge: {
    marginLeft: 'auto',
    backgroundColor: '#FFF5F0',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#FDBA74',
  },
  nightBadgeTxt: { fontSize: 12, fontWeight: '700', color: ORANGE },
  arrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: '#FFF7ED',
    borderBottomWidth: 1,
    borderBottomColor: '#FFEDD5',
  },
  hintTxt: { fontSize: 11, color: '#9A3412', fontWeight: '500', flex: 1 },
  dayRow: {
    flexDirection: 'row',
    paddingHorizontal: CAL_PAD_H,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dayLbl: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: '#374151' },
  mTitleBox: { height: CAL_TITLE_H, justifyContent: 'flex-end', paddingBottom: 6, paddingLeft: 8 },
  mTitle: { fontSize: 13, fontWeight: '700', color: '#111827' },
  cell: { flex: 1, height: CAL_CELL_H, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  rangeBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 36,
    backgroundColor: '#FFEDD5',
  },
  rangeBgStart: { left: '50%' },
  rangeBgEnd: { right: '50%' },
  inner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  sel: { backgroundColor: ORANGE },
  todayTxt: { fontSize: 7, fontWeight: '700', color: ORANGE, lineHeight: 8 },
  dayNum: { fontSize: 14, color: '#111827' },

  bottomDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 10,
  },
  durBox: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  durHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  durLabel: { fontSize: 11, fontWeight: '600', color: '#6B7280' },
  durVal: { fontSize: 12, fontWeight: '700', color: ORANGE },
  sliderTouch: { height: 32, justifyContent: 'center', position: 'relative', marginTop: 2 },
  sliderTrack: { height: 6, borderRadius: 3, backgroundColor: '#F3F4F6', overflow: 'hidden' },
  sliderFill: { height: '100%', backgroundColor: ORANGE, borderRadius: 3 },
  sliderThumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 2.5,
    borderColor: ORANGE,
    marginLeft: -12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 3,
  },
  sliderThumbDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: ORANGE },
  presetChip: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#F9FAFB',
  },
  presetChipActive: { borderColor: ORANGE, backgroundColor: '#FFF5F0' },
  presetTxt: { fontSize: 11, color: '#4B5563', fontWeight: '500' },
  presetTxtActive: { color: ORANGE, fontWeight: '700' },

  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  footLbl: { fontSize: 10, color: '#6B7280', marginBottom: 1 },
  footDate: { fontSize: 11, fontWeight: '700', color: '#111827' },
  footBtn: { backgroundColor: ORANGE, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10 },
  footBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },
});

// ─── GUEST MODAL (Header Oranye) ─────────────────────────────
function GuestModal({
  visible,
  rooms,
  adults,
  children,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  rooms: number;
  adults: number;
  children: number;
  onConfirm: (r: number, a: number, c: number) => void;
  onClose: () => void;
}) {
  const [r, setR] = useState(rooms);
  const [a, setA] = useState(adults);
  const [c, setC] = useState(children);

  useEffect(() => {
    if (visible) {
      setR(rooms);
      setA(adults);
      setC(children);
    }
  }, [visible, rooms, adults, children]);

  const Row = ({
    icon,
    label,
    sub,
    val,
    set,
    min = 0,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    sub?: string;
    val: number;
    set: (v: number) => void;
    min?: number;
  }) => (
    <View style={gs.row}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name={icon} size={18} color="#374151" />
          <Text style={gs.lbl}>{label}</Text>
        </View>
        {sub ? <Text style={gs.sub}>{sub}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <TouchableOpacity
          style={[gs.btn, val <= min && gs.btnOff]}
          disabled={val <= min}
          onPress={() => set(Math.max(min, val - 1))}
        >
          <Text style={[gs.btnTxt, val <= min && { color: '#D1D5DB' }]}>−</Text>
        </TouchableOpacity>
        <Text style={gs.cnt}>{val}</Text>
        <TouchableOpacity style={gs.btn} onPress={() => set(val + 1)}>
          <Text style={gs.btnTxt}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar barStyle="light-content" />
        <View style={gs.hdr}>
          <Text style={gs.hdrTxt}>Tambahkan Tamu & Kamar</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={{ padding: 20, flex: 1 }}>
          <Row icon="bed-outline" label="Kamar" val={r} set={setR} min={1} />
          <View style={gs.sep} />
          <Row icon="people-outline" label="Dewasa" val={a} set={setA} min={1} />
          <View style={gs.sep} />
          <Row icon="happy-outline" label="Anak" sub="Maksimal 17 tahun" val={c} set={setC} min={0} />
        </View>
        <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: '#E5E7EB' }}>
          <TouchableOpacity
            style={gs.apply}
            onPress={() => {
              onConfirm(r, a, c);
              onClose();
            }}
          >
            <Text style={gs.applyTxt}>Terapkan</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const gs = StyleSheet.create({
  hdr: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: ORANGE,
  },
  hdrTxt: { fontSize: 16, fontWeight: '700', color: '#fff' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18 },
  lbl: { fontSize: 15, fontWeight: '500', color: '#111827' },
  sub: { fontSize: 12, color: '#6B7280', marginTop: 3, paddingLeft: 26 },
  sep: { height: 1, backgroundColor: '#F3F4F6' },
  btn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnOff: { borderColor: '#D1D5DB' },
  btnTxt: { fontSize: 18, color: ORANGE, lineHeight: 22 },
  cnt: { fontSize: 16, fontWeight: '600', color: '#111827', minWidth: 26, textAlign: 'center' },
  apply: { backgroundColor: ORANGE, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  applyTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
});

// ─── MAP MODAL (Khusus Area Kota Yogyakarta) ─────────────────
const KOTA_JOGJA_BOUNDS = {
  south: -7.84,
  north: -7.768,
  west: 110.343,
  east: 110.402,
  centerLat: -7.7956,
  centerLng: 110.3695,
};

const CITY_MAP_FILTERS = ['Semua Kota Jogja', 'Malioboro', 'Tugu', 'Kotabaru', 'Prawirotaman', 'Kraton'];

const CITY_MAP_HOTELS: HotelItem[] = [
  {
    id: '4',
    name: 'Grand Aston Hotel Yogyakarta',
    area: 'Malioboro',
    stars: 5,
    score: 9.1,
    reviews: 412,
    origPrice: 2500000,
    price: 2100000,
    discount: 16,
    lat: -7.783,
    lng: 110.3792,
    distanceLabel: '1,4 km dari Pusat Kota',
    img: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=600&q=80',
  },
  {
    id: '101',
    name: 'Novotel Suites Malioboro',
    area: 'Malioboro',
    stars: 4,
    score: 8.8,
    reviews: 320,
    origPrice: 1700000,
    price: 1350000,
    discount: 20,
    lat: -7.7932,
    lng: 110.366,
    distanceLabel: '0,2 km dari Malioboro',
    img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80',
  },
  {
    id: '102',
    name: 'The Phoenix Hotel Yogyakarta',
    area: 'Tugu',
    stars: 5,
    score: 8.9,
    reviews: 289,
    origPrice: 1850000,
    price: 1450000,
    discount: 22,
    lat: -7.7828,
    lng: 110.3682,
    distanceLabel: '0,2 km dari Tugu Jogja',
    img: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600&q=80',
  },
  {
    id: '103',
    name: 'Hotel Tentrem Kotabaru',
    area: 'Kotabaru',
    stars: 5,
    score: 9.2,
    reviews: 405,
    origPrice: 0,
    price: 1850000,
    discount: 0,
    lat: -7.7748,
    lng: 110.3745,
    distanceLabel: '1,0 km dari Kotabaru',
    img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80',
  },
  {
    id: '3',
    name: 'Pakuwon Hotel Yogyakarta',
    area: 'Prawirotaman',
    stars: 4,
    score: 8.2,
    reviews: 183,
    origPrice: 0,
    price: 1180000,
    discount: 0,
    lat: -7.819,
    lng: 110.3715,
    distanceLabel: '2,6 km dari Malioboro',
    img: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600&q=80',
  },
  {
    id: '104',
    name: 'Kraton Heritage Inn',
    area: 'Kraton',
    stars: 4,
    score: 8.5,
    reviews: 142,
    origPrice: 800000,
    price: 650000,
    discount: 19,
    lat: -7.8058,
    lng: 110.3645,
    distanceLabel: '0,4 km dari Alun-alun Utara',
    img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80',
  },
];

function isInsideKotaJogja(lat: number, lng: number): boolean {
  return (
    lat >= KOTA_JOGJA_BOUNDS.south &&
    lat <= KOTA_JOGJA_BOUNDS.north &&
    lng >= KOTA_JOGJA_BOUNDS.west &&
    lng <= KOTA_JOGJA_BOUNDS.east
  );
}

function buildHotelMapHtml(hotels: HotelItem[], initialSelectedId: string): string {
  const payload = JSON.stringify(
    hotels.map((h) => ({
      id: h.id,
      name: h.name,
      price: h.price,
      lat: h.lat,
      lng: h.lng,
    }))
  );

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; background: #EAECEF; }
  .price-pill {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
    padding: 5px 9px;
    border-radius: 7px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 11px;
    font-weight: 700;
    color: #111827;
    background: #FFFFFF;
    border: 1px solid rgba(0,0,0,0.12);
    box-shadow: 0 2px 6px rgba(0,0,0,0.22);
    transform: translate(-50%, -115%);
    transition: transform 0.15s ease, background 0.15s ease;
  }
  .price-pill::after {
    content: "";
    position: absolute;
    left: 50%;
    bottom: -6px;
    transform: translateX(-50%);
    border-width: 6px 5px 0 5px;
    border-style: solid;
    border-color: #FFFFFF transparent transparent transparent;
  }
  .price-tag {
    display: inline-block;
    width: 14px;
    height: 14px;
    line-height: 14px;
    text-align: center;
    border-radius: 3px;
    background: #15803D;
    color: #fff;
    font-size: 9px;
    font-weight: 800;
  }
  .price-pill.active {
    background: #9FE870;
    color: #052E16;
    border-color: #4ADE80;
    transform: translate(-50%, -115%) scale(1.08);
    z-index: 999;
  }
  .price-pill.active::after {
    border-color: #9FE870 transparent transparent transparent;
  }
  .user-dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #2563EB;
    border: 2.5px solid #fff;
    box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.25);
  }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  function send(type, payload) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(Object.assign({ type: type }, payload || {})));
    }
  }

  var kotaBounds = L.latLngBounds(
    [${KOTA_JOGJA_BOUNDS.south}, ${KOTA_JOGJA_BOUNDS.west}],
    [${KOTA_JOGJA_BOUNDS.north}, ${KOTA_JOGJA_BOUNDS.east}]
  );

  var map = L.map('map', {
    zoomControl: false,
    minZoom: 13,
    maxZoom: 17,
    maxBounds: kotaBounds,
    maxBoundsViscosity: 1.0
  }).setView([${KOTA_JOGJA_BOUNDS.centerLat}, ${KOTA_JOGJA_BOUNDS.centerLng}], 13);

  // Tile peta gaya Google Maps (bahasa Indonesia), fallback otomatis ke OpenStreetMap bila gagal
  var primary = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=id&x={x}&y={y}&z={z}', {
    minZoom: 13,
    maxZoom: 17,
    subdomains: '0123',
    attribution: 'Peta Kota Yogyakarta'
  }).addTo(map);

  var switchedFallback = false;
  primary.on('tileerror', function () {
    if (!switchedFallback) {
      switchedFallback = true;
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        minZoom: 13,
        maxZoom: 17,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);
    }
  });

  var markerLayer = L.layerGroup().addTo(map);
  var userLayer = L.layerGroup().addTo(map);
  var hotels = ${payload};
  var activeId = ${JSON.stringify(initialSelectedId)};

  function formatPrice(num) {
    return 'Rp ' + Number(num).toLocaleString('id-ID');
  }

  function renderMarkers() {
    markerLayer.clearLayers();
    hotels.forEach(function (h) {
      var isSel = h.id === activeId;
      var icon = L.divIcon({
        className: '',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html:
          '<div class="price-pill ' + (isSel ? 'active' : '') + '">' +
            '<span class="price-tag">%</span>' +
            '<span>' + formatPrice(h.price) + '</span>' +
          '</div>'
      });
      var m = L.marker([h.lat, h.lng], { icon: icon, zIndexOffset: isSel ? 1000 : 100 });
      m.on('click', function () {
        activeId = h.id;
        renderMarkers();
        map.panTo([h.lat, h.lng], { animate: true });
        send('select', { id: h.id });
      });
      m.addTo(markerLayer);
    });
  }

  window.setSelectedHotel = function (id, shouldPan) {
    activeId = id;
    renderMarkers();
    if (shouldPan) {
      var found = hotels.find(function (x) { return x.id === id; });
      if (found) map.panTo([found.lat, found.lng], { animate: true });
    }
  };

  window.updateHotelList = function (nextHotels, nextActiveId) {
    hotels = nextHotels || [];
    activeId = nextActiveId || (hotels[0] ? hotels[0].id : '');
    renderMarkers();
    if (hotels.length > 0) {
      var bounds = L.latLngBounds(hotels.map(function (h) { return [h.lat, h.lng]; }));
      map.fitBounds(bounds.pad(0.25), { maxZoom: 15 });
    }
  };

  window.setUserLocation = function (lat, lng) {
    userLayer.clearLayers();
    var uIcon = L.divIcon({
      className: '',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
      html: '<div class="user-dot"></div>'
    });
    L.marker([lat, lng], { icon: uIcon }).addTo(userLayer);
    map.setView([lat, lng], 14, { animate: true });
  };

  window.reportVisibleArea = function () {
    var b = map.getBounds();
    var ids = hotels.filter(function (h) {
      return b.contains([h.lat, h.lng]);
    }).map(function (h) { return h.id; });
    send('areaResult', { ids: ids });
  };

  window.setUserLocation(${KOTA_JOGJA_BOUNDS.centerLat}, ${KOTA_JOGJA_BOUNDS.centerLng});
  map.setView([${KOTA_JOGJA_BOUNDS.centerLat}, ${KOTA_JOGJA_BOUNDS.centerLng}], 13);
  renderMarkers();
  send('ready', {});
</script>
</body>
</html>`;
}

function MapModal({
  visible,
  checkIn,
  checkOut,
  rooms,
  adults,
  onSelectHotelForBooking,
  onClose,
}: {
  visible: boolean;
  checkIn: Date;
  checkOut: Date;
  rooms: number;
  adults: number;
  onSelectHotelForBooking: (hotel: HotelItem) => void;
  onClose: () => void;
}) {
  const webViewRef = useRef<WebView<unknown>>(null);
  const cardScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [areaFilter, setAreaFilter] = useState('Semua Kota Jogja');
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [visibleHotels, setVisibleHotels] = useState<HotelItem[]>(CITY_MAP_HOTELS);
  const [sel, setSel] = useState<HotelItem>(CITY_MAP_HOTELS[0]);
  const [mapReady, setMapReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [mapError, setMapError] = useState(false);

  const html = useMemo(() => buildHotelMapHtml(CITY_MAP_HOTELS, CITY_MAP_HOTELS[0].id), []);

  useEffect(() => {
    if (visible) {
      setAreaFilter('Semua Kota Jogja');
      setVisibleHotels(CITY_MAP_HOTELS);
      setSel(CITY_MAP_HOTELS[0]);
      setMapError(false);
    } else {
      setMapReady(false);
    }
  }, [visible]);

  const scrollCardIntoView = (id: string, list: HotelItem[]) => {
    const idx = list.findIndex((h) => h.id === id);
    if (idx >= 0) {
      cardScrollRef.current?.scrollTo({ x: idx * 324, animated: true });
    }
  };

  const applyAreaFilter = (nextArea: string) => {
    setAreaFilter(nextArea);
    const nextList =
      nextArea === 'Semua Kota Jogja'
        ? CITY_MAP_HOTELS
        : CITY_MAP_HOTELS.filter((h) => h.area === nextArea);
    setVisibleHotels(nextList);
    const nextSel = nextList[0] ?? CITY_MAP_HOTELS[0];
    setSel(nextSel);
    const payload = JSON.stringify(
      nextList.map((h) => ({ id: h.id, name: h.name, price: h.price, lat: h.lat, lng: h.lng }))
    );
    webViewRef.current?.injectJavaScript(
      `window.updateHotelList && window.updateHotelList(${payload}, ${JSON.stringify(nextSel.id)}); true;`
    );
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'ready') {
        setMapReady(true);
        setMapError(false);
      } else if (msg.type === 'select') {
        const found =
          visibleHotels.find((h) => h.id === msg.id) ??
          CITY_MAP_HOTELS.find((h) => h.id === msg.id);
        if (found) {
          setSel(found);
          scrollCardIntoView(found.id, visibleHotels);
        }
      } else if (msg.type === 'areaResult') {
        const ids: string[] = Array.isArray(msg.ids) ? msg.ids : [];
        const base =
          areaFilter === 'Semua Kota Jogja'
            ? CITY_MAP_HOTELS
            : CITY_MAP_HOTELS.filter((h) => h.area === areaFilter);
        const inside = base.filter((h) => ids.includes(h.id));
        if (inside.length > 0) {
          setVisibleHotels(inside);
          setSel(inside[0]);
        } else {
          Alert.alert('Area Kota Jogja', 'Tidak ada hotel di area zoom ini. Geser atau zoom out peta.');
        }
      }
    } catch {
      // Abaikan pesan tidak dikenal
    }
  };

  const handleLocateMe = async () => {
    if (locating) return;
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Lokasi', 'Aktifkan izin lokasi agar peta dapat menampilkan posisi Anda di Kota Jogja.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (isInsideKotaJogja(pos.coords.latitude, pos.coords.longitude)) {
        webViewRef.current?.injectJavaScript(
          `window.setUserLocation && window.setUserLocation(${pos.coords.latitude}, ${pos.coords.longitude}); true;`
        );
      } else {
        Alert.alert(
          'Area Kota Jogja',
          'Lokasi GPS Anda berada di luar Kota Yogyakarta. Peta tetap difokuskan di pusat Kota Jogja.'
        );
        webViewRef.current?.injectJavaScript(
          `window.setUserLocation && window.setUserLocation(${KOTA_JOGJA_BOUNDS.centerLat}, ${KOTA_JOGJA_BOUNDS.centerLng}); true;`
        );
      }
    } catch {
      Alert.alert('Lokasi Tidak Tersedia', 'Pastikan GPS perangkat aktif lalu coba lagi.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F8F9FA' }} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar barStyle="dark-content" />

        {/* Header */}
        <View style={ms.hdr}>
          <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
            <Ionicons name="arrow-back" size={22} color="#111827" />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={ms.hdrTitle}>Area Kota Jogja ({visibleHotels.length} Properti)</Text>
            <Text style={ms.hdrSub}>
              {fmtShort(checkIn)} – {fmtShort(checkOut)} · {rooms} kamar, {adults} tamu
            </Text>
          </View>
          <TouchableOpacity onPress={() => setShowFilterBar((v) => !v)} style={{ padding: 4 }}>
            <Ionicons name={showFilterBar ? 'chevron-up' : 'chevron-down'} size={18} color="#374151" />
          </TouchableOpacity>
        </View>

        {/* Filter Chips Khusus Kota Jogja */}
        {showFilterBar && (
          <View style={ms.filterRowWrap}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, gap: 8 }}>
              {CITY_MAP_FILTERS.map((a) => (
                <TouchableOpacity
                  key={a}
                  onPress={() => applyAreaFilter(a)}
                  style={[ms.filterChip, areaFilter === a && ms.filterChipActive]}
                >
                  <Text style={[ms.filterChipTxt, areaFilter === a && ms.filterChipTxtActive]}>{a}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Map WebView + Overlay Cards */}
        <View style={{ flex: 1, position: 'relative', backgroundColor: '#EAECEF' }}>
          <WebView<unknown>
            ref={webViewRef}
            style={{ flex: 1 }}
            originWhitelist={['*']}
            source={{ html, baseUrl: 'https://jogjahub.app' }}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            onMessage={handleMessage}
            onError={() => setMapError(true)}
            onHttpError={() => setMapError(true)}
          />

          {!mapReady && !mapError && (
            <View pointerEvents="none" style={ms.loadingBox}>
              <ActivityIndicator size="large" color={ORANGE} />
              <Text style={ms.loadingTxt}>Memuat peta Kota Yogyakarta...</Text>
            </View>
          )}

          {mapError && (
            <View style={ms.loadingBox}>
              <Ionicons name="map-outline" size={34} color={ORANGE} />
              <Text style={ms.loadingTxt}>Peta gagal dimuat. Periksa koneksi internet Anda.</Text>
              <TouchableOpacity
                style={ms.retryBtn}
                onPress={() =>
                  Linking.openURL(
                    `https://www.google.com/maps/search/hotel+kota+yogyakarta/@${KOTA_JOGJA_BOUNDS.centerLat},${KOTA_JOGJA_BOUNDS.centerLng},14z`
                  )
                }
              >
                <Text style={ms.retryBtnTxt}>Buka Google Maps Kota Jogja</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Tombol Cari di area ini */}
          <TouchableOpacity
            style={ms.searchBtn}
            onPress={() => webViewRef.current?.injectJavaScript('window.reportVisibleArea && window.reportVisibleArea(); true;')}
          >
            <Ionicons name="refresh" size={13} color="#fff" />
            <Text style={ms.searchBtnTxt}>Cari di area ini</Text>
          </TouchableOpacity>

          {/* Tombol GPS */}
          <TouchableOpacity style={ms.gpsBtn} onPress={handleLocateMe}>
            {locating ? (
              <ActivityIndicator size="small" color={ORANGE} />
            ) : (
              <Ionicons name="locate" size={19} color="#374151" />
            )}
          </TouchableOpacity>

          {/* Floating Horizontal Hotel Cards */}
          <View style={ms.floatingCards}>
            <ScrollView
              ref={cardScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 14, gap: 12 }}
            >
              {visibleHotels.map((h) => (
                <TouchableOpacity
                  key={h.id}
                  activeOpacity={0.92}
                  style={[ms.card, sel.id === h.id && ms.cardSel]}
                  onPress={() => {
                    if (sel.id === h.id) {
                      onSelectHotelForBooking(h);
                    } else {
                      setSel(h);
                      webViewRef.current?.injectJavaScript(
                        `window.setSelectedHotel && window.setSelectedHotel(${JSON.stringify(h.id)}, true); true;`
                      );
                    }
                  }}
                >
                  <Image source={{ uri: h.img }} style={ms.cardImg} resizeMode="cover" />
                  <View style={ms.cardBody}>
                    <View style={ms.cardTopRow}>
                      <Text style={ms.cardName} numberOfLines={1}>
                        {h.name}
                      </Text>
                      <Ionicons name="shield-checkmark" size={16} color="#1D4ED8" />
                    </View>
                    <Stars n={h.stars} />
                    <View style={ms.distRow}>
                      <Ionicons name="location" size={11} color="#4B5563" />
                      <Text style={ms.cardDist} numberOfLines={1}>
                        {h.distanceLabel}
                      </Text>
                    </View>
                    <Text style={ms.ratingTxt}>
                      <Text style={ms.ratingNum}>{h.score.toString().replace('.', ',')}/10</Text> · {h.reviews} ulasan
                    </Text>
                    <View style={{ marginTop: 'auto' }}>
                      {h.origPrice > 0 && (
                        <Text style={ms.cardOrigPrice}>Rp {h.origPrice.toLocaleString('id-ID')}</Text>
                      )}
                      <Text style={ms.cardPrice}>
                        Rp {h.price.toLocaleString('id-ID')}
                        <Text style={ms.cardPerNight}>/kamar/malam</Text>
                      </Text>
                      {h.discount > 0 && (
                        <View style={ms.couponPill}>
                          <Ionicons name="pricetag" size={10} color="#374151" />
                          <Text style={ms.couponPillTxt}>Kupon tersedia</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>

        {/* Bottom Bar */}
        <View style={ms.bar}>
          <TouchableOpacity style={ms.barBtn} onPress={() => setShowFilterBar((v) => !v)}>
            <Ionicons name="options-outline" size={17} color="#374151" />
            <Text style={ms.barBtnTxt}>Filter</Text>
          </TouchableOpacity>
          <View style={{ width: 1, height: 22, backgroundColor: '#E5E7EB' }} />
          <TouchableOpacity style={ms.barBtn} onPress={onClose}>
            <Ionicons name="list-outline" size={17} color="#374151" />
            <Text style={ms.barBtnTxt}>Daftar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const ms = StyleSheet.create({
  hdr: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  hdrTitle: { fontSize: 13, fontWeight: '700', color: '#111827' },
  hdrSub: { fontSize: 11, color: '#6B7280', marginTop: 1 },
  filterRowWrap: {
    backgroundColor: '#fff',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterChip: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: '#fff',
  },
  filterChipActive: { backgroundColor: ORANGE, borderColor: ORANGE },
  filterChipTxt: { fontSize: 11, color: '#374151', fontWeight: '500' },
  filterChipTxtActive: { color: '#fff', fontWeight: '700' },
  loadingBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(248,249,250,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 24,
  },
  loadingTxt: { fontSize: 12, color: '#4B5563', textAlign: 'center' },
  retryBtn: {
    backgroundColor: ORANGE,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 4,
  },
  retryBtnTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
  searchBtn: {
    position: 'absolute',
    top: 12,
    left: SW / 2 - 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#2563EB',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
  },
  searchBtnTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
  gpsBtn: {
    position: 'absolute',
    right: 12,
    top: 12,
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
  },
  floatingCards: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 12,
  },
  card: {
    width: 312,
    height: 152,
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(0,0,0,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 5,
  },
  cardSel: { borderColor: ORANGE },
  cardImg: { width: 108, height: '100%', backgroundColor: '#F3F4F6' },
  cardBody: { flex: 1, padding: 10, gap: 3 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  cardName: { fontSize: 13, fontWeight: '700', color: '#111827', flex: 1 },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  cardDist: { fontSize: 11, color: '#4B5563', flex: 1 },
  ratingTxt: { fontSize: 11, color: '#6B7280', marginTop: 1 },
  ratingNum: { color: '#0284C7', fontWeight: '700' },
  cardOrigPrice: { fontSize: 10, color: '#9CA3AF', textDecorationLine: 'line-through' },
  cardPrice: { fontSize: 13, fontWeight: '700', color: ORANGE },
  cardPerNight: { fontSize: 10, fontWeight: '400', color: '#4B5563' },
  couponPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  couponPillTxt: { fontSize: 10, fontWeight: '600', color: '#374151' },
  bar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingVertical: 12,
    justifyContent: 'space-evenly',
    alignItems: 'center',
  },
  barBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  barBtnTxt: { fontSize: 14, fontWeight: '600', color: '#374151' },
});

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function HotelBookingScreen() {
  const nav = useNavigation<NavProp>();
  const today = useMemo(() => startOf(new Date()), []);

  const [dest, setDest] = useState('Yogyakarta (DIY), Indonesia');
  const [ci, setCi] = useState<Date>(today);
  const [co, setCo] = useState<Date>(addDays(today, 1));
  const [rm, setRm] = useState(1);
  const [ad, setAd] = useState(2);
  const [ch, setCh] = useState(0);

  const [calV, setCalV] = useState(false);
  const [gstV, setGstV] = useState(false);
  const [mapV, setMapV] = useState(false);

  const [area, setArea] = useState('Semua Jogja');
  const [coupon, setCoupon] = useState('Pengguna Baru');
  const [claimed, setClaimed] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const n = nights(ci, co);
  const dateLbl = `${fmtShort(ci)} – ${fmtShort(co)} (${n} malam)`;
  const guestLbl = `${rm} kamar, ${ad} dewasa, ${ch} anak`;

  const filtered = useMemo(() => {
    const q = dest.trim().toLowerCase();
    const isDefaultDest = q === '' || q.includes('yogyakarta (diy)');
    return HOTELS.filter((h) => {
      const matchArea = area === 'Semua Jogja' || h.area === area;
      const matchQuery =
        isDefaultDest ||
        h.name.toLowerCase().includes(q) ||
        h.area.toLowerCase().includes(q);
      return matchArea && matchQuery;
    });
  }, [area, dest]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSelectHotel = (hotel: HotelItem) => {
    const total = hotel.price * n * rm;
    Alert.alert(
      hotel.name,
      `Check-In: ${fmtFull(ci)}\nCheck-Out: ${fmtFull(co)} (${n} malam)\nKamar & Tamu: ${guestLbl}\nEstimasi Total: Rp ${total.toLocaleString('id-ID')}`,
      [
        { text: 'Tutup', style: 'cancel' },
        {
          text: 'Lihat Layanan Penginapan',
          onPress: () => nav.navigate('Catalog', { title: 'Penginapan', query: hotel.name }),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <CalendarModal
        visible={calV}
        checkIn={ci}
        checkOut={co}
        onConfirm={(a, b) => {
          setCi(a);
          setCo(b);
        }}
        onClose={() => setCalV(false)}
      />
      <GuestModal
        visible={gstV}
        rooms={rm}
        adults={ad}
        children={ch}
        onConfirm={(r, a, c) => {
          setRm(r);
          setAd(a);
          setCh(c);
        }}
        onClose={() => setGstV(false)}
      />
      <MapModal
        visible={mapV}
        checkIn={ci}
        checkOut={co}
        rooms={rm}
        adults={ad}
        onSelectHotelForBooking={(hotel) => {
          setMapV(false);
          handleSelectHotel(hotel);
        }}
        onClose={() => setMapV(false)}
      />

      {/* ── HEADER ── */}
      <View style={s.hdr}>
        <TouchableOpacity onPress={() => nav.goBack()} style={{ padding: 4, marginLeft: -4 }}>
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>
        <Text style={s.hdrTitle}>Hotel & Akomodasi Jogja</Text>
        <TouchableOpacity style={{ padding: 4, marginRight: -4 }} onPress={() => setMapV(true)}>
          <Ionicons name="ellipsis-vertical" size={20} color="#111827" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 36, gap: 14 }}
      >
        {/* ── SEARCH CARD ── */}
        <View style={s.card}>
          <View style={{ paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
            <Text style={s.cardCaption}>TUJUAN / AREA</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <Ionicons name="location-outline" size={18} color="#9CA3AF" />
                <TextInput
                  style={s.destInput}
                  value={dest}
                  onChangeText={setDest}
                  placeholder="Cari area atau nama hotel di Jogja"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              <Ionicons name="lock-closed-outline" size={14} color="#9CA3AF" />
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: '#F3F4F6',
            }}
          >
            <TouchableOpacity style={{ flex: 1, paddingRight: 12 }} onPress={() => setCalV(true)} activeOpacity={0.7}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                <Ionicons name="calendar-outline" size={12} color="#9CA3AF" />
                <Text style={s.fieldLabel}>Tanggal Menginap</Text>
              </View>
              <Text style={s.fieldVal} numberOfLines={2}>
                {dateLbl}
              </Text>
            </TouchableOpacity>
            <View style={{ width: 1, backgroundColor: '#F3F4F6', marginRight: 12 }} />
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setGstV(true)} activeOpacity={0.7}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                <Ionicons name="people-outline" size={12} color="#9CA3AF" />
                <Text style={s.fieldLabel}>Tamu & Kamar</Text>
              </View>
              <Text style={s.fieldVal} numberOfLines={2}>
                {guestLbl}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', gap: 10, paddingTop: 12 }}>
            <TouchableOpacity style={s.mapBtn} onPress={() => setMapV(true)}>
              <Ionicons name="map-outline" size={15} color={ORANGE} />
              <Text style={s.mapBtnTxt}>Peta</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.searchBtn}
              onPress={() => nav.navigate('Catalog', { title: 'Penginapan', query: dest.includes('Yogyakarta') ? '' : dest })}
            >
              <Text style={s.searchBtnTxt}>Cari</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── GUARANTEE BANNER ── */}
        <View style={s.banner}>
          <View style={s.bannerIcon}>
            <Ionicons name="thumbs-up" size={14} color="#fff" />
          </View>
          <Text style={s.bannerTxt}>
            Ketemu harga lebih hemat? Klaim selisihnya dengan Best Price Guarantee.
          </Text>
        </View>

        {/* ── COUPON SECTION ── */}
        <View style={{ gap: 10 }}>
          <Text style={s.sectionTitle}>Pakai Kupon Lebih Hemat</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {COUPON_TAGS.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setCoupon(t)}
                style={[s.couponTag, coupon === t && s.couponTagA]}
              >
                <Text style={[s.couponTagTxt, coupon === t && s.couponTagTxtA]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={s.couponCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ fontSize: 10, color: '#9CA3AF' }}>Hotel / Xperience / Rental Mobil...</Text>
              <Ionicons name="information-circle-outline" size={15} color="#9CA3AF" />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                <View style={s.couponIcon}>
                  <Ionicons
                    name="pricetag"
                    size={18}
                    color="#0064D2"
                    style={{ transform: [{ rotate: '-45deg' }] }}
                  />
                </View>
                <View>
                  <Text style={s.couponName}>Diskon s.d. Rp 300rb</Text>
                  <Text style={s.couponDesc}>Hanya berlaku untuk {coupon}</Text>
                  <Text style={s.couponStock}>Stok terbatas</Text>
                  <View style={s.stockBar}>
                    <View style={[s.stockFill, { width: '58%' }]} />
                  </View>
                </View>
              </View>
              <TouchableOpacity
                style={[s.claimBtn, claimed && { backgroundColor: '#EFF6FF' }]}
                onPress={() => setClaimed((v) => !v)}
              >
                <Text style={s.claimBtnTxt}>{claimed ? 'Diklaim' : 'Klaim'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── HOTEL PROMO ── */}
        <View style={{ gap: 10 }}>
          <Text style={s.sectionTitle}>Promo Hotel Jogja Untukmu</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -16 }}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            {AREA_FILTERS.map((a) => (
              <TouchableOpacity
                key={a}
                onPress={() => setArea(a)}
                style={[s.areaChip, area === a && s.areaChipA]}
              >
                <Text style={[s.areaChipTxt, area === a && s.areaChipTxtA]}>{a}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -16 }}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 4 }}
          >
            {filtered.map((h) => {
              const saved = savedIds.includes(h.id);
              return (
                <TouchableOpacity key={h.id} style={s.hotelCard} onPress={() => handleSelectHotel(h)}>
                  <View style={{ position: 'relative', height: 128 }}>
                    <Image source={{ uri: h.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                    {h.discount > 0 && (
                      <View style={s.discBadge}>
                        <Text style={s.discBadgeTxt}>Hemat {h.discount}%</Text>
                      </View>
                    )}
                    <TouchableOpacity style={s.saveBtn} onPress={() => toggleSave(h.id)}>
                      <Ionicons
                        name={saved ? 'bookmark' : 'bookmark-outline'}
                        size={14}
                        color={saved ? ORANGE : '#374151'}
                      />
                    </TouchableOpacity>
                  </View>
                  <View style={{ padding: 10, flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 3 }}>
                      <Ionicons name="location-outline" size={10} color="#9CA3AF" />
                      <Text style={{ fontSize: 10, color: '#9CA3AF' }}>{h.area}</Text>
                    </View>
                    <Text style={s.hotelName} numberOfLines={1}>
                      {h.name}
                    </Text>
                    <Stars n={h.stars} />
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                      <View style={s.scoreBadge}>
                        <Text style={s.scoreTxt}>{h.score}</Text>
                      </View>
                      <Text style={{ fontSize: 10, color: '#6B7280' }}>{h.reviews} ulasan</Text>
                    </View>
                  </View>
                  <View style={{ paddingHorizontal: 10, paddingBottom: 10 }}>
                    {h.origPrice > 0 && (
                      <Text style={s.origPrice}>Rp {h.origPrice.toLocaleString('id-ID')}</Text>
                    )}
                    <Text style={s.price}>Rp {h.price.toLocaleString('id-ID')}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── MAIN STYLES ─────────────────────────────────────────────
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  hdr: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  hdrTitle: { fontSize: 15, fontWeight: '700', color: '#111827', letterSpacing: -0.3 },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardCaption: { fontSize: 10, fontWeight: '700', color: '#6B7280', letterSpacing: 0.8, marginBottom: 6 },
  destInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#1D2939',
    paddingVertical: Platform.OS === 'ios' ? 4 : 0,
  },
  fieldLabel: { fontSize: 10, fontWeight: '500', color: '#6B7280' },
  fieldVal: { fontSize: 12, fontWeight: '600', color: '#1D2939', lineHeight: 17 },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: ORANGE,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  mapBtnTxt: { color: ORANGE, fontWeight: '700', fontSize: 13 },
  searchBtn: {
    flex: 1,
    backgroundColor: ORANGE,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 10,
    shadowColor: ORANGE,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  searchBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },

  banner: {
    backgroundColor: ORANGE2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bannerTxt: { color: '#fff', fontSize: 12, fontWeight: '500', flex: 1, lineHeight: 17 },

  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827', letterSpacing: -0.2 },

  couponTag: {
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  couponTagA: { borderColor: ORANGE, backgroundColor: '#FFF5F0' },
  couponTagTxt: { fontSize: 12, color: '#6B7280', fontWeight: '500' },
  couponTagTxtA: { color: ORANGE, fontWeight: '700' },
  couponCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  couponIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#EBF3FF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  couponName: { fontSize: 13, fontWeight: '700', color: '#111827' },
  couponDesc: { fontSize: 11, color: '#6B7280', marginTop: 2 },
  couponStock: { fontSize: 10, fontWeight: '700', color: '#EF4444', marginTop: 5 },
  stockBar: { width: 96, height: 4, backgroundColor: '#F3F4F6', borderRadius: 4, marginTop: 4, overflow: 'hidden' },
  stockFill: { height: '100%', backgroundColor: '#00AA5B', borderRadius: 4 },
  claimBtn: {
    borderWidth: 1.5,
    borderColor: '#0064D2',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  claimBtnTxt: { color: '#0064D2', fontWeight: '700', fontSize: 12 },

  areaChip: {
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 20,
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 7,
    flexShrink: 0,
  },
  areaChipA: { backgroundColor: ORANGE2, borderColor: ORANGE2 },
  areaChipTxt: { fontSize: 12, color: '#374151', fontWeight: '500' },
  areaChipTxtA: { color: '#fff', fontWeight: '700' },

  hotelCard: {
    width: 220,
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    flexShrink: 0,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.07)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  discBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: ORANGE2,
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  discBadgeTxt: { color: '#fff', fontSize: 10, fontWeight: '700' },
  saveBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelName: { fontSize: 12, fontWeight: '700', color: '#111827', marginBottom: 3 },
  scoreBadge: { backgroundColor: ORANGE2, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 3 },
  scoreTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  origPrice: { fontSize: 10, color: '#9CA3AF', textDecorationLine: 'line-through', marginBottom: 2 },
  price: { fontSize: 14, fontWeight: '700', color: ORANGE },
});