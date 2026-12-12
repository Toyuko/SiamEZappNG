import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { radius, siam, spacing, surfaces, textStyles, touchTarget } from '../../lib/theme/tokens';
import { t } from '../../lib/i18n/i18n';

type Props = {
  children: ReactNode;
};

type State = {
  hasError: boolean;
};

/**
 * Last-resort UI when a render throws. Prevents a blank white screen for customers.
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.error('[AppErrorBoundary]', error, info.componentStack);
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          backgroundColor: surfaces.background,
        }}
      >
        <Text style={{ ...textStyles.title, color: surfaces.textPrimary, textAlign: 'center' }}>
          {t('state.errorTitle')}
        </Text>
        <Text style={{ ...textStyles.body, marginTop: spacing.compact, color: surfaces.textSecondary, textAlign: 'center' }}>
          {t('common.crashBody')}
        </Text>
        <Pressable
          onPress={this.handleRetry}
          accessibilityRole="button"
          accessibilityLabel={t('common.tryAgain')}
          style={{
            marginTop: 20,
            backgroundColor: siam.blue.DEFAULT,
            minHeight: touchTarget,
            justifyContent: 'center',
            paddingHorizontal: 20,
            borderRadius: radius.sm,
          }}
        >
          <Text style={{ ...textStyles.bodyStrong, color: surfaces.white }}>{t('common.tryAgain')}</Text>
        </Pressable>
      </View>
    );
  }
}
