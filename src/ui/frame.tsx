import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

export const useContentWidth = () => useWindowDimensions().width;

export const Frame = ({ children }: { children: ReactNode }) => children;
