import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';

import { Icon, type IconName } from './Icon.tsx';
import { fonts, radius, space, typography, useColors, type Palette } from './theme.ts';

export function Txt({
  v = 'body',
  color = 'ink',
  style,
  ...props
}: TextProps & { v?: keyof typeof typography; color?: keyof Palette }) {
  const c = useColors();
  return <Text {...props} style={[typography[v], { color: c[color] }, style]} />;
}

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger';

export function Button({
  label,
  icon,
  variant = 'primary',
  small = false,
  disabled = false,
  dashed = false,
  onPress,
  accessibilityLabel,
  style,
}: {
  label?: string;
  icon?: IconName;
  variant?: ButtonVariant;
  small?: boolean;
  disabled?: boolean;
  dashed?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const looks: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: c.paprika, fg: c.onPaprika, border: 'transparent' },
    secondary: { bg: c.surface, fg: c.ink, border: c.line },
    accent: { bg: c.saffron, fg: c.onSaffron, border: 'transparent' },
    ghost: { bg: 'transparent', fg: c.paprikaInk, border: 'transparent' },
    danger: { bg: 'transparent', fg: c.danger, border: c.danger },
  };
  const look = disabled
    ? { bg: c.surfaceSunken, fg: c.inkDisabled, border: 'transparent' }
    : looks[variant];
  const height = small ? 36 : 48;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={small ? 6 : 0}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: height,
          minWidth: height,
          paddingHorizontal: label ? (small ? space.s3 : space.s5) : 0,
          borderRadius: small ? radius.sm : radius.md,
          backgroundColor: look.bg,
          borderColor: look.border,
          borderStyle: dashed ? 'dashed' : 'solid',
        },
        pressed && styles.pressed,
        style,
      ]}>
      {icon && <Icon name={icon} color={look.fg} size={small ? 16 : 18} strokeWidth={2.2} />}
      {label !== undefined && (
        <Text style={[styles.buttonLabel, { color: look.fg, fontSize: small ? 14 : 15 }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={12} style={styles.link}>
      <Txt v="label" color="paprikaInk">
        {label}
      </Txt>
    </Pressable>
  );
}

export function Badge({
  children,
  tone = 'neutral',
  icon,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'herb' | 'saffron';
  icon?: IconName;
}) {
  const c = useColors();
  const look = {
    neutral: { bg: c.surfaceSunken, fg: c.inkMuted },
    herb: { bg: c.herbSoft, fg: c.herb },
    saffron: { bg: c.saffronSoft, fg: c.pantry },
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: look.bg }]}>
      {icon && <Icon name={icon} color={look.fg} size={13} strokeWidth={2.2} />}
      <Text style={[styles.badgeLabel, { color: look.fg }]}>{children}</Text>
    </View>
  );
}

export function Chip({
  label,
  count,
  selected,
  onPress,
}: {
  label: string;
  count?: number;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  const color = selected ? c.paprikaInk : c.ink;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? c.paprikaSoft : c.surface,
          borderColor: selected ? c.paprika : c.line,
        },
      ]}>
      {selected && <Icon name="check" color={color} size={14} strokeWidth={2.6} />}
      <Txt v="label" style={{ color }}>
        {label}
      </Txt>
      {count !== undefined && (
        <Txt v="bodySm" color={selected ? 'paprikaInk' : 'inkMuted'}>
          {count}
        </Txt>
      )}
    </Pressable>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const c = useColors();
  return (
    <View
      accessibilityRole="radiogroup"
      style={[styles.segments, { backgroundColor: c.surfaceSunken }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              active && { backgroundColor: c.surface, boxShadow: c.shadowCard },
            ]}>
            <Txt v="label" color={active ? 'ink' : 'inkMuted'}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SearchField(props: TextInputProps) {
  const c = useColors();
  return (
    <View style={[styles.search, { backgroundColor: c.surfaceSunken }]}>
      <Icon name="search" color={c.inkMuted} />
      <TextInput
        placeholderTextColor={c.inkMuted}
        returnKeyType="search"
        {...props}
        style={[styles.searchInput, { color: c.ink }]}
      />
    </View>
  );
}

export function Input({ style, multiline, ...props }: TextInputProps) {
  const c = useColors();
  return (
    <TextInput
      placeholderTextColor={c.inkMuted}
      multiline={multiline}
      {...props}
      style={[
        styles.input,
        { backgroundColor: c.surfaceSunken, color: c.ink },
        multiline && styles.multiline,
        style,
      ]}
    />
  );
}

export function Field({
  label,
  hint,
  ...props
}: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={styles.field}>
      <Txt v="label">
        {label}
        {hint && (
          <Txt v="bodySm" color="inkMuted">
            {' '}
            {hint}
          </Txt>
        )}
      </Txt>
      <Input accessibilityLabel={label} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s2,
    borderWidth: 1,
  },
  buttonLabel: { fontFamily: fonts.semibold, textAlign: 'center' },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.9 },
  link: { alignSelf: 'flex-start' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.s1,
    paddingVertical: space.s1,
    paddingHorizontal: space.s2,
    borderRadius: radius.sm,
  },
  badgeLabel: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: space.s4,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  segments: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    padding: space.s1,
    gap: space.s1,
    borderRadius: radius.pill,
  },
  segment: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: space.s4,
    borderRadius: radius.pill,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s2,
    minHeight: 48,
    paddingHorizontal: space.s4,
    borderRadius: radius.md,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 16, paddingVertical: space.s2 },
  input: {
    minHeight: 48,
    paddingHorizontal: space.s4,
    paddingVertical: space.s3,
    borderRadius: radius.md,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  multiline: { minHeight: 72, lineHeight: 22, textAlignVertical: 'top' },
  field: { gap: space.s2 },
});
