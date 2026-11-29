import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { speak as speakApp } from '../../src/services/speech/appSpeech';
import { SAMPLE_CONTRACT } from '../../src/copilote/document';
import { applyVoiceCommand } from '../../src/copilote/commands';
import { initialViewer, type ViewerState } from '../../src/copilote/viewerState';

type WebRec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function browserRecognition(): WebRec | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const Ctor = (window as unknown as { SpeechRecognition?: new () => WebRec; webkitSpeechRecognition?: new () => WebRec })
    .SpeechRecognition
    || (window as unknown as { webkitSpeechRecognition?: new () => WebRec }).webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = 'fr-FR';
  rec.continuous = true;
  rec.interimResults = false;
  return rec;
}

export default function CopiloteScreen() {
  const [viewer, setViewer] = useState<ViewerState>(initialViewer);
  const [heard, setHeard] = useState('—');
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const scroller = useRef<ScrollView>(null);
  const contentHeight = useRef(1);
  const viewport = useRef(1);
  const recRef = useRef<WebRec | null>(null);

  function run(raw: string) {
    const text = raw.trim();
    if (!text) return;
    setHeard(text);
    setViewer((current) => {
      const next = applyVoiceCommand(current, text);
      if (next.say) void speakApp(next.say);
      return next.state;
    });
  }

  useEffect(() => {
    const visible = Math.max(0, contentHeight.current - viewport.current);
    scroller.current?.scrollTo({ y: viewer.scroll * visible, animated: true });
  }, [viewer.scroll, viewer.focusId, viewer.scale]);

  useEffect(() => {
    return () => {
      try { recRef.current?.stop(); } catch { /* déjà arrêté */ }
    };
  }, []);

  function toggleMic() {
    if (listening) {
      try { recRef.current?.stop(); } catch { /* déjà arrêté */ }
      setListening(false);
      return;
    }
    const rec = browserRecognition();
    if (!rec) {
      setHeard('Micro indisponible ici. Écris la commande.');
      return;
    }
    rec.onresult = (ev) => {
      const last = ev.results[ev.results.length - 1];
      const piece = last && last[0] && last[0].transcript;
      if (piece) run(piece);
    };
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setHeard('Micro refusé. Écris la commande.');
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.kicker}>Copilote · document</Text>
      <Text style={styles.scale}>Zoom {viewer.scale.toFixed(1)}</Text>
      <Text style={styles.heard}>{heard}</Text>
      <ScrollView
        ref={scroller}
        style={styles.page}
        onLayout={(e) => { viewport.current = e.nativeEvent.layout.height; }}
        onContentSizeChange={(_w, h) => { contentHeight.current = h; }}
      >
        <View style={{ transform: [{ scale: viewer.scale }] }}>
          {SAMPLE_CONTRACT.map((block) => (
            <View
              key={block.id}
              style={[styles.block, viewer.focusId === block.id && styles.blockOn]}
            >
              <Text style={styles.blockTitle}>{block.title}</Text>
              <Text style={styles.blockBody}>{block.body}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.bar}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={() => {
            run(draft);
            setDraft('');
          }}
          placeholder="Zoom, défile, signature"
          placeholderTextColor="#8ea0b0"
          style={styles.input}
        />
        <Pressable style={styles.mic} onPress={toggleMic}>
          <Text style={styles.micTxt}>{listening ? 'Stop' : 'Micro'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#071018', padding: 16 },
  kicker: { color: '#9fb0c0', fontSize: 14, fontWeight: '700' },
  scale: { color: '#f4f7fb', fontSize: 28, fontWeight: '800', marginTop: 4 },
  heard: { color: '#d5e2ee', fontSize: 18, marginVertical: 8 },
  page: { flex: 1, backgroundColor: '#101820', borderRadius: 16 },
  block: { padding: 18, borderBottomWidth: 1, borderBottomColor: '#243140' },
  blockOn: { backgroundColor: '#1c3348' },
  blockTitle: { color: '#ffffff', fontSize: 26, fontWeight: '800' },
  blockBody: { color: '#e7eef5', fontSize: 22, lineHeight: 30, marginTop: 6 },
  bar: { flexDirection: 'row', gap: 8, marginTop: 12 },
  input: {
    flex: 1,
    backgroundColor: '#101820',
    color: '#ffffff',
    fontSize: 18,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  mic: { backgroundColor: '#e07a3d', borderRadius: 12, justifyContent: 'center', paddingHorizontal: 16 },
  micTxt: { color: '#1a100a', fontWeight: '800', fontSize: 18 },
});
