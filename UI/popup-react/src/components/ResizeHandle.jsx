export function ResizeHandle({ onMouseDown, position = 'se' }) {
  const positionClasses = {
    se: 'bottom-0 right-0 cursor-se-resize',
    sw: 'bottom-0 left-0 cursor-sw-resize',
    ne: 'top-0 right-0 cursor-ne-resize',
    nw: 'top-0 left-0 cursor-nw-resize',
    e: 'top-1/2 right-0 -translate-y-1/2 cursor-e-resize',
    w: 'top-1/2 left-0 -translate-y-1/2 cursor-w-resize',
    n: 'top-0 left-1/2 -translate-x-1/2 cursor-n-resize',
    s: 'bottom-0 left-1/2 -translate-x-1/2 cursor-s-resize',
  };

  return (
    <div
      className={`absolute w-4 h-4 ${positionClasses[position]}`}
      onMouseDown={onMouseDown}
    />
  );
}
