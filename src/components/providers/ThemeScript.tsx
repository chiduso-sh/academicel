export function ThemeScript() {
  const script = `
    (function() {
      try {
        var store = JSON.parse(localStorage.getItem('academicel-store') || '{}');
        var theme = store?.state?.theme || 'system';
        if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
          document.documentElement.classList.add('dark');
        }
      } catch (e) {}
    })();
  `;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
