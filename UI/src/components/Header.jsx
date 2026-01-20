import { X, Unlock, Lock, GripVertical, Sun, Moon } from 'lucide-react';

export function Header({ 
  onClose, 
  onToggleUnlock, 
  isUnlocked, 
  onToggleTheme,
  isDark = false,
  showClose = true,
  showUnlock = true,
  isDraggable = false,
  onMouseDown
}) {
  return (
    <div 
      className={`flex items-center justify-between px-4 py-10 text-white ${isDraggable ? 'cursor-grab active:cursor-grabbing select-none' : ''}`}
      style={{ background: 'var(--accent-gradient)' }}
      onMouseDown={isDraggable ? onMouseDown : undefined}
    >
      <div className="flex items-center gap-2">
        {isDraggable && <GripVertical className="w-4 h-4 opacity-60" />}
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.2)' }}>
          <span className="text-sm">✨</span>
        </div>
        <h1 className="font-semibold text-sm tracking-wide">AI Assistant</h1>
      </div>
      <div className="flex items-center gap-1">
        {onToggleTheme && (
          <button
            onClick={(e) => { e.stopPropagation(); onToggleTheme(); }}
            className="p-1.5 rounded-lg transition-all duration-200 hover:scale-105"
            style={{ background: 'rgba(255,255,255,0.15)' }}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        )}
        {showUnlock && (
          <button
            onClick={(e) => { e.stopPropagation(); onToggleUnlock(); }}
            className="p-1.5 rounded-lg transition-all duration-200 hover:scale-105"
            style={{ background: isUnlocked ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.15)' }}
            title={isUnlocked ? 'Disable text selection unlock' : 'Enable text selection & right-click'}
          >
            {isUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </button>
        )}
        {showClose && (
          <button
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            className="p-1.5 rounded-lg transition-all duration-200 hover:scale-105"
            style={{ background: 'rgba(255,255,255,0.15)' }}
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
