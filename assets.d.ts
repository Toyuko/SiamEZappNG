declare module '*.mp4' {
  const value: number;
  export default value;
}

declare module '*.wav' {
  const value: number;
  export default value;
}

// Side-effect CSS import (`import '../global.css'` in app/_layout.tsx, compiled by NativeWind).
// TypeScript 6 checks side-effect imports, so it needs a declaration.
declare module '*.css';
