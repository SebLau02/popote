import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PIN_LENGTH } from '../domain/pin.ts';
import { Icon, type IconName } from './Icon.tsx';
import { Txt } from './primitives.tsx';
import { fonts, radius, space, useColors } from './theme.ts';

/** Écran défilant, sous la barre d'état, avec barre d'action facultative. */
export function Screen({
  children,
  footer,
  contentStyle,
}: {
  children: ReactNode;
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: c.bg }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.s3 },
          !footer && { paddingBottom: insets.bottom + space.s6 },
          contentStyle,
        ]}>
        {children}
      </ScrollView>
      {footer && <BottomBar>{footer}</BottomBar>}
    </KeyboardAvoidingView>
  );
}

export function BottomBar({ children }: { children: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bottomBar,
        {
          backgroundColor: c.surface,
          borderTopColor: c.line,
          boxShadow: c.shadowFloat,
          paddingBottom: insets.bottom + space.s3,
        },
      ]}>
      {children}
    </View>
  );
}

/** Panneau remontant du bas, sur fond assombri. */
export function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
      <Pressable accessibilityLabel="Fermer" onPress={onClose} style={styles.fill} />
      <View
        style={[
          styles.sheet,
          { backgroundColor: c.bg, boxShadow: c.shadowFloat, marginTop: insets.top },
        ]}>
        <View style={[styles.grabber, { backgroundColor: c.line }]} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.sheetContent, { paddingBottom: insets.bottom + space.s6 }]}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

export function ModalSheet({
  visible,
  children,
  onClose,
}: {
  visible: boolean;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Sheet onClose={onClose}>{children}</Sheet>
    </Modal>
  );
}

/** Cases du code : points à la saisie, chiffres quand on le communique. */
export function PinCells({
  filled,
  digits,
  error = false,
}: {
  filled: number;
  digits?: string;
  error?: boolean;
}) {
  const c = useColors();
  return (
    <View style={styles.pin}>
      {Array.from({ length: PIN_LENGTH }, (_, index) => {
        const active = !digits && index === filled;
        return (
          <View
            key={index}
            style={[
              styles.pinCell,
              {
                backgroundColor: active ? c.surface : c.surfaceSunken,
                borderColor: error ? c.danger : active ? c.paprika : 'transparent',
              },
            ]}>
            {digits ? (
              <Txt v="titleLg">{digits[index]}</Txt>
            ) : (
              index < filled && <View style={[styles.pinDot, { backgroundColor: c.ink }]} />
            )}
          </View>
        );
      })}
    </View>
  );
}

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Recettes', icon: 'book' },
  planning: { label: 'Planning', icon: 'calendar' },
  courses: { label: 'Courses', icon: 'cart' },
  parametres: { label: 'Paramètres', icon: 'settings' },
};

export function TabBar({
  state,
  emitter,
  navigateToTab,
  insets,
  badges,
}: BottomTabBarProps & { badges: Record<string, number> }) {
  const c = useColors();
  return (
    <View
      style={[
        styles.tabs,
        {
          backgroundColor: c.surface,
          borderTopColor: c.line,
          paddingBottom: insets.bottom + space.s2,
        },
      ]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = index === state.index;
        const color = focused ? c.paprikaInk : c.inkMuted;
        const badge = badges[route.name];
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={styles.tab}>
            <Icon name={tab.icon} color={color} size={24} strokeWidth={focused ? 2.2 : 1.8} />
            <Txt style={[styles.tabLabel, { color }]}>{tab.label}</Txt>
            {Boolean(badge) && (
              <View style={[styles.tabBadge, { backgroundColor: c.paprika }]}>
                <Txt color="onPaprika" style={styles.tabBadgeLabel}>
                  {badge}
                </Txt>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: space.s4, paddingBottom: space.s6, gap: space.s4 },
  bottomBar: {
    paddingTop: space.s3,
    paddingHorizontal: space.s4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(42,31,26,0.45)', justifyContent: 'flex-end' },
  sheet: {
    flexShrink: 1,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: space.s3,
  },
  grabber: { width: 40, height: 5, borderRadius: radius.pill, alignSelf: 'center' },
  sheetContent: { padding: space.s4, gap: space.s4 },
  pin: { flexDirection: 'row', justifyContent: 'center', gap: space.s2 },
  pinCell: {
    width: 44,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: { width: 12, height: 12, borderRadius: 6 },
  tabs: { flexDirection: 'row', paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabLabel: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  tabBadge: {
    position: 'absolute',
    top: 2,
    left: '55%',
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  tabBadgeLabel: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 18 },
});
