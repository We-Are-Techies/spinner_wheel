import { useContext } from 'react';
import { SpinnerContext } from './spinnerContext';

export const useSpinners = () => {
  const context = useContext(SpinnerContext);
  if (!context) {
    throw new Error('useSpinners must be used within a SpinnerProvider');
  }
  return context;
};
