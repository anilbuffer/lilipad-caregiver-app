import { Eye, EyeOff, Lock } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Tap, Text } from '@/components/ui';
import { openInMaps, useNowMinutes } from '@/components/visit';
import { ADDRESS_MASK, isConfidential, REVEAL_SECONDS, revealGate } from '@/data/confidential';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

/**
 * The one way a screen gets at a client's address. For most clients it simply hands the address
 * back. For a client with a confidential address it hands back a mask, and the real address only
 * after `reveal()`: allowed for the assigned caregiver close to the visit, written to the audit
 * log, and taken away again after a minute. Directions follow the same rule.
 */
export function useAddressGate(client: string, address: string) {
  const { visits, today, me, logAddress } = useStore();
  const now = useNowMinutes();
  const confidential = isConfidential(client);
  const [shown, setShown] = useState(false);
  const allow = confidential ? revealGate(visits, client, today, now) : { ok: true, line: '' };
  const visible = !confidential || (shown && allow.ok);

  // A revealed address does not stay on screen: it is hidden again by itself.
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(false), REVEAL_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [shown]);

  return {
    confidential,
    allow,
    shown: confidential && visible,
    /** The address to draw: real, or the mask. */
    text: visible ? address : ADDRESS_MASK,
    reveal: () => {
      if (!confidential || !allow.ok) return;
      logAddress({ who: me.name, role: me.title, client, action: 'address_viewed' });
      setShown(true);
    },
    hide: () => setShown(false),
    /** Opens directions. False when the address may not be used right now. */
    directions: () => {
      if (confidential) {
        if (!allow.ok) return false;
        logAddress({ who: me.name, role: me.title, client, action: 'maps_opened' });
      }
      openInMaps(address);
      return true;
    },
  };
}

export type AddressGate = ReturnType<typeof useAddressGate>;

/** Under a confidential address: why it is hidden, and the button that shows it for a minute. */
export function AddressReveal({ gate }: { gate: AddressGate }) {
  if (!gate.confidential) return null;
  return (
    <View style={styles.box}>
      <Lock size={15} color={colors.tealDark} strokeWidth={2.3} />
      <Text size={type.label} color={colors.body} style={{ flex: 1 }}>
        Protected address. {gate.allow.line}
      </Text>
      {gate.allow.ok ? (
        <Tap
          onPress={gate.shown ? gate.hide : gate.reveal}
          accessibilityRole="button"
          accessibilityLabel={gate.shown ? 'Hide the address' : 'Show the address'}
          hitSlop={6}
          style={styles.button}
          pressedStyle={{ backgroundColor: '#CDEEE3' }}>
          {gate.shown ? (
            <EyeOff size={14} color={colors.tealDark} strokeWidth={2.3} />
          ) : (
            <Eye size={14} color={colors.tealDark} strokeWidth={2.3} />
          )}
          <Text weight="semibold" size={type.label} color={colors.tealDark}>
            {gate.shown ? 'Hide' : 'Show'}
          </Text>
        </Tap>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 32,
    paddingHorizontal: 11,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
});
