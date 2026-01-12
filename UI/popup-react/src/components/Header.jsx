import { X, Unlock, Lock, GripVertical } from 'lucide-react';

export function Header({ 
  onClose, 
  onToggleUnlock, 
  isUnlocked, 
  showClose = true,
  showUnlock = true,
  isDraggable = false,
  onMouseDown
}) {
  return (
    <div 
      className={`flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white ${isDraggable ? 'cursor-grab active:cursor-grabbing select-none' : ''}`}
      onMouseDown={isDraggable ? onMouseDown : undefined}
    >
      <div className="flex items-center gap-2">
        {isDraggable && <GripVertical className="w-4 h-4 opacity-60" />}
        <h1 className="font-semibold text-sm">AI Question Assistant</h1>
      </div>
      <div className="flex items-center gap-1">
        {showUnlock && (
          <button
            onClick={(e) => { e.stopPropagation(); onToggleUnlock(); }}
            className={`p-1.5 rounded-md transition-colors ${isUnlocked ? 'bg-white/30 text-white' : 'bg-white/10 hover:bg-white/20'}`}
            title={isUnlocked ? 'Disable text selection unlock' : 'Enable text selection & right-click'}
          >
            {isUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </button>
        )}
        {showClose && (
          <button
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
