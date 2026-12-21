import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import { colors } from '../theme';

/** Shell HTML da versão web. Só roda no build web; não afeta iOS/Android. */
export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="pt-BR" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content={colors.bg} />
        <meta name="color-scheme" content="dark" />
        <meta name="description" content="RainTrack: quanto choveu, onde e quando, em um olhar." />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: css }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

const css = `
html, body { background-color: ${colors.bg}; color: ${colors.text}; }
body { -webkit-font-smoothing: antialiased; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
::selection { background: ${colors.rain}; color: ${colors.onPrimary}; }
:focus-visible { outline: 2px solid ${colors.highlight}; outline-offset: 2px; }
`;
