import { useState, useCallback } from 'react';

export function useSelectionUnlock() {
  const [isUnlocked, setIsUnlocked] = useState(false);

  const toggleUnlock = useCallback(() => {
    const newState = !isUnlocked;
    setIsUnlocked(newState);

    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.id) {
          chrome.tabs.sendMessage(tabs[0].id, {
            action: newState ? 'enable-selection' : 'disable-selection'
          }).catch(() => {});
        }
      });
    }
  }, [isUnlocked]);

  return { isUnlocked, toggleUnlock };
}
