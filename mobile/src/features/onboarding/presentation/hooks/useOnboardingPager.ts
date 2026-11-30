import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  useWindowDimensions,
} from 'react-native';
import { hapticsService } from '@core/haptics/HapticsService';

export function useOnboardingPager<T>(pageCount: number, onFinish: () => void) {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<T>>(null);
  const [scrollX] = useState(() => new Animated.Value(0));
  const [index, setIndex] = useState(0);
  const isLast = index === pageCount - 1;

  const goTo = useCallback(
    (target: number) => {
      hapticsService.selection();
      listRef.current?.scrollToOffset({ offset: target * width, animated: true });
      setIndex(target);
    },
    [width],
  );

  const next = useCallback(() => {
    if (isLast) {
      hapticsService.impact();
      onFinish();
    } else {
      goTo(index + 1);
    }
  }, [goTo, index, isLast, onFinish]);

  const back = useCallback(() => {
    if (index > 0) {
      goTo(index - 1);
    }
  }, [goTo, index]);

  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: false,
      }),
    [scrollX],
  );

  const onMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const landed = Math.round(event.nativeEvent.contentOffset.x / width);
      if (landed !== index) {
        hapticsService.selection();
      }
      setIndex(landed);
    },
    [index, width],
  );

  const progress = useMemo(
    () => Animated.divide(scrollX, width || 1),
    [scrollX, width],
  );

  return {
    listRef,
    width,
    index,
    isLast,
    progress,
    next,
    back,
    onScroll,
    onMomentumScrollEnd,
  };
}
