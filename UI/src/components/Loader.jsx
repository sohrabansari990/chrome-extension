export function Loader({ isDark }) {
  return (
    <div className="flex justify-start mb-4">
      <div 
        className="rounded-2xl px-5 py-4"
        style={{ 
          background: 'var(--message-bg)',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div className="loader" />
      </div>
    </div>
  );
}
