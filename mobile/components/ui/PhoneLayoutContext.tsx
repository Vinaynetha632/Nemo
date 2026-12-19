import React, { createContext, useContext } from 'react';
import { PHONE } from '../../constants/layout';

export type PhoneLayout = {
  width: number;
  height: number;
  /** true when running inside the forced phone frame (web/desktop) */
  framed: boolean;
};

const PhoneLayoutContext = createContext<PhoneLayout>({
  width: PHONE.width,
  height: PHONE.height,
  framed: false,
});

export function PhoneLayoutProvider({
  value,
  children,
}: {
  value: PhoneLayout;
  children: React.ReactNode;
}) {
  return <PhoneLayoutContext.Provider value={value}>{children}</PhoneLayoutContext.Provider>;
}

/** Always returns phone canvas size — never desktop browser width. */
export function usePhoneLayout() {
  return useContext(PhoneLayoutContext);
}
