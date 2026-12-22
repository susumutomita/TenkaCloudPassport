import { useState } from 'react';
import {
  Alert,
  NativeModules,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Locale } from '../app/i18n/locale';
import ActionButton from '../components/ActionButton';
import Card from '../components/Card';
import { colors, spacing } from '../ui/theme';

const GUIDE = {
  ja: {
    title: '自分のMac',
    connect: 'Macの画面共有を開く',
    preview: 'iPhone実機向けの検証版',
    couldNotOpen: '画面共有を開けませんでした。もう一度お試しください。',
    open: '画面共有の準備を確認',
    close: '案内を閉じる',
    status: '準備案内のみ・未接続',
    steps: [
      '自分が管理するMacの標準画面共有を利用します。',
      '接続には信頼できる既存クライアントと管理者が許可したプライベートネットワークを使います。',
      'インターネットへ画面共有を直接公開しないでください。',
      '不要になった画面共有はMac側で無効化してください。',
    ],
    detail:
      'PassportはMacの認証情報を保存せず、接続・画面取得・遠隔操作も行いません。',
    reference: 'Apple公式の画面共有ガイド',
  },
  en: {
    title: 'My Mac',
    connect: 'Open Mac Screen Sharing',
    preview: 'iPhone device preview',
    couldNotOpen: 'Could not open Screen Sharing. Try again.',
    open: 'Review screen sharing setup',
    close: 'Close guide',
    status: 'Setup guide only · Not connected',
    steps: [
      'Use the built-in screen sharing of a Mac you manage.',
      'Use a trusted existing client and a private network approved by its administrator.',
      'Do not expose screen sharing directly to the internet.',
      'Turn off screen sharing on the Mac when it is no longer needed.',
    ],
    detail:
      'Passport does not store Mac credentials, connect to the Mac, capture its screen, or send remote input.',
    reference: 'Apple screen sharing guide',
  },
} as const;

export default function MacAccessGuide({
  locale,
  disabled = false,
}: {
  readonly locale: Locale;
  readonly disabled?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const t = GUIDE[locale];
  const { PassportMacAccess } = NativeModules as {
    readonly PassportMacAccess?: {
      readonly present?: (locale: Locale) => Promise<void>;
    };
  };
  const bridge = Platform.OS === 'ios' ? PassportMacAccess : undefined;
  const canConnect = typeof bridge?.present === 'function';
  const showMacAccess = async () => {
    if (disabled || !canConnect) return;
    try {
      await bridge?.present?.(locale);
    } catch {
      Alert.alert(t.title, t.couldNotOpen);
    }
  };
  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>
        {t.title}
      </Text>
      <Text style={styles.status}>{canConnect ? t.preview : t.status}</Text>
      {canConnect ? (
        <ActionButton
          disabled={disabled}
          label={t.connect}
          onPress={() => void showMacAccess()}
          variant="primary"
        />
      ) : null}
      <ActionButton
        disabled={disabled}
        label={expanded ? t.close : t.open}
        onPress={() => setExpanded((current) => !current)}
        variant="secondary"
      />
      {expanded ? (
        <View style={styles.details}>
          {(canConnect
            ? t.steps.filter((_, index) => index !== 1)
            : t.steps
          ).map((step) => (
            <Text key={step} style={styles.body}>
              {step}
            </Text>
          ))}
          {canConnect ? null : <Text style={styles.body}>{t.detail}</Text>}
          <Text style={styles.status}>{t.reference}</Text>
          <Text selectable style={styles.body}>
            https://support.apple.com/ja-jp/guide/mac-help/mh11848/mac
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  status: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  details: { gap: spacing.sm },
  body: { color: colors.ink, fontSize: 14, lineHeight: 21 },
});
