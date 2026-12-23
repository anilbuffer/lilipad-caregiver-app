import { useRouter } from 'expo-router';
import { Building2, Hash, Phone } from 'lucide-react-native';
import { useState } from 'react';

import { getServer, saveServer } from '@/account';
import { AuthShell, AuthTitle, Field, HeroPicture, InfoPanel, PrimaryButton } from '@/components/Auth';

/** First step after the language is picked: which agency this phone belongs to. */
export default function Server() {
  const router = useRouter();
  const [number, setNumber] = useState(getServer);
  const ready = number.length > 0;

  function next() {
    if (!ready) return;
    saveServer(number);
    router.push('/welcome');
  }

  return (
    <AuthShell
      onBack={() => router.replace('/language')}
      backLabel="Back to language"
      hero={
        <HeroPicture icon={Building2} tags={[{ icon: Building2, label: 'Your agency' }, { label: 'Server number' }]} />
      }>
      <AuthTitle
        eyebrow="Let’s begin"
        title="Find your agency."
        line="Enter your agency’s server number to get started."
      />
      <Field
        label="Agency server number"
        icon={Hash}
        value={number}
        onChangeText={(t) => setNumber(t.replace(/[^0-9]/g, '').slice(0, 10))}
        placeholder="For example 20417"
        keyboardType="number-pad"
        returnKeyType="done"
        onSubmitEditing={next}
      />
      <InfoPanel icon={Phone} title="Don’t have the number?" line="Your agency office can give it to you." />
      <PrimaryButton label="Get Started" onPress={next} disabled={!ready} />
    </AuthShell>
  );
}
