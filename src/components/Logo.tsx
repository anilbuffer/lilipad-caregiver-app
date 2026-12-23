import { SvgXml } from 'react-native-svg';

import { iconXml, logoXml } from './logoXml';

/** The LiliSare logo with its words. The file is 348 x 96. */
export function Logo({ width = 220 }: { width?: number }) {
  return <SvgXml xml={logoXml} width={width} height={(width * 96) / 348} accessibilityLabel="LiliSare, because we care" />;
}

/** The lotus mark only. The file is 152 x 96. */
export function LogoMark({ width = 76 }: { width?: number }) {
  return <SvgXml xml={iconXml} width={width} height={(width * 96) / 152} accessibilityLabel="LiliSare" />;
}
