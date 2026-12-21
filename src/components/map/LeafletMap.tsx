// Versão web: o mapa roda num iframe isolado (srcDoc), sem dependência extra.
import { useEffect, useMemo, useRef } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { buildMapHtml, type MapData, type MapMessage } from './mapHtml';

type Props = { data: MapData; onMessage?: (msg: MapMessage) => void; style?: StyleProp<ViewStyle> };

export function LeafletMap({ data, onMessage, style }: Props) {
  const html = useMemo(() => buildMapHtml(data), [data]);
  const frame = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!onMessage) return;
    const handler = (e: MessageEvent) => {
      // Só aceita mensagens do próprio iframe do mapa.
      if (e.source !== frame.current?.contentWindow || e.data?.source !== 'raintrack-map') return;
      try {
        onMessage(JSON.parse(e.data.payload));
      } catch {
        // mensagem malformada: ignora
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onMessage]);

  return (
    <View style={style}>
      <iframe
        ref={frame}
        srcDoc={html}
        title="Mapa"
        sandbox="allow-scripts allow-popups"
        style={{ border: 0, width: '100%', height: '100%', borderRadius: 'inherit' }}
      />
    </View>
  );
}
