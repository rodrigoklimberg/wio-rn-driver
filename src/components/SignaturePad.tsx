import React, {
  useState,
  useRef,
  useCallback,
  useImperativeHandle,
  forwardRef,
} from 'react';
import { View, PanResponder, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { DrawIcon } from './icons';
import { COLORS } from '../styles/colors';

export interface SignaturePadRef {
  clear: () => void;
  toBase64: () => string | null;
}

interface Props {
  strokeColor?: string;
  strokeWidth?: number;
  height?: number;
  onBegin?: () => void;
  onEnd?: () => void;
}

const SignaturePad = forwardRef<SignaturePadRef, Props>(
  (
    {
      strokeColor = COLORS.primary.main,
      strokeWidth = 2.5,
      height = 160,
      onBegin,
      onEnd,
    },
    ref,
  ) => {
    const [paths, setPaths] = useState<string[]>([]);
    const currentPath = useRef<string>('');
    const layoutRef = useRef({ width: 0, height: 0, x: 0, y: 0 });

    useImperativeHandle(ref, () => ({
      clear: () => {
        setPaths([]);
        currentPath.current = '';
      },
      toBase64: () => {
        if (paths.length === 0) return null;
        const { width, height: h } = layoutRef.current;
        const svgPaths = paths
          .map(
            d =>
              `<path d="${d}" stroke="${strokeColor}" stroke-width="${strokeWidth}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
          )
          .join('');
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}"><rect width="${width}" height="${h}" fill="white"/>${svgPaths}</svg>`;
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      },
    }));

    const panResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: evt => {
          const { locationX, locationY } = evt.nativeEvent;
          currentPath.current = `M${locationX.toFixed(1)},${locationY.toFixed(1)}`;
          onBegin?.();
        },
        onPanResponderMove: evt => {
          const { locationX, locationY } = evt.nativeEvent;
          currentPath.current += ` L${locationX.toFixed(1)},${locationY.toFixed(1)}`;
          setPaths(prev => {
            const copy = [...prev];
            if (copy.length > 0 && copy[copy.length - 1].startsWith(currentPath.current.slice(0, 10))) {
              copy[copy.length - 1] = currentPath.current;
            } else {
              copy.push(currentPath.current);
            }
            return copy;
          });
        },
        onPanResponderRelease: () => {
          onEnd?.();
        },
      }),
    ).current;

    const onLayout = useCallback(
      (e: { nativeEvent: { layout: { width: number; height: number; x: number; y: number } } }) => {
        layoutRef.current = e.nativeEvent.layout;
      },
      [],
    );

    return (
      <View
        style={[styles.container, { height }, paths.length === 0 && styles.containerEmpty]}
        onLayout={onLayout}
        {...panResponder.panHandlers}>
        <Svg style={StyleSheet.absoluteFill}>
          {paths.map((d, i) => (
            <Path
              key={i}
              d={d}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Svg>
        {paths.length === 0 && (
          <View style={styles.placeholder} pointerEvents="none">
            <DrawIcon size={40} color="#e8e5e4" />
          </View>
        )}
      </View>
    );
  },
);

SignaturePad.displayName = 'SignaturePad';

export default SignaturePad;

const styles = StyleSheet.create({
  container: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#e0dddc',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  containerEmpty: {
    backgroundColor: '#f7f5f4',
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
});
