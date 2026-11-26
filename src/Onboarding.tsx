import { Pressable, Text, View } from 'react-native';
import { tap } from './haptics';
import { PROFILES } from './plan';
import { C, s } from './ui';

// Prvi start: odabir što pratiti, da prvi dan nema 23 pitanja
export default function Onboarding({ onPick }: { onPick: (ids: string[] | null) => void }) {
  return (
    <View>
      <View style={{ paddingVertical: 20, paddingHorizontal: 4 }}>
        <Text style={{ fontSize: 34, fontWeight: '800', color: C.ink, letterSpacing: -0.8 }}>Welcome</Text>
        <Text style={[s.mute, { marginTop: 6 }]}>What do you want to track? Pick a starting point. You can change everything later in Settings.</Text>
      </View>
      {PROFILES.map((p) => (
        <Pressable key={p.id} onPress={() => { tap(); onPick(p.ids); }} style={({ pressed }) => [s.card, pressed && { transform: [{ scale: 0.98 }] }]}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink, marginBottom: 4 }}>{p.name}</Text>
          <Text style={s.mute}>{p.desc}</Text>
          {p.ids ? <Text style={[s.mute, { marginTop: 6, fontSize: 13 }]}>{p.ids.length} questions</Text> : null}
        </Pressable>
      ))}
    </View>
  );
}
