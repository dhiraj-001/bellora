import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '../hooks/useTheme';

interface BelloraLogoProps {
  size?: number;
  withOrbit?: boolean;
}

export function BelloraLogo({ size = 36, withOrbit = true }: BelloraLogoProps) {
  const { theme } = useTheme();
  const bellFill = theme.isDark ? '#F8F7FF' : '#19192A';
  const handStroke = theme.isDark ? '#0B1020' : '#F6F5FB';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Defs>
        <LinearGradient id="belloraOrbit" x1="12" y1="12" x2="88" y2="88" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={theme.primaryAccent} />
          <Stop offset="100%" stopColor={theme.secondaryAccent} />
        </LinearGradient>
      </Defs>

      {withOrbit && (
        <>
          {/* Subtle clock/orbit arc */}
          <Path
            d="M 79 34 A 34 34 0 1 1 65 19.5"
            stroke="url(#belloraOrbit)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Upcoming reminder notification dot */}
          <Circle cx="75.5" cy="24.5" r="5.5" fill={theme.highlight} />
        </>
      )}

      {/* Top finial */}
      <Circle cx="50" cy="26" r="3.4" fill={bellFill} />

      {/* Minimalist bell silhouette */}
      <Path
        d="M50 30C40.5 30 34 36.8 34 46.2V56.8C34 59.8 31.8 62.8 28.8 64.5C27.5 65.2 28.1 67.5 29.7 67.5H70.3C71.9 67.5 72.5 65.2 71.2 64.5C68.2 62.8 66 59.8 66 56.8V46.2C66 36.8 59.5 30 50 30Z"
        fill={bellFill}
      />

      {/* Subtle clock hands inside bell */}
      <Path
        d="M50 41V50L56.5 53.5"
        stroke={handStroke}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="50" cy="50" r="2.2" fill={handStroke} />

      {/* Clapper */}
      <Circle cx="50" cy="73.5" r="4.2" fill={theme.secondaryAccent} />
    </Svg>
  );
}

