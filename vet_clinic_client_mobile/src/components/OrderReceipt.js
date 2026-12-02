import { useRef, useState } from 'react';
import { Directory } from 'expo-file-system';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../api/apiClient';
import AppButton from './AppButton';
import AppCard from './AppCard';

export default function OrderReceipt({ orderId, receipt }) {
  const [width, setWidth] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const saving = useRef(false);
  async function download() {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setMessage('');
    try {
      const result = await apiRequest('orders.php?id=' + encodeURIComponent(orderId) + '&receipt_pdf=1');
      const pdf = result.data?.pdf;
      if (!pdf) throw new Error('The clinic could not provide this PDF.');
      const name = 'receipt-' + receipt.receipt_number.replace(/[^A-Za-z0-9_-]/g, '') + '.pdf';
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = 'data:application/pdf;base64,' + pdf;
        link.download = name;
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        const directory = await Directory.pickDirectoryAsync();
        const file = directory.createFile(name, 'application/pdf');
        file.write(pdf, { encoding: 'base64' });
        setMessage('Receipt saved to the selected folder.');
      }
    } catch (error) {
      if (!/cancel|dismiss/i.test(error.message)) setMessage(error.message || 'Could not save the receipt. Try again.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  return <AppCard style={styles.paper}>
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && <Text selectable allowFontScaling={false} style={[styles.print, { fontSize: Math.min(15, width / 32) }]}>{receipt.lines.join('\n')}</Text>}
    </View>
    <AppButton title="Download PDF" variant="outline" onPress={download} loading={busy} disabled={busy} />
    {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}
  </AppCard>;
}

const styles = StyleSheet.create({
  paper: { backgroundColor: '#fff', gap: 18, paddingVertical: 24 },
  print: { fontFamily: Platform.select({ ios: 'Courier', default: 'monospace' }), color: '#202020' },
  message: { color: '#333' },
});
