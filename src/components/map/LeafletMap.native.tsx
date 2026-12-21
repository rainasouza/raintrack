// Versão Android/iOS: o mesmo HTML dentro de uma WebView (incluída no Expo Go).
import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { buildMapHtml, type MapData, type MapMessage } from './mapHtml';

type Props = { data: MapData; onMessage?: (msg: MapMessage) => void; style?: StyleProp<ViewStyle> };

export function LeafletMap({ data, onMessage, style }: Props) {
  const html = useMemo(() => buildMapHtml(data), [data]);
  return (
    <View style={style}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={{ backgroundColor: 'transparent' }}
        onMessage={(e) => {
          try {
            onMessage?.(JSON.parse(e.nativeEvent.data));
          } catch {
            // ignora
          }
        }}
        setSupportMultipleWindows={false}
        nestedScrollEnabled
      />
    </View>
  );
}
