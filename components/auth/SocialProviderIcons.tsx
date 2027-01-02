import Svg, { Path, Rect } from 'react-native-svg';

type IconProps = {
  size?: number;
};

/** Official-style multicolor Google "G". */
export function GoogleIcon({ size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <Path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <Path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </Svg>
  );
}

/** Official-style LINE speech-bubble mark. */
export function LineIcon({ size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#06C755" />
      <Path
        fill="#FFFFFF"
        d="M17.55 10.12c0-2.72-2.73-4.93-6.08-4.93S5.4 7.4 5.4 10.12c0 2.44 2.17 4.48 5.1 4.87.2.04.47.13.54.3.06.15.04.4.02.55l-.08.5c-.03.16-.12.63.55.34.67-.28 3.62-2.13 4.94-3.65.95-1.02 1.18-2.05 1.18-2.98z"
      />
    </Svg>
  );
}

/** Official-style Facebook mark. */
export function FacebookIcon({ size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#1877F2" />
      <Path
        fill="#FFFFFF"
        d="M15.55 12.6h-1.9v7.05h-2.92V12.6H9.25v-2.46h1.48V8.44c0-1.45.69-3.72 3.72-3.72l2.73.01v2.42h-1.98c-.33 0-.78.16-.78.85v1.46h2.78l-.65 2.46z"
      />
    </Svg>
  );
}
