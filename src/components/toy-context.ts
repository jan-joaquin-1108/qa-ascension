import { createContext, useContext } from "react";

/** The squish toy (src/components/Toy.tsx). `out`: the avatar has been pulled out to play with, so
 *  avatars in their usual places hide. `returned`: when it last popped back in (ms), so the avatar
 *  in its usual place can pop up. `grab`: start a grab from an avatar in its usual place. */
export type ToyApi = { out: boolean; returned: number; grab: (e: React.PointerEvent, from: Element) => void };
export const ToyContext = createContext<ToyApi | null>(null);
export const useToy = () => useContext(ToyContext);
