import { CloudUpload, FileClock, RefreshCw, WifiOff, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { FadeIn, Text } from '@/components/ui';
import { LiveDot } from '@/components/visit';
import { useStore } from '@/store';
import { colors, type } from '@/theme';

/**
 * Whether the phone is online and what is still waiting to be sent, for the top of Home. Online with
 * nothing waiting it is one quiet line; offline, or with changes waiting, it shows a banner and
 * three counts.
 */
export function SyncPanel() {
  const { online, syncing, pendingSync, drafts } = useStore();
  const waiting = pendingSync.length;

  if (online && waiting === 0) {
    if (drafts.length === 0) return null;
    return (
      <View style={styles.quiet}>
        <LiveDot />
        <Text size={type.helper} color={colors.secondary} style={{ flex: 1 }}>
          <Text weight="semibold" size={type.helper} color={colors.tealDark}>
            Online.
          </Text>{' '}
          Everything is synced.
        </Text>
        {drafts.length ? (
          <Text weight="semibold" size={type.label} color={colors.secondary}>
            {drafts.length} {drafts.length === 1 ? 'draft visit' : 'draft visits'}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <FadeIn style={styles.stack}>
      {online ? null : (
        <View style={styles.banner} accessibilityRole="alert">
          <View style={styles.bannerIcon}>
            <WifiOff size={20} color={colors.danger} />
          </View>
          <View style={{ flex: 1 }}>
            <Text weight="bold" size={type.cardTitle} color={colors.text}>
              You’re offline
            </Text>
            <Text size={type.helper} color={colors.body}>
              Keep working. Your changes are saved on this phone and will sync when you’re back online.
            </Text>
          </View>
        </View>
      )}
      <View style={styles.tiles}>
        <Tile icon={CloudUpload} value={syncing ? 0 : waiting} label="Pending sync" tone="amber" />
        <Tile
          icon={FileClock}
          value={drafts.length}
          label={drafts.length === 1 ? 'Draft visit' : 'Draft visits'}
          tone="blue"
        />
        <Tile icon={RefreshCw} value={syncing ? waiting : 0} label="Syncing" tone="green" />
      </View>
      <Text size={type.label} color={colors.secondary} style={{ textAlign: 'center' }}>
        Demo: no server is connected yet, so nothing leaves this phone.
      </Text>
    </FadeIn>
  );
}

const tileTones = {
  amber: { bg: '#FEF3DC', fg: '#B45309' },
  blue: { bg: '#E7F0FE', fg: '#1D4ED8' },
  green: { bg: colors.tealSoft, fg: colors.tealDark },
};

function Tile({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: LucideIcon;
  value: number;
  label: string;
  tone: keyof typeof tileTones;
}) {
  const c = tileTones[tone];
  return (
    <View style={styles.tile} accessibilityLabel={`${label}: ${value}`}>
      <View style={[styles.tileIcon, { backgroundColor: c.bg }]}>
        <Icon size={16} color={c.fg} />
      </View>
      <Text weight="bold" size={20} color={colors.text}>
        {value}
      </Text>
      <Text size={type.label} color={colors.secondary} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** A small tag on a finished visit: still waiting to be sent, or sent. */
export function SyncTag({ pending }: { pending: boolean }) {
  return (
    <View style={[styles.tag, { backgroundColor: pending ? '#FEF3DC' : colors.tealSoft }]}>
      <Text weight="semibold" size={12} color={pending ? '#B45309' : colors.tealDark}>
        {pending ? 'Pending sync' : 'Synced'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  quiet: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6, minHeight: 24 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: '#FDECEC',
    borderWidth: 1,
    borderColor: 'rgba(220,38,38,0.22)',
  },
  bannerIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(220,38,38,0.12)',
  },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: {
    flex: 1,
    gap: 2,
    padding: 12,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
});
