import { QuickAccessTab } from '@decky/ui';
import { FC, ReactNode, createContext, useContext, useEffect, useState } from 'react';
import Logger from '../logger';

export interface Tab {
  id: QuickAccessTab | number;
  title: ReactNode;
  content: ReactNode;
  icon: ReactNode;
}

export interface TabData {
  key: QuickAccessTab | number;
  title: ReactNode;
  tab: ReactNode;
  panel: ReactNode; // the component
  decky?: boolean;
  initialVisibility?: boolean;
}

export type TabPatch = (tab: TabData) => TabData;

interface PublicDeckyQAMState {
  tabs: Tab[];
  patches: Map<QuickAccessTab | number, Set<TabPatch>>;
}

export class DeckyQAMState extends Logger {
  private _tabs: Tab[] = [];
  private _patches = new Map<QuickAccessTab | number, Set<TabPatch>>();

  public eventBus = new EventTarget();

  constructor() {
    super('DeckyQAMState');
  }

  publicState(): PublicDeckyQAMState {
    return { tabs: this._tabs, patches: this._patches };
  }

  add(tab: Tab) {
    this.debug('Adding tab', tab.id, 'to render array');
    this._tabs.push(tab);
    this.notifyUpdate();
  }

  removeById(id: QuickAccessTab | number) {
    this.debug('Removing tab', id);
    this._tabs = this._tabs.filter((tab) => tab.id !== id);
    this.notifyUpdate();
  }

  addPatch(tab: QuickAccessTab | number, patch: TabPatch) {
    let patchList = this._patches.get(tab);
    if (!patchList) {
      patchList = new Set();
      this._patches.set(tab, patchList);
    }
    patchList.add(patch);
    this.notifyUpdate();
    return patch;
  }

  removePatch(tab: QuickAccessTab | number, patch: TabPatch) {
    const patchList = this._patches.get(tab);
    patchList?.delete(patch);
    if (patchList?.size == 0) {
      this._patches.delete(tab);
    }
    this.notifyUpdate();
  }

  private notifyUpdate() {
    this.eventBus.dispatchEvent(new Event('update'));
  }
}

interface DeckyQAMStateContext extends PublicDeckyQAMState {
  add(tab: Tab): void;
  removeById(id: QuickAccessTab | number): void;
  addPatch(tab: QuickAccessTab | number, patch: TabPatch): TabPatch;
  removePatch(tab: QuickAccessTab | number, patch: TabPatch): void;
  visible: boolean;
}

const DeckyQAMStateContext = createContext<DeckyQAMStateContext>(null as any);

export const useDeckyQAMState = () => useContext(DeckyQAMStateContext);

interface Props {
  deckyQAMState: DeckyQAMState;
  visible: boolean;
  children: ReactNode;
}

export const DeckyQAMStateContextProvider: FC<Props> = ({ children, deckyQAMState, visible }) => {
  const [publicDeckyQAMState, setPublicDeckyQAMState] = useState<PublicDeckyQAMState>({
    ...deckyQAMState.publicState(),
  });

  useEffect(() => {
    function onUpdate() {
      setPublicDeckyQAMState({ ...deckyQAMState.publicState() });
    }

    deckyQAMState.eventBus.addEventListener('update', onUpdate);

    return () => deckyQAMState.eventBus.removeEventListener('update', onUpdate);
  }, []);

  const add = deckyQAMState.add.bind(deckyQAMState);
  const removeById = deckyQAMState.removeById.bind(deckyQAMState);
  const addPatch = deckyQAMState.addPatch.bind(deckyQAMState);
  const removePatch = deckyQAMState.removePatch.bind(deckyQAMState);

  return (
    <DeckyQAMStateContext.Provider
      value={{ ...publicDeckyQAMState, add, removeById, addPatch, removePatch, visible }}
    >
      {children}
    </DeckyQAMStateContext.Provider>
  );
};
