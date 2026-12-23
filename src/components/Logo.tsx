import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { Text } from '@/components/ui';
import { colors } from '@/theme';

import { iconXml } from './logoXml';

/** The lotus mark with the product name, LiliPad OS, set beside it. `width` is the rough total width. */
export function Logo({ width = 220 }: { width?: number }) {
  const size = Math.round(width * 0.125);
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: width * 0.035 }}
      accessible
      accessibilityRole="image"
      accessibilityLabel="LiliPad OS">
      <LogoMark width={width * 0.34} />
      <Text weight="bold" size={size} color={colors.header} style={{ letterSpacing: -0.6 }}>
        LiliPad{' '}
        <Text weight="bold" size={size} color={colors.teal}>
          OS
        </Text>
      </Text>
    </View>
  );
}

/** The lotus mark only. The file is 152 x 96. */
export function LogoMark({ width = 76 }: { width?: number }) {
  return <SvgXml xml={iconXml} width={width} height={(width * 96) / 152} accessibilityLabel="LiliPad OS" />;
}
