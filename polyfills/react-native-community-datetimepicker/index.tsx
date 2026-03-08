import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { View, Text, Pressable, StyleSheet } from 'react-native';

interface DateTimePickerEvent {
  type: 'set' | 'dismissed';
  nativeEvent: { timestamp: number };
}

interface DateTimePickerProps {
  value: Date;
  mode?: 'date' | 'time' | 'datetime';
  display?: 'default' | 'spinner' | 'inline' | 'compact';
  onChange?: (event: DateTimePickerEvent, date?: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  accentColor?: string;
  themeVariant?: 'light' | 'dark';
  style?: any;
}

export type { DateTimePickerEvent };

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

// ── SVG Chevron Icons ──
function ChevronIcon({ direction, color, size = 22 }: { direction: 'left' | 'right'; color: string; size?: number }) {
  const sw = 3.5, px = size * 0.28, py = size * 0.18, my = size / 2;
  const pts = direction === 'left'
    ? `${size - px},${py} ${px},${my} ${size - px},${size - py}`
    : `${px},${py} ${size - px},${my} ${px},${size - py}`;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" style={{ display: 'block' }}>
      <polyline points={pts} stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function DisclosureChevron({ color, size = 14, down = false }: { color: string; size?: number; down?: boolean }) {
  const sw = 2.8, px = size * 0.28, py = size * 0.2, my = size / 2;
  const pts = down
    ? `${py},${px} ${my},${size - px} ${size - py},${px}`
    : `${px},${py} ${size - px},${my} ${px},${size - py}`;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none"
      style={{ display: 'block', marginLeft: 5, marginTop: down ? 2 : 1 }}>
      <polyline points={pts} stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

// ══════════════════════════════════════════════════════════════════════
// iOS UIPickerView-style Wheel Column
// ══════════════════════════════════════════════════════════════════════
const ITEM_HEIGHT = 44;
const VISIBLE_COUNT = 9;
const CONTAINER_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT;
const PADDING_ITEMS = Math.floor(VISIBLE_COUNT / 2);

// Inject CSS once
let styleInjected = false;
function injectWheelStyles() {
  if (styleInjected || typeof document === 'undefined') return;
  const s = document.createElement('style');
  s.textContent = [
    `.ios-wheel-col::-webkit-scrollbar{display:none}`,
    `.ios-wheel-col{scrollbar-width:none;-ms-overflow-style:none}`,
  ].join('\n');
  document.head.appendChild(s);
  styleInjected = true;
}

// Smooth continuous opacity: 1 at center → 0 at edges
function itemOpacity(dist: number): number {
  if (dist <= 0.15) return 1;
  if (dist <= 1) return 1 - dist * 0.45;        // 1.0 → 0.55
  if (dist <= 2) return 0.55 - (dist - 1) * 0.2; // 0.55 → 0.35
  if (dist <= 3) return 0.35 - (dist - 2) * 0.15; // 0.35 → 0.2
  return Math.max(0.05, 0.2 - (dist - 3) * 0.08);
}

// Smooth continuous font size: 26px at center → 22px away
function itemFontSize(dist: number): number {
  if (dist <= 0.15) return 26;
  if (dist <= 1.2) return 26 - (dist - 0.15) * 3.8; // 26 → ~22
  return 22;
}

function WheelColumn({
  items,
  selectedIndex,
  onSelect,
}: {
  items: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number>(0);
  const settleTimerRef = useRef<any>(null);
  const isProgrammatic = useRef(false);  // true during click-initiated scrolls
  const lastReportedIdx = useRef(selectedIndex);
  const mountedRef = useRef(false);

  useEffect(() => { injectWheelStyles(); }, []);

  // ── Apply visual styles based on current scroll position ──
  const updateStyles = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const center = el.scrollTop / ITEM_HEIGHT;
    for (let i = 0; i < itemRefs.current.length; i++) {
      const node = itemRefs.current[i];
      if (!node) continue;
      const real = i - PADDING_ITEMS;
      const dist = Math.abs(real - center);
      node.style.opacity = String(itemOpacity(dist));
      const span = node.firstElementChild as HTMLElement;
      if (span) {
        span.style.fontSize = `${itemFontSize(dist)}px`;
        span.style.fontWeight = dist < 0.5 ? '600' : '400';
        span.style.color = dist < 0.5 ? '#1C1C1E' : '#3C3C43';
      }
    }
  }, []);

  // ── Programmatic scroll: disable snap → smooth scroll → re-enable snap on settle ──
  const smoothScrollTo = useCallback((idx: number) => {
    const el = scrollRef.current;
    if (!el) return;
    isProgrammatic.current = true;
    // Disable scroll-snap during programmatic scroll to prevent fighting
    el.style.scrollSnapType = 'none';
    el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
  }, []);

  // ── Settle handler: called when all scrolling stops ──
  const onSettle = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(items.length - 1, idx));

    // Re-enable scroll-snap for future user touch scrolls
    el.style.scrollSnapType = 'y mandatory';
    isProgrammatic.current = false;

    // Snap to exact position if slightly off
    const target = clamped * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - target) > 1) {
      el.scrollTo({ top: target, behavior: 'smooth' });
    }

    // Report selection change
    if (clamped !== lastReportedIdx.current) {
      lastReportedIdx.current = clamped;
      onSelect(clamped);
    }
    // Final style update
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(updateStyles);
  }, [items.length, onSelect, updateStyles]);

  // ── Mount: instant scroll to selected index ──
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = selectedIndex * ITEM_HEIGHT;
    requestAnimationFrame(() => {
      updateStyles();
      mountedRef.current = true;
    });
  }, []); // eslint-disable-line

  // ── Sync when parent changes selectedIndex (from the other column) ──
  useEffect(() => {
    if (!mountedRef.current || isProgrammatic.current) return;
    if (selectedIndex !== lastReportedIdx.current) {
      lastReportedIdx.current = selectedIndex;
      smoothScrollTo(selectedIndex);
    }
  }, [selectedIndex, smoothScrollTo]);

  // ── Scroll event: rAF visuals + debounced settle ──
  const handleScroll = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(updateStyles);

    // Debounce settle detection — 200ms covers momentum + smooth scroll
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(onSettle, 200);
  }, [updateStyles, onSettle]);

  // ── Also listen for native scrollend (Chrome 114+, Safari 17.5+) ──
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handler = () => {
      // Clear the debounce timer — scrollend is authoritative
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      onSettle();
    };
    el.addEventListener('scrollend', handler, { passive: true });
    return () => el.removeEventListener('scrollend', handler);
  }, [onSettle]);

  // Cleanup
  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
  }, []);

  const paddedItems: (string | null)[] = useMemo(() => {
    const pad: null[] = Array(PADDING_ITEMS).fill(null);
    return [...pad, ...items, ...pad];
  }, [items]);

  // ── Click handler: smooth-scroll to the tapped item ──
  const handleItemClick = useCallback((realIndex: number) => {
    smoothScrollTo(realIndex);
  }, [smoothScrollTo]);

  // Find the longest item to lock column width
  const longestItem = useMemo(() =>
    items.reduce((a, b) => a.length > b.length ? a : b, ''),
  [items]);

  return (
    <div style={{ position: 'relative', height: CONTAINER_HEIGHT, flex: 1 }}>
      {/* Invisible sizer: locks column width to widest item at max font size */}
      <div aria-hidden="true" style={{
        height: 0, overflow: 'hidden', pointerEvents: 'none' as any,
        display: 'flex', justifyContent: 'center',
      }}>
        <span style={{
          fontSize: 26, fontWeight: '600', whiteSpace: 'nowrap',
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif',
          letterSpacing: 0.2, padding: '0 12px',
          visibility: 'hidden' as any,
        }}>
          {longestItem}
        </span>
      </div>
      <div
        ref={scrollRef}
        className="ios-wheel-col"
        onScroll={handleScroll}
        style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          height: CONTAINER_HEIGHT,
          overflowY: 'scroll',
          scrollSnapType: 'y mandatory',
          WebkitOverflowScrolling: 'touch',
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 25%, black 75%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 25%, black 75%, transparent 100%)',
        } as any}
      >
        {paddedItems.map((item, i) => {
          if (item === null) {
            return <div key={`pad-${i}`} style={{ height: ITEM_HEIGHT, scrollSnapAlign: 'center' }} />;
          }
          const realIndex = i - PADDING_ITEMS;
          return (
            <div
              key={`${item}-${i}`}
              ref={(el) => { itemRefs.current[i] = el; }}
              onClick={() => handleItemClick(realIndex)}
              style={{
                height: ITEM_HEIGHT,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                scrollSnapAlign: 'center',
              }}
            >
              <span style={{
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif',
                fontSize: 22, fontWeight: '400', color: '#3C3C43',
                userSelect: 'none', WebkitUserSelect: 'none',
                letterSpacing: 0.2, whiteSpace: 'nowrap',
              } as any}>
                {item}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════
// Month/Year Wheel Picker
// ══════════════════════════════════════════════════════════════════════
// Fixed year range — items never change, only selectedIndex moves
const YEAR_MIN = 2000;
const YEAR_MAX = 2050;
const YEAR_ITEMS: string[] = [];
for (let y = YEAR_MIN; y <= YEAR_MAX; y++) YEAR_ITEMS.push(String(y));

function MonthYearWheelPicker({
  month,
  year,
  onMonthChange,
  onYearChange,
}: {
  month: number;
  year: number;
  onMonthChange: (m: number) => void;
  onYearChange: (y: number) => void;
}) {
  const yearIndex = Math.max(0, Math.min(YEAR_ITEMS.length - 1, year - YEAR_MIN));

  return (
    <View style={wheelStyles.container}>
      {/* Selection indicator band */}
      <View style={wheelStyles.selectionBand} />

      <WheelColumn items={MONTHS} selectedIndex={month} onSelect={onMonthChange} />
      <WheelColumn
        items={YEAR_ITEMS}
        selectedIndex={yearIndex}
        onSelect={(idx) => onYearChange(YEAR_MIN + idx)}
      />
    </View>
  );
}

const wheelStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: CONTAINER_HEIGHT,
    position: 'relative',
    marginTop: 16,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  selectionBand: {
    position: 'absolute',
    top: PADDING_ITEMS * ITEM_HEIGHT,
    left: 4,
    right: 4,
    height: ITEM_HEIGHT,
    backgroundColor: 'rgba(120, 120, 128, 0.1)',
    borderRadius: 10,
    zIndex: 0,
  },
});

// ══════════════════════════════════════════════════════════════════════
// Time picker (iOS wheel style)
// ══════════════════════════════════════════════════════════════════════
const HOUR_ITEMS: string[] = [];
for (let h = 1; h <= 12; h++) HOUR_ITEMS.push(String(h));

const MINUTE_ITEMS: string[] = [];
for (let m = 0; m < 60; m++) MINUTE_ITEMS.push(String(m).padStart(2, '0'));

const AMPM_ITEMS = ['AM', 'PM'];

function TimePicker({
  value, onChange, accentColor = '#007AFF',
}: {
  value: Date; onChange?: (event: DateTimePickerEvent, date?: Date) => void; accentColor?: string;
}) {
  const hours24 = value.getHours();
  const isPM = hours24 >= 12;
  const hours12 = hours24 === 0 ? 12 : hours24 > 12 ? hours24 - 12 : hours24;
  const minutes = value.getMinutes();

  const hourIndex = hours12 - 1;
  const minuteIndex = minutes;
  const ampmIndex = isPM ? 1 : 0;

  const emitChange = useCallback((h12: number, min: number, pm: boolean) => {
    let h24 = h12;
    if (pm && h12 !== 12) h24 = h12 + 12;
    if (!pm && h12 === 12) h24 = 0;
    const d = new Date(value);
    d.setHours(h24, min, 0, 0);
    if (!isNaN(d.getTime())) onChange?.({ type: 'set', nativeEvent: { timestamp: d.getTime() } }, d);
  }, [value, onChange]);

  const onHourSelect = useCallback((idx: number) => {
    emitChange(idx + 1, minutes, isPM);
  }, [emitChange, minutes, isPM]);

  const onMinuteSelect = useCallback((idx: number) => {
    emitChange(hours12, idx, isPM);
  }, [emitChange, hours12, isPM]);

  const onAmpmSelect = useCallback((idx: number) => {
    emitChange(hours12, minutes, idx === 1);
  }, [emitChange, hours12, minutes]);

  return (
    <View style={timeStyles.container}>
      <View style={timeStyles.selectionBand} />
      <WheelColumn items={HOUR_ITEMS} selectedIndex={hourIndex} onSelect={onHourSelect} />
      <WheelColumn items={MINUTE_ITEMS} selectedIndex={minuteIndex} onSelect={onMinuteSelect} />
      <WheelColumn items={AMPM_ITEMS} selectedIndex={ampmIndex} onSelect={onAmpmSelect} />
    </View>
  );
}

const timeStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: CONTAINER_HEIGHT,
    position: 'relative',
    marginTop: 12,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  selectionBand: {
    position: 'absolute',
    top: PADDING_ITEMS * ITEM_HEIGHT,
    left: 4,
    right: 4,
    height: ITEM_HEIGHT,
    backgroundColor: 'rgba(120, 120, 128, 0.1)',
    borderRadius: 10,
    zIndex: 0,
  },
});

// ══════════════════════════════════════════════════════════════════════
// Calendar date picker (pixel-perfect iOS inline style)
// ══════════════════════════════════════════════════════════════════════
function CalendarPicker({
  value, onChange, minimumDate, maximumDate, accentColor = '#007AFF',
}: {
  value: Date;
  onChange?: (event: DateTimePickerEvent, date?: Date) => void;
  minimumDate?: Date; maximumDate?: Date; accentColor?: string;
}) {
  const [viewYear, setViewYear] = useState(value.getFullYear());
  const [viewMonth, setViewMonth] = useState(value.getMonth());
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  const today = useMemo(() => new Date(), []);
  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  const weeks = useMemo(() => {
    const rows: (number | null)[][] = [];
    let row: (number | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      row.push(d);
      if (row.length === 7) { rows.push(row); row = []; }
    }
    if (row.length > 0) { while (row.length < 7) row.push(null); rows.push(row); }
    return rows;
  }, [viewYear, viewMonth, daysInMonth, firstDay]);

  const goToPrevMonth = useCallback(() => {
    setViewMonth((m) => { if (m === 0) { setViewYear((y) => y - 1); return 11; } return m - 1; });
  }, []);
  const goToNextMonth = useCallback(() => {
    setViewMonth((m) => { if (m === 11) { setViewYear((y) => y + 1); return 0; } return m + 1; });
  }, []);

  const selectDay = useCallback((day: number) => {
    const d = new Date(viewYear, viewMonth, day, value.getHours(), value.getMinutes());
    onChange?.({ type: 'set', nativeEvent: { timestamp: d.getTime() } }, d);
  }, [viewYear, viewMonth, value, onChange]);

  const isDisabled = useCallback((day: number) => {
    const d = new Date(viewYear, viewMonth, day);
    if (minimumDate && d < new Date(minimumDate.getFullYear(), minimumDate.getMonth(), minimumDate.getDate())) return true;
    if (maximumDate && d > new Date(maximumDate.getFullYear(), maximumDate.getMonth(), maximumDate.getDate())) return true;
    return false;
  }, [viewYear, viewMonth, minimumDate, maximumDate]);

  const accentRGB = useMemo(() => {
    const hex = accentColor.replace('#', '');
    return { r: parseInt(hex.substring(0, 2), 16), g: parseInt(hex.substring(2, 4), 16), b: parseInt(hex.substring(4, 6), 16) };
  }, [accentColor]);
  const selectedBg = `rgba(${accentRGB.r},${accentRGB.g},${accentRGB.b},0.14)`;

  return (
    <View style={calStyles.container}>
      {/* Header */}
      <View style={calStyles.header}>
        <Pressable
          onPress={() => setShowMonthPicker((v) => !v)}
          style={({ pressed }) => [calStyles.headerLeft, pressed && { opacity: 0.6 }]}
        >
          <Text style={[calStyles.monthYear, showMonthPicker && { color: accentColor }]}>
            {MONTHS[viewMonth]} {viewYear}
          </Text>
          <DisclosureChevron color={accentColor} size={13} down={showMonthPicker} />
        </Pressable>

        {!showMonthPicker && (
          <View style={calStyles.headerRight}>
            <Pressable onPress={goToPrevMonth} style={({ pressed }) => [calStyles.navBtn, pressed && { opacity: 0.4 }]} hitSlop={8}>
              <ChevronIcon direction="left" color={accentColor} size={24} />
            </Pressable>
            <Pressable onPress={goToNextMonth} style={({ pressed }) => [calStyles.navBtn, pressed && { opacity: 0.4 }]} hitSlop={8}>
              <ChevronIcon direction="right" color={accentColor} size={24} />
            </Pressable>
          </View>
        )}
      </View>

      {/* Month/Year Wheel OR Calendar Grid */}
      {showMonthPicker ? (
        <MonthYearWheelPicker
          month={viewMonth}
          year={viewYear}
          onMonthChange={(m) => {
            setViewMonth(m);
            const day = Math.min(value.getDate(), getDaysInMonth(viewYear, m));
            const d = new Date(viewYear, m, day, value.getHours(), value.getMinutes());
            onChange?.({ type: 'set', nativeEvent: { timestamp: d.getTime() } }, d);
          }}
          onYearChange={(y) => {
            setViewYear(y);
            const day = Math.min(value.getDate(), getDaysInMonth(y, viewMonth));
            const d = new Date(y, viewMonth, day, value.getHours(), value.getMinutes());
            onChange?.({ type: 'set', nativeEvent: { timestamp: d.getTime() } }, d);
          }}
        />
      ) : (
        <>
          <View style={calStyles.weekHeaderRow}>
            {DAYS.map((d) => (
              <View key={d} style={calStyles.dayHeaderCell}>
                <Text style={calStyles.dayLabel}>{d}</Text>
              </View>
            ))}
          </View>
          {weeks.map((week, wi) => (
            <View key={wi} style={calStyles.weekRow}>
              {week.map((day, di) => {
                if (day === null) return <View key={di} style={calStyles.dayCell} />;
                const dateObj = new Date(viewYear, viewMonth, day);
                const isSelected = isSameDay(dateObj, value);
                const isToday = isSameDay(dateObj, today) && !isSelected;
                const isSunday = di === 0;
                const disabled = isDisabled(day);
                return (
                  <View key={di} style={calStyles.dayCell}>
                    <Pressable
                      onPress={() => !disabled && selectDay(day)}
                      style={({ pressed }) => [
                        calStyles.dayBtn,
                        isSelected && { backgroundColor: selectedBg },
                        pressed && !disabled && { opacity: 0.5 },
                      ]}
                    >
                      <Text style={[
                        calStyles.dayText,
                        isSunday && { color: accentColor },
                        isToday && { color: accentColor },
                        isSelected && { color: accentColor, fontWeight: '600' },
                        disabled && { opacity: 0.3 },
                      ]}>
                        {day}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const calStyles = StyleSheet.create({
  container: {
    paddingHorizontal: 8, paddingTop: 10, paddingBottom: 12,
    // @ts-ignore
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif',
  },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 6, paddingTop: 2, paddingBottom: 18,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  monthYear: { fontSize: 22, fontWeight: '700', color: '#1C1C1E', letterSpacing: 0.35 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 24 },
  navBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  weekHeaderRow: { flexDirection: 'row', paddingBottom: 6 },
  dayHeaderCell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dayLabel: { fontSize: 13, fontWeight: '600', color: 'rgba(60,60,67,0.3)', letterSpacing: 0.2 },
  weekRow: { flexDirection: 'row' },
  dayCell: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 50 },
  dayBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dayText: {
    fontSize: 20, color: '#1C1C1E', fontWeight: '400',
    // @ts-ignore
    fontVariant: ['tabular-nums'],
  },
});

// ══════════════════════════════════════════════════════════════════════
// Popup overlay (mimics iOS modal picker)
// ══════════════════════════════════════════════════════════════════════
function PickerPopup({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!visible) return null;
  return createPortal(
    <View style={popupStyles.overlay}>
      <Pressable style={popupStyles.backdrop} onPress={onClose} />
      <View style={popupStyles.card}>
        {children}
      </View>
    </View>,
    document.body,
  );
}

const popupStyles = StyleSheet.create({
  overlay: {
    // @ts-ignore – 'fixed' works on web
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    // @ts-ignore
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 8,
    // @ts-ignore – web shadow
    boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
    maxWidth: 360,
    width: '90%',
    zIndex: 1,
  },
});

// ══════════════════════════════════════════════════════════════════════
// Main export
// ══════════════════════════════════════════════════════════════════════
function DateTimePicker({ value, mode = 'date', display = 'default', onChange, minimumDate, maximumDate, accentColor = '#007AFF', style }: DateTimePickerProps) {
  const [showPopup, setShowPopup] = useState(false);

  // 'inline' renders directly without popup
  if (display === 'inline') {
    if (mode === 'time') {
      return <View style={style}><TimePicker value={value} onChange={onChange} accentColor={accentColor} /></View>;
    }
    return (
      <View style={style}>
        <CalendarPicker value={value} onChange={onChange} minimumDate={minimumDate} maximumDate={maximumDate} accentColor={accentColor} />
      </View>
    );
  }

  // Default/compact/spinner: show tappable value, open picker in popup
  const formattedValue = mode === 'time'
    ? value.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : value.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

  const handleChange = useCallback((event: DateTimePickerEvent, date?: Date) => {
    onChange?.(event, date);
  }, [onChange]);

  return (
    <View style={style}>
      <Pressable
        onPress={() => setShowPopup(true)}
        style={({ pressed }) => [
          compactStyles.button,
          { borderColor: accentColor },
          pressed && { opacity: 0.7 },
        ]}
      >
        <Text style={[compactStyles.text, { color: accentColor }]}>{formattedValue}</Text>
      </Pressable>

      <PickerPopup visible={showPopup} onClose={() => setShowPopup(false)}>
        {mode === 'time' ? (
          <TimePicker value={value} onChange={handleChange} accentColor={accentColor} />
        ) : (
          <CalendarPicker value={value} onChange={handleChange} minimumDate={minimumDate} maximumDate={maximumDate} accentColor={accentColor} />
        )}
      </PickerPopup>
    </View>
  );
}

const compactStyles = StyleSheet.create({
  button: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,122,255,0.08)',
  },
  text: {
    fontSize: 17,
    fontWeight: '500',
  },
});

export const DateTimePickerAndroid = {
  open: async (_params: any) => ({ action: 'dismissedAction', year: 0, month: 0, day: 0 }),
  dismiss: async () => {},
  dismissedAction: 'dismissedAction',
};

export default DateTimePicker;
